// 化学反应器：化学式解析、相对分子质量、化学方程式自动配平、常见反应类型判断、知识库检索
// 纯函数模块，可单测；不依赖 DOM。

// 常用元素相对原子质量（初中阶段够用；超出范围的元素会提示不支持）
export const ATOMIC_MASS = {
  H: 1, He: 4, Li: 7, Be: 9, B: 11, C: 12, N: 14, O: 16, F: 19, Ne: 20,
  Na: 23, Mg: 24, Al: 27, Si: 28, P: 31, S: 32, Cl: 35.5, Ar: 40, K: 39, Ca: 40,
  Sc: 45, Ti: 48, V: 51, Cr: 52, Mn: 55, Fe: 56, Co: 59, Ni: 59, Cu: 64, Zn: 65,
  Ga: 70, Ge: 73, As: 75, Se: 79, Br: 80, Kr: 84, Rb: 85, Sr: 88, Y: 89, Zr: 91,
  Nb: 93, Mo: 96, Ag: 108, Cd: 112, In: 115, Sn: 119, Sb: 122, Te: 128, I: 127, Xe: 131,
  Cs: 133, Ba: 137, La: 139, Ce: 140, W: 184, Pt: 195, Au: 197, Hg: 201, Pb: 207, Bi: 209, U: 238,
};

export function parseFormula(input) {
  const s = String(input || '').trim().replace(/\s+/g, '');
  if (!s) throw new Error('请输入化学式');
  if (/[·•]/.test(s)) throw new Error('暂不支持结晶水合物（含 ·），请拆开输入');
  let i = 0;
  const readNumber = () => {
    let num = '';
    while (i < s.length && /[0-9]/.test(s[i])) { num += s[i]; i++; }
    if (num === '') return 1;
    if (num.startsWith('0')) throw new Error('化学式里的下标应为正整数');
    return Number(num);
  };
  const parseGroup = (inParen) => {
    const counts = {};
    let any = false;
    while (i < s.length) {
      const ch = s[i];
      if (ch === ')') {
        if (!inParen) throw new Error('括号不匹配');
        break;
      }
      if (ch === '(') {
        i++;
        const sub = parseGroup(true);
        if (s[i] !== ')') throw new Error('括号不匹配');
        i++;
        const n = readNumber();
        for (const [k, v] of Object.entries(sub)) counts[k] = (counts[k] || 0) + v * n;
        any = true;
      } else if (/[A-Z]/.test(ch)) {
        let el = ch; i++;
        while (i < s.length && /[a-z]/.test(s[i])) { el += s[i]; i++; }
        if (!(el in ATOMIC_MASS)) throw new Error(`不支持的相对原子质量：${el}（或元素符号写错了）`);
        const n = readNumber();
        counts[el] = (counts[el] || 0) + n;
        any = true;
      } else if (/[a-z]/.test(ch)) {
        throw new Error(`元素符号首字母要大写，例如 H2O`);
      } else {
        throw new Error(`化学式里有无法识别的字符：${ch}`);
      }
    }
    if (!any) throw new Error('化学式格式不正确');
    return counts;
  };
  const counts = parseGroup(false);
  if (i < s.length) throw new Error('化学式格式不正确');
  return counts;
}

const gcd = (a, b) => {
  a = Math.abs(a); b = Math.abs(b);
  while (b) { const t = a % b; a = b; b = t; }
  return a || 1;
};

function ratioString(masses) {
  const ints = masses.map(m => Math.round(m * 2));
  let g = 0;
  for (const x of ints) g = gcd(g, x);
  const base = ints.map(x => x / (g || 1));
  const allEven = base.every(x => x % 2 === 0);
  return base.map(x => String(allEven ? x / 2 : x)).join(' : ');
}

export function formulaInfo(input) {
  const formula = String(input || '').trim().replace(/\s+/g, '');
  const counts = parseFormula(formula);
  const entries = Object.entries(counts);
  let mr = 0;
  for (const [el, n] of entries) mr += ATOMIC_MASS[el] * n;
  mr = Math.round(mr * 100) / 100;
  const elements = entries.map(([el, n]) => {
    const mass = Math.round(ATOMIC_MASS[el] * n * 100) / 100;
    return {
      el, count: n, atomicMass: ATOMIC_MASS[el], mass,
      percent: Math.round((mass / mr) * 10000) / 100,
    };
  });
  return {
    formula, counts, elements, mr,
    ratio: ratioString(elements.map(e => e.mass)),
    ratioElements: elements.map(e => e.el),
  };
}

