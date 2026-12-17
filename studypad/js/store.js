const KEY_PROGRESS = 'studypad.progress.v2';
const KEY_PROGRESS_V1 = 'studypad.progress.v1';
const KEY_FAVS = 'studypad.favorites.v1';
const KEY_WRONG = 'studypad.wrong.v1';
const KEY_WRONG_DONE = 'studypad.wrong-done.v1';
const KEY_DAILY = 'studypad.daily.v2';
const KEY_DAILY_V1 = 'studypad.daily.v1';
const KEY_SETTINGS = 'studypad.settings.v1';
const KEY_STUDY = 'studypad.study.v1';
const KEY_PAPERS = 'studypad.papers.v1';
const KEY_DRAFTS = 'studypad.drafts.v1';
const KEY_PAPER_CONFIG = 'studypad.paper-config.v1';
const KEY_PAPER_DRAFT = 'studypad.paper-draft.v1';
const KEY_PRON = 'studypad.pron.v1';
const KEY_FOCUS = 'studypad.focus.v1';

export const DAILY_GOAL = 15;

// 词阶段：0 未学，1 学习中，2 熟悉，3 已掌握
export const STAGE = { NEW: 0, LEARNING: 1, FAMILIAR: 2, MASTERED: 3 };

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function dayBefore(key, n) {
  const [y, m, d] = key.split('-').map(Number);
  const t = new Date(y, m - 1, d);
  t.setDate(t.getDate() - n);
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
}

// progress: { [wordId]: { stage, streak, ok, bad, dirs: { en: bool, cn: bool }, last } }
function blankRecord() {
  return { stage: 0, streak: 0, ok: 0, bad: 0, dirs: {}, last: 0 };
}

// v1 旧版在整批默写时会把范围内的每个词都写进 progress（s=1 或 d=1），
// 迁移时如果发现几乎所有词都有记录，说明是旧版整批提交造成的“假全学”，不迁移
function migrateV1(totalWords) {
  const v1 = read(KEY_PROGRESS_V1, null);
  if (!v1 || typeof v1 !== 'object') return null;
  const entries = Object.entries(v1);
  const filled = entries.filter(([, it]) => it && ((it.s || 0) || (it.d || 0) || (it.w || 0)));
  if (totalWords && filled.length >= totalWords * 0.9) return null;
  const out = {};
  for (const [id, item] of filled) {
    const s = item.s || 0;
    const d = item.d || 0;
    const w = item.w || 0;
    let stage = STAGE.LEARNING;
    if (d > 0 && w === 0) stage = STAGE.MASTERED;
    else if (d > 0 || s > 1) stage = STAGE.FAMILIAR;
    out[id] = { stage, streak: d > 0 && w === 0 ? 2 : 0, ok: d, bad: w, dirs: {}, last: item.t || 0 };
  }
  return out;
}

// 总词数与词库版本由 main 告知（store 不 import 词库，避免循环）
let totalWords = 0;
const KEY_LIB = 'studypad.libid';
export function setTotalWords(n) {
  totalWords = n;
}

// 词库换了（比如从旧版 14 单元换成 2024 新版 8 单元），旧进度对不上，清掉
export function useLibrary(id) {
  if (!id) return;
  const prev = read(KEY_LIB, '');
  if (prev !== id) {
    write(KEY_PROGRESS, {});
    write(KEY_PROGRESS_V1, {});
    write(KEY_FAVS, []);
    write(KEY_WRONG, []);
    write(KEY_WRONG_DONE, []);
    write(KEY_DAILY, {});
    write(KEY_DAILY_V1, {});
    write(KEY_PAPERS, []);
    write(KEY_DRAFTS, {});
    write(KEY_PAPER_CONFIG, null);
    write(KEY_STUDY, null);
    write(KEY_PRON, {});
    try { localStorage.removeItem(KEY_PAPER_DRAFT); } catch {}
    write(KEY_LIB, id);
  }
}

