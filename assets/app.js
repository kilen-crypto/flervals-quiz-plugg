/*
 * Pluggquiz – generell flervalsmotor.
 * Läser quizzes/index.json (register) och quizzes/<id>.json (innehåll).
 * Inget i den här filen är specifikt för ett visst ämne.
 */
(() => {
  'use strict';

  const app = document.getElementById('app');
  const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
  const COUNT_CHOICES = [10, 20, 40, 0]; // 0 = alla
  const MODES = {
    plugg: { label: 'Pluggläge', help: 'Du ser direkt om svaret är rätt, med förklaring.' },
    prov: { label: 'Provläge', help: 'Inget facit under tiden – resultat och genomgång på slutet.' },
  };

  // ---------- Hjälpfunktioner ----------

  function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v === null || v === undefined) continue;
        if (k.startsWith('aria-')) { node.setAttribute(k, String(v)); continue; }
        if (v === false) continue;
        if (k === 'class') node.className = v;
        else if (k === 'style') node.setAttribute('style', v);
        else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
        else node.setAttribute(k, v === true ? '' : String(v));
      }
    }
    for (const c of children.flat()) {
      if (c === null || c === undefined || c === false) continue;
      node.append(c instanceof Node ? c : document.createTextNode(String(c)));
    }
    return node;
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function pct(n, d) { return d ? Math.round((100 * n) / d) : 0; }

  function bar(percent) {
    return el('div', { class: 'bar', role: 'presentation' }, el('span', { style: `width:${percent}%` }));
  }

  function show(...nodes) {
    app.replaceChildren(...nodes.filter((n) => n instanceof Node));
    window.scrollTo(0, 0);
  }

  function showError(msg) {
    show(el('p', { class: 'error-box' }, msg));
  }

  // ---------- Lagring (localStorage, per quiz) ----------

  const store = {
    key: (id, k) => `pluggquiz:${id}:${k}`,
    get(id, k, fallback) {
      try {
        const raw = localStorage.getItem(this.key(id, k));
        return raw ? JSON.parse(raw) : fallback;
      } catch { return fallback; }
    },
    set(id, k, v) {
      try { localStorage.setItem(this.key(id, k), JSON.stringify(v)); } catch { /* privat läge e.d. */ }
    },
    remove(id, k) {
      try { localStorage.removeItem(this.key(id, k)); } catch { /* ignorera */ }
    },
  };

  // ---------- Tillstånd ----------

  let quiz = null;          // hela quiz-objektet
  let byId = new Map();     // fråge-id -> fråga
  let chapterById = new Map();
  let stats = {};           // fråge-id -> { seen, correct, last, lastVariant }
  let prefs = null;         // { chapters: [...], count, mode }
  let session = null;       // pågående omgång

  function loadState() {
    stats = store.get(quiz.id, 'stats', {});
    const allIds = quiz.chapters.map((c) => c.id);
    const saved = store.get(quiz.id, 'prefs', null) || {};
    const chapters = Array.isArray(saved.chapters) ? saved.chapters.filter((c) => chapterById.has(c)) : [];
    prefs = {
      chapters: chapters.length ? chapters : allIds,
      count: COUNT_CHOICES.includes(saved.count) ? saved.count : 20,
      mode: MODES[saved.mode] ? saved.mode : 'plugg',
    };
    session = store.get(quiz.id, 'session', null);
    if (session) {
      session.items = (session.items || []).filter((it) => byId.has(it.qid));
      if (!session.items.length || session.index >= session.items.length) session = null;
    }
  }

  const savePrefs = () => store.set(quiz.id, 'prefs', prefs);
  const saveStats = () => store.set(quiz.id, 'stats', stats);
  const saveSession = () => (session ? store.set(quiz.id, 'session', session) : store.remove(quiz.id, 'session'));

  function recordAnswer(q, isCorrect, variant = 0) {
    const s = stats[q.id] || { seen: 0, correct: 0, last: null };
    s.seen += 1;
    if (isCorrect) s.correct += 1;
    s.last = isCorrect;
    s.lastVariant = variant;
    stats[q.id] = s;
    saveStats();
  }

  /*
   * En fråga kan ha flera formuleringar av samma fakta (`variants`). Variant 0 är
   * själva frågan. Statistiken gäller frågans id, oavsett vilken formulering som visades,
   * så eleven lär sig faktan i stället för en viss formulering.
   */
  const variantCount = (q) => 1 + (Array.isArray(q.variants) ? q.variants.length : 0);

  function view(q, v = 0) {
    const alt = v > 0 && q.variants && q.variants[v - 1];
    if (!alt) return q;
    return {
      ...q,
      question: alt.question,
      options: alt.options,
      answer: alt.answer,
      explanation: alt.explanation || q.explanation,
      shuffle: alt.shuffle === undefined ? q.shuffle : alt.shuffle,
    };
  }

  /* Välj en annan formulering än förra gången, om det finns fler. */
  function pickVariant(q) {
    const n = variantCount(q);
    if (n === 1) return 0;
    const last = stats[q.id] ? stats[q.id].lastVariant : undefined;
    const choices = [...Array(n).keys()].filter((v) => v !== last);
    return choices[Math.floor(Math.random() * choices.length)];
  }

  function itemView(it) {
    const q = byId.get(it.qid);
    const v = it.v || 0;
    const shown = view(q, v);
    // Skydd om quizet ändrats sedan omgången sparades.
    return shown.options.length === it.order.length ? shown : view(q, 0);
  }

  function background(q) {
    return q.background && el('div', { class: 'background' },
      el('div', { class: 'bg-title' }, 'Bakgrund'),
      el('p', null, q.background));
  }

  const isMastered = (q) => stats[q.id] && stats[q.id].last === true;
  const isMistake = (q) => stats[q.id] && stats[q.id].last === false;

  function questionsIn(chapterIds) {
    const set = new Set(chapterIds);
    return quiz.questions.filter((q) => set.has(q.chapter));
  }

  // ---------- Start ----------

  async function init() {
    const params = new URLSearchParams(location.search);
    let id = params.get('quiz');
    let registry = [];
    try {
      const res = await fetch('quizzes/index.json', { cache: 'no-cache' });
      if (res.ok) registry = (await res.json()).quizzes || [];
    } catch { /* registret är valfritt om ?quiz= anges */ }

    if (!id) {
      if (registry.length === 1) {
        id = registry[0].id;
        history.replaceState(null, '', `?quiz=${encodeURIComponent(id)}`);
      } else {
        renderQuizList(registry);
        return;
      }
    }

    if (!/^[a-z0-9-]+$/.test(id)) { showError('Ogiltigt quiz-id.'); return; }

    try {
      const res = await fetch(`quizzes/${id}.json`, { cache: 'no-cache' });
      if (!res.ok) throw new Error(res.status);
      quiz = await res.json();
    } catch {
      showError('Kunde inte ladda quizet. Kontrollera länken och försök igen.');
      return;
    }

    byId = new Map(quiz.questions.map((q) => [q.id, q]));
    chapterById = new Map(quiz.chapters.map((c) => [c.id, c]));
    document.title = quiz.title;
    loadState();
    renderHome();
  }

  // ---------- Quizlista ----------

  function renderQuizList(registry) {
    document.title = 'Pluggquiz';
    show(
      el('header', { class: 'hero' }, el('div', { class: 'subject' }, 'Pluggquiz'), el('h1', null, 'Välj quiz')),
      registry.length
        ? el('div', { class: 'quiz-list' }, registry.map((r) =>
          el('a', { class: 'quiz-link', href: `?quiz=${encodeURIComponent(r.id)}` },
            el('div', { class: 't' }, r.title),
            el('div', { class: 's' }, [r.subject, r.examDate && `Prov ${formatDate(r.examDate)}`].filter(Boolean).join(' · ')))))
        : el('p', { class: 'muted' }, 'Inga quiz hittades.'),
    );
  }

  // ---------- Datum ----------

  function parseDate(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }

  function formatDate(s, month = 'long') {
    const d = parseDate(s);
    return d ? d.toLocaleDateString('sv-SE', { weekday: 'long', day: 'numeric', month }) : s;
  }

  function countdownText() {
    const exam = parseDate(quiz.examDate);
    if (!exam) return null;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const days = Math.round((exam - today) / 86400000);
    const when = formatDate(quiz.examDate, 'short') + (quiz.examTime ? ` kl. ${quiz.examTime}` : '');
    if (days < 0) return null;
    if (days === 0) return `Provet är idag – ${when}. Lycka till!`;
    if (days === 1) return `Provet är i morgon, ${when}`;
    return `${days} dagar kvar · prov ${when}`;
  }

  // ---------- Hemskärm ----------

  function renderHome() {
    const all = quiz.questions;
    const mastered = all.filter(isMastered).length;
    const selected = questionsIn(prefs.chapters);
    const mistakes = selected.filter(isMistake);
    const countdown = countdownText();

    const toggleChapter = (cid) => {
      const set = new Set(prefs.chapters);
      if (set.has(cid)) set.delete(cid); else set.add(cid);
      prefs.chapters = quiz.chapters.map((c) => c.id).filter((id) => set.has(id));
      savePrefs();
      renderHome();
      const btn = app.querySelector(`[data-chapter="${cid}"]`);
      if (btn) btn.focus({ preventScroll: true });
    };

    const chapterButtons = quiz.chapters.map((c) => {
      const qs = questionsIn([c.id]);
      const p = pct(qs.filter(isMastered).length, qs.length);
      const on = prefs.chapters.includes(c.id);
      return el('button', {
        class: 'chapter', type: 'button', 'aria-pressed': on, 'data-chapter': c.id,
        onclick: () => toggleChapter(c.id),
      },
      el('span', { class: 'check', 'aria-hidden': 'true' }, on ? '✓' : ''),
      el('span', { class: 'name' }, c.title),
      el('span', { class: 'meta' },
        el('span', { class: 'pct' }, `${p} %`),
        bar(p)));
    });

    const segmented = (choices, current, labelFn, onPick, ariaLabel) =>
      el('div', { class: 'segmented', role: 'group', 'aria-label': ariaLabel },
        choices.map((v) => el('button', {
          type: 'button', 'aria-pressed': v === current,
          onclick: () => { onPick(v); savePrefs(); renderHome(); },
        }, labelFn(v))));

    const resumeCard = session && el('div', { class: 'card resume' },
      el('div', { class: 'txt' },
        el('strong', null, 'Pågående omgång'),
        el('div', { class: 'small muted' }, `Fråga ${session.index + 1} av ${session.items.length} · ${MODES[session.mode].label}`)),
      el('button', { class: 'btn primary', type: 'button', onclick: renderQuestion }, 'Fortsätt'));

    const nSelected = selected.length;
    const nThisRound = prefs.count ? Math.min(prefs.count, nSelected) : nSelected;

    show(
      el('header', { class: 'hero' },
        quiz.subject && el('div', { class: 'subject' }, quiz.subject),
        el('h1', null, quiz.title),
        countdown && el('div', { class: 'countdown' }, '📅 ', countdown),
        el('div', { class: 'mastery-total' },
          el('div', { class: 'big' }, `${pct(mastered, all.length)} %`),
          el('div', { style: 'flex:1' },
            el('div', { class: 'small muted' }, `Du kan ${mastered} av ${all.length} frågor`),
            bar(pct(mastered, all.length))))),
      resumeCard,
      el('h2', null, 'Avsnitt'),
      el('div', { class: 'chapter-list' }, chapterButtons),
      el('div', { class: 'row-actions' },
        el('button', { class: 'link-btn', type: 'button', onclick: () => { prefs.chapters = quiz.chapters.map((c) => c.id); savePrefs(); renderHome(); } }, 'Välj alla'),
        el('button', { class: 'link-btn', type: 'button', onclick: () => { prefs.chapters = []; savePrefs(); renderHome(); } }, 'Rensa')),
      el('h2', null, 'Antal frågor'),
      segmented(COUNT_CHOICES, prefs.count, (v) => (v ? String(v) : 'Alla'), (v) => { prefs.count = v; }, 'Antal frågor'),
      el('h2', null, 'Läge'),
      segmented(Object.keys(MODES), prefs.mode, (m) => MODES[m].label, (m) => { prefs.mode = m; }, 'Läge'),
      el('p', { class: 'mode-help' }, MODES[prefs.mode].help),
      el('div', { class: 'footer-tools' },
        el('button', {
          class: 'link-btn danger-link small', type: 'button',
          onclick: () => {
            if (confirm('Nollställa all statistik för det här quizet?')) {
              stats = {}; saveStats(); session = null; saveSession(); renderHome();
            }
          },
        }, 'Nollställ statistik')),
      el('div', { class: 'action-bar' }, el('div', { class: 'inner' },
        el('button', {
          class: 'btn primary', type: 'button', disabled: nSelected === 0,
          onclick: () => startSession(pickQuestions(selected, prefs.count), prefs.mode),
        }, nSelected ? `Starta · ${nThisRound} frågor` : 'Välj minst ett avsnitt'),
        mistakes.length > 0 && el('button', {
          class: 'btn secondary', type: 'button',
          onclick: () => startSession(shuffle(mistakes).slice(0, prefs.count || mistakes.length), prefs.mode),
        }, `Öva på mina fel (${mistakes.length})`))),
    );
  }

  /* Smart urval: först frågor man svarat fel på, sedan osedda, sist de man kan. */
  function pickQuestions(pool, count) {
    const rank = (q) => (isMistake(q) ? 0 : stats[q.id] ? 2 : 1);
    const ordered = shuffle(pool).sort((a, b) => rank(a) - rank(b));
    return shuffle(count ? ordered.slice(0, count) : ordered);
  }

  // ---------- Omgång ----------

  function startSession(questions, mode) {
    if (!questions.length) return;
    session = {
      mode,
      index: 0,
      items: questions.map((q) => {
        const v = pickVariant(q);
        const shown = view(q, v);
        const idx = shown.options.map((_, i) => i);
        return { qid: q.id, v, order: shown.shuffle === false ? idx : shuffle(idx), picked: null, locked: false };
      }),
    };
    saveSession();
    renderQuestion();
  }

  function exitSession() {
    if (session && session.index > 0 && !confirm('Avsluta omgången? Svaren du redan gett finns kvar i statistiken.')) return;
    session = null;
    saveSession();
    renderHome();
  }

  function renderQuestion() {
    const item = session.items[session.index];
    const q = itemView(item);
    const total = session.items.length;
    const plugg = session.mode === 'plugg';
    const answered = item.locked;

    const choose = (origIdx) => {
      if (item.locked) return;
      item.picked = origIdx;
      if (plugg) {
        item.locked = true;
        recordAnswer(q, origIdx === q.answer, item.v || 0);
      }
      saveSession();
      renderQuestion();
      if (plugg) {
        const fb = app.querySelector('.feedback');
        if (fb) fb.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    };

    const options = item.order.map((origIdx, displayIdx) => {
      const classes = ['option'];
      let mark = '';
      if (plugg && answered) {
        if (origIdx === q.answer) { classes.push('correct'); mark = '✓'; }
        else if (origIdx === item.picked) { classes.push('wrong'); mark = '✗'; }
        else classes.push('dim');
      } else if (item.picked === origIdx) {
        classes.push('selected');
      }
      return el('button', {
        class: classes.join(' '), type: 'button', disabled: answered,
        'aria-pressed': !plugg ? item.picked === origIdx : null,
        onclick: () => choose(origIdx),
      },
      el('span', { class: 'letter', 'aria-hidden': 'true' }, LETTERS[displayIdx]),
      el('span', { class: 'label' }, q.options[origIdx]),
      mark && el('span', { class: 'mark', 'aria-hidden': 'true' }, mark));
    });

    let feedback = null;
    if (plugg && answered) {
      const ok = item.picked === q.answer;
      feedback = el('div', { class: `feedback ${ok ? 'good' : 'bad'}`, role: 'status' },
        el('div', { class: 'verdict' }, ok ? 'Rätt!' : `Fel – rätt svar: ${q.options[q.answer]}`),
        q.explanation && el('p', null, q.explanation),
        background(q),
        q.source && el('div', { class: 'source' }, `Källa: ${q.source}`));
    }

    const canGoOn = plugg ? answered : item.picked !== null;
    const isLast = session.index === total - 1;
    const chapter = chapterById.get(q.chapter);

    show(
      el('div', { class: 'topbar' },
        el('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Avsluta omgången', onclick: exitSession }, '✕'),
        el('div', { class: 'progress' },
          el('div', { class: 'count' }, `Fråga ${session.index + 1} av ${total}`),
          bar(pct(session.index + (answered ? 1 : 0), total)))),
      chapter && el('div', { class: 'chapter-tag' }, chapter.title),
      el('div', { class: 'question-text', id: 'qtext' }, q.question),
      el('div', { class: 'options', role: 'group', 'aria-labelledby': 'qtext' }, options),
      feedback,
      el('div', { class: 'action-bar' }, el('div', { class: 'inner' },
        el('button', { class: 'btn primary', type: 'button', disabled: !canGoOn, onclick: next },
          isLast ? 'Visa resultat' : 'Nästa fråga'))),
    );
  }

  function next() {
    const item = session.items[session.index];
    if (session.mode === 'prov') {
      if (item.picked === null) return;
      if (!item.locked) {
        item.locked = true;
        recordAnswer(byId.get(item.qid), item.picked === itemView(item).answer, item.v || 0);
      }
    } else if (!item.locked) {
      return;
    }
    if (session.index < session.items.length - 1) {
      session.index += 1;
      saveSession();
      renderQuestion();
    } else {
      const finished = session;
      session = null;
      saveSession();
      renderResults(finished);
    }
  }

  // ---------- Resultat ----------

  function renderResults(done) {
    const rows = done.items.map((it) => ({ q: itemView(it), picked: it.picked }));
    const right = rows.filter((r) => r.picked === r.q.answer);
    const wrong = rows.filter((r) => r.picked !== r.q.answer);
    const p = pct(right.length, rows.length);
    const msg = p >= 90 ? 'Toppen! Det här kan du.'
      : p >= 75 ? 'Riktigt bra! Titta igenom felen nedan.'
        : p >= 50 ? 'Bra jobbat – öva lite till på felen.'
          : 'Bra att du övar! Läs förklaringarna och kör igen.';

    const perChapter = quiz.chapters
      .map((c) => {
        const inCh = rows.filter((r) => r.q.chapter === c.id);
        return { c, n: inCh.length, ok: inCh.filter((r) => r.picked === r.q.answer).length };
      })
      .filter((x) => x.n > 0);

    show(
      el('div', { class: 'card score' },
        el('div', { class: 'pct' }, `${p} %`),
        el('div', { class: 'of' }, `${right.length} av ${rows.length} rätt`),
        el('div', { class: 'msg' }, msg)),
      perChapter.length > 1 && el('h2', null, 'Per avsnitt'),
      perChapter.length > 1 && el('div', { class: 'card breakdown' }, perChapter.map(({ c, n, ok }) =>
        el('div', { class: 'item' },
          el('span', { class: 'name' }, c.title),
          el('span', { class: 'num' }, `${ok}/${n}`),
          bar(pct(ok, n))))),
      wrong.length > 0 && el('h2', null, `Att repetera (${wrong.length})`),
      wrong.length > 0 && el('div', { class: 'review' }, wrong.map(({ q, picked }) =>
        el('div', { class: 'card' },
          el('p', { class: 'q' }, q.question),
          el('p', { class: 'yours' }, `Ditt svar: ${q.options[picked]}`),
          el('p', { class: 'right' }, `Rätt svar: ${q.options[q.answer]}`),
          q.explanation && el('p', { class: 'expl' }, q.explanation),
          background(q),
          q.source && el('div', { class: 'source' }, `Källa: ${q.source}`)))),
      el('div', { class: 'action-bar' }, el('div', { class: 'inner' },
        wrong.length > 0 && el('button', {
          class: 'btn primary', type: 'button',
          onclick: () => startSession(shuffle(wrong.map((r) => byId.get(r.q.id))), 'plugg'),
        }, `Öva på felen igen (${wrong.length})`),
        el('button', { class: wrong.length ? 'btn secondary' : 'btn primary', type: 'button', onclick: renderHome }, 'Till start'))),
    );
  }

  // ---------- Tangentbord (dator) ----------

  document.addEventListener('keydown', (e) => {
    if (!session || e.metaKey || e.ctrlKey || e.altKey) return;
    if (!app.querySelector('.options')) return;
    const key = e.key.toLowerCase();
    let idx = ['1', '2', '3', '4'].indexOf(key);
    if (idx < 0) idx = ['a', 'b', 'c', 'd'].indexOf(key);
    const buttons = app.querySelectorAll('.option');
    if (idx >= 0 && idx < buttons.length && !buttons[idx].disabled) {
      e.preventDefault();
      buttons[idx].click();
      return;
    }
    // Enter går vidare om fokus inte står på en knapp (då klickar Enter knappen själv).
    const focusOnButton = document.activeElement && document.activeElement.tagName === 'BUTTON';
    if (e.key === 'ArrowRight' || (e.key === 'Enter' && !focusOnButton)) {
      const nextBtn = app.querySelector('.action-bar .btn.primary');
      if (nextBtn && !nextBtn.disabled) {
        e.preventDefault();
        nextBtn.click();
      }
    }
  });

  init();
})();
