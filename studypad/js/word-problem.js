// 应用题判断引擎：把用户的答案做归一化后与标准值比较，并检查单位、取整、范围等合理值约束。
// 纯函数，不依赖 DOM/localStorage，可单测。

const UNIT_GROUPS = {
  length: { 米: 1, 千米: 1000, 公里: 1000, 分米: 0.1, 厘米: 0.01, 毫米: 0.001 },
  money: { 元: 1, 块: 1, 角: 0.1, 分: 0.01 },
  time: { 小时: 60, 时: 60, 分钟: 1, 分: 1, 秒: 1 / 60 },
  count: { 人: 1, 名: 1, 位: 1, 个: 1, 只: 1, 本: 1, 件: 1, 次: 1, 辆: 1, 棵: 1, 张: 1, 天: 1, 年: 1, 岁: 1 },
  percent: { '%': 1, '％': 1 },
};
const UNIT_ALIASES = { '厘米': '厘米', 'cm': '厘米', 'm': '米', 'km': '千米', '元': '元', '块': '块', '小时': '小时', '时': '小时', '分钟': '分钟', '分': '分钟', '秒': '秒', '%': '%', '％': '%' };
const CN_DIGIT = { '零': 0, '〇': 0, '一': 1, '二': 2, '两': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9 };