export function loadProgress() {
  let p = read(KEY_PROGRESS, null);
  if (!p) {
    p = migrateV1(totalWords) || {};
    write(KEY_PROGRESS, p);
  } else if (totalWords && isAllFakeLearned(p)) {
    // 旧版已迁移过的假全学数据：全部是 stage 1，且词数几乎全覆盖，清掉
    p = {};
    write(KEY_PROGRESS, p);
  }
  return p;
}

// 所有记录都是 stage=1（从未升到熟悉/掌握），且覆盖了就几乎全部词 → 大概率是旧版整批写入的假进度
function isAllFakeLearned(p, total) {
  const n = total || totalWords;
  if (!n) return false;
  const vals = Object.values(p);
  if (vals.length < n * 0.9) return false;
  return vals.every(v => v && v.stage === STAGE.LEARNING);
}

function saveRecord(wordId, rec) {
  const p = loadProgress();
  p[wordId] = rec;
  write(KEY_PROGRESS, p);
}

function recordOf(wordId) {
  return loadProgress()[wordId] || blankRecord();
}

// 背单词“记住了”：未学 → 学习中，学习中 → 熟悉，熟悉以上不变
export function markLearned(wordId, dir) {
  const rec = { ...recordOf(wordId) };
  if (rec.stage < STAGE.LEARNING) rec.stage = STAGE.LEARNING;
  else if (rec.stage === STAGE.LEARNING) rec.stage = STAGE.FAMILIAR;
  rec.last = Date.now();
  if (dir) rec.dirs = { ...rec.dirs, [dir]: true };
  saveRecord(wordId, rec);
  bumpDaily('learned', wordId);
}

// 背单词“还不熟”：降回学习中，并放进错题本
export function markWeak(wordId) {
  const rec = { ...recordOf(wordId) };
  rec.stage = STAGE.LEARNING;
  rec.streak = 0;
  rec.last = Date.now();
  saveRecord(wordId, rec);
  addWrong(wordId);
}

// 默写结果：答对累计 streak 和方向；答错清零并进错题本
export function markDictation(wordId, correct, dir) {
  const rec = { ...recordOf(wordId) };
  rec.last = Date.now();
  if (correct) {
    rec.ok += 1;
    rec.streak += 1;
    rec.dirs = { ...rec.dirs, [dir || 'en']: true };
    if (rec.stage < STAGE.LEARNING) rec.stage = STAGE.LEARNING;
    if (rec.streak >= 2 && rec.dirs.en && rec.dirs.cn) rec.stage = STAGE.MASTERED;
    else if (rec.stage < STAGE.FAMILIAR) rec.stage = STAGE.FAMILIAR;
  } else {
    rec.bad += 1;
    rec.streak = 0;
    rec.stage = STAGE.LEARNING;
  }
  saveRecord(wordId, rec);
  bumpDaily('dictated', wordId, correct);

  if (!correct) addWrong(wordId);
  else if (rec.stage === STAGE.MASTERED) removeWrong(wordId);
}

export function addWrong(wordId) {
  const wrong = read(KEY_WRONG, []);
  if (!wrong.includes(wordId)) {
    wrong.push(wordId);
    write(KEY_WRONG, wrong);
  }
  const done = read(KEY_WRONG_DONE, []);
  if (Array.isArray(done) && done.includes(wordId)) write(KEY_WRONG_DONE, done.filter(id => id !== wordId));
}

export function loadWrongDone() {
  const list = read(KEY_WRONG_DONE, []);
  return new Set(Array.isArray(list) ? list : []);
}

export function markWrongDone(wordId) {
  const wrong = read(KEY_WRONG, []);
  if (wrong.includes(wordId)) write(KEY_WRONG, wrong.filter(id => id !== wordId));
  const done = loadWrongDone();
  done.add(wordId);
  write(KEY_WRONG_DONE, [...done]);
}

