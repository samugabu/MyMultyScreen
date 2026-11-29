const test = require('node:test');
const assert = require('node:assert/strict');
const { boot } = require('./helpers/boot');

test('l\'AI capisce le domande in linguaggio naturale', async () => {
  const app = await boot();
  try {
    const p = (q) => app.run(`aiParse(${JSON.stringify(q)})`);
    const a = p('film breve commedia');
    assert.deepEqual(a.cats, ['film']);
    assert.equal(a.short, 1);
    assert.ok(a.genres.includes('commedia'));
    assert.equal(p('ho 90 minuti').maxD, 90);
    assert.equal(p('ho 2 ore').maxD, 120);
    const b = p('da rivedere voto sopra 9');
    assert.equal(b.scope, 'done');
    assert.equal(b.mode, 'rewatch');
    assert.equal(b.minR, 9);
    assert.deepEqual(p('serie su Veezie').plats, ['Veezie']);
    assert.ok(p('film drammatici').genres.includes('drammatico'));
    assert.ok(p('fantascienza').genres.includes('sci-fi'));
    assert.deepEqual(app.run('aiGenres({ x: { genere: "Dramma, comico, fantascienza" } })'), ['drammatico', 'commedia', 'sci-fi']);
  } finally {
    app.close();
  }
});

test('i risultati rispettano i filtri chiesti', async () => {
  const app = await boot();
  try {
    const r = app.run(`(() => {
      const M = aiModel(), skip = aiSkipped();
      const x = aiRun('film sotto 100 minuti thriller', M, skip);
      const y = aiRun('i migliori film di fantascienza', M, skip);
      const z = aiRun('film musical su Prime Video', M, skip);
      return {
        x: x.list.map(o => ({ n: o.z.n, d: +o.z.x.durata, g: aiGenres(o.z) })),
        y: y.list.map(o => ({ n: o.z.n, v: +o.z.x.valutazione, g: aiGenres(o.z) })),
        zTot: z.total, zHint: aiAnswer('film musical su Prime Video', M, skip).includes('troverei')
      };
    })()`);
    assert.ok(r.x.length > 0);
    for (const o of r.x) { assert.equal(o.n, 'film'); assert.ok(o.d > 0 && o.d <= 100); assert.ok(o.g.includes('thriller')); }
    assert.ok(r.y.length > 0);
    for (const o of r.y) { assert.ok(o.v >= 8.5); assert.ok(o.g.includes('sci-fi')); }
    assert.equal(r.zTot, 0);
    assert.equal(r.zHint, true, 'con zero risultati deve suggerire quale filtro togliere');
  } finally {
    app.close();
  }
});

test('la pagina AI si genera senza valori vuoti e permette di nascondere un consiglio', async () => {
  const app = await boot();
  try {
    app.run(`(() => {
      const z = ultimateAll().find(z => z.x.titolo === 'Hannibal');
      z.x.genere = 'thriller, mistero'; z.x.piattaforma = 'Netflix'; render();
    })()`);
    await app.nav('AI locale');
    const html = app.main().innerHTML;
    assert.ok(!/undefined|NaN|\[object/.test(html), 'valori non validi nella pagina');
    for (const titolo of ["Chiedi all'AI", 'Consigli per te', 'Da rivedere', 'Se ti è piaciuto', 'Il tuo profilo di gusto']) {
      assert.ok(app.text().includes(titolo), 'manca la sezione ' + titolo);
    }
    const btn = [...app.main().querySelectorAll('[data-ai="skip"]')].find((b) => /Hannibal/.test(b.closest('.ult-result').textContent));
    assert.ok(btn, 'Hannibal deve comparire tra i consigli');
    const chiave = btn.dataset.key;
    btn.click();
    await app.sleep(200);
    assert.deepEqual(app.run('getCfg().ai_skip'), [chiave]);
    assert.ok(app.main().querySelector('[data-ai="unskipall"]'), 'manca il pulsante Ripristina');
    assert.ok(![...app.main().querySelectorAll('[data-ai="skip"]')].some((b) => b.dataset.key === chiave));
    app.main().querySelector('[data-ai="unskipall"]').click();
    await app.sleep(200);
    assert.deepEqual(app.run('getCfg().ai_skip'), []);

    const campo = app.main().querySelector('[data-k="aiq"]');
    campo.value = 'film breve commedia';
    campo.dispatchEvent(new app.window.Event('change', { bubbles: true }));
    await app.sleep(300);
    assert.match(app.text(), /Breve/);
    assert.equal(app.errors.length, 0, app.errors.join('; '));
  } finally {
    app.close();
  }
});
