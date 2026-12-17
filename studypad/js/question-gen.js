// 通用题目生成器：按学科注册模板，可被 App 内部（随机出题/试卷/工具）和脚本复用。
// 输出题目结构与现有题库一致：{ id, type, stem, options/answer 或 answers, explain, level, tag, fig, generated, subject }
import {
  figParabola, figHyperbola, figPointRotation, figCircleChord,
  figInscribedAngle, figTangent,
  figRegularPolygon, figLineCircle,
  figParabolaRich, figHyperbolaRich, figDiameterChord, figRightTriangleIncircle,
  figSquareRotateModel, figEquilateralInnerModel, figRightRotate90, figCircleTwoTangents,
} from './figures.js';

export function createRng(seed) {
  let a = (Number(seed) || ((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0)) >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const randInt = (rng, min, max) => min + Math.floor(rng() * (max - min + 1));
const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];
const pickNonZero = (rng, min, max) => {
  let n = 0;
  while (n === 0) n = randInt(rng, min, max);
  return n;
};
const shuffleRng = (rng, arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const num = n => String(n).replace('-', '−');

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

function termStr(coef, varPart, first) {
  const abs = Math.abs(coef);
  const coefStr = abs === 1 && varPart ? '' : String(abs);
  const sign = coef < 0 ? '−' : '';
  if (first) return `${sign}${coefStr}${varPart}`;
  return ` ${coef < 0 ? '−' : '+'} ${coefStr}${varPart}`;
}

function quadExpr(a, b, c) {
  const parts = [];
  if (a) parts.push(termStr(a, 'x²', parts.length === 0));
  if (b) parts.push(termStr(b, 'x', parts.length === 0));
  if (c) parts.push(termStr(c, '', parts.length === 0));
  return parts.length ? parts.join('') : '0';
}

function vertexForm(a, h, k) {
  const aStr = a === 1 ? '' : a === -1 ? '−' : String(a);
  const xPart = h === 0 ? 'x²' : `(x ${h > 0 ? '−' : '+'} ${Math.abs(h)})²`;
  const kPart = k === 0 ? '' : ` ${k > 0 ? '+' : '−'} ${Math.abs(k)}`;
  return `${aStr}${xPart}${kPart}`;
}

function buildChoice(rng, data) {
  const { stem, correct, wrongs = [], explain, level = 2, tag = '自动出题', fig = '' } = data;
  const right = String(correct);
  const uniq = [];
  for (const w of wrongs) {
    const s = String(w);
    if (s !== right && !uniq.includes(s)) uniq.push(s);
    if (uniq.length === 3) break;
  }
  if (uniq.length < 3) return null;
  const options = shuffleRng(rng, [right, ...uniq]);
  return {
    type: 'choice', stem, options, answer: 'ABCD'[options.indexOf(right)],
    explain, level, tag, fig,
  };
}

function buildFill(data) {
  const { stem, answers, explain, level = 2, tag = '自动出题', fig = '' } = data;
  return {
    type: 'fill', stem, answers: (answers || []).map(String),
    explain, level, tag, fig,
  };
}

function gcd2(a, b) {
  a = Math.abs(a); b = Math.abs(b);
  while (b) { const t = a % b; a = b; b = t; }
  return a || 1;
}
function fracStr(n, d) {
  if (d < 0) { n = -n; d = -d; }
  const g = gcd2(n, d);
  n /= g; d /= g;
  return d === 1 ? String(n) : `${n}/${d}`;
}
function piTerm(numr, denr) {
  const g = gcd2(numr, denr);
  let n = numr / g, d = denr / g;
  if (d === 1) return n === 1 ? 'π' : `${n}π`;
  return `${n === 1 ? '' : n}π/${d}`;
}
function factorStr(p, q) {
  const part = x => (x >= 0 ? `(x + ${x})` : `(x − ${-x})`);
  return `${part(p)}${part(q)}`;
}
const comb2 = n => n * (n - 1) / 2;

// ---------- 模板注册表 ----------
export const generatorRegistry = { math: [] };

export function registerQuestionGenerator(subject, template) {
  if (!subject || !template || !template.id || typeof template.build !== 'function') return;
  if (!generatorRegistry[subject]) generatorRegistry[subject] = [];
  generatorRegistry[subject].push(template);
}

const MATH_TEMPLATES = [
  {
    id: 'quadRoots', level: 2, tag: '一元二次方程',
    build(rng) {
      let p, q;
      do { p = pickNonZero(rng, -6, 6); q = pickNonZero(rng, -6, 6); } while (p === q);
      const b = -(p + q), c = p * q;
      const key = (x, y) => [x, y].sort((m, n) => m - n).join(',');
      const trueKey = key(p, q);
      const cand = [[-p, q], [p, -q], [-p, -q], [q, p + 1], [p + 1, q + 1], [p - 1, q], [p, q + 1], [-p, -q + 1]];
      const wrongs = [];
      for (const [x, y] of cand) {
        if (x === 0 || y === 0) continue;
        const k = key(x, y);
        if (k === trueKey || wrongs.some(w => key(w[0], w[1]) === k)) continue;
        wrongs.push([x, y]);
        if (wrongs.length === 3) break;
      }
      const fmt = (x, y) => `x₁ = ${num(x)}，x₂ = ${num(y)}`;
      const fac = (x) => `(x ${x < 0 ? '+' : '−'} ${Math.abs(x)})`;
      return buildChoice(rng, {
        stem: `方程 ${quadExpr(1, b, c)} = 0 的解是（ ）`,
        correct: fmt(p, q),
        wrongs: wrongs.map(([x, y]) => fmt(x, y)),
        explain: `解：因式分解得 ${fac(p)}${fac(q)} = 0，\n所以 x₁ = ${num(p)}，x₂ = ${num(q)}。`,
        level: 2, tag: '一元二次方程',
      });
    },
  },
  {
    id: 'quadDiscriminant', level: 1, tag: '一元二次方程',
    build(rng) {
      const a = pick(rng, [1, 2, 3]);
      const b = pickNonZero(rng, -8, 8);
      const c = randInt(rng, -6, 6);
      const delta = b * b - 4 * a * c;
      const labels = ['有两个不相等的实数根', '有两个相等的实数根', '没有实数根', '只有一个实数根'];
      const correct = delta > 0 ? labels[0] : delta === 0 ? labels[1] : labels[2];
      const explain = `解：Δ = b² − 4ac = (${num(b)})² − 4 × ${a} × (${num(c)}) = ${num(delta)}。\n${delta > 0 ? 'Δ > 0，方程有两个不相等的实数根。' : delta === 0 ? 'Δ = 0，方程有两个相等的实数根。' : 'Δ < 0，方程没有实数根。'}`;
      return buildChoice(rng, {
        stem: `一元二次方程 ${quadExpr(a, b, c)} = 0 的根的情况是（ ）`,
        correct,
        wrongs: labels.filter(l => l !== correct),
        explain, level: 1, tag: '一元二次方程',
      });
    },
  },
  {
    id: 'quadKnownRoot', level: 2, tag: '一元二次方程',
    build(rng) {
      const p = pickNonZero(rng, -5, 5);
      const m = randInt(rng, -5, 5);
      const c = p * m;
      const k = -(p + m);
      const cPart = c === 0 ? '' : (c > 0 ? ` + ${c}` : ` − ${-c}`);
      return buildFill({
        stem: `若 x = ${num(p)} 是关于 x 的方程 x² + kx${cPart} = 0 的一个根，则 k = ______`,
        answers: [String(k)],
        explain: `解：把 x = ${num(p)} 代入方程：\n(${num(p)})² + k × (${num(p)})${cPart} = 0，\n解得 k = ${num(k)}。`,
        level: 2, tag: '一元二次方程',
      });
    },
  },
  {
    id: 'parabolaAxis', level: 2, tag: '二次函数',
    build(rng) {
      const a = pick(rng, [1, 2, -1]);
      const t = pickNonZero(rng, -4, 4);
      const b = -2 * a * t;
      const c = randInt(rng, -5, 5);
      return buildFill({
        stem: `二次函数 y = ${quadExpr(a, b, c)} 的对称轴是直线 ______`,
        answers: [`x=${t}`, `x = ${t}`, String(t)],
        explain: `解：对称轴 x = −b/(2a) = −(${num(b)})/(2×${a}) = ${num(t)}。\n答：直线 x = ${num(t)}。`,
        level: 2, tag: '二次函数', fig: figParabola({ a, b, c }),
      });
    },
  },
  {
    id: 'parabolaVertex', level: 1, tag: '二次函数',
    build(rng) {
      const a = pick(rng, [1, -1, 2, -2]);
      const h = pickNonZero(rng, -4, 4);
      const k = pickNonZero(rng, -4, 4);
      const fmt = (x, y) => `(${num(x)}, ${num(y)})`;
      return buildChoice(rng, {
        stem: `抛物线 y = ${vertexForm(a, h, k)} 的顶点坐标是（ ）`,
        correct: fmt(h, k),
        wrongs: [fmt(h, -k), fmt(-h, k), fmt(-h, -k), fmt(k, h)],
        explain: `解：顶点式 y = a(x − h)² + k 的顶点坐标是 (h, k)，\n所以顶点为 ${fmt(h, k)}。`,
        level: 1, tag: '二次函数',
        fig: figParabola({ a, b: -2 * a * h, c: a * h * h + k }),
      });
    },
  },
  {
    id: 'parabolaExtreme', level: 2, tag: '二次函数',
    build(rng) {
      const a = pick(rng, [1, -1]);
      const h = randInt(rng, -4, 4);
      const k = randInt(rng, -5, 5);
      const word = a > 0 ? '最小' : '最大';
      return buildFill({
        stem: `二次函数 y = ${vertexForm(a, h, k)} 的${word}值是 ______`,
        answers: [String(k)],
        explain: `解：${a > 0 ? 'a > 0，抛物线开口向上，' : 'a < 0，抛物线开口向下，'}顶点为 (${num(h)}, ${num(k)})，\n所以当 x = ${num(h)} 时，函数取得${word}值 ${num(k)}。`,
        level: 2, tag: '二次函数',
        fig: figParabola({ a, b: -2 * a * h, c: a * h * h + k }),
      });
    },
  },
  {
    id: 'inverseK', level: 2, tag: '反比例函数',
    build(rng) {
      const a = pickNonZero(rng, -5, 5);
      const b = pickNonZero(rng, -5, 5);
      const k = a * b;
      return buildFill({
        stem: `若点 (${num(a)}, ${num(b)}) 在反比例函数 y = k/x 的图象上，则 k = ______`,
        answers: [String(k)],
        explain: `解：把点 (${num(a)}, ${num(b)}) 代入 y = k/x，得\nk = x·y = (${num(a)}) × (${num(b)}) = ${num(k)}。`,
        level: 2, tag: '反比例函数', fig: figHyperbola(k, { point: { x: a, y: b } }),
      });
    },
  },
  {
    id: 'inverseValue', level: 1, tag: '反比例函数',
    build(rng) {
      const x = pickNonZero(rng, -4, 5);
      const y = pickNonZero(rng, -4, 5);
      const k = x * y;
      return buildFill({
        stem: `反比例函数 y = ${num(k)}/x，当 x = ${num(x)} 时，y = ______`,
        answers: [String(y)],
        explain: `解：把 x = ${num(x)} 代入 y = ${num(k)}/x，得\ny = ${num(k)} ÷ (${num(x)}) = ${num(y)}。`,
        level: 1, tag: '反比例函数', fig: figHyperbola(k),
      });
    },
  },
  {
    id: 'circleChord', level: 2, tag: '几何',
    build(rng) {
      const [d, h, r] = pick(rng, [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15]]);
      return buildFill({
        stem: `⊙O 的半径为 ${r}，弦 AB 的长为 ${2 * d}，则圆心 O 到弦 AB 的距离是 ______`,
        answers: [String(h)],
        explain: `解：过 O 作 OC ⊥ AB 于 C，由垂径定理 AC = ½AB = ${d}。\n连接 OA，则 OA = ${r}。\n在 Rt△OAC 中，OC = √(OA² − AC²) = √(${r}² − ${d}²) = ${h}。`,
        level: 2, tag: '几何', fig: figCircleChord({ r, chord: 2 * d }),
      });
    },
  },
  {
    id: 'circleInscribed', level: 2, tag: '几何',
    build(rng) {
      const n = pick(rng, [20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70]);
      const central = 2 * n;
      const wrongs = [`${n}°`, `${180 - central}°`, `${90 - n}°`, `${180 - n}°`, `${central + 10}°`].filter(v => !v.startsWith('-'));
      return buildChoice(rng, {
        stem: `在 ⊙O 中，弧 AB 所对的圆周角 ∠ACB = ${n}°，则它所对的圆心角 ∠AOB 的度数是（ ）`,
        correct: `${central}°`,
        wrongs,
        explain: `解：同弧所对的圆心角等于圆周角的 2 倍，\n∠AOB = 2∠ACB = 2 × ${n}° = ${central}°。`,
        level: 2, tag: '几何', fig: figInscribedAngle({ inscribed: n }),
      });
    },
  },
  {
    id: 'circleTangent', level: 3, tag: '几何',
    build(rng) {
      const [t, r, h] = pick(rng, [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15]]);
      return buildFill({
        stem: `PA 切 ⊙O 于点 A，PA = ${t}，⊙O 的半径为 ${r}，则 PO = ______`,
        answers: [String(h)],
        explain: `解：切线垂直于过切点的半径，所以 ∠OAP = 90°。\n在 Rt△OAP 中，PO² = PA² + OA² = ${t}² + ${r}² = ${h * h}，\n所以 PO = ${h}。`,
        level: 3, tag: '几何', fig: figTangent({ leg: t, r }),
      });
    },
  },
  {
    id: 'rotationPoint', level: 2, tag: '旋转',
    build(rng) {
      const x = pickNonZero(rng, -5, 5);
      const y = pickNonZero(rng, -5, 5);
      const mode = pick(rng, ['cw', 'ccw', 'half']);
      let rx, ry, desc, rule;
      if (mode === 'cw') { rx = y; ry = -x; desc = '绕原点顺时针旋转 90°'; rule = '顺时针旋转 90°：(x, y) → (y, −x)'; }
      else if (mode === 'ccw') { rx = -y; ry = x; desc = '绕原点逆时针旋转 90°'; rule = '逆时针旋转 90°：(x, y) → (−y, x)'; }
      else { rx = -x; ry = -y; desc = '绕原点旋转 180°'; rule = '旋转 180°：(x, y) → (−x, −y)'; }
      const fmt = (px, py) => `(${num(px)}, ${num(py)})`;
      return buildChoice(rng, {
        stem: `将点 A(${num(x)}, ${num(y)}) ${desc}，得到的点的坐标是（ ）`,
        correct: fmt(rx, ry),
        wrongs: [fmt(-x, -y), fmt(-y, x), fmt(y, -x), fmt(x, -y), fmt(-x, y)],
        explain: `解：${rule}。\n所以 A′ ${fmt(rx, ry)}。`,
        level: 2, tag: '旋转', fig: figPointRotation({ x, y, rx, ry }),
      });
    },
  },
  {
    id: 'lineCircle', level: 3, tag: '几何',
    build(rng) {
      const r = randInt(rng, 3, 10);
      const rel = pick(rng, ['intersect', 'tangent', 'separate']);
      const d = rel === 'intersect' ? Math.max(1, r - randInt(rng, 1, 2)) : rel === 'tangent' ? r : r + randInt(rng, 1, 3);
      const correct = rel === 'intersect' ? '相交' : rel === 'tangent' ? '相切' : '相离';
      const labels = ['相交', '相切', '相离'];
      return buildChoice(rng, {
        stem: `已知 ⊙O 的半径为 ${r}，圆心 O 到直线 l 的距离为 ${d}，则直线 l 与 ⊙O 的位置关系是（ ）`,
        correct,
        wrongs: labels.filter(x => x !== correct),
        explain: `解：d = ${d}，r = ${r}。\n${d < r ? 'd < r，直线与圆相交，有 2 个公共点。' : d === r ? 'd = r，直线与圆相切，有 1 个公共点。' : 'd > r，直线与圆相离，没有公共点。'}`,
        level: 3, tag: '几何', fig: figLineCircle({ relation: rel, r, d }),
      });
    },
  },
  {
    id: 'regularPolygon', level: 1, tag: '几何',
    build(rng) {
      const n = pick(rng, [4, 5, 6, 8, 9, 10, 12]);
      const central = 360 / n;
      return buildFill({
        stem: `正 ${n} 边形的中心角是 ______°`,
        answers: [String(central)],
        explain: `解：正 n 边形中心角 = 360°/n = 360°/${n} = ${central}°。`,
        level: 1, tag: '几何', fig: figRegularPolygon(n),
      });
    },
  },
];

