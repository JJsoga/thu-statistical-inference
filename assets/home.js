'use strict';

const $ = (id) => document.getElementById(id);

// 标准正态分布。积分原点到 |x|，用辛普森公式求每一侧的面积。
function cdf(x) {
  const n = 160,
    h = Math.abs(x) / n;
  let s = 0;
  for (let i = 0; i <= n; i++) {
    const w = i === 0 || i === n ? 1 : i % 2 === 1 ? 4 : 2;
    s += w * Math.exp(-0.5 * (i * h) ** 2);
  }
  return 0.5 + (Math.sign(x) * s * h) / (3 * Math.sqrt(2 * Math.PI));
}
const X = (z) => 220 + z * 52;
const Y = (z) => 129 - 101 * Math.exp((-z * z) / 2);
function line(left, right, close = false) {
  const n = Math.max(1, Math.ceil(52 * (right - left)));
  let result = '';
  for (let i = 0; i <= n; i++) {
    const z = left + ((right - left) * i) / n;
    result += (i ? ' L' : 'M') + X(z).toFixed(2) + ' ' + Y(z).toFixed(2);
  }
  if (close) result += ' L' + X(right) + ' 129 L' + X(left) + ' 129 Z';
  return result;
}
function drawAxes() {
  $('density').setAttribute('d', line(-4, 4));
  $('densityFill').setAttribute('d', line(-4, 4, true));
  for (let i = -3; i <= 3; i++) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    node.setAttribute('x', X(i));
    node.setAttribute('y', 147);
    node.setAttribute('text-anchor', 'middle');
    node.setAttribute('font-size', 12);
    node.setAttribute('fill', '#476871');
    node.textContent = String(i).replace('-', '−');
    $('ticks').appendChild(node);
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M' + X(i) + ' 133 V' + (i === 0 ? 27 : 13));
    path.setAttribute('stroke', '#d7e4e3');
    path.setAttribute('stroke-dasharray', '2 4');
    $('grid').appendChild(path);
  }
}
let direction = 'both';
function updatePlot() {
  const z = Number($('z').value),
    absZ = Math.abs(z),
    both = direction === 'both',
    right = direction === 'right';
  const p = both ? 2 * cdf(-absZ) : cdf(right ? -z : z);
  const shape = both
    ? line(-4, -absZ, true) + line(absZ, 4, true)
    : right
      ? line(z, 4, true)
      : line(-4, z, true);
  const x = X(z),
    y = Y(z);
  const fmt = z.toFixed(2).replace('-', '−');
  $('probability').setAttribute('d', shape);
  $('obs').setAttribute('d', 'M' + x + ' 129 V' + y);
  $('mirror').setAttribute('d', both ? 'M' + X(-z) + ' 129 V' + y : 'M0 0');
  $('dot').setAttribute('cx', x);
  $('dot').setAttribute('cy', y);
  $('obsText').textContent = 'z = ' + fmt;
  $('obsText').setAttribute('x', Math.max(41, Math.min(399, x + (absZ > 0.32 ? Math.sign(z) * 24 : 0))));
  $('obsText').setAttribute('y', Math.max(15, y - 12));
  $('zShow').textContent = fmt;
  $('pShow').textContent = 'p = ' + p.toFixed(4);
  $('verdict').textContent = p <= 0.05 ? '拒绝 H₀' : '不拒绝 H₀';
  $('verdict').classList.toggle('reject', p <= 0.05);
  $('curveDesc').textContent =
    (both ? '双侧' : right ? '右侧' : '左侧') +
    '检验，观测值为 ' +
    fmt +
    '，阴影面积约为 ' +
    p.toFixed(4) +
    '。';
}
drawAxes();
updatePlot();
$('z').addEventListener('input', updatePlot);
document.querySelectorAll('[data-tail]').forEach((button) => {
  button.addEventListener('click', () => {
    direction = button.dataset.tail;
    for (const x of document.querySelectorAll('[data-tail]'))
      x.setAttribute('aria-pressed', String(x === button));
    updatePlot();
  });
});

