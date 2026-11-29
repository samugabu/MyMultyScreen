const test = require('node:test');
const assert = require('node:assert/strict');
const { boot } = require('./helpers/boot');

test('i contenuti completati e i trofei contano i titoli davvero visti e letti', async () => {
  const app = await boot();
  try {
    const attesi = app.run(`(() => {
      const film = D.film.filter(x => !x.da_guardare).length;
      const serie = D.serie_tv.filter(x => !x.da_guardare && x.stato_visione !== 'in_visione' && x.stato_visione !== 'pausata' && !(x.stato_progresso && !x.stato_visione)).length;
      const anim = D.animazione.filter(x => !x.da_guardare).length;
      const libri = D.libri.filter(x => !x.stato_da_leggere && x.stato_lettura !== 'in_lettura' && x.stato_lettura !== 'pausa').length;
      return { film, completati: film + serie + anim + libri, libri };
    })()`);
    assert.ok(attesi.film > 200, 'i film visti dovrebbero essere centinaia');

    const completati = app.run('ultimateAll().filter(ultimateDone).length');
    assert.equal(completati, attesi.completati);

    const defs = app.run('ultimateDefs(ultimateAll(), ultimateRated()).map(d => ({ nome: d[1], valore: d[3], obiettivo: d[4] }))');
    const per = Object.fromEntries(defs.map((d) => [d.nome, d]));
    assert.equal(per.Cinefilo.valore, attesi.film);
    assert.equal(per.Lettore.valore, attesi.libri);
    assert.equal(per.Completista.valore, attesi.completati);
    assert.ok(per.Maratoneta.valore > 100, 'gli episodi visti dalle serie completate devono contare');

    await app.nav('Trofei');
    const testoTrofei = app.text();
    assert.match(testoTrofei, new RegExp(`${attesi.completati}Contenuti completati`));

    const sbloccati = defs.filter((d) => d.valore >= d.obiettivo).length;
    assert.match(testoTrofei, new RegExp(`${sbloccati}/${defs.length} sbloccati`));
    await app.nav('Dashboard');
    assert.match(app.text(), new RegExp(`${sbloccati}/${defs.length}Trofei sbloccati`));
    assert.equal(app.errors.length, 0, app.errors.join('; '));
  } finally {
    app.close();
  }
});