// ---------- 分数运算（配平用） ----------
const fr = (n, d = 1) => {
  if (d < 0) { n = -n; d = -d; }
  const g = gcd(n, d);
  return [n / g, d / g];
};
const fAdd = (a, b) => fr(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
const fSub = (a, b) => fr(a[0] * b[1] - b[0] * a[1], a[1] * b[1]);
const fMul = (a, b) => fr(a[0] * b[0], a[1] * b[1]);
const fDiv = (a, b) => fr(a[0] * b[1], a[1] * b[0]);

function splitEquation(input) {
  const s = String(input || '').trim().replace(/[↑↓]/g, '');
  if (!s) throw new Error('请输入化学方程式');
  // 带条件的箭头：—点燃→ / —MnO2→ / --Δ-->
  const cm = s.match(/(?:—|-{1,2})([^—\-=+→>]+?)(?:→|->)/);
  if (cm) {
    const parts = s.split(cm[0]);
    if (parts.length !== 2) throw new Error('方程式只能有一个连接符（= 或 →）');
    return { left: parts[0].trim(), right: parts[1].trim(), condition: cm[1].trim(), sep: '=' };
  }
  const m = s.match(/==|=|→|->|＝/);
  if (!m) throw new Error('方程式中间要用 = 或 → 连接，例如：H2 + O2 = H2O');
  const idx = s.indexOf(m[0]);
  const left = s.slice(0, idx).trim();
  const right = s.slice(idx + m[0].length).trim();
  if (!left || !right) throw new Error('方程式左右两边都不能为空');
  return { left, right, condition: '', sep: '=' };
}

function parseSide(str) {
  const terms = String(str).split(/\s*\+\s*/).map(x => x.trim()).filter(Boolean);
  if (!terms.length) throw new Error('有一边是空的');
  return terms.map(term => {
    const cleaned = term.replace(/\((s|l|g|aq)\)$/i, '').trim();
    const m = cleaned.match(/^(\d+)?\s*([A-Z][A-Za-z0-9()]*)$/);
    if (!m) throw new Error(`无法识别：${term}`);
    const coeff = m[1] ? Number(m[1]) : 1;
    if (!Number.isInteger(coeff) || coeff <= 0) throw new Error(`系数应为正整数：${term}`);
    const counts = parseFormula(m[2]);
    let mr = 0;
    for (const [el, n] of Object.entries(counts)) mr += ATOMIC_MASS[el] * n;
    return { formula: m[2], inputCoeff: coeff, counts, mr: Math.round(mr * 100) / 100 };
  });
}

function solveNullspace(matrix, n) {
  const m = matrix.length;
  const M = matrix.map(row => row.map(x => fr(x, 1)));
  let r = 0;
  const pivots = [];
  for (let c = 0; c < n && r < m; c++) {
    let pr = -1;
    for (let i = r; i < m; i++) if (M[i][c][0] !== 0) { pr = i; break; }
    if (pr < 0) continue;
    [M[r], M[pr]] = [M[pr], M[r]];
    const pv = M[r][c];
    for (let j = c; j < n; j++) M[r][j] = fDiv(M[r][j], pv);
    for (let i = 0; i < m; i++) {
      if (i === r) continue;
      const f = M[i][c];
      if (f[0] === 0) continue;
      for (let j = c; j < n; j++) M[i][j] = fSub(M[i][j], fMul(f, M[r][j]));
    }
    pivots.push(c);
    r++;
  }
  const free = [];
  for (let c = 0; c < n; c++) if (!pivots.includes(c)) free.push(c);
  if (free.length === 0) throw new Error('无法配平：左右两边原子数不可能相等，请检查化学式');
  if (free.length > 1) throw new Error('无法确定唯一配平（可能是多个反应混在一起）');
  const x = Array.from({ length: n }, () => fr(0, 1));
  x[free[0]] = fr(1, 1);
  for (let i = pivots.length - 1; i >= 0; i--) {
    const pc = pivots[i];
    let sum = fr(0, 1);
    for (let c = pc + 1; c < n; c++) sum = fAdd(sum, fMul(M[i][c], x[c]));
    x[pc] = fSub(fr(0, 1), sum);
  }
  // 化为最简整数
  let lcm = 1;
  for (const f of x) {
    if (f[1] === 0) throw new Error('无法配平');
    lcm = lcm / gcd(lcm, f[1]) * f[1];
  }
  let ints = x.map(f => Math.round(f[0] * lcm / f[1]));
  if (ints.some(v => v === 0)) throw new Error('无法配平：出现了系数 0');
  const allNeg = ints.every(v => v < 0);
  const allPos = ints.every(v => v > 0);
  if (!allNeg && !allPos) throw new Error('无法配平：同一物质在左右两边重复出现，请检查方程式');
  if (allNeg) ints = ints.map(v => -v);
  let g = 0;
  for (const v of ints) g = gcd(g, v);
  return ints.map(v => v / g);
}

const formulaElementCount = (formula) => Object.keys(parseFormula(formula)).length;

function guessType(reactants, products) {
  if (reactants.length > 1 && products.length === 1) return '化合反应';
  if (reactants.length === 1 && products.length > 1) return '分解反应';
  if (reactants.length === 2 && products.length === 2) {
    const elemR = reactants.some(x => formulaElementCount(x.formula) === 1);
    const elemP = products.some(x => formulaElementCount(x.formula) === 1);
    if (elemR && elemP) return '置换反应';
    if (!elemR && !elemP) return '复分解反应';
  }
  return '';
}

export function balanceEquation(input) {
  try {
    const { left, right, condition } = splitEquation(input);
    const L = parseSide(left);
    const R = parseSide(right);
    const all = [...L, ...R];
    const elements = [];
    for (const t of all) for (const el of Object.keys(t.counts)) if (!elements.includes(el)) elements.push(el);
    if (!elements.length) throw new Error('方程式里没有元素');
    // 行：元素；列：物质；反应物为正，生成物为负
    const matrix = elements.map(el => all.map((t, idx) => (idx < L.length ? 1 : -1) * (t.counts[el] || 0)));
    const coeffs = solveNullspace(matrix, all.length);
    const terms = all.map((t, i) => ({ ...t, side: i < L.length ? 'left' : 'right', coeff: coeffs[i] }));
    const fmt = t => `${t.coeff > 1 ? t.coeff : ''}${t.formula}`;
    const balanced = `${L.map((t, i) => fmt(terms[i])).join(' + ')} = ${R.map((t, i) => fmt(terms[L.length + i])).join(' + ')}`;
    // 输入里是否已经写成配平系数
    const inL = L.map(t => t.inputCoeff);
    const inR = R.map(t => t.inputCoeff);
    const outL = coeffs.slice(0, L.length);
    const outR = coeffs.slice(L.length);
    const same = arr => arr.every((v, i) => v === arr[0]) && arr[0] === (inL.concat(inR).every(v => v === 1) ? 1 : arr[0]);
    const already = inL.every((v, i) => v === outL[i]) && inR.every((v, i) => v === outR[i]);
    void same;
    return {
      ok: true,
      balanced,
      condition,
      already,
      type: guessType(L, R),
      terms: terms.map(t => ({ ...t, totalMass: Math.round(t.mr * t.coeff * 100) / 100 })),
      massRatio: ratioString(terms.map(t => t.mr * t.coeff)),
      elements,
      matrix,
    };
  } catch (e) {
    return { ok: false, error: (e && e.message) || '解析失败' };
  }
}

// 在化学知识库里找包含指定化学式（或方程式里的物质）的知识点和题目
export function searchKnowledge(units, terms) {
  const list = (Array.isArray(terms) ? terms : [terms])
    .map(t => String(t || '').trim())
    .filter(Boolean);
  if (!list.length) return { points: [], questions: [] };
  const norm = s => String(s || '')
    .replace(/[\u2080-\u2089]/g, ch => String(ch.charCodeAt(0) - 0x2080))
    .replace(/[\u2070\u00b9\u00b2\u00b3\u2074-\u2079]/g, ch => ({ '\u2070': '0', '\u00b9': '1', '\u00b2': '2', '\u00b3': '3', '\u2074': '4', '\u2075': '5', '\u2076': '6', '\u2077': '7', '\u2078': '8', '\u2079': '9' }[ch] || ch))
    .replace(/\s+/g, '');
  const hit = text => {
    const nt = norm(text);
    return list.some(term => {
      const t = norm(term);
      if (!t) return false;
      const esc = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`(^|[^A-Za-z0-9])${esc}(?![A-Za-z0-9])`, 'i');
      return re.test(nt);
    });
  };
  const points = [];
  const questions = [];
  for (const u of units || []) {
    for (const p of u.points || []) {
      if (hit(p)) points.push({ unit: u.unit, unitTitle: u.title, text: p });
    }
    for (const q of u.questions || []) {
      if (hit([q.stem, q.answer, q.explain].join(' '))) {
        questions.push({ unit: u.unit, unitTitle: u.title, id: q.id, kind: q.kind, levelName: q.levelName, stem: q.stem, answer: q.answer, explain: q.explain });
      }
    }
  }
  return { points, questions };
}

