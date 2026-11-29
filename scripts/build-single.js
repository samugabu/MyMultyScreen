const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8').replace(/\n+$/, '\n');
let out = html.replace('<link rel="stylesheet" href="style.css">', () => '<style>\n' + css + '</style>');

out = out.replace(/<script src="(js\/[^"]+)"><\/script>/g, (_, file) => {
  const code = fs.readFileSync(path.join(root, file), 'utf8').replace(/\n+$/, '');
  if (code.includes('</script>')) throw new Error(file + ' contiene la sequenza </script>');
  return '<script>\n' + code + '\n</script>';
});

const dist = path.join(root, 'dist');
fs.mkdirSync(dist, { recursive: true });
const target = path.join(dist, 'MyMultyScreen.html');
fs.writeFileSync(target, out);
console.log('Creato ' + path.relative(root, target) + ' (' + Math.round(out.length / 1024) + ' KB)');
