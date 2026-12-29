'use strict';

const $ = (id) => document.getElementById(id);
const PICS = ['', 'assets/sheet-front.webp', 'assets/sheet-back.webp'];
const entity = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeText = (value) => String(value).replace(/[&<>"']/g, (c) => entity[c]);
const formulaCache = new Map();

// 文本与公式分别排版。原始内容只能来自本地的五份数据文件。
function typeset(input) {
  let result = '',
    pos = 0;
  for (const match of input.matchAll(/\$\$([^$]+)\$\$|\$([^$]+)\$/g)) {
    result += escapeText(input.slice(pos, match.index));
    const latex = match[1] || match[2];
    const key = match[0];
    if (!formulaCache.has(key)) {
      try {
        formulaCache.set(
          key,
          katex.renderToString(latex, {
            displayMode: !!match[1],
            throwOnError: true,
            strict: 'ignore',
            trust: false,
          }),
        );
      } catch (error) {
        console.error('公式排版失败', latex, error.message);
        formulaCache.set(key, '<code class="math-error">' + escapeText(latex) + '</code>');
      }
    }
    result += formulaCache.get(key);
    pos = match.index + key.length;
  }
  return result + escapeText(input.slice(pos));
}
function renderData(data) {
  if (typeof data === 'string') return typeset(data);
  if (Array.isArray(data)) return data.map(renderData);
  if (!data || typeof data !== 'object') return data;
  return Object.fromEntries(Object.entries(data).map(([k, v]) => [k, renderData(v)]));
}
// 按需排版讲解，先呈现当前主题。
function lazySections(data) {
  const result = {};
  for (const [key, value] of Object.entries(data)) {
    Object.defineProperty(result, key, {
      enumerable: true,
      configurable: true,
      get() {
        const html = renderData(value);
        Object.defineProperty(result, key, { value: html, enumerable: true });
        return html;
      },
    });
  }
  return result;
}
// 先按原始文本分段，保留公式内部的 SVG 换行。
const questions = Object.fromEntries(
  Object.entries(PRACTICE).map(([k, v]) => [k, { ...v, a: v.a.split('\n') }]),
);
const L = renderData(LESSONS),
  Q = lazySections(questions),
  G = lazySections(ATLAS.guide),
  R = Object.fromEntries(Object.entries(ATLAS.guide).map(([k, v]) => [k, [v.group, 0, 0, escapeText(v.t)]])),
  chap = ATLAS.topics,
  CM = lazySections(COMPARISONS),
  M = lazySections(NOTES);
const qtitles = [
  '',
  ...Object.keys(PRACTICE)
    .filter((k) => k.startsWith('S'))
    .map((k) => Q[k].title),
];

const sets = {
  learn: L.map((l, i) => '' + i),
  work: Object.keys(Q).filter((k) => !k.startsWith('S')),
  sample: Object.keys(Q).filter((k) => k.startsWith('S')),
};
const nodeNames = [
  '',
  '置信区间与联合覆盖',
  '单总体检验与功效',
  '两组比较与计数检验',
  '似然比检验',
  '最强检验',
  '回归与方差分析',
  '非参数检验',
  '单因素方差分析',
];
const locNames = [
  '',
  '正面左栏',
  '正面中栏',
  '正面右栏',
  '背面左一',
  '背面左二',
  '背面左三',
  '背面最右',
  '背面页脚',
];
const colors = ['', '#17496c', '#006859', '#91451e', '#17496c', '#006859', '#91451e', '#5a407f', '#17496c'];
const pageX = [
  [0, 1],
  [16.5, 278.5],
  [287.4, 548.6],
  [557.4, 825.5],
  [16.5, 208.5],
  [217.4, 405.7],
  [414.3, 620.6],
  [629.4, 825.5],
  [16, 826],
];
const move = [
  ['norm', 'norm', 'mean', 'var'],
  ['norm', 'ciVar', 'extreme', 'extreme'],
  ['mean', 'tail', 'power', 'plan'],
  ['pair', 'welch', 'two', 'welch'],
  ['lr', 'normalLR', 'normalLR', 'normalLR'],
  ['np', 'gamma', 'ump', 'gamma'],
  ['reg', 'regt', 'regf', 'regf'],
  ['multi', 'multi', 'one', 'twofactor'],
  ['sign', 'rank', 'table', 'ks'],
];
const chapter = (i) => 'ABCDEFGHI'[i],
  fmt = (n) => String(n).padStart(2, '0'),
  dis = (n) => (n === 8 ? '页脚' : fmt(n));
const colsPath = (r) =>
  r
    .map((k) => R[k][0])
    .filter((v, i, a) => a.indexOf(v) == i)
    .map((n) => locNames[n] + (n == 8 ? '' : ' ' + fmt(n)))
    .join('　·　');
const key = 'thu-si.v1.progress';
let past = Object.create(null);
try {
  const saved = JSON.parse(localStorage.getItem(key) || '{}');
  for (const [name, v] of Object.entries(saved)) {
    if (name === 'lastRead' && Object.hasOwn(G, v)) past[name] = v;
    const [section, k] = name.split(':');
    if (
      (v === 'done' || v === 'miss') &&
      (section === 'read' ? Object.hasOwn(G, k) : Object.hasOwn(sets, section) && sets[section].includes(k))
    )
      past[name] = v;
  }
} catch {
  /* 未开放浏览器存储时，进度仅在本页生效。 */
}
const save = () => {
  try {
    localStorage.setItem(key, JSON.stringify(past));
  } catch (e) {}
};
let mode = 'learn',
  id = '0',
  region = 'norm',
  revealed = 0,
  quiz = null,
  pg = 1,
  marked,
  wide = false;
function btn(a, v, cls = '') {
  return '<button class="' + cls + '" ' + a + '>' + v + '</button>';
}
const getRefKey = (k) => R[k][0],
  accent = (k) => 'style="--ac:' + colors[R[k][0]] + '"',
  refButton = (k, print) => {
    let n = getRefKey(k),
      label = n == 8 ? '背面页脚' : (n < 4 ? '正面 ' : '背面 ') + fmt(n);
    return print
      ? '<span class="anchor" ' + accent(k) + '>' + label + '</span>'
      : btn('data-jump="' + k + '" ' + accent(k) + ' title="查看' + R[k][3] + '"', label + ' ↗', 'anchor');
  };
function stepHtml(z, k, print = false) {
  return (
    '<div class="step"><h2><i>' +
    (k + 1) +
    '</i><span>' +
    z[0] +
    '</span>' +
    refButton(move[print === false ? +id : print][k], print !== false) +
    '</h2><p>' +
    z[1] +
    '</p><div class="eq">' +
    z[2] +
    '</div></div>'
  );
}
const mark = (k) => past[mode + ':' + k] || '',
  setMark = (v) => {
    past[mode + ':' + id] = v;
    save();
    menu();
  };
const jump = (m, k) => toRoute(m, k);
function navLabel(m, k) {
  return m === 'learn'
    ? chapter(+k) + '　' + L[+k].topic
    : m === 'work'
      ? k + '　' + Q[k].title
      : '综合 ' + k[1] + '　' + qtitles[k[1]];
}
function menu() {
  let set = sets[mode],
    done = set.filter((k) => mark(k) === 'done').length,
    miss = set.filter((k) => mark(k) === 'miss');
  let html =
    '<div class="smallCap"><span>' +
    (mode === 'learn' ? '自测通过' : '已会起笔') +
    '</span><span>' +
    done +
    ' / ' +
    set.length +
    '</span></div><div class="line"><b style="width:' +
    (100 * done) / set.length +
    '%"></b></div>';
  html +=
    '<div class="mobileOnly"><select aria-label="跳到指定内容" id="choose">' +
    set
      .map(
        (k) =>
          '<option value="' +
          k +
          '" ' +
          (k === id ? 'selected' : '') +
          '>' +
          navLabel(mode, k) +
          (mark(k) === 'done' ? ' ✓' : mark(k) ? ' · 再练' : '') +
          '</option>',
      )
      .join('') +
    '</select>' +
    (miss.length
      ? btn('data-retry', '再练 ' + miss.length, 'inline')
      : btn('data-mode="learn" data-key="4"', '先补推导', 'inline')) +
    '</div>';
  if (mode !== 'work') {
    html +=
      '<div class="links">' +
      set
        .map((k, i) =>
          btn(
            'data-mode="' + mode + '" data-key="' + k + '"',
            '<small>' +
              (mode === 'learn' ? chapter(i) : fmt(i + 1)) +
              '</small>' +
              (mode === 'learn' ? L[i].topic : qtitles[i + 1]) +
              (mark(k)
                ? '<span class="tick ' + mark(k) + '">' + (mark(k) === 'done' ? '✓' : '↻') + '</span>'
                : ''),
            'link ' + (id === k ? 'here' : ''),
          ),
        )
        .join('') +
      '</div>';
  } else {
    for (let n = 7; n <= 12; n++) {
      let list = set.filter((k) => k.split('.')[0] == n);
      html +=
        '<div class="hgroup"><div class="ht"><strong>专项 ' +
        n +
        '</strong><span>' +
        list.filter((k) => mark(k) === 'done').length +
        '/' +
        list.length +
        '</span></div><div class="hset">' +
        list
          .map((k) =>
            btn(
              'data-mode="work" data-key="' +
                k +
                '" aria-label="练习 ' +
                k +
                ' ' +
                Q[k].title +
                '" title="' +
                Q[k].title +
                '"',
              k.split('.')[1],
              'hitem ' + mark(k) + (id === k ? ' here' : ''),
            ),
          )
          .join('') +
        '</div></div>';
    }
  }
  if (miss.length) html += btn('data-retry', '↻　再练薄弱项（' + miss.length + '）', 'revisit');
  html +=
    mode === 'learn'
      ? '<div class="tips"><strong>从哪里开始</strong>先看模型条件，再看统计量。点「逐块读表」或原表中的一行，可以对照公式和讲解。<br>' +
        btn('data-mode="learn" data-key="4"', '直接看似然比 →') +
        '</div>'
      : '<div class="tips"><strong>先独立写一行</strong>给自己 30 秒，在纸上写出模型条件、统计量或事件。卡住时只看起笔，再试着往下推。</div>';
  $('left').innerHTML = html;
  if ($('choose')) $('choose').onchange = (e) => jump(mode, e.target.value);
}
const pager = () => {
  let s = sets[mode],
    i = s.indexOf(id);
  return (
    '<div class="pager">' +
    (i
      ? btn(
          'data-mode="' + mode + '" data-key="' + s[i - 1] + '"',
          '← 上一' + (mode === 'learn' ? '节' : '题'),
          'sec',
        )
      : '<span></span>') +
    '<span class="muted">' +
    (i + 1) +
    ' / ' +
    s.length +
    '</span>' +
    (i + 1 < s.length
      ? btn(
          'data-mode="' + mode + '" data-key="' + s[i + 1] + '"',
          mode === 'learn' ? '下一节　' + L[i + 1].topic + ' →' : '下一题 →',
          'go',
        )
      : btn(
          'data-mode="' + (mode === 'learn' ? 'work' : 'learn') + '"',
          mode === 'learn' ? '做一道练习 →' : '回到主线 →',
          'go',
        )) +
    '</div>'
  );
};
function quizView() {
  let l = L[+id],
    v = l.test,
    hit = quiz === +v[4],
    answer = quiz !== null;
  $('test').innerHTML =
    '<div class="phase">换一个条件<span class="crumb">选一项，核对理由</span></div><h3>' +
    v[0] +
    '</h3><div class="answers">' +
    v
      .slice(1, 4)
      .map((s, k) =>
        btn('data-test="' + k + '"', s, 'ans ' + (answer && k == +v[4] ? 'good' : quiz === k ? 'bad' : '')),
      )
      .join('') +
    '</div>' +
    (answer
      ? '<div role="status" class="explain ' +
        (hit ? '' : 'warn') +
        '"><strong>' +
        (hit ? '判断正确。' : '正确选项是 ' + v[+v[4] + 1] + '。') +
        '</strong> ' +
        v[5] +
        '</div><div class="actions">' +
        btn('data-quiz-reset', '重新判断', 'sec') +
        btn(
          'data-mode="work" data-key="' + l.practice[0] + '"',
          '拿练习 ' + l.practice[0] + ' 试一次 →',
          'inline',
        ) +
        '</div>'
      : '');
}
function lesson() {
  let i = +id,
    sec = L[i];
  $('center').innerHTML =
    '<div class="book"><div class="phase">知识主线　/　' +
    chapter(i) +
    '　' +
    sec.topic +
    btn('data-testscroll', '换条件自测 ↓', 'crumb') +
    '</div><h1>' +
    sec.title +
    '</h1><p class="lead">' +
    sec.lead +
    '</p>' +
    sec.steps.map((s, k) => stepHtml(s, k)).join('') +
    '<details><summary>' +
    sec.extra[0] +
    '</summary><p>' +
    sec.extra[1] +
    '</p></details><details><summary>' +
    sec.bridge[2] +
    '</summary><p>' +
    sec.bridge[3] +
    '</p>' +
    btn('data-jump="' + sec.bridge[4] + '"', '对照原式与讲解 ↗', 'inline') +
    '</details></div><div class="test" id="test"></div>' +
    pager();
  quizView();
}
function task() {
  let a = Q[id],
    kind = mode === 'sample',
    u = kind ? '自编综合练习　/　' + id.slice(1) : '自编专项练习　/　' + id,
    h = a.title;
  $('center').innerHTML =
    '<div class="book"><div class="phase">' +
    u +
    '<span class="crumb">先独立作答</span></div><h1>' +
    h +
    '</h1><article><p>' +
    a.q +
    '</p></article><section class="assist" id="assist"></section></div>' +
    pager();
  assist();
}
function assist() {
  let a = Q[id],
    x = '';
  if (!revealed)
    x =
      '<h2>如果只能先写一行，你会写什么？</h2><p class="muted">先在纸上写。想不到时，只看第一步。</p><div class="actions">' +
      btn('data-reveal="1"', '看起笔和 A4 位置', 'go') +
      btn('data-reveal="2"', '完整解答', 'sec') +
      '</div>';
  else {
    x =
      '<div class="phase">先写这一步' +
      btn('data-reveal="0"', '收起再做', 'crumb') +
      '</div><div class="explain">' +
      a.hint +
      '</div><div class="self">' +
      colsPath(a.refs) +
      '</div><div class="actions">' +
      (revealed === 1 ? btn('data-reveal="2"', '展开解答', 'go') : '') +
      btn('data-mode="learn" data-key="' + a.lesson + '"', '回看原理 · ' + L[a.lesson].topic, 'sec') +
      '</div>';
    if (revealed === 2)
      x += '<article class="assist"><h2>核对过程</h2><p>' + a.a.join('</p><p>') + '</p></article>';
    x +=
      '<div class="assist"><h2>合上解答，还能独立写出理由吗？</h2><div class="actions">' +
      btn('data-status="done"', '能独立写出', 'go') +
      btn('data-status="miss"', '稍后再练', 'sec') +
      '<span id="feedback" class="muted" role="status"></span></div></div>';
  }
  $('assist').innerHTML = x;
}
const order = Object.keys(G),
  faces = ['', '正面', '背面'],
  zoomBox = $('zoom');
sets.read = order;
sets.compare = Object.keys(CM);
let choice = 0,
  refPick = 0;
const relatedTables = (k) =>
  sets.compare.flatMap((key) => {
    const list = CM[key].rows;
    let idx = list.findIndex((r) => r.refs.some(([z, n]) => z === k && n === curPart));
    if (idx < 0) idx = list.findIndex((r) => r.refs[0][0] === k);
    if (idx < 0) idx = list.findIndex((r) => r.refs.some(([a]) => a === k));
    return idx < 0 ? [] : [[key, idx]];
  });
function cmpButton(key, i, txt, cls = 'cmplink') {
  return btn('data-cmp="' + key + '" data-rowto="' + i + '"', txt, cls);
}
function addCompareEntry() {
  if (mode === 'read') {
    let rel = relatedTables(id);
    if (rel.length) {
      let links = rel.map(([k, j]) => cmpButton(k, j, CM[k].name + ' ↗')).join('');
      $('center')
        .querySelector('.lead')
        .insertAdjacentHTML('afterend', '<div class="cjump"><span>方法对照</span>' + links + '</div>');
    }
  } else if (mode === 'learn') {
    const main = ['base', 'cover', 'decision', 'means', 'lrt', 'best', 'regression', 'anova', 'nonparam'];
    let key = main[+id],
      m = CM[key];
    if (m)
      document
        .querySelector('.readtools')
        .insertAdjacentHTML('beforeend', cmpButton(key, 0, m.name + ' ↗', 'lit'));
  }
}
function compareMenu() {
  let keys = sets.compare;
  $('left').innerHTML =
    '<div class="smallCap"><span>按问题选方法</span><span>' +
    keys.length +
    ' 张表</span></div><div class="links">' +
    keys
      .map((k, i) =>
        cmpButton(k, 0, '<small>' + fmt(i + 1) + '</small>' + CM[k].name, 'link ' + (k === id ? 'here' : '')),
      )
      .join('') +
    '</div><div class="mobileOnly"><select id="pickTable" aria-label="选择对照表">' +
    keys
      .map(
        (k, i) =>
          '<option value="' +
          k +
          '" ' +
          (k === id ? 'selected' : '') +
          '>' +
          fmt(i + 1) +
          '　' +
          CM[k].name +
          '</option>',
      )
      .join('') +
    '</select></div><div class="tips"><strong>怎样读一行</strong>先看第一列的条件。遮住最后一列，试着解释中间的式子。选中一行可核对推导，右侧会切到对应的速查表原文。</div>';
  $('pickTable').onchange = (e) => toRoute('compare', e.target.value);
}
const selectedCase = () => CM[id].rows[choice];
function comparePage() {
  let t = CM[id],
    idx = sets.compare.indexOf(id);
  let go = history.state?.back
    ? btn('data-return', '← ' + escapeText(history.state.back.label), 'return')
    : btn(
        'data-mode="learn" data-key="' + (t.letter.charCodeAt(0) - 65) + '"',
        '主线 ' + t.letter + ' ↗',
        'return',
      );
  let top =
    '<div class="phase"><span>方法对照　/　' +
    fmt(idx + 1) +
    '　' +
    t.name +
    '</span>' +
    go +
    '</div><h1>' +
    t.title +
    '</h1><p class="lead">' +
    t.lead +
    '</p>';
  let grid =
    '<div class="cmpInfo"><span>选一行，查看下方推导</span><span id="rowCount"></span></div><div class="cmpBox" id="cmpBox"><table class="cmpTable"><colgroup><col style="width:34%"><col style="width:42%"><col style="width:24%"></colgroup><thead><tr>' +
    t.head.map((x) => '<th scope="col">' + x + '</th>').join('') +
    '</tr></thead><tbody>' +
    t.rows
      .map(
        (r, i) =>
          '<tr data-caserow="' +
          i +
          '"><th scope="row">' +
          btn(
            'data-which="' + i + '" aria-controls="explanation"',
            '<i>' + (i + 1) + '</i><span>' + r.cols[0] + '</span>',
            'rowpick',
          ) +
          '</th><td>' +
          r.cols[1] +
          '</td><td>' +
          r.cols[2] +
          '</td></tr>',
      )
      .join('') +
    '</tbody></table></div><p class="cmpNote">' +
    t.note +
    '</p>';
  $('center').innerHTML =
    '<div class="book readbook cmpbook">' +
    top +
    grid +
    '<section id="explanation" aria-label="本行解释"></section></div>';
  fillExplanation();
}
function paneRefs(row) {
  return (
    '<div class="cmpRefs">' +
    row.refs
      .map(([k, s], i) =>
        btn(
          'data-selectref="' + i + '" ' + tag(k),
          '<span>' +
            nick(k) +
            '</span> ' +
            (row.refs.filter((x) => x[0] === k).length > 1
              ? '第 ' + (s + 1) + ' 段 · ' + G[k].steps[s][1]
              : G[k].t),
          'ref ' + (refPick === i ? 'sel' : ''),
        ),
      )
      .join('') +
    '</div>'
  );
}
function displayCaseRef() {
  let row = selectedCase(),
    [r, idx] = row.refs[refPick];
  region = r;
  curPart = idx;
  let p = G[region].side;
  const sub =
    '<div class="chosenref">' +
    blockPic(r) +
    link(r, '读第 ' + (idx + 1) + ' 段 · ' + G[r].steps[idx][1] + ' →', 'teach', idx) +
    '</div>';
  $('a4').innerHTML =
    '<div class="widget rhs cmpRefsPanel"><div class="cmpSideHead"><span>本行对应的原表</span><small>' +
    (refPick + 1) +
    ' / ' +
    row.refs.length +
    '</small></div>' +
    paneRefs(row) +
    sub +
    '</div><div class="widget atlas">' +
    whole(p, r) +
    '<div class="flipline">' +
    btn('data-open="' + (3 - p) + '"', '查看' + faces[3 - p] + ' →', 'inline') +
    '<span class="muted">可点整面换块</span></div></div>';
  $('inlineRef').innerHTML = paneRefs(row) + sub;
  $('a4').scrollTop = 0;
}
function fillExplanation() {
  let row = selectedCase(),
    t = CM[id];
  $('rowCount').textContent = '第 ' + (choice + 1) + ' / ' + t.rows.length + ' 行';
  document.querySelectorAll('.cmpTable tbody tr').forEach((z, i) => {
    z.classList.toggle('selected', i === choice);
    z.querySelector('button').setAttribute('aria-pressed', i === choice);
  });
  let arrows =
    '<div class="rowarrows">' +
    btn('data-which="' + (choice - 1) + '" ' + (choice === 0 ? 'disabled' : ''), '上一行') +
    btn('data-grid', '回表格') +
    btn('data-which="' + (choice + 1) + '" ' + (choice === t.rows.length - 1 ? 'disabled' : ''), '下一行') +
    '</div>';
  let a =
    '<div class="cmpTop"><span>第 ' +
    (choice + 1) +
    ' 行　' +
    row.cols[0] +
    '</span>' +
    arrows +
    '</div><h2>' +
    row.q +
    '</h2>';
  a += '<div class="pocket" id="inlineRef"></div>';
  a += row.why
    .map(
      ([name, desc, formula], i) =>
        '<section class="exStep"><h3><i>' +
        (i + 1) +
        '</i>' +
        name +
        '</h3><p>' +
        desc +
        '</p>' +
        (formula ? '<div class="eq">' + formula + '</div>' : '') +
        '</section>',
    )
    .join('');
  a += '<div class="caseTip"><b>' + row.note[0] + '</b><p>' + row.note[1] + '</p></div>';
  a +=
    '<div class="groupbox relblock">' +
    startCard('从这行回到速查表', '原式与分段讲解') +
    row.refs
      .map(([k, n]) =>
        link(
          k,
          '<b>' + nick(k) + ' · ' + G[k].t + '</b><span>' + G[k].steps[n][1] + ' ↗</span>',
          'cmRel',
          n,
        ),
      )
      .join('') +
    '</div>';
  a +=
    '<div class="groupbox">' +
    startCard('概念与变式', '点标题展开') +
    noteCards(row.pics) +
    '</div><div class="cmpBottom">' +
    arrows +
    '</div>';
  $('explanation').innerHTML = a;
}
function selectCase(j, scroll = true) {
  if (!Number.isInteger(j) || !CM[id].rows[j]) return;
  choice = j;
  refPick = 0;
  history.replaceState({ ...history.state, loc: null }, '', '#compare/' + id + '/' + (j + 1));
  fillExplanation();
  displayCaseRef();
  if (scroll) {
    let y = $('explanation').getBoundingClientRect().top;
    if (y < document.querySelector('header').offsetHeight || y > innerHeight * 0.58)
      $('explanation').scrollIntoView({ block: 'start' });
  }
}
document.addEventListener('click', (ev) => {
  const tr = ev.target.closest('[data-caserow]'),
    b = ev.target.closest('button');
  if (mode === 'compare' && tr) {
    selectCase(+tr.dataset.caserow);
    return;
  }
  if (!b || b.disabled) return;
  let a = b.dataset;
  if (a.cmp) {
    if (mode === 'read') {
      const z = relatedTables(id).find((ar) => ar[0] === a.cmp);
      if (z) {
        toRoute('compare', z[0], z[1]);
        return;
      }
    }
    if (mode === 'compare' && a.cmp === id) {
      selectCase(+a.rowto, false);
      window.scrollTo(0, 0);
    } else toRoute('compare', a.cmp, +a.rowto);
    return;
  }
  if (mode !== 'compare') return;
  if (a.grid !== undefined) {
    $('cmpBox').scrollIntoView({ block: 'start' });
    return;
  }
  if (a.which !== undefined) {
    selectCase(+a.which);
    return;
  }
  if (a.selectref !== undefined) {
    refPick = +a.selectref;
    history.replaceState({ ...history.state, loc: null }, '');
    displayCaseRef();
  }
});
const gnum = (k) => G[k].group,
  nick = (k) => G[k].nick,
  tone = (k) => colors[gnum(k)] || '#164562',
  tag = (k) => 'style="--ac:' + tone(k) + '"';
const link = (k, txt, c = '', s = '') =>
  btn('data-read="' + k + '" ' + tag(k) + (s === '' ? '' : ' data-index="' + s + '"'), txt, c);
const label = (k) => nick(k) + ' · ' + G[k].t;
const readSide = (k) => G[k].side;
let curPart = -1,
  filterText = '',
  holdY = -1;
function noteCard(k) {
  const [question, answer] = M[k];
  return (
    '<details class="reading" data-note="' +
    k +
    '"><summary><span>' +
    (k.startsWith('p') ? '概念' : k) +
    '</span><b>' +
    question +
    '</b><i aria-hidden="true"></i></summary><div class="noteAnswer">' +
    answer +
    '</div></details>'
  );
}
function noteCards(keys) {
  return [...new Set(keys)].map(noteCard).join('');
}
const startCard = (cap, tip) => '<div class="sheading"><h2>' + cap + '</h2><span>' + tip + '</span></div>';
function moreLearning() {
  const l = chap[+id],
    eg = l.eg,
    rs = l.keys,
    body = $('center').querySelector('.book');
  body
    .querySelector('.lead')
    .insertAdjacentHTML(
      'afterend',
      '<div class="readtools">' +
        btn('data-book="theory"', '展开概念热身 · ' + l.intro.length + ' 题', 'solid') +
        btn('data-book="examples"', '概念问答 · ' + eg.length, 'lit') +
        btn('data-book="explainList"', '本节读表 · ' + rs.length + ' 块', 'lit') +
        '</div><div id="theory" hidden>' +
        noteCards(l.intro) +
        '</div>',
    );
  body.insertAdjacentHTML(
    'beforeend',
    '<section id="explainList" class="groupbox">' +
      startCard('速查表逐块解释', '点击查看原式、推导和条件') +
      '<div class="rowlist">' +
      rs
        .map((k) => link(k, '<span>' + nick(k) + '</span><b>' + G[k].t + '</b><em>›</em>', 'runit'))
        .join('') +
      '</div></section>',
  );
  $('center')
    .querySelector('.pager')
    .insertAdjacentHTML(
      'beforebegin',
      '<section class="book addition" id="examples">' +
        startCard('概念问答', eg.length + ' 条') +
        '<p class="muted">先试着口述结论和理由，点开问题核对。</p>' +
        noteCards(eg) +
        '</section>',
    );
}
const words = (v) =>
  v
    .normalize('NFKC')
    .replaceAll(/[\s·\-−–]/g, '')
    .toLowerCase();
const guideSearch = (k) => {
  const g = ATLAS.guide[k];
  return words(
    [
      g.t,
      g.s,
      g.q,
      g.l,
      k,
      g.nick,
      g.loc,
      nodeNames[g.group] || '',
      ...g.steps.flat(),
      ...g.eg.flatMap((i) => NOTES[i]),
      k === 'welch' ? '韦尔许 Welch' : '',
    ].join(' '),
  );
};
const corpus = Object.fromEntries(order.map((k) => [k, guideSearch(k)]));
function readMenu() {
  let n = order.filter((k) => past['read:' + k] === 'done').length;
  $('left').innerHTML =
    '<div class="searchhead"><div class="smallCap"><span>已读原表</span><span>' +
    n +
    ' / ' +
    order.length +
    '</span></div><div class="find"><svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><input type="search" id="lookup" aria-label="搜索速查表" placeholder="搜韦尔奇、功效…"></div><div class="sidekeys">' +
    btn('data-open="1"', '看正面', 'chip') +
    btn('data-open="2"', '看背面', 'chip') +
    '</div></div><div id="catalog"></div>';
  let f = $('lookup');
  f.value = filterText;
  f.oninput = () => {
    filterText = f.value;
    fillMenu(true);
  };
  f.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing) {
      let b = $('catalog').querySelector('button[data-read]');
      if (b) b.click();
    }
  };
  fillMenu();
}
function fillMenu(typing = false) {
  const found = order.filter((k) =>
    filterText
      .trim()
      .split(/\s+/g)
      .every((v) => corpus[k].includes(words(v))),
  );
  let out = filterText
    ? '<div class="filtered">找到 ' + found.length + ' 块 ' + btn('data-clear', '清空', 'inline') + '</div>'
    : '';
  const priority = (k) => {
    let t = words(filterText),
      g = G[k];
    if (!t) return 4;
    return words(g.t) === t
      ? 0
      : words(g.t).includes(t)
        ? 1
        : words(k) === t || words(g.s.split(' ').slice(0, 7).join(' ')).includes(t)
          ? 2
          : 3;
  };
  const sequence = filterText ? [...found].sort((a, b) => priority(a) - priority(b)) : found;
  let mobile =
    '<select aria-label="切换速查表段落" id="pickBlock">' +
    (found.includes(id) ? '' : '<option value="">选择表中段落</option>');
  [...new Set(sequence.map((k) => G[k].loc))].forEach((s) => {
    let keys = sequence.filter((k) => G[k].loc === s);
    if (!keys.length) return;
    out +=
      '<div class="catgroup"><div class="catname">' +
      s +
      '</div>' +
      keys
        .map((k) =>
          link(
            k,
            '<b>' + G[k].t + '</b>' + (past['read:' + k] === 'done' ? '<span>✓</span>' : ''),
            'gitem ' + (k === id ? 'here' : ''),
          ),
        )
        .join('') +
      '</div>';
    mobile +=
      '<optgroup label="' +
      s +
      '">' +
      keys
        .map(
          (k) =>
            '<option value="' +
            k +
            '" ' +
            (id === k ? 'selected' : '') +
            '>' +
            G[k].t +
            (past['read:' + k] === 'done' ? ' ✓' : '') +
            '</option>',
        )
        .join('') +
      '</optgroup>';
  });
  if (!found.length) out += '<p class="muted nores">没找到这个词。可换用“方差”或“配对”等短词。</p>';
  $('catalog').innerHTML = out + '<div class="mobileOnly">' + mobile + '</select></div>';
  $('pickBlock').onchange = (e) => {
    if (e.target.value) read(e.target.value);
  };
  if (typing) $('left').scrollTop = 0;
  else {
    let here = $('catalog').querySelector('.here');
    if (here && here.offsetHeight) {
      let m = $('left'),
        y = here.offsetTop,
        h = m.clientHeight,
        head = m.querySelector('.searchhead').offsetHeight;
      if (y - head < m.scrollTop || y + 44 > m.scrollTop + h) m.scrollTop = Math.max(0, y - head - 65);
    }
  }
}
function pxBox([x, y, w, h], parent = [0, 0, 841.89, 595.28]) {
  let [a, b, c, e] = parent;
  return (
    'left:' +
    (100 * (x - a)) / c +
    '%;top:' +
    (100 * (y - b)) / e +
    '%;width:' +
    (100 * w) / c +
    '%;height:' +
    (100 * h) / e +
    '%;'
  );
}
function painted(k, side) {
  if (!k || readSide(k) !== side) return '';
  return G[k].boxes.map((r) => '<i class="marker" style="' + pxBox(r) + '"></i>').join('');
}
const hotspot = (k, r, s = '') =>
  '<button class="hot" style="' +
  pxBox(r) +
  '" data-read="' +
  k +
  '" data-map="' +
  k +
  '" ' +
  (s !== '' ? 'data-index="' + s + '" ' : '') +
  'title="' +
  label(k) +
  '" aria-label="读表 ' +
  label(k) +
  '"></button>';