// ---------- 常见反应库与自动补全 ----------
export const REACTION_LIBRARY = [
  '2Mg + O2 —点燃→ 2MgO',
  '4P + 5O2 —点燃→ 2P2O5',
  'S + O2 —点燃→ SO2',
  'C + O2 —点燃→ CO2',
  '2C + O2 —点燃→ 2CO',
  '3Fe + 2O2 —点燃→ Fe3O4',
  '2H2 + O2 —点燃→ 2H2O',
  '2H2O2 —MnO2→ 2H2O + O2↑',
  '2KMnO4 —Δ→ K2MnO4 + MnO2 + O2↑',
  '2KClO3 —MnO2,Δ→ 2KCl + 3O2↑',
  '2H2O —通电→ 2H2↑ + O2↑',
  '2HgO —Δ→ 2Hg + O2↑',
  'CaCO3 + 2HCl = CaCl2 + H2O + CO2↑',
  'CO2 + Ca(OH)2 = CaCO3↓ + H2O',
  'CO2 + H2O = H2CO3',
  'CO2 + C —高温→ 2CO',
  '2CO + O2 —点燃→ 2CO2',
  'CO + CuO —Δ→ Cu + CO2',
  'CH4 + 2O2 —点燃→ CO2 + 2H2O',
  'C2H5OH + 3O2 —点燃→ 2CO2 + 3H2O',
  'C + 2CuO —高温→ 2Cu + CO2↑',
  'H2 + CuO —Δ→ Cu + H2O',
  'Fe + CuSO4 = FeSO4 + Cu',
  'C + CO2 —高温→ 2CO',
  'CaO + H2O = Ca(OH)2',
  'CaCO3 —高温→ CaO + CO2↑',
  'NaOH + HCl = NaCl + H2O',
  'Na2CO3 + 2HCl = 2NaCl + H2O + CO2↑',
  'Fe + 2HCl = FeCl2 + H2↑',
  'Zn + H2SO4 = ZnSO4 + H2↑',
  'Mg + 2HCl = MgCl2 + H2↑',
  'CuO + 2HCl = CuCl2 + H2O',
  'Fe2O3 + 6HCl = 2FeCl3 + 3H2O',
  'Na2CO3 + Ca(OH)2 = CaCO3↓ + 2NaOH',
];

