'use strict';
const app = document.querySelector('#app');

// Official exam element breakdown (14 elements, 70 questions). Each element
// maps 1:1 onto this deck's `chapter` field (the source material's own
// official chapter numbering, 1-14) - this is an exact match, not a topic
// guess: cards are drawn only from their matching chapter, no overlap.
const BLUEPRINT = [
  { name: 'Investment Services and Activities and Regulated Markets Laws (MiFID II) (2017) - Scope/Powers/Offences', chapter: 1, count: 4 },
  { name: 'Cypriot Investment Firms (CIFs)', chapter: 2, count: 8 },
  { name: 'Investment Services and Activities and Regulated Markets Laws - CIFs and Banks', chapter: 3, count: 8 },
  { name: 'Open-ended Undertakings for Collective Investment (UCI) Laws (2012-2019)', chapter: 4, count: 6 },
  { name: 'Alternative Investments', chapter: 5, count: 6 },
  { name: 'The Business of Credit Institutions Laws of 1997-2016', chapter: 6, count: 2 },
  { name: 'The Prevention and Suppression of Money Laundering and Terrorist Financing Laws', chapter: 7, count: 5 },
  { name: 'Markets in Financial Instruments Regulation (2014) (MiFIR)', chapter: 8, count: 4 },
  { name: 'Capital Adequacy Requirements', chapter: 9, count: 8 },
  { name: 'European Market Infrastructure Regulation (EMIR)', chapter: 10, count: 4 },
  { name: 'Recovery and Resolution Laws', chapter: 11, count: 5 },
  { name: 'Prospectus Regulation', chapter: 12, count: 2 },
  { name: 'Transparency Law', chapter: 13, count: 3 },
  { name: 'Insider Dealing and Market Manipulation Regulation (2016)', chapter: 14, count: 5 },
];
const TOTAL_QUESTIONS = BLUEPRINT.reduce((sum, b) => sum + b.count, 0);

let cards = [];
let questions = []; // [{ category, topic, card, selected }]
let current = 0;

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function button(text, className, action) {
  const node = el('button', text, className);
  node.type = 'button'; node.addEventListener('click', action); return node;
}
function screen(...nodes) {
  app.replaceChildren(...nodes);
  app.setAttribute('aria-busy', 'false');
  window.scrollTo(0, 0);
  const heading = app.querySelector('h1, h2');
  if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
}
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildTest() {
  const byChapter = new Map();
  cards.forEach(c => {
    if (!byChapter.has(c.chapter)) byChapter.set(c.chapter, []);
    byChapter.get(c.chapter).push(c);
  });
  const picked = [];
  const shortfalls = [];
  BLUEPRINT.forEach(item => {
    const pool = shuffle((byChapter.get(item.chapter) || []).slice());
    const slice = pool.slice(0, item.count);
    if (slice.length < item.count) shortfalls.push(`${item.name} (${slice.length}/${item.count})`);
    slice.forEach(card => picked.push({ category: item.name, chapter: item.chapter, card, selected: null }));
  });
  if (shortfalls.length) console.warn('Not enough cards for: ' + shortfalls.join(', '));
  return shuffle(picked);
}

function home() {
  const rows = el('div', undefined, 'blueprint');
  BLUEPRINT.forEach(item => {
    const row = el('div', undefined, 'blueprint-row');
    row.append(el('span', item.name, 'blueprint-name'), el('span', String(item.count), 'blueprint-count'));
    rows.append(row);
  });
  const totalRow = el('div', undefined, 'blueprint-row blueprint-total');
  totalRow.append(el('span', 'Total'), el('span', String(TOTAL_QUESTIONS)));
  rows.append(totalRow);
  screen(
    el('p', 'CySEC / CIF', 'eyebrow'),
    el('h1', 'Mock Exam'),
    el('p', `A randomized ${TOTAL_QUESTIONS}-question exam built from the official element breakdown below. Each run draws a fresh random set of questions per element from this deck's card bank - no overlap within a run. Answers are not revealed until you finish.`, 'intro muted'),
    rows,
    button(`Start mock exam (${TOTAL_QUESTIONS} questions) →`, 'primary', () => { questions = buildTest(); current = 0; question(); }),
    el('p', 'Progress is kept only in this browser tab for the current session.', 'note')
  );
}

