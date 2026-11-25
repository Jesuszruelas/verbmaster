import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const CSS_DIR = path.join(ROOT, 'frontend', 'src', 'css');
const JS_DIR = path.join(ROOT, 'frontend', 'src', 'js');
const DIST_DIR = path.join(ROOT, 'frontend', 'src', 'dist');

fs.mkdirSync(DIST_DIR, { recursive: true });

function readUtf8(p) {
  return fs.readFileSync(p, 'utf8');
}

function fmtKB(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

async function buildCss() {
  const inputs = ['main.css', 'extracted-styles.css', 'ios-dark-mode.css'];
  let rawBytes = 0;
  const parts = inputs.map((name) => {
    const filePath = path.join(CSS_DIR, name);
    const src = readUtf8(filePath);
    rawBytes += Buffer.byteLength(src, 'utf8');
    return `/* === ${name} === */\n${src}`;
  });

  const combined = parts.join('\n');
  const result = await esbuild.transform(combined, {
    loader: 'css',
    minify: true,
    charset: 'utf8',
  });

  const outPath = path.join(DIST_DIR, 'app.min.css');
  fs.writeFileSync(outPath, result.code, 'utf8');
  const outBytes = Buffer.byteLength(result.code, 'utf8');
  console.log(`[CSS] app.min.css: ${fmtKB(rawBytes)} -> ${fmtKB(outBytes)} (-${(((rawBytes - outBytes) / rawBytes) * 100).toFixed(1)}%)`);
}

async function buildJs() {
  const coreParts = ['translations.js', 'api-config.js', 'auth.js'];
  let coreRawBytes = 0;
  const coreSource = coreParts
    .map((name) => {
      const src = readUtf8(path.join(JS_DIR, name));
      coreRawBytes += Buffer.byteLength(src, 'utf8');
      return src;
    })
    .join('\n;\n');

  const coreMin = await esbuild.transform(coreSource, {
    loader: 'js',
    minify: true,
    charset: 'utf8',
    target: ['es2020'],
  });
  fs.writeFileSync(path.join(DIST_DIR, 'core.min.js'), coreMin.code, 'utf8');
  const coreOutBytes = Buffer.byteLength(coreMin.code, 'utf8');
  console.log(`[JS]  core.min.js (${coreParts.join(' + ')}): ${fmtKB(coreRawBytes)} -> ${fmtKB(coreOutBytes)} (-${(((coreRawBytes - coreOutBytes) / coreRawBytes) * 100).toFixed(1)}%)`);

  const jsFiles = fs.readdirSync(JS_DIR).filter((f) => f.endsWith('.js')).sort();
  let totalRaw = 0;
  let totalMin = 0;
  for (const file of jsFiles) {
    const src = readUtf8(path.join(JS_DIR, file));
    const rawBytes = Buffer.byteLength(src, 'utf8');
    totalRaw += rawBytes;

    const min = await esbuild.transform(src, {
      loader: 'js',
      minify: true,
      charset: 'utf8',
      target: ['es2020'],
    });
    const outName = file.replace(/\.js$/, '.min.js');
    fs.writeFileSync(path.join(DIST_DIR, outName), min.code, 'utf8');
    const outBytes = Buffer.byteLength(min.code, 'utf8');
    totalMin += outBytes;
    console.log(`[JS]  ${outName}: ${fmtKB(rawBytes)} -> ${fmtKB(outBytes)}`);
  }
  console.log(`[JS]  Total individual scripts: ${fmtKB(totalRaw)} -> ${fmtKB(totalMin)} (-${(((totalRaw - totalMin) / totalRaw) * 100).toFixed(1)}%)`);
}

await buildCss();
await buildJs();