let _libCache = null;
function libraryEntries() {
  if (_libCache) return _libCache;
  const out = [];
  for (const raw of REACTION_LIBRARY) {
    const r = balanceEquation(raw);
    if (!r.ok) continue;
    const reactants = r.terms.filter(t => t.side === 'left').map(t => t.formula);
    const products = r.terms.filter(t => t.side === 'right').map(t => t.formula);
    out.push({
      raw, balanced: r.balanced, condition: r.condition, type: r.type,
      reactants, products,
      rKey: [...reactants].sort().join('+'),
      allKey: [...new Set([...reactants, ...products])].sort().join('+'),
    });
  }
  _libCache = out;
  return out;
}

// 给一段“反应物/化学式”自动补全常见反应结果
// 返回 { ok, mode: 'complete'|'reactants'|'formula', candidates: [{ balanced, condition, type }], error? }
export function suggestReactions(input) {
  const s = String(input || '').trim().replace(/[↑↓]/g, '');
  if (!s) return { ok: false, error: '先输入化学式或反应物' };
  try {
    const hasArrow = /[=＝→]|->|—[^—]*→/.test(s);
    if (hasArrow) {
      const cm = s.match(/(?:—|-{1,2})([^—\-=+→>]+?)(?:→|->)/);
      let left, right, condition = '';
      if (cm) {
        const parts = s.split(cm[0]);
        if (parts.length !== 2) throw new Error('方程式只能有一个连接符（= 或 →）');
        left = parts[0].trim(); right = parts[1].trim(); condition = cm[1].trim();
      } else {
        const m = s.match(/==|=|→|->|＝/);
        const idx = s.indexOf(m[0]);
        left = s.slice(0, idx).trim(); right = s.slice(idx + m[0].length).trim();
      }
      if (right) {
        const r = balanceEquation(s);
        if (!r.ok) return { ok: false, error: r.error };
        return { ok: true, mode: 'complete', candidates: [{ balanced: r.balanced, condition: r.condition || condition, type: r.type }] };
      }
      // 只有反应物，右边为空：按反应物集合匹配
      const reactants = parseSide(left).map(t => t.formula);
      const key = [...new Set(reactants)].sort().join('+');
      const set = new Set(reactants);
      const cands = libraryEntries()
        .filter(e => e.rKey === key || (e.reactants.length === set.size && e.reactants.every(f => set.has(f))))
        .slice(0, 6)
        .map(e => ({ balanced: e.balanced, condition: e.condition, type: e.type }));
      if (!cands.length) return { ok: false, error: `反应库里没有找到「${left}」对应的反应，请把生成物写完整` };
      return { ok: true, mode: 'reactants', candidates: cands };
    }
    // 没写连接符：可能是单个化学式或若干个反应物
    const side = parseSide(s);
    const formulas = [...new Set(side.map(t => t.formula))];
    const set = new Set(formulas);
    if (formulas.length === 1) {
      const f = formulas[0];
      const cands = libraryEntries()
        .filter(e => e.reactants.includes(f) || e.products.includes(f))
        .sort((a, b) => Number(b.reactants.includes(f)) - Number(a.reactants.includes(f)))
        .slice(0, 6)
        .map(e => ({ balanced: e.balanced, condition: e.condition, type: e.type }));
      if (!cands.length) return { ok: false, error: `反应库里没有找到含 ${f} 的反应，可以写成完整方程式（反应物 = 生成物）` };
      return { ok: true, mode: 'formula', candidates: cands };
    }
    const cands = libraryEntries()
      .filter(e => e.reactants.length === set.size && e.reactants.every(f => set.has(f)))
      .slice(0, 6)
      .map(e => ({ balanced: e.balanced, condition: e.condition, type: e.type }));
    if (!cands.length) return { ok: false, error: '反应库里没有找到匹配的反应，请把生成物写完整或用 = 连接' };
    return { ok: true, mode: 'reactants', candidates: cands };
  } catch (e) {
    return { ok: false, error: (e && e.message) || '解析失败' };
  }
}

