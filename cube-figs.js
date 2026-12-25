// 方塊示意圖：用一個小型方塊模擬算出每張圖的狀態
// x 向右、y 向上、z 向前。貼紙 = [位置, 朝向, 顏色]
const AXES = {R:[0,1], L:[0,-1], U:[1,1], D:[1,-1], F:[2,1], B:[2,-1]};
const COLORS = {U:'#ffd21f', D:'#ffffff', F:'#1faa59', B:'#2b62d9', R:'#ff8a1f', L:'#e8433f', x:'#8b8fa8'};
const solved = () => Object.entries(AXES).flatMap(([face, [ax, s]]) => {
  const out = [];
  for (const i of [-1,0,1]) for (const j of [-1,0,1]){
    const p = [i, j]; p.splice(ax, 0, s);
    const n = [0,0,0]; n[ax] = s;
    out.push([p, n, face]);
  }
  return out;
});
const spin = (v, ax, s) => { const w = [...v], a = (ax+1)%3, b = (ax+2)%3; w[a] = s*v[b]; w[b] = -s*v[a]; return w; };
function alg(cube, text){
  for (const m of text.trim().split(/\s+/)){
    const [ax, s] = AXES[m[0]];
    for (let k = m[1] === '2' ? 2 : m[1] === "'" ? 3 : 1; k; k--)
      cube = cube.map(([p, n, c]) => p[ax] === s ? [spin(p, ax, s), spin(n, ax, s), c] : [p, n, c]);
  }
  return cube;
}
const inverse = text => text.split(' ').reverse().map(m => m.endsWith("'") ? m[0] : m.endsWith('2') ? m : m + "'").join(' ');
const at = (cube, p, n) => cube.find(t => t[0].join() === p.join() && t[1].join() === n.join())[2];
// 整顆翻過來看（白色朝上、綠色仍在前面）
const flip = cube => cube.map(([p, n, c]) => [[-p[0], -p[1], p[2]], [-n[0], -n[1], n[2]], c]);
// 只留下 keep(整個方塊的顏色) 為真的方塊，其他塗灰
function mask(cube, keep){
  const pieces = {};
  for (const [p, , c] of cube) (pieces[p] ||= []).push(c);
  return cube.map(([p, n, c]) => [p, n, keep(pieces[p], p, n, c) ? c : 'x']);
}

const NS = 'http://www.w3.org/2000/svg';
function figure(box, inner, view, text){
  const f = document.createElement('figure');
  f.innerHTML = `<svg xmlns="${NS}" viewBox="${view}" width="112" height="112" role="img" aria-label="${text}">${inner}</svg><figcaption>${text}</figcaption>`;
  box.append(f);
}
const poly = (pts, fill) => `<polygon points="${pts.map(p => p.join(',')).join(' ')}" fill="${fill}" stroke="#1f2340" stroke-width="2" stroke-linejoin="round"/>`;
// 立體圖：看得到上、前、右三面。座標單位是格子
const iso = (x, y, z) => [((x - z) * 17.3).toFixed(1), ((x + z) * 10 - y * 20).toFixed(1)];
const FACES = [
  [[0,1,0], (a, b) => [a, 3, b], p => [p[0]+1, p[2]+1]],
  [[0,0,1], (a, b) => [a, b, 3], p => [p[0]+1, p[1]+1]],
  [[1,0,0], (a, b) => [3, b, a], p => [p[2]+1, p[1]+1]]
];
function iso3d(cube, arrow){
  let out = '';
  for (const [n, to3d, cell] of FACES)
    for (const [p, m, c] of cube) if (m.join() === n.join()){
      const [a, b] = cell(p);
      out += poly([[a,b],[a+1,b],[a+1,b+1],[a,b+1]].map(q => iso(...to3d(...q))), COLORS[c]);
    }
  if (arrow){
    const [from, to] = arrow.map(q => iso(...q).map(Number));
    const dx = to[0]-from[0], dy = to[1]-from[1], len = Math.hypot(dx, dy), ux = dx/len, uy = dy/len;
    const base = [to[0]-ux*13, to[1]-uy*13];
    const line = `M${from} L${base}`;
    out += `<path d="${line}" stroke="#fff" stroke-width="10" fill="none" stroke-linecap="round"/><path d="${line}" stroke="#d1189b" stroke-width="6" fill="none" stroke-linecap="round"/>`
      + poly([to, [base[0]-uy*9, base[1]+ux*9], [base[0]+uy*9, base[1]-ux*9]], '#d1189b');
  }
  return out;
}
// 俯視圖：中間是頂面，外圍細條是頂層的側面。下方是前面
function top2d(cube){
  let out = '';
  const rect = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${COLORS[c]}" stroke="#1f2340" stroke-width="2"/>`;
  for (const i of [-1,0,1]){
    for (const k of [-1,0,1]) out += rect(14 + (i+1)*30, 14 + (k+1)*30, 28, 28, at(cube, [i,1,k], [0,1,0]));
    out += rect(14 + (i+1)*30, 2, 28, 10, at(cube, [i,1,-1], [0,0,-1]));
    out += rect(14 + (i+1)*30, 104, 28, 10, at(cube, [i,1,1], [0,0,1]));
    out += rect(2, 14 + (i+1)*30, 10, 28, at(cube, [-1,1,i], [-1,0,0]));
    out += rect(104, 14 + (i+1)*30, 10, 28, at(cube, [1,1,i], [1,0,0]));
  }
  return out;
}

