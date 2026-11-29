const fs = require('node:fs');
const path = require('node:path');
const { JSDOM, VirtualConsole, ResourceLoader } = require('jsdom');
const { indexedDB, IDBKeyRange } = require('fake-indexeddb');

const ROOT = path.resolve(__dirname, '..', '..');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const ORIGIN = 'http://localhost/';

class LocalOnlyLoader extends ResourceLoader {
  fetch(url) {
    if (url.startsWith(ORIGIN)) {
      const file = path.join(ROOT, decodeURIComponent(new URL(url).pathname));
      return Promise.resolve(fs.readFileSync(file));
    }
    return Promise.resolve(Buffer.from(''));
  }
}

async function waitFor(check, timeout = 8000, step = 40) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const value = check();
    if (value) return value;
    await sleep(step);
  }
  throw new Error('Timeout in attesa della condizione');
}

async function boot(options = {}) {
  const { user = 'prova', fetchMock = null, file = 'index.html' } = options;
  const errors = [];
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', (e) => errors.push(String((e.detail && e.detail.stack) || e.message).split('\n').slice(0, 3).join(' | ')));
  virtualConsole.on('error', (...a) => errors.push('console.error: ' + a.join(' ').slice(0, 300)));

  const dom = new JSDOM(fs.readFileSync(path.join(ROOT, file), 'utf8'), {
    url: ORIGIN,
    runScripts: 'dangerously',
    resources: new LocalOnlyLoader(),
    pretendToBeVisual: true,
    virtualConsole,
    beforeParse(w) {
      w.indexedDB = indexedDB;
      w.IDBKeyRange = IDBKeyRange;
      w.matchMedia = w.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} }));
      w.HTMLDialogElement.prototype.showModal = function showModal() { this.setAttribute('open', ''); };
      w.HTMLDialogElement.prototype.close = function close() { this.removeAttribute('open'); this.dispatchEvent(new w.Event('close')); };
      w.scrollTo = () => {};
      w.Element.prototype.scrollIntoView = function scrollIntoView() {};
      Object.defineProperty(w, 'crypto', { value: require('node:crypto').webcrypto, configurable: true });
      w.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
      w.TextEncoder = require('node:util').TextEncoder;
      w.TextDecoder = require('node:util').TextDecoder;
      w.fetch = fetchMock || (() => Promise.reject(new Error('rete disattivata nei test')));
    },
  });
  const w = dom.window;
  await new Promise((resolve) => (w.document.readyState === 'complete' ? resolve() : w.addEventListener('load', resolve)));
  await waitFor(() => w.document.querySelector('#au-user'));

  if (user) {
    w.document.querySelector('#au-user').value = user;
    w.document.querySelector('#au-pass').value = 'password123';
    w.document.querySelector('#au-pass2').value = 'password123';
    w.document.querySelector('#au-user').closest('form').dispatchEvent(new w.Event('submit', { bubbles: true, cancelable: true }));
    await waitFor(() => w.eval('typeof D!=="undefined"&&D.film.length>0'), 15000);
    await sleep(200);
  }

  const api = {
    dom,
    window: w,
    document: w.document,
    errors,
    sleep,
    waitFor,
    run: (code) => {
      const clean = (v) => (v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v);
      const out = w.eval(code);
      return out && typeof out.then === 'function' ? out.then(clean) : clean(out);
    },
    main: () => w.document.querySelector('#main'),
    text: () => w.document.querySelector('#main').textContent.replace(/\s+/g, ' ').trim(),
    nav(label) {
      const btn = [...w.document.querySelectorAll('#nav button')].find((b) => (b.dataset.label || b.textContent).includes(label));
      if (!btn) throw new Error('Voce di menu non trovata: ' + label);
      btn.click();
      return sleep(150);
    },
    close: () => w.close(),
  };
  return api;
}

module.exports = { boot, sleep, waitFor, ROOT };