function mapLayer(side, focus = null, showHelp = true) {
  let targets = order.filter((k) => readSide(k) === side);
  let spots = showHelp ? targets.map((k) => G[k].boxes.map((r) => hotspot(k, r)).join('')).join('') : '';
  if (showHelp) {
    for (let n = 1; n <= 7; n++) {
      let f = targets.find((k) => G[k].group === n);
      if (f) {
        let [x, y, w] = G[f].boxes[0];
        spots += hotspot(f, [x, 37, w, y - 37]);
      }
    }
  }
  return (
    '<img draggable="false" alt="双面 A4 ' +
    faces[side] +
    '" src="' +
    PICS[side] +
    '">' +
    spots +
    painted(focus, side)
  );
}
function whole(side, focus, interact = true) {
  return (
    '<div class="maptools"><span>' +
    faces[side] +
    ' · ' +
    (interact ? '点任一区域读表' : '自行定位') +
    '</span>' +
    btn('data-open="' + side + '"', '放大整面 ↗', 'inline') +
    '</div><div class="mini">' +
    mapLayer(side, focus, interact) +
    '</div>'
  );
}
function partPiece(k, p, index, enable) {
  let [x, y, w, h] = p,
    g = G[k];
  let inner = enable
    ? g.zones
        .map((zl, i) =>
          zl
            .filter((t) => t[0] >= x - 0.01 && t[0] + t[2] <= x + w + 0.01)
            .map(
              (r) =>
                '<button aria-label="第 ' +
                (i + 1) +
                ' 段 ' +
                g.steps[i][1] +
                '" title="' +
                (i + 1) +
                ' · ' +
                g.steps[i][1] +
                '" class="zone ' +
                (curPart === i && (mode === 'read' || mode === 'compare') ? 'litZone' : '') +
                '" style="' +
                pxBox(r, p) +
                '" data-section="' +
                k +
                '" data-slice="' +
                i +
                '"></button>',
            )
            .join(''),
        )
        .join('')
    : '';
  return (
    '<div class="crop" style="aspect-ratio:' +
    w +
    '/' +
    h +
    ';max-width:' +
    Math.round(w * 3.98) +
    'px"><img draggable="false" alt="' +
    g.t +
    ' 原表' +
    (g.boxes.length > 1 ? '第 ' + (index + 1) + ' 行' : '') +
    '" src="' +
    PICS[g.side] +
    '" style="left:' +
    (-100 * x) / w +
    '%;top:' +
    (-100 * y) / h +
    '%;width:' +
    84189 / w +
    '%;height:' +
    59528 / h +
    '%">' +
    inner +
    '</div>'
  );
}
const cropArt = (k, active = true) =>
  '<div class="pieces">' + G[k].boxes.map((p, i) => partPiece(k, p, i, active)).join('') + '</div>';