const CUBE_VIEW = '-56 -64 112 128', TOP_VIEW = '0 0 116 116';
const F = {
  sledgeR: "U R U' R' U' F' U F", sledgeL: "U' L' U L U F U' F'",
  sune: "R U R' U R U2 R'", corners: "R' F R' B2 R F' R' B2 R2", edges: "F2 U L R' F2 L' R U F2"
};
const centre = cs => cs.length === 1;
const has = (cs, c) => cs.includes(c);
const AUF = ['', 'U', 'U2', "U'"];
const turn = (cube, u) => u ? alg(cube, u) : cube;

function states(){
  const S = solved();
  // 小花：黃色中心四周是白色邊塊
  const daisy = alg(S, 'F2 R2 B2 L2');
  const crossOnly = flip(mask(S, cs => centre(cs) || (cs.length === 2 && has(cs, 'D'))));
  const corner = mask(alg(S, "R U R' U' ".repeat(5)), cs => centre(cs) || (has(cs, 'D') && cs.length > 1));
  const firstLayer = flip(mask(S, cs => centre(cs) || has(cs, 'D')));
  const middle = text => mask(alg(S, inverse(text)), (cs, p) => {
    const target = cs.length === 2 && has(cs, 'F') && has(cs, text === F.sledgeR ? 'R' : 'L');
    return centre(cs) || has(cs, 'D') || target;
  });
  // 黃色面的三種情況：依左前角的擺法挑出來
  const yellow = c => mask(c, (cs, p, n, col) => col === 'U');
  const count = c => [[-1,-1],[1,-1],[1,1],[-1,1]].filter(([x,z]) => at(c, [x,1,z], [0,1,0]) === 'U').length;
  const cases = {};
  const queue = [alg(S, inverse(F.sune))];
  for (let i = 0; i < queue.length && i < 200; i++){
    for (const u of AUF){
      const d = turn(queue[i], u), n = count(d);
      const face = n === 1 ? [0,1,0] : n === 0 ? [-1,0,0] : [0,0,1];
      if (n < 4 && !cases[n] && at(d, [-1,1,1], face) === 'U') cases[n] = d;
      queue.push(alg(d, inverse(F.sune)));
    }
    if (cases[0] && cases[1] && cases[2]) break;
  }
  // 車燈在後面的情況
  const lights = c => at(c, [-1,1,-1], [0,0,-1]) === at(c, [1,1,-1], [0,0,-1]);
  const front = c => at(c, [-1,1,1], [0,0,1]) === at(c, [1,1,1], [0,0,1]);
  const headlights = AUF.map(u => alg(turn(S, u), inverse(F.corners))).find(c => lights(c) && !front(c));
  return {S, daisy, crossOnly, corner, firstLayer, middle, yellow, cases, headlights, lastEdges: alg(S, inverse(F.edges))};
}


// 每一下的白話說明和箭頭（拿法：黃色朝上、綠色對著自己）
const ARROWS = {
  R: [[2.5,.3,3],[2.5,2.7,3]], L: [[.5,2.7,3],[.5,.3,3]], U: [[2.7,2.5,3],[.3,2.5,3]],
  D: [[.3,.5,3],[2.7,.5,3]], F: [[.3,3,2.5],[2.7,3,2.5]], B: [[2.7,3,.5],[.3,3,.5]]
};
const WORDS = {
  "R": '右邊那一排，往上推', "R'": '右邊那一排，往下拉',
  "L": '左邊那一排，往下拉', "L'": '左邊那一排，往上推',
  "U": '最上面那一層，往左推', "U'": '最上面那一層，往右推',
  "D": '最下面那一層，往右推', "D'": '最下面那一層，往左推',
  "F": '面對你的那一面，順時針轉（上排往右走）', "F'": '面對你的那一面，逆時針轉（上排往左走）',
  "B": '最後面那一層，讓它的上排往左走', "B'": '最後面那一層，讓它的上排往右走',
  "R2": '右邊那一排，轉兩下（半圈）', "U2": '最上面那一層，轉兩下（半圈）',
  "F2": '面對你的那一面，轉兩下（半圈）', "B2": '最後面那一層，轉兩下（半圈）'
};
const arrowFor = m => m.endsWith("'") ? [...ARROWS[m[0]]].reverse() : ARROWS[m[0]];