// 所有索引在浏览器内生成，检索词只用于匹配本地文本。
const normalize = (s) =>
  s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s·\-−–/]/g, '');
const index = [];
function addIndex(type, name, href, ...extra) {
  index.push({
    type,
    name,
    href,
    title: normalize(name),
    terms: normalize([name, ...extra.flat(2)].join(' ')),
  });
}
for (const [k, g] of Object.entries(ATLAS.guide)) {
  addIndex('速查表', g.t, 'read/' + k, k, g.q, g.l, g.s, g.steps, k === 'welch' ? 'Welch 韦尔许' : '');
}
for (const [i, section] of ATLAS.topics.entries()) {
  for (const k of [...section.intro, ...section.eg]) {
    const [question, answer] = NOTES[k];
    addIndex('概念问答', question.replaceAll('$', ''), 'learn/' + i + '/' + k, answer);
  }
}
for (const [id, q] of Object.entries(PRACTICE)) {
  const combined = id.startsWith('S');
  addIndex(
    combined ? '综合题' : '专项题',
    q.title,
    (combined ? 'sample/' : 'work/') + id,
    id,
    q.q,
    q.hint,
    q.a,
  );
}
for (const anchor of document.querySelectorAll('.tables a')) {
  const name = [...anchor.childNodes]
    .filter((node) => node.nodeType === Node.TEXT_NODE)
    .map((node) => node.textContent.trim())
    .join('');
  addIndex('方法对照', name, anchor.hash.slice(1));
}
const query = $('query');
let results = [],
  shown = 0;
function moreResults() {
  const list = $('links');
  list.querySelector('.more')?.remove();
  const end = Math.min(shown + 8, results.length);
  for (const item of results.slice(shown, end)) {
    const a = document.createElement('a'),
      label = document.createElement('span');
    a.href = 'study.html#' + item.href;
    label.textContent = item.type;
    a.append(label, document.createTextNode(item.name));
    list.appendChild(a);
  }
  shown = end;
  if (shown < results.length) {
    const button = document.createElement('button');
    button.className = 'more';
    button.type = 'button';
    button.textContent = '继续显示（还有 ' + (results.length - shown) + ' 条）';
    button.addEventListener('click', moreResults);
    list.appendChild(button);
  }
}
function search() {
  const input = query.value.trim(),
    words = input.split(/\s+/).map(normalize).filter(Boolean);
  $('matches').hidden = !words.length;
  $('links').replaceChildren();
  if (!words.length) return;
  const weight = (item) =>
    item.title === normalize(input)
      ? 3
      : words.every((x) => item.title.includes(x))
        ? 2
        : words.some((x) => item.title.includes(x))
          ? 1
          : 0;
  results = index
    .filter((item) => words.every((w) => item.terms.includes(w)))
    .sort((a, b) => weight(b) - weight(a));
  $('matchCount').textContent = results.length
    ? '找到 ' + results.length + ' 项'
    : '没有找到，试试更短的关键词。';
  shown = 0;
  moreResults();
}
function showSearch() {
  query.focus({ preventScroll: true });
  search();
  if (query.value.trim()) document.querySelector('.finder').scrollIntoView({ block: 'start' });
}
query.addEventListener('input', search);
query.addEventListener('keydown', (event) => {
  if (event.isComposing) return;
  if (event.key === 'Enter') showSearch();
  if (event.key === 'Escape') {
    query.value = '';
    search();
  }
});
$('clear').addEventListener('click', () => {
  query.value = '';
  showSearch();
});
$('searchButton').addEventListener('click', showSearch);
document.querySelectorAll('[data-search]').forEach((btn) => {
  btn.addEventListener('click', () => {
    query.value = btn.dataset.search;
    showSearch();
  });
});
