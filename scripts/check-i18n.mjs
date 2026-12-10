import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const require = createRequire(import.meta.url);

const i18n = require(path.join(root, 'src', 'i18n.js'));
const { SUPPORTED, DICT, PACK_LABELS, MISSION_TITLES, MISSION_BODIES } = i18n;

assert.deepEqual(SUPPORTED, ['uk', 'en', 'pl', 'ru', 'ko'], 'Supported locales must be uk, en, pl, ru, ko');

// 1. 100% key parity across uk, en, pl, ru, ko in DICT
const ukKeys = Object.keys(DICT.uk).sort();
assert.ok(ukKeys.length > 0, 'uk dictionary must not be empty');

for (const lang of SUPPORTED) {
  assert.ok(DICT[lang] && typeof DICT[lang] === 'object', `Missing DICT.${lang}`);
  const keys = Object.keys(DICT[lang]).sort();
  const missing = ukKeys.filter((k) => !Object.prototype.hasOwnProperty.call(DICT[lang], k));
  const extra = keys.filter((k) => !Object.prototype.hasOwnProperty.call(DICT.uk, k));
  assert.deepEqual(missing, [], `Missing keys in DICT.${lang}: ${missing.join(', ')}`);
  assert.deepEqual(extra, [], `Extra keys in DICT.${lang}: ${extra.join(', ')}`);
  for (const k of keys) {
    assert.equal(typeof DICT[lang][k], 'string', `DICT.${lang}["${k}"] must be a string`);
    assert.ok(DICT[lang][k].length > 0, `DICT.${lang}["${k}"] must not be empty`);
  }
}

// 1b. Key parity across en, pl, ru, ko in PACK_LABELS and MISSION_TITLES
const packEnKeys = Object.keys(PACK_LABELS.en).sort();
for (const lang of ['pl', 'ru', 'ko']) {
  const keys = Object.keys(PACK_LABELS[lang]).sort();
  assert.deepEqual(keys, packEnKeys, `PACK_LABELS.${lang} keys must match PACK_LABELS.en`);
}

const missionEnKeys = Object.keys(MISSION_TITLES.en).sort();
for (const lang of ['pl', 'ru', 'ko']) {
  const keys = Object.keys(MISSION_TITLES[lang]).sort();
  assert.deepEqual(keys, missionEnKeys, `MISSION_TITLES.${lang} keys must match MISSION_TITLES.en`);
}

// 1c. Key parity and completeness for MISSION_BODIES across en, pl, ru, ko
assert.ok(MISSION_BODIES && typeof MISSION_BODIES === 'object', 'Missing MISSION_BODIES');
const STEP_KEYS = ['riddle', 'design', 'mono', 'improve', 'result'];
for (const lang of ['en', 'pl', 'ru', 'ko']) {
  assert.ok(MISSION_BODIES[lang] && typeof MISSION_BODIES[lang] === 'object', `Missing MISSION_BODIES.${lang}`);
  const bodyKeys = Object.keys(MISSION_BODIES[lang]).sort();
  assert.deepEqual(bodyKeys, missionEnKeys, `MISSION_BODIES.${lang} keys must match MISSION_TITLES.en`);
  for (const k of bodyKeys) {
    const b = MISSION_BODIES[lang][k];
    assert.ok(b && typeof b === 'object', `MISSION_BODIES.${lang}["${k}"] must be an object`);
    for (const field of ['riddle', 'grade23', 'grade46']) {
      assert.equal(typeof b[field], 'string', `MISSION_BODIES.${lang}["${k}"].${field} must be a string`);
      assert.ok(b[field].length > 0, `MISSION_BODIES.${lang}["${k}"].${field} must not be empty`);
    }
    assert.ok(b.steps && typeof b.steps === 'object', `MISSION_BODIES.${lang}["${k}"].steps must be an object`);
    for (const sk of STEP_KEYS) {
      assert.equal(typeof b.steps[sk], 'string', `MISSION_BODIES.${lang}["${k}"].steps.${sk} must be a string`);
      assert.ok(b.steps[sk].length > 0, `MISSION_BODIES.${lang}["${k}"].steps.${sk} must not be empty`);
    }
    assert.ok(Array.isArray(b.checklist) && b.checklist.length === 3, `MISSION_BODIES.${lang}["${k}"].checklist must have 3 items`);
    for (let i = 0; i < 3; i++) {
      assert.equal(typeof b.checklist[i], 'string', `MISSION_BODIES.${lang}["${k}"].checklist[${i}] must be a string`);
      assert.ok(b.checklist[i].length > 0, `MISSION_BODIES.${lang}["${k}"].checklist[${i}] must not be empty`);
    }
  }
}