function question() {
  const q = questions[current];
  const toolbar = el('div', undefined, 'toolbar');
  toolbar.append(button('← Exit', 'back', home), el('span', `Question ${current + 1} of ${questions.length}`, 'badge'));
  const progress = el('progress'); progress.max = questions.length; progress.value = current;
  progress.setAttribute('aria-label', 'Exam progress');
  const panel = el('section', undefined, 'card');
  panel.append(el('p', q.category, 'card-number'), el('h2', q.card.question));
  const options = el('div', undefined, 'options');
  q.card.options.forEach((text, index) => {
    const btn = button('', 'option' + (q.selected === index ? ' selected' : ''), () => {
      q.selected = index;
      [...options.children].forEach((b, i) => b.classList.toggle('selected', i === index));
      nextBtn.disabled = false;
    });
    btn.append(el('span', 'ABCD'[index], 'letter'), el('span', text));
    options.append(btn);
  });
  panel.append(options);
  const nav = el('div', undefined, 'exam-nav');
  const prevBtn = button('← Previous', 'secondary', () => { current--; question(); });
  prevBtn.disabled = current === 0;
  const isLast = current === questions.length - 1;
  const nextBtn = button(isLast ? 'Finish exam →' : 'Next →', 'primary', () => {
    if (isLast) return results();
    current++; question();
  });
  nextBtn.disabled = q.selected === null;
  nav.append(prevBtn, nextBtn);
  screen(toolbar, progress, panel, nav);
}

function results() {
  const correctCount = questions.filter(q => q.selected === q.card.correctIndex).length;
  const summary = el('section', undefined, 'exam-summary');
  summary.append(
    el('p', 'Mock exam complete', 'eyebrow'),
    el('h1', `${correctCount} / ${questions.length} correct`),
    el('p', `${Math.round((correctCount / questions.length) * 100)}%`, 'muted')
  );
  const actions = el('div', undefined, 'actions');
  actions.append(
    button('New mock exam (reset)', 'primary', () => { questions = buildTest(); current = 0; question(); }),
    button('Back to start', 'secondary', home)
  );
  const wrongOnes = questions.map((q, i) => ({ q, i })).filter(({ q }) => q.selected !== q.card.correctIndex);
  const list = el('div', undefined, 'results-list');
  wrongOnes.forEach(({ q, i }) => {
    const row = el('div', undefined, 'result-row wrong');
    row.append(el('span', '✗', 'result-icon'), el('span', `Q${i + 1} · ${q.category}`, 'result-category'));
    const body = el('div', undefined, 'result-body');
    body.append(
      el('p', q.card.question, 'result-question'),
      el('p', `Your answer: ${q.selected === null ? '(skipped)' : 'ABCD'[q.selected] + ' - ' + q.card.options[q.selected]}`, 'result-your-answer'),
      el('p', `Correct answer: ${'ABCD'[q.card.correctIndex]} - ${q.card.options[q.card.correctIndex]}`, 'result-correct-answer')
    );
    const wrap = el('div', undefined, 'result-item wrong');
    wrap.append(row, body);
    list.append(wrap);
  });
  const reviewHeading = el('h2', wrongOnes.length ? 'Incorrect answers' : 'All correct - nothing to review');
  screen(summary, actions, reviewHeading, list);
}

async function load() {
  try {
    const response = await fetch('./data/cards.json');
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = await response.json();
    if (!Array.isArray(data) || !data.length) throw new Error('Empty deck');
    cards = data;
    home();
  } catch (error) {
    screen(el('h1', 'Could not load the mock exam'), el('p', 'Check your connection and try again.', 'muted'), button('Try again', 'primary', load));
    console.error(error);
  }
}
load();