const ADVANCED_TEMPLATES = [
  {
    id: 'geoDiameterChord', level: 4, tag: '几何',
    build(rng) {
      const [d, oe, r] = pick(rng, [[3, 4, 5], [4, 3, 5], [6, 8, 10], [8, 15, 17], [12, 16, 20], [8, 6, 10], [16, 12, 20], [5, 12, 13]]);
      const ae = r - oe;
      return buildFill({
        stem: `如图，AB 是 ⊙O 的直径，弦 CD ⊥ AB 于点 E，CD = ${2 * d}，AE = ${ae}，则 ⊙O 的半径为 ______`,
        answers: [String(r)],
        explain: `解：由垂径定理，CE = ½CD = ${d}。设 ⊙O 半径为 r，则 OC = r，OE = OA − AE = r − ${ae}。\n在 Rt△OCE 中，由勾股定理：r² = ${d}² + (r − ${ae})²，\n解得 r = ${r}。`,
        level: 4, tag: '几何', fig: figDiameterChord({ r, oe }),
      });
    },
  },
  {
    id: 'geoInscribedChord', level: 4, tag: '几何',
    build(rng) {
      const spec = pick(rng, [
        { deg: 30, form: r => `${r}`, wrongs: r => [`${r}√2`, `${r}√3`, `${2 * r}`] },
        { deg: 45, form: r => `${r}√2`, wrongs: r => [`${r}`, `${r}√3`, `${2 * r}`] },
        { deg: 60, form: r => `${r}√3`, wrongs: r => [`${r}`, `${r}√2`, `${2 * r}`] },
        { deg: 90, form: r => `${2 * r}`, wrongs: r => [`${r}`, `${r}√2`, `${r}√3`] },
      ]);
      const r = pick(rng, [2, 3, 4, 5, 6]);
      const correct = spec.form(r);
      return buildChoice(rng, {
        stem: `如图，点 A、B、C 都在 ⊙O 上，∠BAC = ${spec.deg}°，⊙O 的半径为 ${r}，则弦 BC 的长为（ ）`,
        correct,
        wrongs: spec.wrongs(r),
        explain: `解：同弧所对的圆心角等于圆周角的 2 倍，∠BOC = 2∠BAC = ${2 * spec.deg}°。\n过 O 作 OD ⊥ BC 于 D，则 BD = OB·sin${spec.deg}°，BC = 2 × ${r} × sin${spec.deg}° = ${correct}。`,
        level: 4, tag: '几何', fig: figInscribedAngle({ inscribed: spec.deg }),
      });
    },
  },
  {
    id: 'geoRightInradius', level: 4, tag: '几何',
    build(rng) {
      const [a, b, c] = pick(rng, [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [7, 24, 25]]);
      const r = (a + b - c) / 2;
      return buildFill({
        stem: `如图，在 Rt△ABC 中，∠C = 90°，AC = ${a}，BC = ${b}，则 △ABC 的内切圆半径为 ______`,
        answers: [String(r)],
        explain: `解：斜边 AB = √(${a}² + ${b}²) = ${c}。\n直角三角形内切圆半径 r = (a + b − c)/2 = (${a} + ${b} − ${c})/2 = ${r}。\n（也可用面积法：½ × ${a} × ${b} = ½ × r × (${a} + ${b} + ${c})，解得 r = ${r}。）`,
        level: 4, tag: '几何', fig: figRightTriangleIncircle({ a, b, c }),
      });
    },
  },
  {
    id: 'geoTangentAngle', level: 4, tag: '几何',
    build(rng) {
      const angle = pick(rng, [40, 50, 60, 70, 80, 100]);
      const ans = 90 - angle / 2;
      return buildChoice(rng, {
        stem: `如图，PA、PB 分别切 ⊙O 于点 A、B，∠P = ${angle}°，点 C 在优弧 AB 上，则 ∠ACB 的度数为（ ）`,
        correct: `${ans}°`,
        wrongs: [`${angle}°`, `${180 - angle}°`, `${90 + angle / 2}°`, `${angle / 2}°`],
        explain: `解：连接 OA、OB，由切线性质得 OA ⊥ PA，OB ⊥ PB，\n所以 ∠AOB = 180° − ∠P = ${180 - angle}°。\n同弧所对的圆周角是圆心角的一半，∠ACB = ½∠AOB = ${ans}°。`,
        level: 4, tag: '几何', fig: figCircleTwoTangents({ angle }),
      });
    },
  },
  {
    id: 'geoSquareRotate', level: 4, tag: '旋转',
    build(rng) {
      const spec = pick(rng, [
        { s: 2, t: 1, ans: '√10', wrongs: ['√5', '3', '2√2'] },
        { s: 3, t: 1, ans: '2√5', wrongs: ['√10', '√5', '3'] },
        { s: 3, t: 2, ans: '√26', wrongs: ['√13', '2√5', '6'] },
        { s: 4, t: 2, ans: '2√10', wrongs: ['√20', '2√5', '√10'] },
      ]);
      return buildChoice(rng, {
        stem: `如图，正方形 ABCD 的边长为 ${spec.s}，点 E 在边 CD 上，DE = ${spec.t}。将 △ADE 绕点 A 逆时针旋转 90° 得到 △ABF，连接 EF，则 EF 的长为（ ）`,
        correct: spec.ans,
        wrongs: spec.wrongs,
        explain: `解：由旋转性质得 AE = AF，∠EAF = 90°。\n在 Rt△ADE 中，AE = √(AD² + DE²) = √(${spec.s}² + ${spec.t}²)。\n所以 △EAF 是等腰直角三角形，EF = √2 · AE = ${spec.ans}。`,
        level: 4, tag: '旋转', fig: figSquareRotateModel({ s: spec.s, t: spec.t }),
      });
    },
  },
  {
    id: 'geoEquilateralInner', level: 4, tag: '旋转',
    build(rng) {
      const k = pick(rng, [1, 2, 3, 4, 5]);
      const pa = 3 * k, pb = 4 * k, pc = 5 * k;
      return buildChoice(rng, {
        stem: `如图，等边 △ABC 内一点 P，PA = ${pa}，PB = ${pb}，PC = ${pc}，则 ∠APB 的度数为（ ）`,
        correct: '150°',
        wrongs: ['90°', '120°', '135°', '60°'],
        explain: `解：将 △ABP 绕点 B 顺时针旋转 60° 得到 △CBP′。\n则 BP′ = BP = ${pb}，∠PBP′ = 60°，△BPP′ 是等边三角形，PP′ = ${pb}；P′C = PA = ${pa}。\n在 △PP′C 中，${pa}² + ${pb}² = ${pc}² = PC²，所以 ∠PP′C = 90°。\n∠APB = ∠BP′C = ∠BP′P + ∠PP′C = 60° + 90° = 150°。`,
        level: 4, tag: '旋转', fig: figEquilateralInnerModel({ pa, pb, pc }),
      });
    },
  },
  {
    id: 'geoRotateRightTriangle', level: 4, tag: '旋转',
    build(rng) {
      const a = pick(rng, [2, 3, 4, 5, 6]);
      return buildChoice(rng, {
        stem: `如图，在 Rt△ABC 中，∠ACB = 90°，AC = ${a}，将 △ABC 绕点 C 逆时针旋转 90° 得到 △A′B′C，连接 AA′，则 AA′ 的长为（ ）`,
        correct: `${a}√2`,
        wrongs: [`${a}`, `${a}√3`, `${2 * a}`, `${a}√2/2`],
        explain: `解：由旋转性质得 CA′ = CA = ${a}，∠ACA′ = 90°。\n所以 △CAA′ 是等腰直角三角形，AA′ = √(CA² + CA′²) = √(${a}² + ${a}²) = ${a}√2。`,
        level: 4, tag: '旋转', fig: figRightRotate90({ a, b: a }),
      });
    },
  },
  {
    id: 'geoParabolaTriangleArea', level: 4, tag: '二次函数',
    build(rng) {
      const [p, q] = pick(rng, [[-1, 3], [-2, 3], [1, -3], [-1, 2], [2, -2], [-3, 1], [2, -3], [-2, 4]]);
      const b = -(p + q), c = p * q;
      const area = Math.abs(q - p) * Math.abs(c) / 2;
      return buildFill({
        stem: `如图，抛物线 y = ${quadExpr(1, b, c)} 与 x 轴交于 A、B 两点，与 y 轴交于点 C，则 △ABC 的面积为 ______`,
        answers: [String(area)],
        explain: `解：令 y = 0，得 x² ${b >= 0 ? '+ ' + b : '− ' + Math.abs(b)}x ${c >= 0 ? '+ ' + c : '− ' + Math.abs(c)} = 0，即 (x − ${num(p)})(x − ${num(q)}) = 0，\n所以 A(${num(p)}, 0)，B(${num(q)}, 0)，AB = ${Math.abs(q - p)}。\n令 x = 0，得 C(0, ${num(c)})，OC = ${Math.abs(c)}。\nS△ABC = ½ × AB × OC = ½ × ${Math.abs(q - p)} × ${Math.abs(c)} = ${area}。`,
        level: 4, tag: '二次函数', fig: figParabolaRich({ a: 1, b, c, vertex: true, intercepts: true }),
      });
    },
  },
  {
    id: 'geoHyperbolaTriangle', level: 4, tag: '反比例函数',
    build(rng) {
      const a = pick(rng, [1, 2, 3, 4, 5]);
      const b = pick(rng, [2, 4, 6]);
      const k = a * b, half = k / 2;
      return buildChoice(rng, {
        stem: `如图，点 P(${a}, ${b}) 在反比例函数 y = k/x 的图象上，过 P 作 PA ⊥ x 轴于点 A，则 k 的值与 △POA 的面积为（ ）`,
        correct: `k = ${k}，面积为 ${half}`,
        wrongs: [
          `k = ${k}，面积为 ${k}`,
          `k = ${k}，面积为 ${a + b}`,
          `k = ${a + b}，面积为 ${half}`,
          `k = ${2 * k}，面积为 ${half}`,
        ],
        explain: `解：点 P(${a}, ${b}) 在 y = k/x 上，所以 k = x·y = ${a} × ${b} = ${k}。\nPA ⊥ x 轴，PA = ${b}，OA = ${a}，\nS△POA = ½ × OA × PA = ½ × ${a} × ${b} = ${half}（也等于 ½|k|）。`,
        level: 4, tag: '反比例函数', fig: figHyperbolaRich({ k, points: [{ x: a, y: b, label: 'P' }] }),
      });
    },
  },
];