// 2. Every data-i18n, data-i18n-html, data-i18n-title, data-i18n-aria, data-i18n-placeholder in index.html exists in all 5 locales
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const attrPattern = /\bdata-i18n(?:-(?:html|title|aria|placeholder|alt))?="([^"]+)"/g;
const htmlKeys = new Set();
for (const match of html.matchAll(attrPattern)) {
  htmlKeys.add(match[1]);
}
assert.ok(htmlKeys.size > 0, 'index.html must contain data-i18n* attributes');

for (const key of htmlKeys) {
  for (const lang of SUPPORTED) {
    assert.ok(
      Object.prototype.hasOwnProperty.call(DICT[lang], key),
      `index.html i18n key "${key}" is missing in DICT.${lang}`
    );
  }
}

// 3. No Ukrainian Cyrillic leaks (є, ї, і, ґ) in ru, and no Cyrillic at all in en, pl, ko
const UK_LEAK_RE = /[єїіґЄЇІҐ]/;
const CYRILLIC_RE = /[А-Яа-яЁёІіЇїЄєҐґ]/;
for (const lang of ['en', 'pl', 'ru', 'ko']) {
  const leakRe = lang === 'ru' ? UK_LEAK_RE : CYRILLIC_RE;
  const leakLabel = lang === 'ru' ? 'Ukrainian character leak' : 'Cyrillic character leak';
  for (const [k, v] of Object.entries(DICT[lang])) {
    assert.ok(!leakRe.test(v), `${leakLabel} in DICT.${lang}["${k}"]: ${v}`);
  }
  for (const [k, v] of Object.entries(PACK_LABELS[lang])) {
    assert.ok(!leakRe.test(v), `${leakLabel} in PACK_LABELS.${lang}["${k}"]: ${v}`);
  }
  for (const [k, v] of Object.entries(MISSION_TITLES[lang])) {
    assert.ok(!leakRe.test(v), `${leakLabel} in MISSION_TITLES.${lang}["${k}"]: ${v}`);
  }
  for (const [k, b] of Object.entries(MISSION_BODIES[lang])) {
    for (const field of ['riddle', 'grade23', 'grade46']) {
      assert.ok(!leakRe.test(b[field]), `${leakLabel} in MISSION_BODIES.${lang}["${k}"].${field}: ${b[field]}`);
    }
    for (const sk of STEP_KEYS) {
      assert.ok(!leakRe.test(b.steps[sk]), `${leakLabel} in MISSION_BODIES.${lang}["${k}"].steps.${sk}: ${b.steps[sk]}`);
    }
    for (let i = 0; i < 3; i++) {
      assert.ok(!leakRe.test(b.checklist[i]), `${leakLabel} in MISSION_BODIES.${lang}["${k}"].checklist[${i}]: ${b.checklist[i]}`);
    }
  }
}

console.log(`PASS check-i18n: ${ukKeys.length} UI keys, ${htmlKeys.size} HTML attributes, ${packEnKeys.length} pack labels, ${missionEnKeys.length} mission titles & bodies verified across 5 locales (uk, en, pl, ru, ko).`);
