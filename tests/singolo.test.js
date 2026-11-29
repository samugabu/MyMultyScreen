const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { boot, ROOT } = require('./helpers/boot');

test('il file HTML unico generato dal progetto funziona come la versione a file separati', async () => {
  execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'build-single.js')], { cwd: ROOT, stdio: 'pipe' });
  const app = await boot({ file: 'dist/MyMultyScreen.html' });
  try {
    assert.equal(app.errors.length, 0, app.errors.join('; '));
    assert.ok(app.run('D.film.length') > 200);
    for (const label of ['Dashboard', 'Statistiche', 'AI locale', 'Calendario & In corso', 'Trofei']) {
      await app.nav(label);
      assert.ok(app.text().length > 20, label);
    }
    assert.equal(app.errors.length, 0, app.errors.join('; '));
  } finally {
    app.close();
  }
});
