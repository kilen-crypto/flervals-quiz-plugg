#!/usr/bin/env node
/*
 * Kvalitetskontroll av en quiz-fil.
 *   node tools/validate-quiz.mjs quizzes/<id>.json [--longest]
 * Avslutar med kod 1 om det finns fel (varningar stoppar inte).
 * --longest listar frågorna där rätt svar är det längsta alternativet,
 *           sorterade efter hur mycket längre det är – de ska skrivas om först.
 * Varianter (`variants`) kontrolleras på samma sätt som själva frågan.
 */
import { readFileSync, existsSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

const args = process.argv.slice(2);
const listLongest = args.includes('--longest');
const file = args.find((a) => !a.startsWith('--'));
if (!file) {
  console.error('Användning: node tools/validate-quiz.mjs quizzes/<id>.json');
  process.exit(2);
}

const errors = [];
const warnings = [];
const err = (m) => errors.push(m);
const warn = (m) => warnings.push(m);

let quiz;
try {
  quiz = JSON.parse(readFileSync(file, 'utf8'));
} catch (e) {
  console.error(`✗ Kunde inte läsa/tolka ${file}: ${e.message}`);
  process.exit(1);
}

const isStr = (v) => typeof v === 'string' && v.trim().length > 0;
const norm = (s) => s.toLowerCase().replace(/\s+/g, ' ').trim();

// ---- Toppnivå ----
for (const k of ['id', 'title']) if (!isStr(quiz[k])) err(`Fältet "${k}" saknas eller är tomt.`);
if (isStr(quiz.id)) {
  if (!/^[a-z0-9-]+$/.test(quiz.id)) err(`id "${quiz.id}" får bara innehålla a–z, 0–9 och bindestreck.`);
  if (basename(file, '.json') !== quiz.id) err(`Filnamnet (${basename(file)}) måste vara <id>.json, dvs. ${quiz.id}.json.`);
}
if (quiz.examDate !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(quiz.examDate)) err('examDate ska ha formatet ÅÅÅÅ-MM-DD.');
if (quiz.examTime !== undefined && !/^\d{2}:\d{2}$/.test(quiz.examTime)) err('examTime ska ha formatet TT:MM.');
if (!Array.isArray(quiz.chapters) || quiz.chapters.length === 0) err('"chapters" måste vara en icke-tom lista.');
if (!Array.isArray(quiz.questions) || quiz.questions.length === 0) err('"questions" måste vara en icke-tom lista.');

const chapters = Array.isArray(quiz.chapters) ? quiz.chapters : [];
const questions = Array.isArray(quiz.questions) ? quiz.questions : [];

// ---- Avsnitt ----
const chapterIds = new Set();
chapters.forEach((c, i) => {
  if (!isStr(c.id) || !isStr(c.title)) err(`Avsnitt #${i + 1} saknar id eller title.`);
  else if (chapterIds.has(c.id)) err(`Avsnittets id "${c.id}" förekommer flera gånger.`);
  else chapterIds.add(c.id);
});

// ---- Frågor ----
const qIds = new Set();
const qTexts = new Map();
const perChapter = new Map([...chapterIds].map((id) => [id, 0]));
const positionCount = {};
let longestIsCorrect = 0;
let longestComparable = 0;
const longestList = [];
const BANNED = [/alla ovanstående/i, /inget av ovanstående/i, /alla alternativ/i, /båda ovan/i];
const VARIANT_FIELDS = new Set(['question', 'options', 'answer', 'explanation', 'shuffle']);
let withVariants = 0;
let withBackground = 0;

/* Kontrollerar en frågeformulering: frågan själv eller en av dess varianter. */
function checkItem(where, q, label) {
  if (!isStr(q.question)) err(`${where}: frågetext saknas.`);
  else {
    const t = norm(q.question);
    if (qTexts.has(t)) err(`${where}: samma frågetext som ${qTexts.get(t)}.`);
    else qTexts.set(t, label);
  }

  if (!Array.isArray(q.options) || q.options.length < 3 || q.options.length > 6) {
    err(`${where}: ska ha 3–6 svarsalternativ (rekommenderat 4).`);
    return;
  }
  if (q.options.length !== 4) warn(`${where}: har ${q.options.length} alternativ (standard är 4).`);
  if (q.options.some((o) => !isStr(o))) err(`${where}: tomt svarsalternativ.`);
  const normed = q.options.map((o) => norm(String(o)));
  if (new Set(normed).size !== normed.length) err(`${where}: två svarsalternativ är likadana.`);
  for (const o of q.options) for (const re of BANNED) if (re.test(o)) warn(`${where}: undvik alternativ som "${o}".`);

  if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= q.options.length) {
    err(`${where}: "answer" måste vara ett index mellan 0 och ${q.options.length - 1}.`);
    return;
  }
  if (q.shuffle !== undefined && typeof q.shuffle !== 'boolean') err(`${where}: "shuffle" måste vara true eller false.`);

  // Rätt svar ska inte systematiskt vara det längsta alternativet.
  const lens = q.options.map((o) => String(o).length);
  const max = Math.max(...lens);
  if (lens.filter((l) => l === max).length === 1) {
    longestComparable += 1;
    if (lens[q.answer] === max) {
      longestIsCorrect += 1;
      const runnerUp = Math.max(...lens.filter((_, k) => k !== q.answer));
      longestList.push({ id: label, margin: max - runnerUp, text: q.options[q.answer] });
    }
  }
  const others = lens.filter((_, k) => k !== q.answer);
  const avgOthers = others.reduce((a, b) => a + b, 0) / others.length;
  if (lens[q.answer] > 2 * avgOthers && lens[q.answer] - avgOthers > 25) {
    warn(`${where}: rätt svar är mycket längre än felalternativen – det avslöjar svaret.`);
  }
  if (q.shuffle === false) positionCount[q.answer] = (positionCount[q.answer] || 0) + 1;
}

