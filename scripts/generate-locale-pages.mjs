// Generates static per-locale entry pages (/en/, /pl/, /ru/, /ko/) from index.html.
// Each page gets its own <html lang>, title, description, social tags and a self-referencing
// canonical, and every locale is listed in hreflang by path, so Google no longer sees the
// ?lang=xx query URLs as duplicates of the Ukrainian root page.
// Usage: node scripts/generate-locale-pages.mjs          (write pages)
//        node scripts/generate-locale-pages.mjs --check  (fail if pages are out of date)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const require = createRequire(import.meta.url);
const { DICT } = require(path.join(root, 'src', 'i18n.js'));

const BASE = 'https://sivochka.com/3d-club-studio/';
const PATH_LOCALES = ['en', 'pl', 'ru', 'ko'];
const OG_LOCALE = { uk: 'uk_UA', en: 'en_US', pl: 'pl_PL', ru: 'ru_RU', ko: 'ko_KR' };
const urlFor = (lang) => (lang === 'uk' ? BASE : `${BASE}${lang}/`);

const escAttr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const escText = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

function hreflangBlock() {
  const lines = [`  <link rel="alternate" hreflang="x-default" href="${urlFor('uk')}" />`];
  for (const lang of ['uk', ...PATH_LOCALES]) {
    lines.push(`  <link rel="alternate" hreflang="${lang}" href="${urlFor(lang)}" />`);
  }
  return lines.join('\n');
}

function replaceOnce(html, re, value, label) {
  if (!re.test(html)) throw new Error(`generate-locale-pages: ${label} not found in index.html`);
  return html.replace(re, value);
}

const HREFLANG_RE = /(?:  <link rel="alternate" hreflang="[^"]+" href="[^"]+" \/>\n)+/;

export function buildRoot(html) {
  return replaceOnce(html, HREFLANG_RE, hreflangBlock() + '\n', 'hreflang block');
}

export function buildLocale(html, lang) {
  const d = DICT[lang];
  const title = d['meta.title'];
  const desc = d['meta.description'];
  const url = urlFor(lang);
  let out = buildRoot(html);
  out = replaceOnce(out, /<html lang="[^"]*">/, `<html lang="${lang}">`, 'html lang');
  out = replaceOnce(out, /<title>[^<]*<\/title>/, `<title>${escText(title)}</title>`, 'title');
  out = replaceOnce(out, /(<meta name="description" content=")[^"]*(" \/>)/, `$1${escAttr(desc)}$2`, 'description');
  out = replaceOnce(out, /(<link rel="canonical" href=")[^"]*(" \/>)/, `$1${url}$2`, 'canonical');
  out = replaceOnce(out, /(<meta property="og:url" content=")[^"]*(" \/>)/, `$1${url}$2`, 'og:url');
  out = replaceOnce(out, /(<meta property="og:title" content=")[^"]*(" \/>)/, `$1${escAttr(title)}$2`, 'og:title');
  out = replaceOnce(out, /(<meta property="og:description" content=")[^"]*(" \/>)/, `$1${escAttr(desc)}$2`, 'og:description');
  out = replaceOnce(out, /(<meta property="og:locale" content=")[^"]*(" \/>)/, `$1${OG_LOCALE[lang]}$2`, 'og:locale');
  out = replaceOnce(out, /(<meta name="twitter:url" content=")[^"]*(" \/>)/, `$1${url}$2`, 'twitter:url');
  out = replaceOnce(out, /(<meta name="twitter:title" content=")[^"]*(" \/>)/, `$1${escAttr(title)}$2`, 'twitter:title');
  out = replaceOnce(out, /(<meta name="twitter:description" content=")[^"]*(" \/>)/, `$1${escAttr(desc)}$2`, 'twitter:description');
  // Assets are referenced relative to the root page; one folder deeper they need "../".
  out = out.replace(/(\s(?:href|src)=")(?!https?:|data:|#|\/|mailto:|\.\.\/)([^"]+")/g, '$1../$2');
  return out;
}

const check = process.argv.includes('--check');
const indexPath = path.join(root, 'index.html');
const rootHtml = fs.readFileSync(indexPath, 'utf8');
const outputs = new Map([[indexPath, buildRoot(rootHtml)]]);
for (const lang of PATH_LOCALES) {
  outputs.set(path.join(root, lang, 'index.html'), buildLocale(rootHtml, lang));
}

let stale = [];
for (const [file, content] of outputs) {
  const current = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
  if (current === content) continue;
  if (check) {
    stale.push(path.relative(root, file));
  } else {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
    console.log(`wrote ${path.relative(root, file)}`);
  }
}
if (check && stale.length) {
  console.error(`Locale pages are out of date: ${stale.join(', ')}\nRun: node scripts/generate-locale-pages.mjs`);
  process.exit(1);
}
if (check) console.log('Locale pages are up to date.');