function pnoteCards(k) {
  return (
    '<div class="nums">' +
    G[k].steps
      .map((a, i) =>
        btn(
          'data-section="' +
            k +
            '" data-slice="' +
            i +
            '" title="' +
            a[1] +
            '" aria-label="第 ' +
            (i + 1) +
            ' 段 ' +
            a[1] +
            '"',
          String(i + 1),
          'num ' + (i === curPart && (mode === 'read' || mode === 'compare') ? 'on' : ''),
        ),
      )
      .join('') +
    '</div>'
  );
}
function blockPic(k) {
  let g = G[k];
  return (
    '<div class="blockpic" ' +
    tag(k) +
    '><div class="gtitle"><span>' +
    g.loc +
    '</span>' +
    btn('data-crop="' + k + '"', '放大原文 ↗', 'inline') +
    '</div><h3>' +
    g.t +
    '</h3>' +
    cropArt(k) +
    '<div class="underpic">' +
    pnoteCards(k) +
    '<span>点原文定位讲解</span></div></div>'
  );
}
function cardGuide() {
  let g = G[id],
    i = order.indexOf(id),
    l = chap.findIndex((x) => x.intro.includes(g.intro)),
    done = mark(id) === 'done';
  let qs = Object.keys(PRACTICE).filter((a) => PRACTICE[a].refs.includes(id));
  let extra =
    '<section class="groupbox">' +
    startCard('相关概念与变式', '按需展开') +
    noteCards([g.intro, ...g.eg]) +
    '</section>';
  if (qs.length)
    extra +=
      '<section class="groupbox">' +
      startCard('自己试一次', '先写出第一行') +
      '<div class="hwbuttons">' +
      qs
        .map((k) =>
          btn(
            'data-mode="' + (k.startsWith('S') ? 'sample' : 'work') + '" data-key="' + k + '"',
            k.startsWith('S') ? '综合题 ' + k[1] : '练习 ' + k,
          ),
        )
        .join('') +
      '</div></section>';
  let op = history.state?.back
    ? btn('data-return', '← ' + escapeText(history.state.back.label), 'return')
    : btn('data-mode="learn" data-key="' + l + '"', '回到主线 ' + chapter(l) + ' ↗', 'return');
  const pretty =
    '<div class="phase"><span>' +
    g.loc +
    '　/　' +
    g.t +
    '</span>' +
    op +
    '</div><h1>' +
    g.q +
    '</h1><p class="lead">' +
    g.l +
    '</p>';
  let steps = g.steps
    .map(
      ([y, t, p, e, n], j) =>
        '<section id="line' +
        j +
        '" class="passage ' +
        (curPart === j ? 'inFocus' : '') +
        '"><h2><button data-section="' +
        id +
        '" data-slice="' +
        j +
        '"><i>' +
        (j + 1) +
        '</i>' +
        t +
        '</button>' +
        btn('data-trace="' + j + '"', '对照原文', 'trace') +
        '</h2><p>' +
        p +
        '</p>' +
        (e ? '<div class="eq" data-k="' + id + '">' + e + '</div>' : '') +
        (n ? '<p class="linehint">' + n + '</p>' : '') +
        '</section>',
    )
    .join('');
  $('center').innerHTML =
    '<div class="book readbook" ' +
    tag(id) +
    '>' +
    pretty +
    '<div class="pocket">' +
    blockPic(id) +
    '</div>' +
    steps +
    '<div class="readstatus">' +
    btn('data-mode="learn" data-key="' + l + '"', '主线 ' + chapter(l) + ' · ' + L[l].topic, 'inline') +
    btn('data-checked', done ? '✓ 已读本块' : '标记已读', done ? 'sec seen' : 'sec') +
    '</div>' +
    extra +
    '</div><div class="pager rpg">' +
    (i ? link(order[i - 1], '← ' + G[order[i - 1]].t, 'sec') : '<span></span>') +
    '<span class="muted">' +
    (i + 1) +
    ' / ' +
    order.length +
    '</span>' +
    (i < order.length - 1
      ? link(order[i + 1], G[order[i + 1]].t + ' →', 'go')
      : btn('data-mode="learn"', '回到主线', 'go')) +
    '</div>';
}
function panel() {
  if (mode === 'compare') {
    displayCaseRef();
    return;
  }
  if (mode === 'read') {
    let p = G[id].side;
    $('a4').innerHTML =
      '<div class="widget rhs">' +
      blockPic(id) +
      '</div><div class="widget atlas">' +
      whole(p, id) +
      '<div class="flipline">' +
      btn('data-open="' + (3 - p) + '"', '查看' + faces[3 - p] + ' →', 'inline') +
      '<span id="positionTip" class="muted">可点整面换块</span></div></div>';
    return;
  }
  const hide = mode !== 'learn' && !revealed,
    keys = mode === 'learn' ? chap[+id].keys : Q[id].refs;
  if (!keys.includes(region)) region = keys[0];
  let g = G[region],
    p = g.side;
  let box =
    '<div class="widget rhs"><h3>对照双面 A4<small>' +
    (hide ? '先试着定位' : '点段落看解释') +
    '</small></h3>';
  if (hide)
    box +=
      '<p class="muted">先自行翻面定位，展开起笔后再看对应段落。</p><div class="actions">' +
      btn('data-open="1"', '查看正面', 'sec') +
      btn('data-open="2"', '查看背面', 'sec') +
      '</div>';
  else {
    box +=
      '<div class="miniIntro"><div class="blockpic" ' +
      tag(region) +
      '><div class="gtitle"><span>' +
      g.loc +
      '</span>' +
      btn('data-crop="' + region + '"', '放大原文 ↗', 'inline') +
      '</div><h3>' +
      g.t +
      '</h3>' +
      cropArt(region) +
      '</div><div class="miniLead">' +
      g.l +
      '</div>' +
      link(region, '逐段解释　' + g.steps.length + ' 段 →', 'teach') +
      '</div><div id="refstrip">' +
      keys.map((k) => link(k, nick(k) + ' ' + G[k].t, 'ref ' + (region === k ? 'sel' : ''))).join('') +
      '</div>';
  }
  box += '</div>';
  if (!hide)
    box +=
      '<div class="widget atlas">' +
      whole(p, region) +
      '<div class="flipline">' +
      btn('data-open="' + (3 - p) + '"', '查看' + faces[3 - p] + ' →', 'inline') +
      btn('data-mode="read" data-key="' + region + '"', '逐块读表 →', 'inline') +
      '</div></div>';
  if (mode === 'learn') {
    let i = +id;
    box +=
      '<div class="widget"><h3>' +
      L[i].bridge[0] +
      '</h3><p class="muted">' +
      L[i].bridge[1] +
      '</p></div><div class="widget"><h3>换一道题试试</h3><div class="hwbuttons">' +
      L[i].practice.map((h) => btn('data-mode="work" data-key="' + h + '"', '练习 ' + h)).join('') +
      '</div></div>';
  }
  $('a4').innerHTML = box;
}
function zoom(s, k, large) {
  pg = +s;
  marked = k;
  wide = large;
  showZoom();
}
function showZoom() {
  let m = marked && G[marked].side === pg ? marked : null;
  let cover = mode !== 'learn' && mode !== 'read' && mode !== 'compare' && !revealed;
  $('zoomTitle').textContent =
    faces[pg] + (m && wide ? ' · ' + G[m].t : cover ? ' · 双面 A4' : ' · 点任一块看解释');
  $('viewer').style.setProperty('--ac', m ? tone(m) : '#076b61');
  if (m && wide) {
    $('viewer').innerHTML =
      '<div class="zoomcrop" style="width:min(100%,' +
      Math.max(...G[m].boxes.map((r) => r[2])) * 3.8 +
      'px)">' +
      cropArt(m, true) +
      pnoteCards(m) +
      link(m, '打开这块讲解 →', 'inline') +
      '</div>';
  } else
    $('viewer').innerHTML =
      '<div class="zoomimg" style="width:' +
      (wide ? Math.max(2080, innerWidth * 1.65) + 'px' : '100%') +
      '">' +
      mapLayer(pg, m, !cover) +
      '</div>';
  $('toggleZoom').textContent = wide ? '整面' : m ? '放大此块' : '放大';
  $('bigger').hidden = wide || !m;
  if (!zoomBox.open) zoomBox.showModal();
  requestAnimationFrame(() => {
    let el = $('viewer'),
      t = el.querySelector('.marker');
    if (t) {
      el.scrollLeft = t.offsetLeft - (el.clientWidth - t.offsetWidth) / 2;
      el.scrollTop = t.offsetTop - Math.max(12, (el.clientHeight - t.offsetHeight) / 2);
    } else el.scrollTo(0, 0);
  });
}
$('switchPage').onclick = () => {
  pg = 3 - pg;
  wide = false;
  showZoom();
};
$('closeZoom').onclick = () => zoomBox.close();
$('toggleZoom').onclick = () => {
  wide = !wide;
  showZoom();
};
$('bigger').onclick = () => {
  marked = null;
  wide = true;
  showZoom();
};
zoomBox.onclick = (e) => {
  if (e.target === zoomBox) zoomBox.close();
};
$('print').onclick = () => window.print();
history.scrollRestoration = 'manual';
const read = (k, s = '') => toRoute('read', k, s);
function capture() {
  return {
    at: mode + '/' + id,
    choice,
    refPick,
    y: window.scrollY,
    a4: $('a4').scrollTop,
    side: $('left').scrollTop,
    quiz,
    revealed,
    filter: filterText,
    part: curPart,
    theory: $('theory') ? !$('theory').hidden : false,
    expanded: [...$('center').querySelectorAll('details')].map((x) => x.open),
  };
}
function toRoute(m, k, s = '') {
  if (!Object.hasOwn(sets, m) || !sets[m].includes(k)) return;
  if (zoomBox.open) zoomBox.close();
  if (m === mode && k === id && m === 'read') {
    if (s !== '') pointAt(+s, true);
    else {
      window.scrollTo(0, 0);
      $('a4').scrollTop = 0;
    }
    return;
  }
  let state = history.state || {},
    key = m + '/' + k + ((m === 'read' || m === 'compare') && s !== '' ? '/' + (+s + 1) : '');
  let prev = capture();
  history.replaceState({ ...state, loc: prev }, '');
  let back = null;
  if ((m === 'read' || m === 'compare') && m !== mode)
    back = {
      n: 1,
      label:
        mode === 'compare'
          ? '方法对照'
          : mode === 'read'
            ? '逐块读表'
            : mode === 'learn'
              ? '主线 ' + chapter(+id)
              : mode === 'sample'
                ? '综合题 ' + id[1]
                : '练习 ' + id,
    };
  if (m === 'compare' && mode === 'compare' && state.back)
    back = { n: state.back.n + 1, label: state.back.label };
  if (m === 'read' && mode === 'read' && state.back) back = { n: state.back.n + 1, label: state.back.label };
  if (
    m === 'read' &&
    filterText &&
    !filterText
      .trim()
      .split(/\s+/g)
      .every((v) => corpus[k].includes(words(v)))
  )
    filterText = '';
  history.pushState({ back }, '', '#' + key);
  loadTopic();
}
function pointAt(s, go = false) {
  if (mode !== 'read' || !G[id].steps[s]) return;
  curPart = s;
  document.querySelectorAll('.passage').forEach((t, i) => t.classList.toggle('inFocus', i === s));
  document.querySelectorAll('[data-slice]').forEach((el) => {
    if (el.classList.contains('zone')) el.classList.toggle('litZone', +el.dataset.slice === s);
    if (el.classList.contains('num')) el.classList.toggle('on', +el.dataset.slice === s);
  });
  if (go) {
    history.replaceState({ ...history.state, loc: null }, '', '#read/' + id + '/' + (s + 1));
    let y = $('line' + s).getBoundingClientRect().top + scrollY;
    window.scrollTo(0, Math.max(0, y - document.querySelector('header').offsetHeight - 24));
    $('a4').scrollTop = 0;
    holdY = scrollY;
  }
}
let frame = 0;
function follow() {
  if (mode !== 'read' || frame || zoomBox.open) return;
  frame = requestAnimationFrame(() => {
    frame = 0;
    if (mode !== 'read' || Math.abs(scrollY - holdY) <= 1) return;
    holdY = -10;
    let all = [...document.querySelectorAll('.passage')],
      ref = document.querySelector('header').offsetHeight + 60;
    let a = all.findIndex((el) => el.getBoundingClientRect().bottom > ref);
    if (a >= 0 && a !== curPart && all[0].getBoundingClientRect().top <= ref + 10) pointAt(a);
  });
}
window.addEventListener('scroll', follow, { passive: true });
function loadTopic(restore = false) {
  let parts = location.hash.slice(1).split('/');
  mode = Object.hasOwn(sets, parts[0]) ? parts[0] : 'learn';
  id = sets[mode].includes(parts[1]) ? parts[1] : sets[mode][0];
  let old = restore === true && history.state?.loc?.at === mode + '/' + id ? history.state.loc : null;
  holdY = -10;
  document.body.dataset.mode = mode;
  if (zoomBox.open) zoomBox.close();
  revealed = old?.revealed || 0;
  quiz = old?.quiz ?? null;
  region = mode === 'read' ? id : mode === 'compare' ? 'lr' : (mode === 'learn' ? L[+id] : Q[id]).refs[0];
  if (mode === 'compare') {
    let row = old?.choice ?? Number(parts[2]) - 1;
    choice = Number.isInteger(row) && row >= 0 && row < CM[id].rows.length ? row : 0;
    refPick = selectedCase().refs[old?.refPick] ? old.refPick : 0;
  }
  curPart =
    mode === 'read'
      ? Math.min(
          G[id].steps.length - 1,
          Math.max(0, old?.part ?? (Number.isInteger(+parts[2]) ? +parts[2] - 1 : 0)),
        )
      : -1;
  if (old) filterText = old.filter || '';
  document.querySelectorAll('nav button').forEach((el) => {
    el.classList.toggle('active', el.dataset.mode === mode);
    el.setAttribute('aria-pressed', el.dataset.mode === mode);
  });
  document.title =
    (mode === 'learn'
      ? LESSONS[+id].topic
      : mode === 'compare'
        ? COMPARISONS[id].name
        : mode === 'read'
          ? ATLAS.guide[id].t
          : PRACTICE[id].title) + ' · 清华大学统计推断复习';
  if (mode === 'compare') {
    compareMenu();
    comparePage();
  } else if (mode === 'read') {
    past.lastRead = id;
    save();
    readMenu();
    cardGuide();
  } else {
    menu();
    if (mode === 'learn') {
      lesson();
      moreLearning();
    } else task();
  }
  addCompareEntry();
  panel();
  if (old) {
    if ($('theory')) {
      $('theory').hidden = !old.theory;
      setTheory();
    }
    $('center')
      .querySelectorAll('details')
      .forEach((z, i) => {
        if (old.expanded?.[i]) {
          z.open = true;
        }
      });
  }
  $('a4').scrollTop = old?.a4 || 0;
  if (old) $('left').scrollTop = old.side || 0;
  window.scrollTo(0, old?.y || 0);
  if (!old && mode === 'read' && parts[2]) pointAt(curPart, true);
  else if (mode === 'read' && old) holdY = scrollY;
  if (!old && mode === 'learn' && parts[2]) {
    const note = [...$('center').querySelectorAll('[data-note]')].find((el) => el.dataset.note === parts[2]);
    if (note) {
      if (note.closest('#theory')) {
        $('theory').hidden = false;
        setTheory();
      }
      note.open = true;
      note.scrollIntoView({ block: 'start' });
    }
  }
}
let lastHref = '';
window.addEventListener('popstate', () => {
  lastHref = location.href;
  loadTopic(true);
});
window.addEventListener('hashchange', () => {
  if (location.href !== lastHref) loadTopic(true);
  lastHref = '';
});
function setTheory() {
  let b = document.querySelector('[data-book="theory"]');
  if (b)
    b.textContent = $('theory').hidden ? '展开概念热身 · ' + chap[+id].intro.length + ' 题' : '收起概念热身';
}
document.addEventListener('click', (e) => {
  let el = e.target.closest('button');
  if (!el) return;
  let d = el.dataset;
  if (d.mode) {
    jump(
      d.mode,
      d.key ||
        (d.mode === 'read'
          ? mode === 'learn' || mode === 'compare' || revealed
            ? region
            : order.includes(past.lastRead)
              ? past.lastRead
              : 'tails'
          : sets[d.mode][0]),
    );
    return;
  }
  if (d.read) {
    let pick = d.index ?? '';
    if (
      d.map &&
      e.detail > 0 &&
      G[d.map].group >= 1 &&
      G[d.map].group <= 7 &&
      el.parentNode.classList.contains('zoomimg')
    ) {
      let r = el.parentNode.getBoundingClientRect(),
        y = ((e.clientY - r.top) * 595.28) / r.height;
      let i = G[d.map].steps.findLastIndex((z) => y >= z[0]);
      if (i > 0) pick = i;
    }
    read(d.read, pick);
    return;
  }
  if (d.return !== undefined) {
    const back = history.state?.back;
    if (back) history.go(-back.n);
    else jump('learn', '0');
    return;
  }
  if (d.clear !== undefined) {
    filterText = '';
    $('lookup').value = '';
    fillMenu();
    $('lookup').focus();
    return;
  }
  if (d.checked !== undefined) {
    let ok = mark(id) !== 'done';
    past['read:' + id] = ok ? 'done' : '';
    save();
    fillMenu();
    document.querySelector('.searchhead .smallCap span:last-child').textContent =
      order.filter((k) => mark(k) === 'done').length + ' / ' + order.length;
    el.textContent = ok ? '✓ 已读本块' : '标记已读';
    el.classList.toggle('seen', ok);
    return;
  }
  if (d.section) {
    if (zoomBox.open) zoomBox.close();
    read(d.section, d.slice);
    return;
  }
  if (d.trace !== undefined) {
    pointAt(+d.trace);
    zoom(G[id].side, id, true);
    return;
  }
  if (d.book) {
    let box = $(d.book);
    if (d.book === 'theory') {
      box.hidden = !box.hidden;
      setTheory();
      if (!box.hidden) {
        let first = box.querySelector('details');
        first.open = true;
      }
    } else box.scrollIntoView({ block: 'start' });
    return;
  }
  if (d.reveal !== undefined) {
    revealed = +d.reveal;
    assist();
    panel();
    $('a4').scrollTop = 0;
    if (revealed === 0) $('center').scrollIntoView({ block: 'start' });
    else if ($('assist').getBoundingClientRect().top > innerHeight * 0.48)
      $('assist').scrollIntoView({ block: 'start' });
    return;
  }
  if (d.test !== undefined) {
    quiz = +d.test;
    setMark(quiz === +L[+id].test[4] ? 'done' : 'miss');
    quizView();
    $('test').scrollIntoView({ block: 'nearest' });
    return;
  }
  if (d.status) {
    setMark(d.status);
    $('feedback').textContent = d.status === 'done' ? '已标为掌握' : '已加入再练';
    return;
  }
  if (d.quizReset !== undefined) {
    quiz = null;
    quizView();
    return;
  }
  if (d.retry !== undefined) {
    const z = sets[mode].filter((k) => mark(k) === 'miss');
    jump(mode, z[(z.indexOf(id) + 1) % z.length]);
    return;
  }
  if (d.open) {
    zoom(
      d.open,
      mode === 'learn' || mode === 'read' || mode === 'compare' || revealed ? region : null,
      false,
    );
    return;
  }
  if (d.crop) {
    zoom(G[d.crop].side, d.crop, true);
    return;
  }
  if (d.jump || d.ref) {
    read(d.jump || d.ref);
    return;
  }
  if (d.testscroll !== undefined) $('test').scrollIntoView({ block: 'start' });
});
function printBody() {
  return L.map(
    (l, i) =>
      '<div class="pLeaf"><div class="pbar"><span>清华大学统计推断复习　/　' +
      chapter(i) +
      '　' +
      l.topic +
      '</span><span>知识主线　　 ' +
      fmt(i + 1) +
      '　/　09</span></div><h1>' +
      l.title +
      '</h1><p class="lead">' +
      l.lead +
      '</p>' +
      l.steps.map((s, k) => stepHtml(s, k, i)).join('') +
      '<section class="pExtra"><strong>' +
      l.extra[0] +
      '</strong>　' +
      l.extra[1] +
      '</section><section class="pnote"><p><strong>换个条件　</strong>' +
      l.test[0] +
      '</p><p><strong>核对　</strong>' +
      l.test[1 + Number(l.test[4])] +
      '。' +
      l.test[5] +
      '</p></section><div class="pfoot"><span>双面 A4　·　' +
      colsPath([...new Set(move[i])]) +
      '</span><span>专项练习　' +
      l.practice.join('　') +
      '</span></div></div>',
  ).join('');
}

$('clearProgress').onclick = () => {
  if (!confirm('清除这个浏览器中本复习站的已读和练习记录？')) return;
  past = Object.create(null);
  try {
    localStorage.removeItem(key);
  } catch {}
  quiz = null;
  loadTopic();
};
document.querySelector('.skipLink').onclick = (e) => {
  e.preventDefault();
  $('center').focus();
};
$('paper').innerHTML = printBody();
loadTopic();
