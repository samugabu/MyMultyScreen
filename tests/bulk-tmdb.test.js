const test = require('node:test');
const assert = require('node:assert/strict');
const { boot } = require('./helpers/boot');
const { tmdbMock } = require('./helpers/tmdb-mock');

test('la compilazione in blocco riempie i titoli da guardare, deduce la piattaforma e si può annullare', async () => {
  const calls = [];
  const app = await boot({ fetchMock: tmdbMock(calls) });
  try {
    app.run('localStorage.setItem("mn_tmdb","chiave-di-prova")');
    const todo = app.run(`(() => {
      const ok = (n, x) => !PLACEHOLDER_RE.test(String(x[T[n].t]).trim());
      return {
        film: D.film.filter(x => x.da_guardare && ok('film', x)).map(x => x.id),
        serie: D.serie_tv.filter(x => x.da_guardare && ok('serie_tv', x)).map(x => x.id),
        piattaforme: [...new Set([...D.film, ...D.serie_tv].map(x => x.piattaforma).filter(Boolean))],
      };
    })()`);
    assert.ok(todo.film.length > 0 && todo.serie.length > 0);
    const prime = todo.piattaforme.find((p) => /prime/i.test(p));
    assert.ok(prime, 'nei dati deve esistere una piattaforma Prime Video');

    app.run('BK.todo = true; bulkOpen()');
    const dlg = () => app.document.querySelector('#dlg');
    assert.match(dlg().textContent, /Solo titoli da guardare o leggere/);
    assert.equal(app.run('bulkItems(["film","serie_tv"]).length'), todo.film.length + todo.serie.length);
    assert.equal(app.run('bulkItems(["film","serie_tv"], false).length') > todo.film.length + todo.serie.length, true, 'senza filtro i titoli da completare sono molti di più');

    dlg().querySelector('#bkgo').click();
    await app.waitFor(() => /Elaborati/.test(dlg().textContent), 60000);

    const filmId = todo.film[0];
    const serieId = todo.serie[0];
    const film = app.run(`D.film.find(x => x.id === ${filmId})`);
    const serie = app.run(`D.serie_tv.find(x => x.id === ${serieId})`);
    assert.equal(film.genere, 'sci-fi, drammatico', 'i generi TMDB vanno nel vocabolario dell\'app');
    assert.equal(film.durata, 118);
    assert.equal(film.piattaforma, 'Netflix');
    assert.ok(film.copertina && film.copertina.includes('/film.jpg'));
    assert.equal(serie.genere, 'sci-fi, fantasy');
    assert.equal(serie.piattaforma, prime, 'Amazon Prime Video deve diventare la piattaforma già usata nell\'app');
    assert.deepEqual(serie.episodi_stagioni, [8, 10]);
    assert.ok(app.run('BK.snap.length') >= todo.film.length + todo.serie.length - 2);

    const known = app.run(`(() => { const M = aiModel(); return ultimateAll().filter(z => aiState(z) === 'todo' && aiReal(z)).every(z => aiPredict(z, M).known); })()`);
    assert.equal(known, true, 'dopo la compilazione l\'AI conosce tutti i titoli da guardare');

    const undo = dlg().querySelector('[data-bulk="undo"]');
    assert.ok(undo, 'manca il pulsante per annullare');
    undo.click();
    await app.waitFor(() => !dlg().hasAttribute('open'), 20000);
    const filmDopo = app.run(`D.film.find(x => x.id === ${filmId})`);
    const serieDopo = app.run(`D.serie_tv.find(x => x.id === ${serieId})`);
    assert.ok(!filmDopo.genere && !filmDopo.piattaforma && !filmDopo.copertina, 'il film deve tornare com\'era');
    assert.ok(!serieDopo.genere && !serieDopo.piattaforma && !serieDopo.episodi_stagioni, 'la serie deve tornare com\'era');
    assert.equal(app.errors.length, 0, app.errors.join('; '));
  } finally {
    app.close();
  }
});