export function restoreWrongDone(wordId) {
  const done = loadWrongDone();
  done.delete(wordId);
  write(KEY_WRONG_DONE, [...done]);
  if (!loadWrong().includes(wordId)) addWrong(wordId);
}

export function removeWrong(wordId) {
  const wrong = read(KEY_WRONG, []);
  if (wrong.includes(wordId)) write(KEY_WRONG, wrong.filter(id => id !== wordId));
}


// 撤销上一次学习操作：把词记录恢复成操作前的样子

// 直接写一条进度记录（数学刷题用）
export function saveProgressRecord(id, rec) {
  saveRecord(id, rec);
}

export function snapshotRecord(wordId) {
  const p = loadProgress();
  return p[wordId] ? { ...p[wordId] } : null;
}
export function restoreRecord(wordId, prev) {
  const p = loadProgress();
  if (prev === null || prev === undefined) {
    delete p[wordId];
  } else {
    p[wordId] = prev;
  }
  write(KEY_PROGRESS, p);
}
export function undoWrong(wordId) {
  const wrong = read(KEY_WRONG, []);
  write(KEY_WRONG, wrong.filter(id => id !== wordId));
}

export function loadFavorites() {
  return new Set(read(KEY_FAVS, []));
}

export function toggleFavorite(wordId) {
  const favs = loadFavorites();
  const on = !favs.has(wordId);
  if (on) favs.add(wordId);
  else favs.delete(wordId);
  write(KEY_FAVS, Array.from(favs));
  return on;
}

export function loadWrong() {
  return read(KEY_WRONG, []);
}

// daily: { [date]: { learned: Set(词id), dictated: Set(词id), correct: 次数, total: 次数, ops: 次数 } }
// 存成数组方便 JSON 序列化
function dailyEmpty() {
  return { learned: [], dictated: [], correct: 0, total: 0, math: 0, mathOk: 0, grammar: 0, grammarOk: 0 };
}

function bumpDaily(kind, wordId, correct) {
  const daily = read(KEY_DAILY, {});
  const key = today();
  const item = daily[key] || dailyEmpty();
  if (kind === 'learned' && wordId && !item.learned.includes(wordId)) item.learned.push(wordId);
  if (kind === 'dictated') {
    item.total = (item.total || 0) + 1;
    if (wordId && !item.dictated.includes(wordId)) item.dictated.push(wordId);
    if (correct) item.correct = (item.correct || 0) + 1;
  }
  if (kind === 'math') {
    item.math = (item.math || 0) + 1;
    if (correct) item.mathOk = (item.mathOk || 0) + 1;
  }
  if (kind === 'grammar') {
    item.grammar = (item.grammar || 0) + 1;
    if (correct) item.grammarOk = (item.grammarOk || 0) + 1;
  }
  daily[key] = item;
  const keys = Object.keys(daily).sort();
  while (keys.length > 60) delete daily[keys.shift()];
  write(KEY_DAILY, daily);
}


// 撤销“今日已学”记录（撤销背词操作时用）
export function undoDailyLearned(wordId) {
  const daily = read(KEY_DAILY, {});
  const key = today();
  const item = daily[key];
  if (!item) return;
  item.learned = item.learned.filter(id => id !== wordId);
  write(KEY_DAILY, daily);
}

export function markMathDone(correct) {
  bumpDaily('math', null, correct);
}

export function markGrammarDone(correct) {
  bumpDaily('grammar', null, correct);
}

export function clearWrongDone() {
  write(KEY_WRONG_DONE, []);
}

// 重置指定单元/章节：删掉这些 id 的进度、错题与已掌握记录（收藏保留）
export function resetRecords(ids) {
  if (!Array.isArray(ids) || !ids.length) return;
  const drop = new Set(ids);
  const p = loadProgress();
  for (const id of drop) delete p[id];
  write(KEY_PROGRESS, p);
  write(KEY_WRONG, read(KEY_WRONG, []).filter(id => !drop.has(id)));
  write(KEY_WRONG_DONE, read(KEY_WRONG_DONE, []).filter(id => !drop.has(id)));
  clearStudyState();
}

