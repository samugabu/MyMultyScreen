const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const acorn = require('acorn');
const { ROOT } = require('./helpers/boot');

const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const dichiarati = [...html.matchAll(/<script src="(js\/[^"]+)"><\/script>/g)].map((m) => m[1]);
const suDisco = fs.readdirSync(path.join(ROOT, 'js')).filter((f) => f.endsWith('.js')).map((f) => 'js/' + f);

test('ogni file JavaScript è collegato in index.html e viceversa', () => {
  assert.ok(dichiarati.length >= 20);
  assert.deepEqual([...dichiarati].sort(), [...suDisco].sort());
  assert.equal(new Set(dichiarati).size, dichiarati.length, 'script dichiarato due volte');
});

test('i file JavaScript sono validi e senza commenti', () => {
  for (const file of dichiarati) {
    const codice = fs.readFileSync(path.join(ROOT, file), 'utf8');
    const commenti = [];
    assert.doesNotThrow(() => acorn.parse(codice, { ecmaVersion: 'latest', sourceType: 'script', onComment: commenti }), file);
    assert.equal(commenti.length, 0, file + ' contiene commenti');
  }
});

test('CSS e HTML non contengono commenti', () => {
  assert.ok(!fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8').includes('/*'), 'style.css contiene commenti');
  assert.ok(!html.includes('<!--'), 'index.html contiene commenti');
});

test('nessun file JavaScript sovrascrive per errore le dichiarazioni di un altro', () => {
  const visti = new Map();
  for (const file of dichiarati) {
    const ast = acorn.parse(fs.readFileSync(path.join(ROOT, file), 'utf8'), { ecmaVersion: 'latest', sourceType: 'script' });
    for (const nodo of ast.body) {
      const nomi = nodo.type === 'FunctionDeclaration' ? [nodo.id.name]
        : nodo.type === 'VariableDeclaration' ? nodo.declarations.flatMap((d) => (d.id.type === 'Identifier' ? [d.id.name] : [])) : [];
      for (const nome of nomi) {
        assert.ok(!visti.has(nome), `${nome} è dichiarato sia in ${visti.get(nome)} sia in ${file}`);
        visti.set(nome, file);
      }
    }
  }
  assert.ok(visti.size >= 350);
});
