const test = require('node:test');
const assert = require('node:assert/strict');
const { boot } = require('./helpers/boot');

test('le date di visione casuali riempiono solo i film e le animazioni visti senza data, e si annullano', async () => {
  const app = await boot();
  try {
    app.run(`(() => {
      D.film[0].data_visione = '2023-05-05';
      const t = D.film.find(x => x.da_guardare);
      t.data_visione = null;
      render();
    })()`);
    const prima = app.run(`(() => ({
      mancanti: ['film', 'animazione'].flatMap(n => D[n].filter(x => !x.da_guardare && !x.data_visione).map(x => n + ':' + x.id)),
      daGuardare: D.film.filter(x => x.da_guardare).map(x => x.id),
      serie: D.serie_tv.map(x => x.data_visione || null)
    }))()`);
    assert.ok(prima.mancanti.length > 200);

    await app.nav('Controlla');
    assert.match(app.text(), new RegExp(`Date di visione mancanti \\(${prima.mancanti.length}\\)`));
    app.main().querySelector('[data-rnd]').click();
    await app.waitFor(() => app.run('noViewDate().length') === 0, 30000);

    const oggi = app.run('todayStr()');
    const dopo = app.run(`(() => ({
      date: ['film', 'animazione'].flatMap(n => D[n].filter(x => !x.da_guardare).map(x => x.data_visione)),
      primo: D.film[0].data_visione,
      daGuardare: D.film.filter(x => x.da_guardare).map(x => x.data_visione || null),
      serie: D.serie_tv.map(x => x.data_visione || null)
    }))()`);
    assert.equal(dopo.primo, '2023-05-05', 'una data già inserita non va toccata');
    assert.ok(dopo.date.every((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= '2020-01-01' && d <= oggi), 'date fuori dall\'intervallo');
    assert.ok(new Set(dopo.date).size > 100, 'le date devono essere varie');
    assert.ok(dopo.daGuardare.every((d) => d === null), 'i titoli da guardare restano senza data');
    assert.deepEqual(dopo.serie, prima.serie, 'le serie non vanno toccate');
    assert.equal(app.run('JSON.stringify(D.film.map(x => x.id)) === JSON.stringify(D.film.map(x => x.id))'), true);

    app.document.querySelector('#toast [data-undo], #toast button').click();
    await app.waitFor(() => app.run('noViewDate().length') === prima.mancanti.length, 30000);
    assert.equal(app.run('D.film[0].data_visione'), '2023-05-05');
    assert.equal(app.errors.length, 0, app.errors.join('; '));
  } finally {
    app.close();
  }
});