export function loadToday() {
  const d = read(KEY_DAILY, {})[today()] || dailyEmpty();
  const enDone = new Set([...d.learned, ...d.dictated]).size;
  return {
    learned: d.learned.length,
    dictated: d.dictated.length,
    correct: d.correct,
    total: d.total,
    math: d.math || 0,
    mathOk: d.mathOk || 0,
    grammar: d.grammar || 0,
    grammarOk: d.grammarOk || 0,
    // 今日英语去重词数（learned 与 dictated 的并集）
    enDone,
    // 今日完成量：学过的不同词 + 默写过的不同词（去重）+ 数学做题数 + 语法题数
    done: enDone + (d.math || 0) + (d.grammar || 0),
  };
}

// 连续学习天数：今天学了也算，否则从昨天往前数
export function loadStreak() {
  const daily = read(KEY_DAILY, {});
  const active = k => {
    const d = daily[k];
    return d && (d.total || d.learned.length || d.math || d.grammar);
  };
  let cur = today();
  if (!active(cur)) cur = dayBefore(cur, 1);
  let streak = 0;
  while (active(cur)) {
    streak += 1;
    cur = dayBefore(cur, 1);
  }
  return streak;
}

// 最近 n 天的每日学习量（新→旧），无记录的日期补 0
const DAY_LABELS = ['日', '一', '二', '三', '四', '五', '六'];
export function loadRecentDays(n = 7) {
  const daily = read(KEY_DAILY, {});
  const out = [];
  let cur = today();
  for (let i = 0; i < n; i++) {
    const d = daily[cur] || dailyEmpty();
    const [y, m, dd] = cur.split('-').map(Number);
    out.unshift({
      key: cur,
      label: DAY_LABELS[new Date(y, m - 1, dd).getDay()],
      learned: d.learned.length,
      total: d.total || 0,
      correct: d.correct || 0,
      math: d.math || 0,
      mathOk: d.mathOk || 0,
      grammar: d.grammar || 0,
      grammarOk: d.grammarOk || 0,
    });
    cur = dayBefore(cur, 1);
  }
  return out;
}


// 上次学习进度：{ ids, index, label, total, count, backLabel }，用于“接着上次学”
export function loadStudyState() {
  return read(KEY_STUDY, null);
}
export function saveStudyState(st) {
  write(KEY_STUDY, st);
}
export function clearStudyState() {
  write(KEY_STUDY, null);
}

// 最近试卷记录：新→旧，最多保留 15 份
export function loadPapers() {
  const list = read(KEY_PAPERS, []);
  return Array.isArray(list) ? list : [];
}
export function addPaper(record) {
  const list = loadPapers();
  list.unshift(record);
  write(KEY_PAPERS, list.slice(0, 15));
  return list.slice(0, 15);
}

export function loadDrafts() {
  const drafts = read(KEY_DRAFTS, {});
  return drafts && typeof drafts === 'object' && !Array.isArray(drafts) ? drafts : {};
}
export function saveDraft(id, draft) {
  if (!id) return;
  const drafts = loadDrafts();
  if (!draft || (!(draft.strokes && draft.strokes.length) && !draft.text)) delete drafts[id];
  else drafts[id] = draft;
  write(KEY_DRAFTS, drafts);
}
export function loadPaperConfig() {
  const cfg = read(KEY_PAPER_CONFIG, null);
  return cfg && typeof cfg === 'object' ? cfg : null;
}
export function savePaperConfig(config) {
  write(KEY_PAPER_CONFIG, config);
}