for (const tpl of MATH_TEMPLATES) registerQuestionGenerator('math', tpl);
for (const tpl of ADVANCED_TEMPLATES) registerQuestionGenerator('math', tpl);

// ---------- 扩充模板：方程应用、函数性质、概率、圆、坐标与代数基础 ----------
const EXTRA_TEMPLATES = [
  {
    id: 'eqDirectSquare', level: 1, tag: '一元二次方程',
    build(rng) {
      const a = randInt(rng, -4, 4);
      const b = randInt(rng, 1, 6);
      const p = -a + b, q = -a - b;
      const fmt = (x, y) => `x₁ = ${num(x)}，x₂ = ${num(y)}`;
      return buildChoice(rng, {
        stem: `方程 (x ${a >= 0 ? '+' : '−'} ${Math.abs(a)})² = ${b * b} 的解是（ ）`,
        correct: fmt(p, q),
        wrongs: [fmt(p, p), fmt(q, q), fmt(-p, -q), fmt(p + 1, q + 1), fmt(p - 1, q - 1), fmt(-p, q)],
        explain: `解：开平方得 x ${a >= 0 ? '+' : '−'} ${Math.abs(a)} = ±${b}，\n所以 x₁ = ${num(p)}，x₂ = ${num(q)}。`,
        level: 1, tag: '一元二次方程',
      });
    },
  },
  {
    id: 'eqCompletingSquare', level: 2, tag: '一元二次方程',
    build(rng) {
      const h = pickNonZero(rng, -5, 5);
      const k = randInt(rng, -6, 6);
      const b = 2 * h, c = h * h + k;
      return buildChoice(rng, {
        stem: `将二次三项式 ${quadExpr(1, b, c)} 配方为 (x + h)² + k 的形式，则 h、k 的值是（ ）`,
        correct: `h = ${num(h)}，k = ${num(k)}`,
        wrongs: [
          `h = ${num(-h)}，k = ${num(k)}`,
          `h = ${num(h)}，k = ${num(-k)}`,
          `h = ${num(2 * h)}，k = ${num(k)}`,
          `h = ${num(h)}，k = ${num(c)}`,
          `h = ${num(-h)}，k = ${num(-k)}`,
        ],
        explain: `解：${quadExpr(1, b, c)} = x² + ${num(b)}x + (${num(h)})² + ${num(k)}\n= (x ${h >= 0 ? '+' : '−'} ${Math.abs(h)})² ${k >= 0 ? '+' : '−'} ${Math.abs(k)}，\n所以 h = ${num(h)}，k = ${num(k)}。`,
        level: 2, tag: '一元二次方程',
      });
    },
  },
  {
    id: 'eqDiscParam', level: 3, tag: '一元二次方程',
    build(rng) {
      const h = randInt(rng, 1, 6);
      const lim = h * h;
      const b = -2 * h;
      const options = [`k < ${lim}`, `k > ${lim}`, `k ≤ ${lim}`, `k ≥ ${lim}`];
      return buildChoice(rng, {
        stem: `关于 x 的一元二次方程 ${quadExpr(1, b, 0).replace(/\+ 0$|− 0$/, '')} + k = 0 有两个不相等的实数根，则 k 的取值范围是（ ）`,
        correct: options[0],
        wrongs: options.slice(1),
        explain: `解：Δ = (${num(b)})² − 4 × 1 × k = ${4 * lim} − 4k。\n因为方程有两个不相等的实数根，所以 Δ > 0，即 ${4 * lim} − 4k > 0，解得 k < ${lim}。`,
        level: 3, tag: '一元二次方程',
      });
    },
  },
  {
    id: 'vietaSumSquares', level: 2, tag: '一元二次方程',
    build(rng) {
      let p, q;
      do { p = pickNonZero(rng, -5, 5); q = pickNonZero(rng, -5, 5); } while (p === q || Math.abs(p) === Math.abs(q));
      const b = -(p + q), c = p * q;
      const ans = p * p + q * q;
      return buildChoice(rng, {
        stem: `设 x₁、x₂ 是方程 ${quadExpr(1, b, c)} = 0 的两个根，则 x₁² + x₂² 的值为（ ）`,
        correct: String(ans),
        wrongs: [String((p + q) * (p + q)), String((p + q) * (p + q) - c), String((p - q) * (p - q)), String(c), String(-b)],
        explain: `解：由韦达定理，x₁ + x₂ = ${num(p + q)}，x₁x₂ = ${num(c)}。\nx₁² + x₂² = (x₁ + x₂)² − 2x₁x₂ = (${num(p + q)})² − 2 × (${num(c)}) = ${ans}。`,
        level: 2, tag: '一元二次方程',
      });
    },
  },
  {
    id: 'vietaReciprocal', level: 2, tag: '一元二次方程',
    build(rng) {
      let p, q;
      do { p = pickNonZero(rng, -5, 5); q = pickNonZero(rng, -5, 5); } while (p === q || Math.abs(p) === Math.abs(q) || p + q === 0 || Math.abs(p + q) === Math.abs(p * q));
      const sum = p + q, prod = p * q;
      const b = -sum, c = prod;
      return buildChoice(rng, {
        stem: `设 x₁、x₂ 是方程 ${quadExpr(1, b, c)} = 0 的两个根，则 1/x₁ + 1/x₂ 的值为（ ）`,
        correct: fracStr(sum, prod),
        wrongs: [fracStr(prod, sum), String(sum), String(prod), fracStr(-sum, prod), fracStr(sum, -prod)],
        explain: `解：由韦达定理，x₁ + x₂ = ${fracStr(sum, 1)}，x₁x₂ = ${fracStr(prod, 1)}。\n1/x₁ + 1/x₂ = (x₁ + x₂)/(x₁x₂) = ${fracStr(sum, 1)} ÷ ${fracStr(prod, 1)} = ${fracStr(sum, prod)}。`,
        level: 2, tag: '一元二次方程',
      });
    },
  },
  {
    id: 'quadGrowthRate', level: 3, tag: '一元二次方程',
    build(rng) {
      const specs = [[100, 10, 121], [100, 20, 144], [80, 25, 125], [40, 50, 90], [200, 10, 242], [200, 20, 288], [64, 25, 100]];
      const [a, r, b] = pick(rng, specs);
      return buildFill({
        stem: `某厂第一年的产量为 ${a} 万件，第三年的产量为 ${b} 万件。设年平均增长率为 x，则 x = ______`,
        answers: [`${r}%`, String(r), String(r / 100)],
        wordSpec: { value: r, unit: '%', display: `${r}%`, nonNegative: true },
        explain: `解：根据题意列方程 ${a}(1 + x)² = ${b}。\n(1 + x)² = ${fracStr(b, a)}，因为 1 + x > 0，所以 1 + x = ${(100 + r) / 100}，\n解得 x = ${r}%（负值舍去）。`,
        level: 3, tag: '一元二次方程',
      });
    },
  },
  {
    id: 'quadAreaRoad', level: 3, tag: '一元二次方程',
    build(rng) {
      const specs = [[30, 20, 2], [25, 16, 1], [18, 12, 2], [24, 18, 2], [20, 15, 1], [36, 24, 3]];
      const [L, W, x] = pick(rng, specs);
      const remain = (L - x) * (W - x);
      return buildFill({
        stem: `一块长 ${L} 米、宽 ${W} 米的矩形空地，在空地上修建两条互相垂直、分别与边平行且宽度均为 x 米的小路，剩余部分的面积为 ${remain} 平方米，则小路的宽为 ______ 米。`,
        answers: [String(x), `${x}米`],
        wordSpec: { value: x, unit: '米', display: `${x} 米`, positive: true, max: W },
        explain: `解：剩余部分可拼成一个长为 (${L} − x) 米、宽为 (${W} − x) 米的矩形，\n列方程 (${L} − x)(${W} − x) = ${remain}，\n整理得 x² − ${L + W}x + ${L * W - remain} = 0，解得 x₁ = ${x}，x₂ = ${L + W - x}（不合题意舍去），\n所以小路的宽为 ${x} 米。`,
        level: 3, tag: '一元二次方程',
      });
    },
  },
  {
    id: 'quadHandshake', level: 2, tag: '一元二次方程',
    build(rng) {
      const n = randInt(rng, 5, 12);
      const m = n * (n - 1) / 2;
      return buildFill({
        stem: `某班同学聚会，每两人都握手一次，共握手 ${m} 次。设参加聚会的同学有 x 人，则 x = ______`,
        answers: [String(n), `${n}人`],
        wordSpec: { value: n, unit: '人', display: `${n} 人`, integer: true, positive: true, min: 2 },
        explain: `解：每两人握手一次，x 人共握手 x(x − 1)/2 次。\n列方程 x(x − 1)/2 = ${m}，即 x² − x − ${2 * m} = 0，\n解得 x₁ = ${n}，x₂ = ${1 - n}（舍去），所以参加聚会的同学有 ${n} 人。`,
        level: 2, tag: '一元二次方程',
      });
    },
  },
  {
    id: 'quadInfection', level: 2, tag: '一元二次方程',
    build(rng) {
      const x = randInt(rng, 4, 9);
      const y = 1 + x + x * x;
      return buildFill({
        stem: `有一个人患了流感，经过两轮传染后共有 ${y} 人患流感。若每轮传染中平均一个人传染 x 个人，则 x = ______`,
        answers: [String(x), `${x}人`],
        wordSpec: { value: x, unit: '人', display: `${x} 人`, integer: true, positive: true },
        explain: `解：第一轮后共有 (1 + x) 人患病，第二轮后共有 1 + x + x(1 + x) = (1 + x)² 人患病。\n列方程 (1 + x)² = ${y}，解得 x₁ = ${x}，x₂ = ${-x - 2}（舍去），所以 x = ${x}。`,
        level: 2, tag: '一元二次方程',
      });
    },
  },
  {
    id: 'quadSalesProfit', level: 3, tag: '一元二次方程',
    build(rng) {
      const x = randInt(rng, 1, 4);
      const profit = 20 * (100 - x * x);
      return buildFill({
        stem: `某商品每件进价 40 元，售价 50 元时每周可卖出 200 件。若每件降价 1 元，每周可多卖出 20 件。要使每周利润达到 ${profit} 元，每件应降价 x 元，则 x = ______`,
        answers: [`${x}`, `${x}元`],
        wordSpec: { value: x, unit: '元', display: `${x} 元`, positive: true, max: 10 },
        explain: `解：设每件降价 x 元，则每件利润为 (10 − x) 元，每周销量为 (200 + 20x) 件。\n列方程 (10 − x)(200 + 20x) = ${profit}，\n整理得 x² = ${100 - profit / 20}，解得 x = ${x}（负值舍去）。\n所以每件应降价 ${x} 元。`,
        level: 3, tag: '一元二次方程',
      });
    },
  },
  {
    id: 'parabolaTranslate', level: 2, tag: '二次函数',
    build(rng) {
      const a = pick(rng, [1, -1, 2]);
      const h = randInt(rng, -3, 3), k = randInt(rng, -3, 3);
      const m = randInt(rng, 1, 3), n = randInt(rng, 1, 3);
      return buildChoice(rng, {
        stem: `将抛物线 y = ${vertexForm(a, h, k)} 向左平移 ${m} 个单位长度，再向下平移 ${n} 个单位长度，所得抛物线的解析式为（ ）`,
        correct: `y = ${vertexForm(a, h - m, k - n)}`,
        wrongs: [
          `y = ${vertexForm(a, h + m, k - n)}`,
          `y = ${vertexForm(a, h - m, k + n)}`,
          `y = ${vertexForm(a, h + m, k + n)}`,
          `y = ${vertexForm(a, h - m, k - n + 1)}`,
        ],
        explain: `解：抛物线平移遵循“左加右减、上加下减”。\n向左平移 ${m} 个单位，括号内 x 变为 x + ${m}；向下平移 ${n} 个单位，常数项减 ${n}。\n所得解析式为 y = ${vertexForm(a, h - m, k - n)}。`,
        level: 2, tag: '二次函数',
      });
    },
  },
  {
    id: 'parabolaVertexForm', level: 2, tag: '二次函数',
    build(rng) {
      const h = pickNonZero(rng, -4, 4), k = randInt(rng, -4, 4);
      const b = -2 * h, c = h * h + k;
      return buildChoice(rng, {
        stem: `将二次函数 y = ${quadExpr(1, b, c)} 配方成顶点式，结果是（ ）`,
        correct: `y = ${vertexForm(1, h, k)}`,
        wrongs: [
          `y = ${vertexForm(1, -h, k)}`,
          `y = ${vertexForm(1, h, -k)}`,
          `y = ${vertexForm(1, h, k + 1)}`,
          `y = ${vertexForm(2, h, k)}`,
          `y = ${vertexForm(1, -h, -k)}`,
        ],
        explain: `解：${quadExpr(1, b, c)} = x² + ${num(b)}x + (${num(h)})² + ${num(k)}\n= (x ${h >= 0 ? '+' : '−'} ${Math.abs(h)})² ${k >= 0 ? '+' : '−'} ${Math.abs(k)}，\n所以顶点式为 y = ${vertexForm(1, h, k)}。`,
        level: 2, tag: '二次函数',
      });
    },
  },
  {
    id: 'parabolaMonotonic', level: 2, tag: '二次函数',
    build(rng) {
      const a = pick(rng, [1, 2, -1, -2]);
      const h = randInt(rng, -3, 3);
      const answer = a > 0 ? '增大' : '减小';
      const opts = ['增大', '减小', '先增大后减小', '保持不变'];
      return buildChoice(rng, {
        stem: `对于二次函数 y = ${vertexForm(a, h, 0)}，当 x > ${num(h)} 时，y 随 x 的增大而（ ）`,
        correct: answer,
        wrongs: opts.filter(x => x !== answer),
        explain: `解：该抛物线对称轴为直线 x = ${num(h)}，开口${a > 0 ? '向上' : '向下'}。\n当 x > ${num(h)} 时，在对称轴右侧，y 随 x 的增大而${answer}。`,
        level: 2, tag: '二次函数',
      });
    },
  },
  {
    id: 'parabolaRange', level: 2, tag: '二次函数',
    build(rng) {
      const h = randInt(rng, -2, 2), k = randInt(rng, -3, 3);
      const p = h + randInt(rng, -3, 3);
      const q = p + randInt(rng, 1, 4);
      const f = x => (x - h) * (x - h) + k;
      const minVal = (h >= p && h <= q) ? k : (h < p ? f(p) : f(q));
      const fmax = Math.max(f(p), f(q));
      return buildChoice(rng, {
        stem: `当 ${num(p)} ≤ x ≤ ${num(q)} 时，二次函数 y = ${vertexForm(1, h, k)} 的最小值为（ ）`,
        correct: String(minVal),
        wrongs: [String(k), String(f(p)), String(f(q)), String(fmax), String(minVal + 1), String(minVal + 2), String(minVal - 1)],
        explain: `解：抛物线开口向上，对称轴为 x = ${num(h)}，顶点坐标为 (${num(h)}, ${num(k)})。\n${h >= p && h <= q ? `对称轴在区间 [${num(p)}, ${num(q)}] 内，最小值为顶点纵坐标 ${minVal}。` : h < p ? `区间在对称轴右侧，y 随 x 增大而增大，x = ${num(p)} 时取最小值 ${minVal}。` : `区间在对称轴左侧，y 随 x 增大而减小，x = ${num(q)} 时取最小值 ${minVal}。`}`,
        level: 2, tag: '二次函数',
      });
    },
  },
  {
    id: 'inverseQuadrant', level: 1, tag: '反比例函数',
    build(rng) {
      const k = pickNonZero(rng, -8, 8);
      const all = ['第一、三象限', '第二、四象限', '第一、二象限', '第三、四象限'];
      const correct = k > 0 ? all[0] : all[1];
      return buildChoice(rng, {
        stem: `反比例函数 y = ${k}/x 的图象位于（ ）`,
        correct,
        wrongs: all.filter(x => x !== correct),
        explain: `解：反比例函数 y = k/x 中，k = ${k} ${k > 0 ? '> 0' : '< 0'}，所以图象位于${correct}。`,
        level: 1, tag: '反比例函数',
      });
    },
  },
  {
    id: 'inverseMonotonic', level: 1, tag: '反比例函数',
    build(rng) {
      const k = pickNonZero(rng, -8, 8);
      const ans = k > 0 ? '减小' : '增大';
      const opts = ['减小', '增大', '先减小后增大', '保持不变'];
      return buildChoice(rng, {
        stem: `对于反比例函数 y = ${k}/x，在每一个象限内，y 随 x 的增大而（ ）`,
        correct: ans,
        wrongs: opts.filter(x => x !== ans),
        explain: `解：k = ${k}，当 k > 0 时，在每一个象限内 y 随 x 的增大而减小；当 k < 0 时，在每一个象限内 y 随 x 的增大而增大。\n所以本题填“${ans}”。`,
        level: 1, tag: '反比例函数',
      });
    },
  },
  {
    id: 'inverseArea', level: 2, tag: '反比例函数',
    build(rng) {
      const k = pick(rng, [2, 4, 6, 8, 10, 12]);
      const ans = k / 2;
      return buildChoice(rng, {
        stem: `点 P 是反比例函数 y = ${k}/x 图象上一点，过点 P 作 PA ⊥ x 轴于点 A，则 △POA 的面积为（ ）`,
        correct: String(ans),
        wrongs: [String(k), String(2 * k), String(k / 4), String(ans + 1), String(k + 2)],
        explain: `解：设 P(x, y)，则 xy = ${k}。\nS△POA = ½ × OA × PA = ½ |xy| = ½ × ${k} = ${ans}。`,
        level: 2, tag: '反比例函数',
      });
    },
  },
  {
    id: 'probSimple', level: 1, tag: '概率初步',
    build(rng) {
      const r = randInt(rng, 2, 7), w = randInt(rng, 1, 5);
      const total = r + w;
      return buildChoice(rng, {
        stem: `不透明袋子里有 ${r} 个红球和 ${w} 个白球，它们除颜色外都相同。随机摸出一个球，摸到红球的概率是（ ）`,
        correct: fracStr(r, total),
        wrongs: [fracStr(w, total), fracStr(r, w), fracStr(1, total), fracStr(r, total + 1), fracStr(w, r)],
        explain: `解：袋中共有 ${total} 个球，其中红球 ${r} 个，摸到红球的概率为 ${fracStr(r, total)}。`,
        level: 1, tag: '概率初步',
      });
    },
  },
  {
    id: 'probTwoBalls', level: 2, tag: '概率初步',
    build(rng) {
      const specs = [[2, 2], [3, 1], [3, 2], [4, 2], [2, 1], [4, 1]];
      const [a, b] = pick(rng, specs);
      const total = a + b;
      const ways = comb2(total);
      const same = comb2(a) + comb2(b);
      return buildChoice(rng, {
        stem: `不透明袋子里有 ${a} 个红球和 ${b} 个白球，它们除颜色外都相同。从中同时摸出两个球，则两个球颜色相同的概率是（ ）`,
        correct: fracStr(same, ways),
        wrongs: [fracStr(a, total), fracStr(b, total), fracStr(1, total), fracStr(1, 2), fracStr(2, 3), fracStr(1, 3), fracStr(a * b, ways), fracStr(1, 4), fracStr(3, 4), fracStr(1, 5)],
        explain: `解：共有 ${total} 个球，同时摸出两个球的方法数为 C(${total},2) = ${ways} 种。\n两个球同色的方法数为 C(${a},2) + C(${b},2) = ${comb2(a)} + ${comb2(b)} = ${same} 种。\n所以概率为 ${same}/${ways} = ${fracStr(same, ways)}。`,
        level: 2, tag: '概率初步',
      });
    },
  },
  {
    id: 'circleArcLength', level: 2, tag: '圆',
    build(rng) {
      const r = pick(rng, [3, 4, 6, 8, 10, 12]);
      const n = pick(rng, [60, 90, 120, 180]);
      const ans = piTerm(r * n, 180);
      return buildChoice(rng, {
        stem: `在半径为 ${r} 的圆中，${n}° 的圆心角所对的弧长为（ ）`,
        correct: ans,
        wrongs: [piTerm(r * n, 90), piTerm(r * n, 360), piTerm(r * r * n, 360), piTerm(2 * r * n, 180), piTerm(r * n, 60)],
        explain: `解：弧长公式 l = nπr/180 = ${n} × π × ${r} / 180 = ${ans}。`,
        level: 2, tag: '圆',
      });
    },
  },
  {
    id: 'circleSectorArea', level: 2, tag: '圆',
    build(rng) {
      const r = pick(rng, [3, 4, 6, 8, 10, 12]);
      const n = pick(rng, [60, 90, 120, 180]);
      const ans = piTerm(r * r * n, 360);
      return buildChoice(rng, {
        stem: `在半径为 ${r} 的圆中，圆心角为 ${n}° 的扇形的面积为（ ）`,
        correct: ans,
        wrongs: [piTerm(r * r * n, 180), piTerm(r * r * n, 720), piTerm(r * n, 180), piTerm(r * r * n, 90), piTerm(r * r * n, 240)],
        explain: `解：扇形面积公式 S = nπr²/360 = ${n} × π × ${r}² / 360 = ${ans}。`,
        level: 2, tag: '圆',
      });
    },
  },
  {
    id: 'circleCyclicQuad', level: 1, tag: '圆',
    build(rng) {
      let A = randInt(rng, 55, 125);
      if (A === 90) A = 80;
      const ans = 180 - A;
      return buildChoice(rng, {
        stem: `四边形 ABCD 内接于 ⊙O，若 ∠A = ${A}°，则 ∠C 的度数是（ ）`,
        correct: `${ans}°`,
        wrongs: [`${A}°`, `${90 + A}°`, `${360 - A}°`, `${Math.abs(90 - A)}°`, `${2 * A}°`],
        explain: `解：圆内接四边形的对角互补，所以 ∠A + ∠C = 180°。\n∠C = 180° − ${A}° = ${ans}°。`,
        level: 1, tag: '圆',
      });
    },
  },
  {
    id: 'pointCircleRelation', level: 1, tag: '圆',
    build(rng) {
      const r = randInt(rng, 3, 8);
      const mode = pick(rng, [-1, 0, 1]);
      const d = mode < 0 ? r - 1 : mode === 0 ? r : r + 1;
      const labels = ['点在圆内', '点在圆上', '点在圆外', '无法确定'];
      const correct = mode < 0 ? labels[0] : mode === 0 ? labels[1] : labels[2];
      return buildChoice(rng, {
        stem: `已知 ⊙O 的半径为 ${r}，点 P 到圆心 O 的距离 OP = ${d}，则点 P 与 ⊙O 的位置关系是（ ）`,
        correct,
        wrongs: labels.filter(x => x !== correct),
        explain: `解：比较 OP 与半径 r：OP = ${d}，r = ${r}。\n${mode < 0 ? 'OP < r，点在圆内。' : mode === 0 ? 'OP = r，点在圆上。' : 'OP > r，点在圆外。'}`,
        level: 1, tag: '圆',
      });
    },
  },
  {
    id: 'lineCircleRelation', level: 1, tag: '圆',
    build(rng) {
      const r = randInt(rng, 3, 8);
      const mode = pick(rng, [-1, 0, 1]);
      const d = mode < 0 ? r - 1 : mode === 0 ? r : r + 1;
      const labels = ['相交', '相切', '相离', '无法确定'];
      const correct = mode < 0 ? labels[0] : mode === 0 ? labels[1] : labels[2];
      return buildChoice(rng, {
        stem: `已知 ⊙O 的半径为 ${r}，圆心 O 到直线 l 的距离为 ${d}，则直线 l 与 ⊙O 的位置关系是（ ）`,
        correct,
        wrongs: labels.filter(x => x !== correct),
        explain: `解：圆心到直线的距离 d = ${d}，半径 r = ${r}。\n${mode < 0 ? 'd < r，直线与圆相交。' : mode === 0 ? 'd = r，直线与圆相切。' : 'd > r，直线与圆相离。'}`,
        level: 1, tag: '圆',
      });
    },
  },
  {
    id: 'symmetryOrigin', level: 1, tag: '坐标与旋转',
    build(rng) {
      const a = pickNonZero(rng, -6, 6), b = pickNonZero(rng, -6, 6);
      const pt = (x, y) => `(${num(x)}, ${num(y)})`;
      return buildChoice(rng, {
        stem: `在平面直角坐标系中，点 P${pt(a, b)} 关于原点对称的点的坐标是（ ）`,
        correct: pt(-a, -b),
        wrongs: [pt(a, -b), pt(-a, b), pt(b, a), pt(-b, a), pt(a + 1, b)],
        explain: `解：关于原点对称的点的横、纵坐标都互为相反数，所以点 (${num(a)}, ${num(b)}) 关于原点的对称点为 (${num(-a)}, ${num(-b)})。`,
        level: 1, tag: '坐标与旋转',
      });
    },
  },
  {
    id: 'rotateCoord', level: 2, tag: '坐标与旋转',
    build(rng) {
      const a = pickNonZero(rng, -6, 6), b = pickNonZero(rng, -6, 6);
      const ccw = rng() < 0.5;
      const pt = (x, y) => `(${num(x)}, ${num(y)})`;
      const ans = ccw ? pt(-b, a) : pt(b, -a);
      return buildChoice(rng, {
        stem: `将点 P${pt(a, b)} 绕原点 O ${ccw ? '逆时针' : '顺时针'}旋转 90° 后得到点 P′，则点 P′ 的坐标是（ ）`,
        correct: ans,
        wrongs: [pt(b, -a), pt(-b, a), pt(-a, -b), pt(a, -b), pt(b, a), pt(a + 1, b), pt(a, b + 1), pt(-a, b)],
        explain: `解：绕原点旋转 90°，${ccw ? '逆时针' : '顺时针'}旋转时坐标变化规律为 ${ccw ? '(x, y) → (−y, x)' : '(x, y) → (y, −x)'}。\n所以点 (${num(a)}, ${num(b)}) 旋转后为 ${ans}。`,
        level: 2, tag: '坐标与旋转',
      });
    },
  },
  {
    id: 'factorizeQuadratic', level: 1, tag: '代数基础',
    build(rng) {
      let p, q;
      do { p = pickNonZero(rng, -5, 5); q = pickNonZero(rng, -5, 5); } while (p === q || Math.abs(p) === Math.abs(q));
      return buildChoice(rng, {
        stem: `把多项式 ${quadExpr(1, p + q, p * q)} 分解因式，结果是（ ）`,
        correct: factorStr(p, q),
        wrongs: [factorStr(-p, -q), factorStr(p, -q), factorStr(-p, q), `(x + ${p + q})(x + ${p * q})`, `(x + ${p})(x + ${q + 1})`],
        explain: `解：因为 (${num(p)}) + (${num(q)}) = ${num(p + q)}，(${num(p)}) × (${num(q)}) = ${num(p * q)}，\n所以 ${quadExpr(1, p + q, p * q)} = ${factorStr(p, q)}。`,
        level: 1, tag: '代数基础',
      });
    },
  },
  {
    id: 'sqrtSimplify', level: 1, tag: '代数基础',
    build(rng) {
      const a = randInt(rng, 2, 6);
      const b = pick(rng, [2, 3, 5, 6, 7, 10]);
      const rad = a * a * b;
      return buildChoice(rng, {
        stem: `化简：√${rad} =（ ）`,
        correct: `${a}√${b}`,
        wrongs: [`${a * a}√${b}`, `${a}√${b * b}`, `${a * b}`, `√${a * b}`, `${a}√${b + 1}`],
        explain: `解：√${rad} = √(${a}² × ${b}) = ${a}√${b}。`,
        level: 1, tag: '代数基础',
      });
    },
  },
];

