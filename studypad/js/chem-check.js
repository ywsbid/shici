// 化学非选择题（card）自动判断引擎：按要点匹配关键词、方程式和数值。
// 纯函数，不依赖 DOM；题库字段 keyPoints 缺省时回退到 CHEM_KEYPOINTS，再缺省则交由用户自评。
import { CHEM_KEYPOINTS } from './chem-keypoints.js';

function toAscii(s) {
  return String(s || '')
    .replace(/[\uFF01-\uFF5E]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
    .replace(/[\u{2080}-\u{2089}]/gu, ch => String.fromCharCode(ch.codePointAt(0) - 0x2080 + 48))
    .replace(/[−–—－]/g, '-')
    .replace(/[，、；]/g, ',')
    .replace(/\u3000/g, ' ');
}

export function normalizeChemText(s) {
  return toAscii(s)
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[，,。.;；:：、!！?？"'“”‘’()（）【】\[\]<>《》]/g, '')
    .replace(/²/g, '2').replace(/³/g, '3').replace(/₀/g, '0').replace(/₁/g, '1').replace(/₂/g, '2').replace(/₃/g, '3').replace(/₄/g, '4').replace(/₅/g, '5');
}

const UNIT_ALIASES = { t: 't', '吨': 't', g: 'g', '克': 'g', kg: 'kg', '千克': 'kg', '%': '%', '℃': '℃', '°c': '℃' };
function normUnit(u) {
  if (!u) return '';
  const k = String(u).toLowerCase();
  return UNIT_ALIASES[k] || k;
}

export function extractChemNumbers(text) {
  const s = toAscii(text).replace(/,/g, '');
  const out = [];
  const re = /(-?\d+(?:\.\d+)?)\s*(%|℃|°c|kg|t|g|吨|千克|克)?/gi;
  let m;
  while ((m = re.exec(s))) {
    const v = Number(m[1]);
    if (Number.isFinite(v)) out.push({ value: v, unit: normUnit(m[2] || ''), raw: m[0] });
  }
  return out;
}

function matchKeywords(userNorm, groups) {
  if (!groups || !groups.length) return true;
  return groups.every(group => {
    const arr = Array.isArray(group) ? group : [group];
    return arr.some(term => {
      const t = normalizeChemText(term);
      return t && userNorm.includes(t);
    });
  });
}

function matchEquations(userNorm, eqs) {
  if (!eqs || !eqs.length) return true;
  return eqs.every(eq => {
    const forms = eq.forms || [];
    return forms.every(group => {
      const arr = Array.isArray(group) ? group : [group];
      return arr.some(term => {
        const t = normalizeChemText(term);
        return t && userNorm.includes(t);
      });
    });
  });
}

function matchNumbers(userNums, specs) {
  if (!specs || !specs.length) return true;
  return specs.every(spec => {
    const tol = Number(spec.tol ?? 0.01);
    const wantUnit = normUnit(spec.unit || '');
    return userNums.some(n => {
      if (Math.abs(n.value - Number(spec.value)) > tol) return false;
      if (!wantUnit || !n.unit) return true;
      if (wantUnit === '%' && n.unit !== '%') return false;
      return n.unit === wantUnit;
    });
  });
}

function evaluatePoint(point, userNorm, userNums) {
  const kwOk = matchKeywords(userNorm, point.keywords);
  const eqOk = matchEquations(userNorm, point.equations);
  const numOk = matchNumbers(userNums, point.numbers);
  return kwOk && eqOk && numOk;
}

export function judgeChemCard(userText, question, opts = {}) {
  const text = String(userText || '').trim();
  const pts = (question && Array.isArray(question.keyPoints) && question.keyPoints.length)
    ? question.keyPoints
    : (question && CHEM_KEYPOINTS[question.id]) || [];
  if (!pts.length) {
    return { ok: null, verdict: 'manual', manual: true, matched: 0, total: 0, ratio: 0, pointResults: [], hit: [], missing: [] };
  }
  if (!text) {
    return { ok: false, verdict: 'empty', manual: false, matched: 0, total: pts.length, ratio: 0, pointResults: pts.map(p => ({ text: p.text || '', hit: false })), hit: [], missing: pts.map(p => p.text || '') };
  }
  const userNorm = normalizeChemText(text);
  const userNums = extractChemNumbers(text);
  const pointResults = pts.map((p, i) => ({ index: i, text: p.text || '', hit: evaluatePoint(p, userNorm, userNums) }));
  const hit = pointResults.filter(x => x.hit).map(x => x.text);
  const missing = pointResults.filter(x => !x.hit).map(x => x.text);
  const total = pts.length;
  const matched = hit.length;
  const ratio = total ? matched / total : 0;
  const passRatio = Number(opts.passRatio ?? 0.75);
  const verdict = ratio >= passRatio ? 'correct' : ratio >= 0.4 ? 'partial' : 'wrong';
  return {
    ok: verdict === 'correct',
    verdict, manual: false,
    matched, total,
    ratio: Math.round(ratio * 100) / 100,
    pointResults, hit, missing,
  };
}

// 把引擎判断转成一句简短结论文案
export function chemCheckSummary(res) {
  if (!res) return '';
  if (res.manual) return '这道题暂时没有结构化要点，请对照答案自评。';
  if (res.verdict === 'empty') return '还没有填写答案。';
  if (res.verdict === 'correct') return `要点基本答对（${res.matched}/${res.total} 条命中）`;
  if (res.verdict === 'partial') return `答对了一部分（${res.matched}/${res.total} 条命中），还有要点没写到`;
  return `要点命中较少（${res.matched}/${res.total} 条），建议再读一遍题目和答案要点`;
}