// 未完成的试卷：作答后自动保存，下次可继续
export function loadPaperDraft() {
  const d = read(KEY_PAPER_DRAFT, null);
  return d && typeof d === 'object' && Array.isArray(d.ids) && d.ids.length ? d : null;
}
export function savePaperDraft(draft) {
  if (!draft) { clearPaperDraft(); return; }
  write(KEY_PAPER_DRAFT, draft);
}
export function clearPaperDraft() {
  try { localStorage.removeItem(KEY_PAPER_DRAFT); } catch {}
}

// 发音跟读记录：{ [wordId]: { best: 最高分, tries: 次数, last: 时间 } }
export function loadPronRecords() {
  const r = read(KEY_PRON, {});
  return r && typeof r === 'object' && !Array.isArray(r) ? r : {};
}
export function savePronAttempt(wordId, score) {
  const all = loadPronRecords();
  const cur = all[wordId] || { best: 0, tries: 0, last: 0 };
  const s = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
  const next = { best: Math.max(cur.best || 0, s), tries: (cur.tries || 0) + 1, last: Date.now() };
  all[wordId] = next;
  write(KEY_PRON, all);
  return next;
}

export function loadSettings() {
  return { autoSpeak: false, dictateBatch: 10, dictateMode: 'mix', dailyGoal: DAILY_GOAL, ...read(KEY_SETTINGS, {}) };
}

export function loadDailyGoal() {
  const v = Number(loadSettings().dailyGoal);
  return Number.isFinite(v) && v > 0 ? v : DAILY_GOAL;
}

export function saveSettings(patch) {
  const next = { ...loadSettings(), ...patch };
  write(KEY_SETTINGS, next);
  return next;
}

export function exportData() {
  // 背景图片是 base64，体积可能很大，不込备份；其余设置随备份走
  const settings = { ...loadSettings() };
  delete settings.bgImage;
  return JSON.stringify({
    exportedAt: new Date().toISOString(),
    version: 2,
    progress: loadProgress(),
    favorites: Array.from(loadFavorites()),
    wrong: loadWrong(),
    wrongDone: [...loadWrongDone()],
    daily: read(KEY_DAILY, {}),
    papers: loadPapers(),
    drafts: loadDrafts(),
    paperDraft: loadPaperDraft(),
    pron: loadPronRecords(),
    settings,
  }, null, 2);
}

// 返回是否导入成功；兼容 v1（旧 progress/daily）与 v2
export function importData(text) {
  let obj;
  try {
    obj = JSON.parse(text);
  } catch {
    return false;
  }
  if (!obj || typeof obj !== 'object') return false;
  if (obj.version === 2 && obj.progress && typeof obj.progress === 'object') {
    write(KEY_PROGRESS, obj.progress);
    if (obj.daily && typeof obj.daily === 'object') write(KEY_DAILY, obj.daily);
  } else {
    if (obj.progress && typeof obj.progress === 'object') {
      write(KEY_PROGRESS_V1, obj.progress);
      const migrated = migrateV1() || {};
      write(KEY_PROGRESS, migrated);
    }
    if (obj.daily && typeof obj.daily === 'object') {
      // 旧 daily 结构 { date: { learned: n, dictated: n, correct: n } } 转成 v2
      const out = {};
      for (const [k, v] of Object.entries(obj.daily)) {
        if (Array.isArray(v.learned)) { out[k] = v; continue; }
        out[k] = dailyEmpty();
      }
      write(KEY_DAILY, out);
    }
  }
  if (Array.isArray(obj.favorites)) write(KEY_FAVS, obj.favorites);
  if (Array.isArray(obj.wrong)) write(KEY_WRONG, obj.wrong);
  if (Array.isArray(obj.wrongDone)) write(KEY_WRONG_DONE, obj.wrongDone);
  if (Array.isArray(obj.papers)) write(KEY_PAPERS, obj.papers.slice(0, 15));
  if (obj.drafts && typeof obj.drafts === 'object' && !Array.isArray(obj.drafts)) write(KEY_DRAFTS, obj.drafts);
  if (obj.paperDraft && typeof obj.paperDraft === 'object' && Array.isArray(obj.paperDraft.ids)) write(KEY_PAPER_DRAFT, obj.paperDraft);
  else clearPaperDraft();
  if (obj.pron && typeof obj.pron === 'object' && !Array.isArray(obj.pron)) write(KEY_PRON, obj.pron);
  if (obj.settings && typeof obj.settings === 'object' && !Array.isArray(obj.settings)) {
    const cur = loadSettings();
    const next = { ...cur, ...obj.settings };
    if (!('bgImage' in obj.settings)) next.bgImage = cur.bgImage || '';
    write(KEY_SETTINGS, next);
  }
  // 导入后旧的“继续上次学”队列可能已过期
  write(KEY_STUDY, null);
  return true;
}