// ---------- 自动大写：把输入的化学式/方程式规范成标准大小写 ----------
const ELEMENT_SYMBOLS = [
  'H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne', 'Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'Ar',
  'K', 'Ca', 'Sc', 'Ti', 'V', 'Cr', 'Mn', 'Fe', 'Co', 'Ni', 'Cu', 'Zn', 'Ga', 'Ge', 'As', 'Se', 'Br', 'Kr',
  'Rb', 'Sr', 'Y', 'Zr', 'Nb', 'Mo', 'Tc', 'Ru', 'Rh', 'Pd', 'Ag', 'Cd', 'In', 'Sn', 'Sb', 'Te', 'I', 'Xe',
  'Cs', 'Ba', 'La', 'Ce', 'Pr', 'Nd', 'Pm', 'Sm', 'Eu', 'Gd', 'Tb', 'Dy', 'Ho', 'Er', 'Tm', 'Yb', 'Lu',
  'Hf', 'Ta', 'W', 'Re', 'Os', 'Ir', 'Pt', 'Au', 'Hg', 'Tl', 'Pb', 'Bi', 'Po', 'At', 'Rn', 'Fr', 'Ra',
  'Ac', 'Th', 'Pa', 'U', 'Np', 'Pu', 'Am', 'Cm', 'Bk', 'Cf',
];
const ELEMENT_SET = new Set(ELEMENT_SYMBOLS);
// 两个字母都可能拆成单字母元素时，优先按两字母元素符号处理（如 Na / Ca / Fe）
const PREFER_TWO = new Set(['He', 'Li', 'Be', 'Ne', 'Na', 'Mg', 'Al', 'Si', 'Cl', 'Ar', 'Ca', 'Mn', 'Fe', 'Ni', 'Cu', 'Zn',
  'Br', 'Ag', 'Sn', 'Ba', 'Pt', 'Au', 'Hg', 'Pb', 'Sr', 'Li', 'Kr', 'Xe', 'Rb', 'Cs', 'Se', 'As', 'Ge', 'Ga', 'Sc', 'Ti', 'Cr']);