questions.forEach((q, i) => {
  const where = `Fråga ${q && q.id ? q.id : `#${i + 1}`}`;
  if (!isStr(q.id)) err(`${where}: saknar id.`);
  else if (qIds.has(q.id)) err(`${where}: id förekommer flera gånger.`);
  else qIds.add(q.id);

  if (!chapterIds.has(q.chapter)) err(`${where}: avsnittet "${q.chapter}" finns inte i "chapters".`);
  else perChapter.set(q.chapter, perChapter.get(q.chapter) + 1);

  checkItem(where, q, q.id);
  if (!isStr(q.explanation)) warn(`${where}: saknar förklaring.`);
  if (!isStr(q.source)) warn(`${where}: saknar källa.`);
  if (q.background !== undefined && !isStr(q.background)) err(`${where}: "background" måste vara en text.`);
  if (isStr(q.background)) withBackground += 1;

  if (q.variants !== undefined) {
    if (!Array.isArray(q.variants)) err(`${where}: "variants" måste vara en lista.`);
    else {
      if (q.variants.length) withVariants += 1;
      q.variants.forEach((v, k) => {
        const vw = `${where}, variant ${k + 1}`;
        if (!v || typeof v !== 'object') { err(`${vw}: måste vara ett objekt.`); return; }
        for (const f of Object.keys(v)) if (!VARIANT_FIELDS.has(f)) err(`${vw}: okänt fält "${f}" (tillåtna: ${[...VARIANT_FIELDS].join(', ')}).`);
        if (v.explanation !== undefined && !isStr(v.explanation)) err(`${vw}: "explanation" måste vara en text.`);
        checkItem(vw, v, `${q.id}/v${k + 1}`);
      });
    }
  }

});

const longestShare = longestComparable ? longestIsCorrect / longestComparable : 0;
if (longestShare > 0.4) {
  warn(`Rätt svar är det längsta alternativet i ${Math.round(longestShare * 100)} % av frågorna (bör vara under 40 %).`);
}
for (const [id, n] of perChapter) if (n === 0) warn(`Avsnittet "${id}" har inga frågor.`);

// ---- Registret ----
const registryPath = join(dirname(file), 'index.json');
if (existsSync(registryPath) && isStr(quiz.id)) {
  try {
    const reg = JSON.parse(readFileSync(registryPath, 'utf8'));
    const entry = (reg.quizzes || []).find((r) => r.id === quiz.id);
    if (!entry) warn(`${quiz.id} finns inte i ${registryPath} – lägg till det för att det ska synas i listan.`);
    else if (entry.title !== quiz.title) warn(`Titeln i ${registryPath} skiljer sig från quizets titel.`);
  } catch (e) {
    err(`Kunde inte tolka ${registryPath}: ${e.message}`);
  }
}

// ---- Rapport ----
console.log(`\n${quiz.title || file}  (${questions.length} frågor, ${chapters.length} avsnitt)\n`);
const titleOf = new Map(chapters.map((c) => [c.id, c.title]));
for (const [id, n] of perChapter) console.log(`  ${String(n).padStart(4)}  ${titleOf.get(id)}`);
console.log(`\n  Med varianter: ${withVariants} av ${questions.length} · med bakgrund: ${withBackground} av ${questions.length}`);
console.log(`  Rätt svar längst: ${Math.round(longestShare * 100)} % (${longestIsCorrect}/${longestComparable}, varianter inräknade)`);
if (listLongest && longestList.length) {
  console.log('\n  Rätt svar längst (störst marginal först):');
  for (const r of longestList.sort((a, b) => b.margin - a.margin)) {
    console.log(`    +${String(r.margin).padStart(2)}  ${r.id}  ${r.text}`);
  }
}
if (Object.keys(positionCount).length) {
  console.log(`  Rätt position bland ej blandade frågor: ${JSON.stringify(positionCount)}`);
}

if (warnings.length) {
  console.log(`\n⚠ ${warnings.length} varning(ar):`);
  for (const w of warnings) console.log(`  - ${w}`);
}
if (errors.length) {
  console.log(`\n✗ ${errors.length} fel:`);
  for (const e of errors) console.log(`  - ${e}`);
  process.exit(1);
}
console.log('\n✓ Inga fel.\n');