export function clearSaved() {
  write(KEY_PROGRESS, {});
  write(KEY_PROGRESS_V1, {});
  write(KEY_FAVS, []);
  write(KEY_WRONG, []);
  write(KEY_WRONG_DONE, []);
  write(KEY_DAILY, {});
  write(KEY_DAILY_V1, {});
  write(KEY_PAPERS, []);
  write(KEY_DRAFTS, {});
  write(KEY_PAPER_CONFIG, null);
  write(KEY_STUDY, null);
  clearPaperDraft();
  write(KEY_PRON, {});
  try { localStorage.removeItem('studypad.remind-shown'); } catch {}
}


// ---------- 专注计时（番茄钟）记录：{ 'YYYY-MM-DD': { seconds, sessions, last } } ----------
export function loadFocusLog() {
  const r = read(KEY_FOCUS, {});
  return r && typeof r === 'object' && !Array.isArray(r) ? r : {};
}

export function addFocusRecord(seconds, completed) {
  const sec = Math.max(0, Math.round(Number(seconds) || 0));
  if (!sec) return null;
  const all = loadFocusLog();
  const key = today();
  const cur = all[key] || { seconds: 0, sessions: 0 };
  cur.seconds = (cur.seconds || 0) + sec;
  if (completed) cur.sessions = (cur.sessions || 0) + 1;
  cur.last = Date.now();
  all[key] = cur;
  const keys = Object.keys(all).sort();
  while (keys.length > 90) delete all[keys.shift()];
  write(KEY_FOCUS, all);
  return cur;
}

export function loadFocusDays(n = 7) {
  const log = loadFocusLog();
  const out = [];
  let cur = today();
  for (let i = 0; i < n; i++) {
    const d = log[cur] || { seconds: 0, sessions: 0 };
    const [y, m, dd] = cur.split('-').map(Number);
    out.unshift({
      key: cur,
      label: DAY_LABELS[new Date(y, m - 1, dd).getDay()],
      seconds: d.seconds || 0,
      sessions: d.sessions || 0,
    });
    cur = dayBefore(cur, 1);
  }
  return out;
}

// ---------- 英语造句练习记录：{ [wordId]: { tries, best, last, issues: {标题:次数} } } ----------
const KEY_SENTENCE = 'studypad.sentence.v1';
export function loadSentenceRecords() {
  const r = read(KEY_SENTENCE, {});
  return r && typeof r === 'object' && !Array.isArray(r) ? r : {};
}
export function saveSentenceAttempt(wordId, score, issues = []) {
  const all = loadSentenceRecords();
  const key = wordId || 'unknown';
  const cur = all[key] || { tries: 0, best: 0, last: 0, issues: {} };
  const s = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
  cur.tries = (cur.tries || 0) + 1;
  cur.best = Math.max(cur.best || 0, s);
  cur.last = Date.now();
  cur.issues = cur.issues || {};
  (Array.isArray(issues) ? issues : []).forEach(it => {
    const t = typeof it === 'string' ? it : (it && (it.category || it.title)) || '';
    if (t) cur.issues[t] = (cur.issues[t] || 0) + 1;
  });
  all[key] = cur;
  write(KEY_SENTENCE, all);
  return cur;
}