const COMMON_FORMULAS = [
  'H2O', 'H2O2', 'O2', 'O3', 'H2', 'N2', 'CO', 'CO2', 'CO3', 'H2CO3', 'CH4', 'C2H5OH', 'CH3OH', 'CH3COOH',
  'C6H12O6', 'SO2', 'SO3', 'SO4', 'H2SO4', 'H2SO3', 'H2S', 'NO', 'NO2', 'N2O', 'NO3', 'NH3', 'NH4', 'HNO3',
  'NH4NO3', 'NH4Cl', 'NH4HCO3', '(NH4)2SO4', 'HCl', 'HClO', 'HClO3', 'KClO3', 'KCl', 'KMnO4', 'K2MnO4',
  'MnO2', 'MnO4', 'Cl2', 'ClO2', 'P', 'P2O5', 'PO4', 'CaO', 'Ca(OH)2', 'CaCO3', 'CaCl2', 'CaSO4',
  'Ca(HCO3)2', 'Ca3(PO4)2', 'CaHPO4', 'Na', 'NaCl', 'NaOH', 'Na2CO3', 'NaHCO3', 'Na2O', 'Na2O2', 'Na2SO4',
  'NaNO3', 'Na2SiO3', 'K', 'KOH', 'K2CO3', 'K2SO4', 'KNO3', 'K2O', 'Mg', 'MgO', 'Mg(OH)2', 'MgCl2', 'MgSO4',
  'MgCO3', 'Al', 'Al2O3', 'Al(OH)3', 'AlCl3', 'Al2(SO4)3', 'Fe', 'FeO', 'Fe2O3', 'Fe3O4', 'Fe(OH)2',
  'Fe(OH)3', 'FeCl2', 'FeCl3', 'FeSO4', 'Fe2(SO4)3', 'FeS', 'Cu', 'CuO', 'Cu2O', 'Cu(OH)2', 'CuSO4',
  'CuCl2', 'CuCO3', 'Cu2(OH)2CO3', 'Cu(NO3)2', 'Zn', 'ZnO', 'ZnSO4', 'ZnCl2', 'ZnCO3', 'Ag', 'AgNO3',
  'AgCl', 'Ag2O', 'Ba', 'BaO', 'Ba(OH)2', 'BaCl2', 'BaSO4', 'BaCO3', 'Ba(NO3)2', 'Hg', 'HgO', 'Au', 'Pt',
  'SiO2', 'Si', 'C', 'S', 'I2', 'Br2', 'H2SiO3', 'CaC2',
];
let _canonCache = null;
function canonMap() {
  if (_canonCache) return _canonCache;
  const map = {};
  const add = f => { if (f && /^[A-Za-z0-9()]+$/.test(f)) map[f.toLowerCase()] = f; };
  for (const f of COMMON_FORMULAS) add(f);
  for (const raw of REACTION_LIBRARY) {
    const m = String(raw).match(/[A-Z][A-Za-z0-9()]*/g) || [];
    for (const f of m) add(f);
  }
  _canonCache = map;
  return map;
}
function fallbackFormula(run) {
  const s = run.toLowerCase();
  let out = '', i = 0;
  while (i < s.length) {
    const one = s[i].toUpperCase();
    const two = i + 1 < s.length ? s[i].toUpperCase() + s[i + 1] : '';
    const can1 = ELEMENT_SET.has(one);
    const can2 = two.length === 2 && ELEMENT_SET.has(two);
    let take2 = false;
    if (can2 && !can1) take2 = true;
    else if (can2 && can1) take2 = PREFER_TWO.has(two);
    if (take2) { out += two; i += 2; } else { out += one; i += 1; }
  }
  return out;
}
function normalizeChemToken(tok) {
  let trail = '';
  if (/[↑↓]$/.test(tok)) { trail = tok.slice(-1); tok = tok.slice(0, -1); }
  const lm = tok.match(/^\d+/);
  const lead = lm ? lm[0] : '';
  const body = lm ? tok.slice(lead.length) : tok;
  if (!body) return lead + trail;
  const lower = body.toLowerCase();
  const map = canonMap();
  if (map[lower]) return lead + map[lower] + trail;
  const norm = body.replace(/[A-Za-z]+/g, fallbackFormula);
  return lead + norm + trail;
}

// 把化学式/方程式里的字母自动规范成标准大小写（h2o → H2O，caco3 → CaCO3）
export function normalizeChemCase(input) {
  const s = String(input == null ? '' : input);
  if (!s) return '';
  return s.replace(/[A-Za-z][A-Za-z0-9()↑↓]*/g, tok => normalizeChemToken(tok));
}
