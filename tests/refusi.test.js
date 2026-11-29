const test = require('node:test');
const assert = require('node:assert/strict');
const { boot } = require('./helpers/boot');

test('il controllo dei refusi rispetta i confini di parola ed è ripetibile', async () => {
  const app = await boot();
  try {
    for (const intera of ['Pichu', 'Stichting', 'Panters', 'Heroski', 'X-Mans', 'A knight of the Seven Kingdoms']) {
      assert.equal(app.run(`fixT(${JSON.stringify(intera)})`), intera, intera + ' non va toccata');
    }
    assert.equal(app.run('fixT("Pich perfect 1")'), 'Pitch perfect 1');
    assert.equal(app.run('fixT("A knight of the Seven Kingdom")'), 'A knight of the Seven Kingdoms');
    assert.equal(app.run('fixT("A knight of the Seven Kingdomss")'), 'A knight of the Seven Kingdoms');
    assert.equal(app.run('fixT("Twilight  breaking dawn")'), 'Twilight breaking dawn');

    const voci = app.run('TY');
    assert.ok(voci.length >= 50);
    for (const [errata, giusta] of voci) {
      const frase = `Un ${errata} finale`;
      const corretta = app.run(`fixT(${JSON.stringify(frase)})`);
      assert.equal(corretta, `Un ${giusta} finale`, `${errata} -> ${giusta}`);
      assert.equal(app.run(`fixT(${JSON.stringify(corretta)})`), corretta, `${errata} non è ripetibile`);
    }
  } finally {
    app.close();
  }
});

test('i titoli iniziali non contengono refusi noti', async () => {
  const app = await boot();
  try {
    const segnalati = app.run(`(() => {
      const out = [];
      for (const n of ['film', 'serie_tv', 'animazione', 'libri', 'lego']) {
        for (const x of D[n]) { const t = x[T[n].t]; if (t && fixT(t) !== String(t).trim()) out.push(n + ': ' + t); }
      }
      return out;
    })()`);
    assert.deepEqual(segnalati, []);
  } finally {
    app.close();
  }
});