function player(code, start){
  const text = code.textContent.trim(), moves = text.split(/\s+/);
  const el = (tag, cls, words) => { const e = document.createElement(tag); if (cls) e.className = cls; if (words) e.textContent = words; return e; };
  const root = el('details', 'player'), pic = el('div', 'pic'), say = el('p', 'say'), bar = el('div', 'bar');
  const prev = el('button', '', '◀ 上一步'), next = el('button', '', '下一步 ▶');
  let i = 0;
  function draw(){
    const cube = i ? alg(start, moves.slice(0, i).join(' ')) : start, m = moves[i];
    pic.innerHTML = `<svg viewBox="${CUBE_VIEW}" width="190" height="190">${iso3d(cube, m && arrowFor(m))}</svg>`;
    say.textContent = m ? `第 ${i+1} 下（共 ${moves.length} 下）：${WORDS[m]}` : '做完了！🎉';
    [...code.children].forEach((c, k) => c.classList.toggle('now', k === i));
    prev.disabled = !i;
    next.textContent = m ? '下一步 ▶' : '↺ 再一次';
  }
  prev.onclick = () => { i--; draw(); };
  next.onclick = () => { i = i < moves.length ? i + 1 : 0; draw(); };
  code.textContent = '';
  for (const m of moves) code.append(el('span', '', m), ' ');
  bar.append(prev, next);
  root.append(el('summary', '', '👉 一下一下照著轉'), pic, say, bar);
  root.ontoggle = () => { if (root.open) draw(); else [...code.children].forEach(c => c.classList.remove('now')); };
  code.after(root);
}
// 各公式示範時的起始方塊
function starts(){
  const s = states(), S = s.S;
  const begin = f => alg(S, inverse(f));
  const topYellow = f => mask(begin(f), (cs, p, n, col) => col === 'U' || !has(cs, 'U'));
  return {
    "R U R' U'": mask(begin("R U R' U'"), cs => centre(cs) || has(cs, 'D')),
    [F.sledgeR]: s.middle(F.sledgeR), [F.sledgeL]: s.middle(F.sledgeL),
    "F R U R' U' F'": topYellow("F R U R' U' F'"), [F.sune]: topYellow(F.sune),
    [F.corners]: begin(F.corners), [F.edges]: begin(F.edges)
  };
}

if (typeof document !== 'undefined'){
  const s = states(), box = id => document.getElementById(id);
  // 代號：箭頭表示看得到的那一排往哪裡走
  const moves = {
    R: ['右面', [[2.5,.3,3],[2.5,2.7,3]]], L: ['左面', [[.5,2.7,3],[.5,.3,3]]],
    U: ['上面', [[2.7,2.5,3],[.3,2.5,3]]], D: ['下面', [[.3,.5,3],[2.7,.5,3]]],
    F: ['前面', [[.3,3,2.5],[2.7,3,2.5]]], B: ['後面', [[2.7,3,.5],[.3,3,.5]]]
  };
  for (const [m, [name, arrow]] of Object.entries(moves))
    figure(box('f-moves'), iso3d(s.S, arrow), CUBE_VIEW, `${m}（${name}）`);
  figure(box('f-s1'), iso3d(s.daisy.map(([p, n, c]) => [p, n, c === 'D' || (p[1] === 1 && p[0] === 0 && p[2] === 0) ? c : 'x'])), CUBE_VIEW, '① 小花');
  figure(box('f-s1'), iso3d(s.crossOnly), CUBE_VIEW, '② 白十字（翻過來看）');
  figure(box('f-s2'), iso3d(s.corner), CUBE_VIEW, '白角在右前上方');
  figure(box('f-s2'), iso3d(s.firstLayer), CUBE_VIEW, '完成（翻過來看）');
  figure(box('f-s3'), iso3d(s.middle(F.sledgeR)), CUBE_VIEW, '要去右邊');
  figure(box('f-s3'), iso3d(s.middle(F.sledgeL)), CUBE_VIEW, '要去左邊');
  for (const n of [1, 0, 2]) figure(box('f-s5'), top2d(s.yellow(s.cases[n])), TOP_VIEW, `黃角 ${n} 個`);
  figure(box('f-s6'), top2d(s.headlights), TOP_VIEW, '車燈放後面（上方）');
  figure(box('f-s7'), top2d(s.lastEdges), TOP_VIEW, '完成面放後面（上方）');
  const from = starts();
  for (const code of document.querySelectorAll('code')) player(code, from[code.textContent.trim()]);
}
if (typeof module !== 'undefined') module.exports = {alg, inverse, solved, states, starts, at, F};