function toAscii(s) {
  return String(s || '')
    .replace(/[\uFF01-\uFF5E]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
    .replace(/[−–—－]/g, '-')
    .replace(/[，、；]/g, ',')
    .replace(/。/g, '.')
    .replace(/\u3000/g, ' ')
    .trim();
}

export function chineseToNumber(str) {
  const s = String(str || '').trim();
  if (!s) return null;
  if (/^\d+(?:\.\d+)?$/.test(s)) return Number(s);
  if (!/^[零〇一二两三四五六七八九十百]+$/.test(s)) return null;
  if (s.includes('百')) {
    const idx = s.indexOf('百');
    const h = idx === 0 ? 1 : CN_DIGIT[s[idx - 1]];
    const rest = s.slice(idx + 1);
    const tail = rest ? chineseToNumber(rest) : 0;
    if (h == null || tail == null) return null;
    return h * 100 + tail;
  }
  if (s.includes('十')) {
    const idx = s.indexOf('十');
    const tens = idx === 0 ? 1 : CN_DIGIT[s[idx - 1]];
    const ones = idx === s.length - 1 ? 0 : CN_DIGIT[s[s.length - 1]];
    if (tens == null || ones == null) return null;
    return tens * 10 + ones;
  }
  if (s.length === 1 && CN_DIGIT[s] != null) return CN_DIGIT[s];
  return null;
}

function unitInfo(unit) {
  const u = UNIT_ALIASES[unit] || unit;
  for (const [group, map] of Object.entries(UNIT_GROUPS)) {
    if (Object.prototype.hasOwnProperty.call(map, u)) return { group, name: u, factor: map[u] };
  }
  return { group: 'unknown', name: u, factor: 1 };
}

function extractUnit(text) {
  const s = text.trim();
  const m = s.match(/(%|％|厘米|毫米|分米|千米|公里|分钟|小时|平方米|立方米|平方厘米|米|元|块|角|分|人|名|位|个|只|本|件|次|辆|棵|张|天|年|岁|秒|cm|km|m|h)$/i);
  if (!m) return { numText: s, unit: '' };
  const unit = m[1];
  return { numText: s.slice(0, -unit.length).trim(), unit: unit === '％' ? '%' : unit };
}

// 解析用户答案：支持「答：」前缀、x=、百分号、分数、小数、中文数字、常见单位
export function parseWordAnswer(raw) {
  let s = toAscii(raw);
  s = s.replace(/^答\s*[:：]?\s*/i, '').replace(/^(?:x|y|a|n)\s*=\s*/i, '').replace(/[。.!！\?？]+$/g, '').trim();
  if (!s) return { ok: false, reason: 'empty', num: NaN, unit: '', raw: String(raw || '') };
  let negative = false;
  if (/^(负|-|−)/.test(s)) { negative = /^(负|-|−)/.test(s) && !/^-?\d/.test(s) ? true : s.startsWith('-'); }
  // 括号形式负数
  const parenNeg = /^\(([^()]+)\)$/.test(s) && /^\s*-/.test(s.slice(1));
  if (s.startsWith('-')) { negative = true; s = s.slice(1).trim(); }
  else if (s.startsWith('负')) { negative = true; s = s.slice(1).trim(); }
  // 百分数
  let percent = false;
  if (s.endsWith('%') || s.endsWith('％')) { percent = true; s = s.slice(0, -1).trim(); }
  const { numText, unit: tailUnit } = extractUnit(s);
  let unit = tailUnit || (percent ? '%' : '');
  let numTextClean = numText.replace(/,/g, '').replace(/\s+/g, '');
  let value = null;
  // 分数 a/b
  const fm = numTextClean.match(/^(-?\d+(?:\.\d+)?)\s*\/\s*(-?\d+(?:\.\d+)?)$/);
  if (fm) {
    const a = Number(fm[1]), b = Number(fm[2]);
    if (b !== 0) value = a / b;
  }
  if (value == null) {
    const cn = chineseToNumber(numTextClean);
    if (cn != null) value = cn;
  }
  if (value == null) {
    const cleaned = numTextClean.replace(/^约\s*/, '').replace(/[≈~]/g, '');
    if (/^-?\d+(?:\.\d+)?$/.test(cleaned)) value = Number(cleaned);
  }
  if (value == null || !Number.isFinite(value)) {
    return { ok: false, reason: 'not-number', num: NaN, unit, raw: String(raw || '') };
  }
  if (negative) value = -Math.abs(value);
  if (percent) unit = '%';
  if (parenNeg) value = -Math.abs(value);
  return { ok: true, num: value, unit, percent, raw: String(raw || '') };
}

function numEqual(a, b, tol) {
  return Math.abs(a - b) <= tol;
}

// spec: { value, unit?, tolerance?, integer?, positive?, nonNegative?, min?, max?, requireUnit? }
export function judgeWordProblem(raw, spec = {}) {
  const expected = Number(spec.value);
  if (!Number.isFinite(expected)) return { correct: false, parsed: null, issues: [{ code: 'bad-spec', title: '题目缺少标准答案' }] };
  const parsed = parseWordAnswer(raw);
  const issues = [];
  if (!parsed.ok) {
    if (parsed.reason === 'empty') issues.push({ code: 'empty', title: '没有填写答案', detail: '先写出最终结果，再提交。' });
    else issues.push({ code: 'not-number', title: '答案不是一个数', detail: '应用题最终答案需要写成数值，可带单位（如 2 米 / 10%）。' });
    return { correct: false, parsed, issues, expected };
  }
  const expUnitRaw = spec.unit || '';
  const expInfo = expUnitRaw ? unitInfo(expUnitRaw) : null;
  let mineVal = parsed.num;
  let mineUnit = parsed.unit;
  let expVal = expected;
  let valueOk = false;
  // 百分数互相转换：期望 10%，用户写 0.1 或 10 都接受；期望 0.1，用户写 10% 也接受
  if (expUnitRaw === '%' || parsed.unit === '%') {
    const mineIsPercent = parsed.unit === '%';
    const expIsPercent = expUnitRaw === '%';
    if (expIsPercent && !mineIsPercent && Math.abs(mineVal) <= 1 && Math.abs(expected) > 1) mineVal *= 100;
    if (expIsPercent && mineIsPercent) { /* 直接比较 */ }
    if (!expIsPercent && mineIsPercent) mineVal /= 100;
    if (expIsPercent) expVal = expected;
  }
  let unitOk = true;
  if (expInfo && mineUnit) {
    const mineInfo = unitInfo(mineUnit);
    if (mineInfo.group !== 'unknown' && expInfo.group !== 'unknown' && mineInfo.group !== expInfo.group) {
      unitOk = false;
      issues.push({ code: 'wrong-unit', title: `单位不对：${mineUnit}`, detail: `这道题的单位应是${expUnitRaw}，不要把长度/时间/钱数单位混用。` });
    } else if (mineInfo.group === expInfo.group && mineInfo.group !== 'percent') {
      const mineBase = mineVal * mineInfo.factor;
      const expBase = expVal * expInfo.factor;
      valueOk = numEqual(mineBase, expBase, Number(spec.tolerance ?? Math.max(1e-6, Math.abs(expBase) * 1e-4)));
    } else {
      valueOk = numEqual(mineVal, expVal, Number(spec.tolerance ?? Math.max(1e-6, Math.abs(expVal) * 1e-4)));
    }
  } else {
    if (spec.requireUnit && !mineUnit) {
      issues.push({ code: 'missing-unit', title: '缺少单位', detail: `答案应带上单位：${expUnitRaw}。` });
    }
    valueOk = numEqual(mineVal, expVal, Number(spec.tolerance ?? Math.max(1e-6, Math.abs(expVal) * 1e-4)));
  }
  if (!valueOk) issues.push({ code: 'wrong-value', title: '数值不对', detail: `标准答案是 ${spec.display ?? (expected + (expUnitRaw ? ' ' + expUnitRaw : ''))}，你写的是 ${parsed.raw.trim()}。` });
  // 合理值约束
  const checkVal = parsed.num;
  if (spec.integer && Math.abs(checkVal - Math.round(checkVal)) > 1e-9) {
    issues.push({ code: 'not-integer', title: '结果应为整数', detail: '人数、件数、次数等实际数量必须取整数，按题意取整或重新检查计算。' });
  }
  if (spec.positive && checkVal <= 0) issues.push({ code: 'not-positive', title: '结果必须大于 0', detail: '长度、人数、时间等实际量不能为 0 或负数，负值应舍去。' });
  if (spec.nonNegative && checkVal < 0) issues.push({ code: 'negative', title: '结果不能为负', detail: '实际量不能取负数，检查是否把不符合题意的解也写上了。' });
  if (spec.min != null && checkVal < spec.min) issues.push({ code: 'too-small', title: '结果偏小', detail: `结果应不小于 ${spec.min}${expUnitRaw ? ' ' + expUnitRaw : ''}。` });
  if (spec.max != null && checkVal > spec.max) issues.push({ code: 'too-large', title: '结果偏大', detail: `结果应不大于 ${spec.max}${expUnitRaw ? ' ' + expUnitRaw : ''}。` });
  return {
    correct: issues.length === 0,
    parsed, expected, valueOk, unitOk,
    issues,
  };
}

// 多小问：inputs 与 specs 一一对应，返回每一项结果
export function judgeWordParts(inputs, specs) {
  const arr = Array.isArray(inputs) ? inputs : [inputs];
  const list = Array.isArray(specs) ? specs : [];
  const results = list.map((spec, i) => judgeWordProblem(arr[i], spec));
  return { correct: results.length > 0 && results.every(r => r.correct), results };
}

// 简单四则运算求值（供应用题列式检查用）：仅支持数字、+ - * / ( ) 和 × ÷
export function evaluateArithmetic(expr) {
  const s = toAscii(expr).replace(/×/g, '*').replace(/÷/g, '/').replace(/\s+/g, '');
  if (!s || !/^[0-9.+\-*/()]+$/.test(s)) return null;
  let pos = 0;
  const peek = () => s[pos];
  const parseExpr = () => {
    let v = parseTerm();
    while (peek() === '+' || peek() === '-') { const op = s[pos++]; const r = parseTerm(); v = op === '+' ? v + r : v - r; }
    return v;
  };
  const parseTerm = () => {
    let v = parseFactor();
    while (peek() === '*' || peek() === '/') {
      const op = s[pos++]; const r = parseFactor();
      if (op === '/') { if (r === 0) throw new Error('div0'); v /= r; } else v *= r;
    }
    return v;
  };
  const parseFactor = () => {
    if (peek() === '(') { pos++; const v = parseExpr(); if (peek() !== ')') throw new Error('paren'); pos++; return v; }
    if (peek() === '-') { pos++; return -parseFactor(); }
    if (peek() === '+') { pos++; return parseFactor(); }
    const start = pos;
    while (pos < s.length && /[0-9.]/.test(s[pos])) pos++;
    if (pos === start) throw new Error('bad');
    return Number(s.slice(start, pos));
  };
  try {
    const val = parseExpr();
    if (pos !== s.length || !Number.isFinite(val)) return null;
    return val;
  } catch { return null; }
}
