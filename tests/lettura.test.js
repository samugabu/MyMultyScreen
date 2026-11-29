const test = require('node:test');
const assert = require('node:assert/strict');
const { boot } = require('./helpers/boot');
const { olMock } = require('./helpers/ol-mock');

test('il registro di lettura aggiorna stato, date e pagine del giorno', async () => {
  const app = await boot();
  try {
    const r = app.run(`(() => {
      const x = { titolo: 'Prova', pagine: 300, stato_da_leggere: true };
      const a = bookLogEntry(x, 40, '2026-11-20');
      const b = bookLogEntry(x, 70, '2026-11-20');
      const c = bookLogEntry(x, 100, '2026-11-21');
      const stato = { stato: x.stato_lettura, daLeggere: x.stato_da_leggere, inizio: x.data_inizio };
      const log = JSON.parse(JSON.stringify(x.letture));
      const d = bookLogEntry(x, 90, '2026-11-22');
      const dopoCorrezione = { corrente: x.pagina_corrente, log: x.letture.length };
      const e2 = bookLogEntry(x, 999, '2026-11-23');
      bookFinish(x, '2026-11-23');
      return { a, b, c, stato, log, d, dopoCorrezione, e2, finale: x };
    })()`);
    assert.equal(r.a.delta, 40);
    assert.equal(r.b.delta, 30);
    assert.deepEqual(r.stato, { stato: 'in_lettura', daLeggere: false, inizio: '2026-11-20' });
    assert.deepEqual(r.log, [{ d: '2026-11-20', p: 70 }, { d: '2026-11-21', p: 30 }]);
    assert.equal(r.d.delta, -10);
    assert.deepEqual(r.dopoCorrezione, { corrente: 90, log: 2 });
    assert.equal(r.e2.finished, true);
    assert.equal(r.finale.pagina_corrente, 300, 'la pagina non supera il totale');
    assert.equal(r.finale.stato_lettura, 'finito');
    assert.equal(r.finale.data_fine, '2026-11-23');
    assert.equal(r.finale.giorni_lettura, 4);
  } finally {
    app.close();
  }
});

test('le statistiche di lettura calcolano ritmo, anni, giorni di fila e autori', async () => {
  const app = await boot();
  try {
    const s = app.run(`readingStats([
      { titolo: 'A', autore: 'Eco', pagine: 300, data_inizio: '2026-01-01', data_fine: '2026-01-10', valutazione: 8, stato_lettura: 'finito' },
      { titolo: 'B', autore: 'Eco', pagine: 500, data_inizio: '2025-12-01', data_fine: '2025-12-05', valutazione: 9, stato_lettura: 'finito' },
      { titolo: 'C', autore: 'Rowling', pagine: 400, pagina_corrente: 100, stato_lettura: 'in_lettura', letture: [{ d: '2026-11-27', p: 30 }, { d: '2026-11-28', p: 40 }, { d: '2026-11-29', p: 30 }] },
      { titolo: 'D', pagine: 200, stato_da_leggere: true }
    ], '2026-11-29')`);
    assert.equal(s.finished, 2);
    assert.equal(s.thisYear, 1);
    assert.equal(s.pagesTotal, 900);
    assert.deepEqual(s.years, { 2026: { n: 1, p: 300 }, 2025: { n: 1, p: 500 } });
    assert.ok(Math.abs(s.pace - 800 / 15) < 1e-9);
    assert.equal(s.avgDays, 8);
    assert.deepEqual(s.streak, { cur: 3, best: 3 });
    assert.deepEqual(s.months, { '2026-11': 100 });
    assert.deepEqual(s.longest, { t: 'B', p: 500 });
    assert.deepEqual(s.authors, [['Eco', 2]]);
    assert.ok(Math.abs(s.avgRating - 8.5) < 1e-9);

    const gap = app.run(`readingStats([{ titolo: 'E', pagine: 100, stato_lettura: 'in_lettura', letture: [{ d: '2026-11-20', p: 5 }, { d: '2026-11-21', p: 5 }, { d: '2026-11-25', p: 5 }, { d: '2026-11-28', p: 5 }] }], '2026-11-29').streak`);
    assert.deepEqual(gap, { cur: 1, best: 2 }, 'la serie parte da ieri se oggi non hai letto');
    const vuoto = app.run('readingStats([], "2026-11-29")');
    assert.equal(vuoto.finished, 0);
    assert.equal(vuoto.pace, null);
  } finally {
    app.close();
  }
});

