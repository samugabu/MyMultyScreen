const test = require('node:test');
const assert = require('node:assert/strict');
const { boot } = require('./helpers/boot');

test('l\'app si avvia, carica i dati iniziali e mostra tutte le pagine senza errori', async () => {
  const app = await boot();
  try {
    assert.equal(app.errors.length, 0, 'errori all\'avvio: ' + app.errors.join('; '));
    assert.ok(app.run('D.film.length') > 200, 'dati iniziali non caricati');
    const labels = [...app.document.querySelectorAll('#nav button')].map((b) => b.dataset.label || b.textContent.trim());
    assert.ok(labels.length >= 14, 'menu laterale incompleto: ' + labels.length);
    for (const label of labels) {
      await app.nav(label);
      assert.ok(app.text().length > 20, 'pagina vuota: ' + label);
    }
    assert.equal(app.errors.length, 0, 'errori durante la navigazione: ' + app.errors.join('; '));
  } finally {
    app.close();
  }
});
