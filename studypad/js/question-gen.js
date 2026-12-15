// 通用题目生成器：按学科注册模板，可被 App 内部（随机出题/试卷/工具）和脚本复用。
// 输出题目结构与现有题库一致：{ id, type, stem, options/answer 或 answers, explain, level, tag, fig, generated, subject }
import {
  figParabola, figHyperbola, figPointRotation, figCircleChord,
  figInscribedAngle, figDiameterTriangle, figTangent, figSector,
  figRegularPolygon, figLineCircle,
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

for (const tpl of MATH_TEMPLATES) registerQuestionGenerator('math', tpl);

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