for (const tpl of EXTRA_TEMPLATES) registerQuestionGenerator('math', tpl);


// ---------- 统一抽取入口 ----------
export function getGenerators(subject = 'math') {
  return (generatorRegistry[subject] || []).slice();
}

export function generateQuestions(opts = {}) {
  const { subject = 'math', count = 10, seed, level = 0, tags = null } = opts;
  const rng = createRng(seed);
  const all = generatorRegistry[subject] || [];
  let pool = all.filter(t =>
    (!level || t.level === level) &&
    (!tags || (Array.isArray(tags) ? tags.includes(t.tag) : t.tag === tags))
  );
  if (!pool.length) pool = all;
  const out = [];
  const seen = new Set();
  let order = shuffleRng(rng, pool);
  let guard = 0;
  while (out.length < count && pool.length && guard < count * 40) {
    if (!order.length) order = shuffleRng(rng, pool);
    const tpl = order.shift();
    guard++;
    const q = tpl.build(rng);
    if (!q || seen.has(q.stem)) continue;
    seen.add(q.stem);
    const id = `gen-${subject}-${tpl.id}-${hashStr(q.stem + '|' + (q.answer || (q.answers || [])[0] || ''))}`;
    out.push({
      ...q,
      id, subject, generated: true,
      level: q.level || tpl.level || 2,
      tag: q.tag || tpl.tag || '自动出题',
      chapter: 0, chapterTitle: '自动出题',
    });
  }
  return out;
}

export function generateMathQuestions(opts = {}) {
  return generateQuestions({ subject: 'math', ...opts });
}