test('dalla card si registra una lettura e le statistiche la mostrano', async () => {
  const app = await boot();
  try {
    const id = app.run(`(() => { const x = D.libri.find(b => +b.pagine > 100); x.stato_da_leggere = true; x.stato_lettura = null; x.pagina_corrente = null; x.letture = undefined; x.data_inizio = null; x.data_fine = null; x.giorni_lettura = null; render(); return x.id; })()`);
    await app.nav('Libri');
    const btn = [...app.document.querySelectorAll('[data-bk="log"]')].find((b) => +b.dataset.i === id);
    assert.ok(btn, 'la card deve avere il pulsante Registra lettura');
    btn.click();
    const dlg = app.document.querySelector('#dlg');
    assert.match(dlg.textContent, /Registra lettura/);
    const oggi = app.run('todayStr()');
    dlg.querySelector('#bl-p').value = '40';
    dlg.querySelector('#bl-d').value = oggi;
    dlg.querySelector('#bl-ok').click();
    await app.waitFor(() => !dlg.hasAttribute('open'), 5000);
    const x = app.run(`D.libri.find(b => b.id === ${id})`);
    assert.equal(x.stato_lettura, 'in_lettura');
    assert.equal(x.stato_da_leggere, false);
    assert.equal(x.pagina_corrente, 40);
    assert.deepEqual(x.letture, [{ d: oggi, p: 40 }]);
    assert.equal(x.data_inizio, oggi);

    await app.nav('Statistiche');
    assert.match(app.text(), /Statistiche di lettura/);
    assert.match(app.text(), /giorni di fila ora/);

    await app.nav('Libri');
    [...app.document.querySelectorAll('[data-bk="log"]')].find((b) => +b.dataset.i === id).click();
    dlg.querySelector('#bl-p').value = String(x.pagine);
    dlg.querySelector('#bl-p').dispatchEvent(new app.window.Event('input', { bubbles: true }));
    assert.equal(dlg.querySelector('#bl-f').checked, true, 'arrivato all\'ultima pagina il libro risulta finito');
    dlg.querySelector('#bl-ok').click();
    await app.waitFor(() => !dlg.hasAttribute('open'), 5000);
    const f = app.run(`D.libri.find(b => b.id === ${id})`);
    assert.equal(f.stato_lettura, 'finito');
    assert.equal(f.data_fine, oggi);
    assert.equal(f.letture.reduce((t, l) => t + l.p, 0), x.pagine, 'le pagine registrate arrivano al totale');
    assert.equal(app.errors.length, 0, app.errors.join('; '));
  } finally {
    app.close();
  }
});

test('Open Library compila anche il genere dei libri, senza sovrascrivere i dati esistenti', async () => {
  const calls = [];
  const app = await boot({ fetchMock: olMock(calls) });
  try {
    assert.equal(app.run('olGenre(["Fantasy fiction","Kings and rulers"])'), 'fantasy');
    assert.equal(app.run('olGenre(["Science fiction","Dystopias","Thriller"])'), 'sci-fi, distopico');
    assert.equal(app.run('olGenre(["Cooking"])'), null);
    assert.equal(app.run('olGenre()'), null);
    assert.equal(app.run('needsBulk("libri",{pagine:1,autore:"a",anno:1,copertina:"c"})'), true);
    assert.equal(app.run('needsBulk("libri",{pagine:1,autore:"a",anno:1,copertina:"c",genere:"giallo"})'), false);

    const id = app.run('(() => { const x = D.libri[0]; x.autore = null; x.genere = null; x.anno = null; x.copertina = null; return x.id; })()');
    const esito = await app.run('bulkBook(D.libri[0])');
    assert.equal(esito, 'ok');
    const x = app.run(`D.libri.find(b => b.id === ${id})`);
    assert.equal(x.autore, 'Umberto Eco');
    assert.equal(x.genere, 'mistero, storico');
    assert.equal(x.anno, 1980);
    assert.ok(x.copertina.endsWith('/b/id/4242-M.jpg'));

    app.run(`D.libri.find(b => b.id === ${id}).genere = 'horror'`);
    await app.run(`bookMerge(D.libri.find(b => b.id === ${id}), { subject: ['Fantasy'], author_name: ['Altro'] })`);
    const y = app.run(`D.libri.find(b => b.id === ${id})`);
    assert.equal(y.genere, 'horror');
    assert.equal(y.autore, 'Umberto Eco');
    assert.equal(app.errors.length, 0, app.errors.join('; '));
  } finally {
    app.close();
  }
});

test('l\'esportazione Excel scrive il registro delle letture in forma leggibile e SQL include il genere', async () => {
  const app = await boot();
  try {
    app.run(`(() => {
      window.XLSX = { utils: { book_new: () => ({}), json_to_sheet: (rows) => rows, book_append_sheet: (wb, ws, nome) => { wb[nome] = ws; } }, write: (wb) => wb };
      const x = D.libri[0];
      x.letture = [{ d: '2026-11-20', p: 40 }, { d: '2026-11-21', p: 30 }];
      x.genere = 'fantasy';
    })()`);
    const righe = app.run('xl().libri');
    assert.equal(righe[0].letture, '2026-11-20:40;2026-11-21:30');
    assert.ok(righe.every((r) => typeof r.letture !== 'object'));
    const sql = app.run('sql()');
    assert.match(sql, /CREATE TABLE libri \(id INTEGER PRIMARY KEY, [^)]*genere TEXT/);
    assert.match(sql, /'fantasy'/);
  } finally {
    app.close();
  }
});
