// 英语发音跟读：识别结果评分、漏读字母、音节与发音提示（纯函数，可单测）

export function normalizePron(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[^a-z' ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshtein(a, b) {
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(
        prev[j] + 1,
        cur[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
    prev = cur;
  }
  return prev[n];
}

// 给识别到的文本列表打分：完全一致 100，识别句里包含目标词 95，其余按编辑距离给 0–94
export function scorePron(target, heardList) {
  const t = normalizePron(target);
  const list = (Array.isArray(heardList) ? heardList : [heardList])
    .map(x => ({ raw: String(x || ''), norm: normalizePron(x) }))
    .filter(x => x.norm);
  if (!t || !list.length) {
    return { score: 0, matched: false, heard: '', best: '', level: 'try' };
  }
  let best = null;
  for (const h of list) {
    let score;
    let matched = false;
    if (h.norm === t) {
      score = 100; matched = true;
    } else if (h.norm.split(' ').includes(t)) {
      score = 95; matched = true;
    } else {
      const dist = levenshtein(t, h.norm);
      const sim = 1 - dist / Math.max(t.length, h.norm.length);
      score = Math.max(0, Math.min(94, Math.round(sim * 100)));
    }
    if (!best || score > best.score) best = { score, matched, raw: h.raw, norm: h.norm };
  }
  const level = best.score >= 90 ? 'great' : best.score >= 70 ? 'good' : 'try';
  return { score: best.score, matched: best.matched, heard: best.raw, best: best.norm, level };
}

// 找目标词里没被识别出来的字母（按顺序匹配），用于提示“可能漏了/读错了哪些音”
export function diffLetters(target, heard) {
  const a = normalizePron(target).replace(/[^a-z]/g, '');
  const b = normalizePron(heard).replace(/[^a-z]/g, '');
  if (!a) return { missing: '', extra: '' };
  // LCS 求匹配位置
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
  }
  const matchedA = new Set(), matchedB = new Set();
  let i = m, j = n;
  while (i > 0 && j > 0) {
    if (a[i - 1] === b[j - 1]) {
      matchedA.add(i - 1); matchedB.add(j - 1); i--; j--;
    } else if (dp[i - 1][j] >= dp[i][j - 1]) i--;
    else j--;
  }
  let missing = '', extra = '';
  for (let k = 0; k < m; k++) if (!matchedA.has(k)) missing += a[k];
  for (let k = 0; k < n; k++) if (!matchedB.has(k)) extra += b[k];
  return { missing, extra };
}

// 根据音标拆分音节并说明重音
export function syllableHint(ph) {
  const s = String(ph || '').trim();
  if (!s) return { parts: [], stress: '' };
  const core = s.replace(/^\/+|\/+$/g, '').trim();
  if (!core) return { parts: [], stress: '' };
  const parts = core.split(/(?=[ˈˌ])/).filter(Boolean);
  const stressIdx = parts.findIndex(p => p.startsWith('ˈ'));
  let stress = '';
  if (stressIdx >= 0) stress = `第 ${stressIdx + 1} 个音节重读（ˈ 后面的音节读得更重、更长）`;
  else if (core.includes('ˌ')) stress = 'ˌ 表示次重读；ˈ 表示主重读';
  else if (parts.length > 1) stress = '音标里没标重音，跟着示范读';
  return { parts, stress };
}

const TIP_RULES = [
  [/^(kn|wr|gn)/i, '开头有不发音字母：kn/wr/gn 只读后面的音'],
  [/ph/i, 'ph 通常读 /f/（像 phone）'],
  [/th/i, 'th 要咬舌：舌尖轻轻放在上下齿之间'],
  [/(tion|sion)/i, 'tion/sion 通常读 /ʃən/ 或 /ʒən/'],
  [/gh/i, 'gh 常不发音或读 /f/，注意听示范'],
  [/qu/i, 'qu 通常读 /kw/'],
  [/(s|x|ch|sh|z)es$|s$/i, '词尾 -s/-es 轻读，不要加一个「斯」音节'],
  [/ed$/i, '词尾 -ed 轻读，不要多加一个音节'],
  [/v/i, 'v 上齿轻咬下唇，别读成 w'],
  [/w(?=[aeiou])/i, 'w 先把双唇收圆，再滑向元音'],
  [/r/i, 'r 卷舌但舌尖不要碰到上颚'],
  [/(ng|nk)/i, 'ng/nk 是后鼻音，不要读成「恩」'],
  [/(oo|ea|ou|ow|ai|ay|ei|ie)/i, '元音字母组合有长短音，注意听示范、读饱满'],
];

export function pronTips(word) {
  const w = String(word || '').trim();
  if (!w) return [];
  const tips = [];
  for (const [re, tip] of TIP_RULES) {
    if (re.test(w) && !tips.includes(tip)) tips.push(tip);
  }
  if (w.length >= 9 && tips.length < 3) tips.push('长词按音节拆开慢读，再连起来读顺');
  return tips.slice(0, 3);
}

export function scoreLevelLabel(level) {
  return level === 'great' ? '很棒！读得很准' : level === 'good' ? '不错，再清晰一点' : '差一点，再试一次';
}
