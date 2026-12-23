import { stripTypeScriptTypes } from 'node:module';
import { mkdir, readdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { posix } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const out = join(root, 'dist');
for (const dir of ['src/engine', 'src/data']) {
  await mkdir(join(out, dir), { recursive: true });
  for (const file of await readdir(join(root, dir))) {
    const input = await readFile(join(root, dir, file), 'utf8');
    if (file.endsWith('.json')) {
      await writeFile(join(out, dir, file.replace('.json', '.js')), `export default ${JSON.stringify(JSON.parse(input))};\n`);
    } else if (file.endsWith('.ts')) {
      const js = stripTypeScriptTypes(input, { mode: 'transform' }).replace(/(from\s+["'])(\.[^"']+)(["'])/g, (_, a, path, b) => a + path.replace(/\.json$/, '') + '.js' + b);
      await writeFile(join(out, dir, file.replace('.ts', '.js')), js);
    }
  }
}
for (const file of await readdir(join(root, 'web'))) await copyFile(join(root, 'web', file), join(out, file));
await copyFile(join(root, 'prototype/the-republic.html'), join(out, 'original.html'));
// Create a portable preview from the same ES modules, with no server required.
const modules = new Map();
async function bundle(file) {
  if (modules.has(file)) return;
  const source = await readFile(join(out, file), 'utf8');
  const imports = [...source.matchAll(/^import\s+(.+?)\s+from\s+["']([^"']+)["'];?\s*$/gm)];
  const dependency = path => posix.normalize(posix.join(posix.dirname(file), path));
  for (const match of imports) await bundle(dependency(match[2]));
  let code = source.replace(/^import\s+(.+?)\s+from\s+["']([^"']+)["'];?\s*$/gm, (_, binding, path) => {
    const lookup = `modules[${JSON.stringify(dependency(path))}]`;
    return binding.startsWith('{') ? `const ${binding} = ${lookup};` : `const ${binding} = ${lookup}.default;`;
  });
  const exports = [...code.matchAll(/^export\s+(?:const|let|function|class)\s+(\w+)/gm)].map(m => m[1]);
  code = code.replace(/^export\s+(?=const|let|function|class)/gm, '');
  if (code.startsWith('export default ')) code = `const defaultExport = ${code.slice(15)}\nreturn {default:defaultExport};`;
  else code += `\nreturn {${exports.join(',')}};`;
  modules.set(file, `modules[${JSON.stringify(file)}] = (()=>{\n${code}\n})();`);
}
await bundle('main.js');
const html = await readFile(join(out, 'index.html'), 'utf8');
const css = await readFile(join(out, 'style.css'), 'utf8');
await writeFile(join(out,'play.html'),html.replace('<link rel="stylesheet" href="style.css">',`<style>${css}</style>`).replace('<script type="module" src="main.js"></script>',()=>`<script>const modules=Object.create(null);\n${[...modules.values()].join('\n')}\n</script>`));
console.log('The Republic built to dist/');
