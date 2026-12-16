// 题目内容流水线：校验 content/*.json，生成 js/data-*-extra.js 与 content/manifest.json。
// 原则：只往已有题库末尾追加，不改已有题目顺序与 id；校验失败不写任何文件。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as figures from '../js/figures.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(HERE, '..');

const MATH_TAGS = ['应用题', '几何', '新定义', '趣味', '数学史'];

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    if (e && e.code === 'ENOENT') return fallback;
    throw new Error(`读取 ${file} 失败：${e.message}`);
  }
}

export function loadContent(root = ROOT) {
  return {
    math: readJson(path.join(root, 'content/math-questions.json'), []),
    grammar: readJson(path.join(root, 'content/grammar-questions.json'), []),
    words: readJson(path.join(root, 'content/words.json'), []),
    examples: readJson(path.join(root, 'content/math-examples.json'), []),
  };
}

function isStr(v) {
  return typeof v === 'string' && v.trim().length > 0;
}

// 读取“基础数据”（现有 data 文件里原本的题，不含 extra），供校验与计数使用
// 注意：基础数组在 data-*.js 里不会被 extra 合并代码修改，所以可以放心取基线
export async function loadBase(root = ROOT) {
  const imp = rel => import(pathToFileURL(path.join(root, rel)).href);
  const [mathMod, grammarMod, p1, p2, p3, p4, basicMod] = await Promise.all([
    imp('js/data-math.js'),
    imp('js/data-grammar.js'),
    imp('js/data-part1.js'),
    imp('js/data-part2.js'),
    imp('js/data-part3.js'),
    imp('js/data-part4.js'),
    imp('js/data-basic.js'),
  ]);
  const mathBase = mathMod.mathQuizBase || mathMod.mathQuiz;
  const grammarBase = grammarMod.grammarTopicsBase || grammarMod.grammarTopics;

  // 与 data-part4.js 相同的全局去重规则，得到基础词库（不含 extra）
  const rawUnits = [
    ...p1.unitsPart1, ...p2.unitsPart2, ...p3.unitsPart3, ...p4.unitsPart4, ...basicMod.unitsBasic,
  ];
  const seen = new Set();
  const units = rawUnits.map(u => {
    const words = [];
    for (const w of u.words) {
      const key = String(w[0]).toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      words.push(w);
    }
    return { unit: u.unit, title: u.title, words };
  });

  const mathStems = new Set();
  const mathChapters = new Map();
  let mathFigures = 0;
  for (const c of mathBase) {
    mathChapters.set(c.chapter, { title: c.title, count: c.questions.length });
    for (const q of c.questions) {
      mathStems.add(q.stem.trim());
      if (q.fig) mathFigures += 1;
    }
  }

  const grammarStems = new Set();
  const grammarTopics = new Map();
  for (const t of grammarBase) {
    grammarTopics.set(t.id, { title: t.title, unit: t.unit, count: t.quiz.length });
    for (const q of t.quiz) grammarStems.add(q.stem.trim());
  }

  return {
    units,
    wordSet: seen,
    mathStems,
    mathChapters,
    mathFigures,
    grammarStems,
    grammarTopics,
  };
}

function resolveFig(entry, errs, where, normalized) {
  if (entry.fig === undefined && entry.figSvg === undefined) return undefined;
  let svg = '';
  if (entry.figSvg !== undefined) {
    svg = entry.figSvg;
  } else {
    const spec = entry.fig;
    if (!spec || typeof spec !== 'object' || typeof spec.fn !== 'string') {
      errs.push(`${where}: fig 应为 { "fn": "figParabola", "args": [...] }（或改用 figSvg）`);
      return undefined;
    }
    const fn = figures[spec.fn];
    if (typeof fn !== 'function' || spec.fn.startsWith('_')) {
      errs.push(`${where}: figures.js 里没有画图函数 ${spec.fn}（可用：${Object.keys(figures).filter(k => k.startsWith('fig')).join(', ')}）`);
      return undefined;
    }
    const args = Array.isArray(spec.args) ? spec.args : [];
    try {
      svg = fn(...args);
    } catch (e) {
      errs.push(`${where}: 调用 ${spec.fn} 生成配图失败：${e.message}`);
      return undefined;
    }
  }
  if (typeof svg !== 'string' || !svg.startsWith('<svg') || !svg.endsWith('</svg>')) {
    errs.push(`${where}: 配图结果不是合法 SVG 字符串`);
    return undefined;
  }
  return svg;
}

function normChoiceAnswer(v) {
  return typeof v === 'string' ? v.trim().toUpperCase() : v;
}

function validateMathEntry(entry, where, base, errors, state, out) {
  if (!entry || typeof entry !== 'object') { errors.push(`${where}: 不是对象`); return; }
  const chapter = Number(entry.chapter);
  if (!Number.isInteger(chapter)) { errors.push(`${where}: chapter 必须是章节号（如 25、31）`); return; }

  let chapterTitle = null;
  if (base.mathChapters.has(chapter)) {
    chapterTitle = base.mathChapters.get(chapter).title;
  } else if (isStr(entry.chapterTitle)) {
    chapterTitle = entry.chapterTitle.trim();
  } else {
    errors.push(`${where}: 第 ${chapter} 章不在现有题库里，新章节需要同时写 chapterTitle（章节标题）`);
    return;
  }

  const type = entry.type === 'fill' ? 'fill' : entry.type === 'choice' ? 'choice' : (Array.isArray(entry.options) ? 'choice' : Array.isArray(entry.answers) || typeof entry.answer === 'string' ? (Array.isArray(entry.options) ? 'choice' : 'fill') : '');
  if (!type) { errors.push(`${where}: type 应为 choice 或 fill（可省略：有 options 默认 choice，有 answers 默认 fill）`); return; }

  if (!isStr(entry.stem)) { errors.push(`${where}: 缺 stem（题干）`); return; }
  if (!isStr(entry.explain)) { errors.push(`${where}: 缺 explain（解析）`); return; }
  const stem = entry.stem.trim();
  if (base.mathStems.has(stem) || state.mathStems.has(stem)) {
    errors.push(`${where}: 题干与已有题重复：${stem.slice(0, 28)}`);
    return;
  }

  const level = entry.level === undefined ? 1 : Number(entry.level);
  if (![1, 2, 3, 4].includes(level)) { errors.push(`${where}: level 只能是 1–4`); return; }
  let tag;
  if (entry.tag !== undefined && entry.tag !== '') {
    if (!MATH_TAGS.includes(entry.tag)) { errors.push(`${where}: tag 只能是 ${MATH_TAGS.join(' / ')}`); return; }
    tag = entry.tag;
  }

  const q = { type, stem, explain: entry.explain.trim(), level };
  if (type === 'choice') {
    if (!Array.isArray(entry.options) || entry.options.length !== 4 || !entry.options.every(isStr)) {
      errors.push(`${where}: 选择题 options 必须是 4 个非空字符串`);
      return;
    }
    const options = entry.options.map(s => s.trim());
    if (new Set(options).size !== 4) { errors.push(`${where}: options 有重复项`); return; }
    const answer = normChoiceAnswer(entry.answer);
    if (!/^[A-D]$/.test(answer || '')) { errors.push(`${where}: 选择题 answer 必须是 A–D`); return; }
    q.options = options;
    q.answer = answer;
  } else {
    let answers = entry.answers;
    if (!answers && typeof entry.answer === 'string') answers = [entry.answer];
    if (!Array.isArray(answers) || !answers.length || !answers.every(a => a !== undefined && a !== null && String(a).trim() !== '')) {
      errors.push(`${where}: 填空题需要 answers 数组（至少 1 个可接受答案）`);
      return;
    }
    q.answers = answers.map(a => String(a).trim());
  }
  if (tag) q.tag = tag;
  const fig = resolveFig(entry, errors, where, q);
  if (fig) q.fig = fig;

  state.mathStems.add(stem);
  state.mathChapters.add(chapter);
  state.mathChapterTitles.set(chapter, chapterTitle);
  if (fig) state.mathFigures += 1;
  out.push({ chapter, chapterTitle, question: q });
}

function validateGrammarQuestion(q, where, base, errors, state) {
  if (!q || typeof q !== 'object') { errors.push(`${where}: 不是对象`); return null; }
  if (!isStr(q.stem)) { errors.push(`${where}: 缺 stem`); return null; }
  if (!isStr(q.explain)) { errors.push(`${where}: 缺 explain`); return null; }
  if (!Array.isArray(q.options) || q.options.length !== 4 || !q.options.every(isStr)) {
    errors.push(`${where}: options 必须是 4 个非空字符串`);
    return null;
  }
  const options = q.options.map(s => s.trim());
  if (new Set(options).size !== 4) { errors.push(`${where}: options 有重复项`); return null; }
  const answer = normChoiceAnswer(q.answer);
  if (!/^[A-D]$/.test(answer || '')) { errors.push(`${where}: answer 必须是 A–D`); return null; }
  const stem = q.stem.trim();
  if (base.grammarStems.has(stem) || state.grammarStems.has(stem)) {
    errors.push(`${where}: 题干与已有题重复：${stem.slice(0, 28)}`);
    return null;
  }
  state.grammarStems.add(stem);
  return { stem, options, answer, explain: q.explain.trim() };
}

function validateGrammar(entries, base, errors, state, out) {
  if (!Array.isArray(entries)) { errors.push('grammar-questions.json 应为数组'); return; }
  // 先登记新语法点，后面的题才能引用
  entries.forEach((entry, i) => {
    const where = `grammar[${i}]`;
    if (!entry || typeof entry !== 'object' || !entry.newTopic) return;
    const nt = entry.newTopic;
    if (!isStr(nt.id) || !/^g\d+$/.test(nt.id.trim())) { errors.push(`${where}: newTopic.id 应为 g+数字（如 g9）`); return; }
    const id = nt.id.trim();
    if (base.grammarTopics.has(id) || state.newTopics.has(id)) { errors.push(`${where}: 语法点 id ${id} 已存在`); return; }
    if (!isStr(nt.title)) { errors.push(`${where}: newTopic 缺 title`); return; }
    if (!isStr(nt.unit)) { errors.push(`${where}: newTopic 缺 unit（如 Unit 9）`); return; }
    if (!Array.isArray(nt.points) || !nt.points.length || !nt.points.every(isStr)) { errors.push(`${where}: newTopic.points 应为至少 1 条要点`); return; }
    if (!Array.isArray(entry.quiz) || !entry.quiz.length) { errors.push(`${where}: newTopic 需要 quiz 数组（至少 1 题）`); return; }
    const quiz = [];
    entry.quiz.forEach((q, j) => {
      const got = validateGrammarQuestion(q, `${where}.quiz[${j}]`, base, errors, state);
      if (got) quiz.push(got);
    });
    const topic = { id, title: nt.title.trim(), unit: nt.unit.trim(), points: nt.points.map(s => s.trim()), quiz };
    state.newTopics.set(id, topic);
    out.newTopics.push(topic);
  });
  // 再处理普通题（挂到已有或刚登记的新语法点）
  entries.forEach((entry, i) => {
    const where = `grammar[${i}]`;
    if (!entry || typeof entry !== 'object' || entry.newTopic) return;
    const topicId = isStr(entry.topic) ? entry.topic.trim() : '';
    if (!topicId) { errors.push(`${where}: 语法题需要 topic（语法点 id，如 g1）或用 newTopic 新建语法点`); return; }
    if (!base.grammarTopics.has(topicId) && !state.newTopics.has(topicId)) {
      errors.push(`${where}: 语法点 ${topicId} 不存在（现有：${[...base.grammarTopics.keys()].join(', ')}）`);
      return;
    }
    if (Array.isArray(entry.questions)) {
      entry.questions.forEach((q, j) => {
        const got = validateGrammarQuestion(q, `${where}.questions[${j}]`, base, errors, state);
        if (got) out.topicQuestions.push({ topicId, question: got });
      });
    } else {
      const got = validateGrammarQuestion(entry, where, base, errors, state);
      if (got) out.topicQuestions.push({ topicId, question: got });
    }
  });
}

function validateWords(entries, base, errors, state, out) {
  if (!Array.isArray(entries)) { errors.push('words.json 应为数组'); return; }
  const baseUnits = new Set(base.units.map(u => u.unit));
  const pushWord = (w, where) => {
    if (!w || typeof w !== 'object') { errors.push(`${where}: 不是对象`); return; }
    const unit = Number(w.unit);
    if (!Number.isInteger(unit) || !baseUnits.has(unit)) {
      errors.push(`${where}: unit 必须是已有单元（${[...baseUnits].sort((a, b) => a - b).join('/')}）`);
      return;
    }
    if (!isStr(w.en)) { errors.push(`${where}: 缺 en`); return; }
    if (!isStr(w.cn)) { errors.push(`${where}: 缺 cn`); return; }
    const en = w.en.trim();
    const key = en.toLowerCase();
    if (base.wordSet.has(key) || state.wordSet.has(key)) { errors.push(`${where}: 单词 ${en} 已存在（英文不区分大小写去重）`); return; }
    const str = v => (v === undefined || v === null ? '' : String(v).trim());
    const word = { unit, en, ph: str(w.ph), pos: str(w.pos), cn: w.cn.trim(), ex: str(w.ex), exCn: str(w.exCn) };
    if (unit === 9 && (!word.ph || !word.pos || !word.ex || !word.exCn)) {
      errors.push(`${where}: Unit 9（基础词）必须同时有 ph / pos / ex / exCn：${en}`);
      return;
    }
    state.wordSet.add(key);
    out.push(word);
  };
  entries.forEach((entry, i) => {
    const where = `words[${i}]`;
    if (entry && typeof entry === 'object' && Array.isArray(entry.words)) {
      const unit = Number(entry.unit);
      entry.words.forEach((arr, j) => {
        if (!Array.isArray(arr)) { errors.push(`${where}.words[${j}]: 应为 [en, ph, pos, cn, ex, exCn]`); return; }
        const [en, ph, pos, cn, ex, exCn] = arr;
        pushWord({ unit, en, ph, pos, cn, ex, exCn }, `${where}.words[${j}]`);
      });
    } else {
      pushWord(entry, where);
    }
  });
}

const EXAMPLE_LEVELS = ['中', '中高', '高', '极高'];

function validateExamples(entries, errors, state, out) {
  if (!Array.isArray(entries)) { errors.push('math-examples.json 应为数组'); return; }
  entries.forEach((e, i) => {
    const where = `examples[${i}]`;
    if (!e || typeof e !== 'object') { errors.push(`${where}: 不是对象`); return; }
    if (!isStr(e.id)) { errors.push(`${where}: 缺 id`); return; }
    const id = e.id.trim();
    if (state.exampleIds.has(id)) { errors.push(`${where}: id ${id} 重复`); return; }
    if (!isStr(e.chapter)) { errors.push(`${where}: ${id} 缺 chapter（章节/知识点）`); return; }
    if (!isStr(e.level) || !EXAMPLE_LEVELS.includes(e.level.trim())) { errors.push(`${where}: ${id} 的 level 只能是 ${EXAMPLE_LEVELS.join(' / ')}`); return; }
    if (!isStr(e.stem)) { errors.push(`${where}: ${id} 缺 stem（题目）`); return; }
    if (!isStr(e.answer)) { errors.push(`${where}: ${id} 缺 answer（答案要点）`); return; }
    const item = {
      id,
      source: isStr(e.source) ? e.source.trim() : '',
      chapter: e.chapter.trim(),
      level: e.level.trim(),
      stem: e.stem.trim(),
      answer: e.answer.trim(),
    };
    if (isStr(e.figureDesc)) item.figureDesc = e.figureDesc.trim();
    if (Array.isArray(e.parts) && e.parts.length) item.parts = e.parts.map(x => String(x).trim()).filter(Boolean);
    if (isStr(e.note)) item.note = e.note.trim();
    const fig = resolveFig(e, errors, where, item);
    if (fig) item.fig = fig;
    state.exampleIds.add(id);
    out.push(item);
  });
}

// 校验全部内容；返回 { errors, normalized }
export function validateContent(content, base) {
  const errors = [];
  const state = {
    mathStems: new Set(),
    mathChapters: new Set(),
    mathChapterTitles: new Map(),
    mathFigures: 0,
    grammarStems: new Set(),
    newTopics: new Map(),
    wordSet: new Set(),
    exampleIds: new Set(),
  };
  const mathOut = [];
  const grammarOut = { newTopics: [], topicQuestions: [] };
  const wordsOut = [];

  if (!Array.isArray(content.math)) errors.push('math-questions.json 应为数组');
  else content.math.forEach((e, i) => validateMathEntry(e, `math[${i}]`, base, errors, state, mathOut));

  validateGrammar(content.grammar, base, errors, state, grammarOut);
  validateWords(content.words, base, errors, state, wordsOut);
  const examplesOut = [];
  validateExamples(content.examples || [], errors, state, examplesOut);

  return {
    errors,
    normalized: { math: mathOut, grammar: grammarOut, words: wordsOut, examples: examplesOut },
  };
}

const HEADER = '// 由 content/*.json 自动生成，请勿手改；改题请改 content 里的 JSON 后运行 npm run content:build\n';

// 根据校验后的内容生成三个 extra JS 文件
export function generateOutputs(normalized, base) {
  // ---- 数学：按章节分组，保持输入顺序 ----
  const chapters = [];
  const chapterMap = new Map();
  for (const item of normalized.math) {
    let ch = chapterMap.get(item.chapter);
    if (!ch) {
      ch = { chapter: item.chapter, questions: [] };
      if (!base.mathChapters.has(item.chapter)) ch.title = item.chapterTitle;
      chapterMap.set(item.chapter, ch);
      chapters.push(ch);
    }
    ch.questions.push(item.question);
  }
  const mathExtra = chapters;

  // ---- 语法：按语法点分组 ----
  const topicMap = new Map();
  const grammarTopicQuestions = [];
  for (const item of normalized.grammar.topicQuestions) {
    let t = topicMap.get(item.topicId);
    if (!t) { t = { topicId: item.topicId, questions: [] }; topicMap.set(item.topicId, t); grammarTopicQuestions.push(t); }
    t.questions.push(item.question);
  }
  const grammarTopicsExtra = normalized.grammar.newTopics.map(t => ({
    id: t.id, title: t.title, unit: t.unit, points: t.points, quiz: t.quiz,
  }));
  // 新语法点自身的题已经在 quiz 里，不重复放进 grammarExtra
  const newTopicIds = new Set(grammarTopicsExtra.map(t => t.id));
  const grammarTopicQ = grammarTopicQuestions.filter(t => !newTopicIds.has(t.topicId));

  // ---- 单词：按单元分组，输出 6 元组 ----
  const unitMap = new Map();
  const unitsWordsExtra = [];
  for (const w of normalized.words) {
    let u = unitMap.get(w.unit);
    if (!u) { u = { unit: w.unit, words: [] }; unitMap.set(w.unit, u); unitsWordsExtra.push(u); }
    u.words.push([w.en, w.ph, w.pos, w.cn, w.ex, w.exCn]);
  }

  const files = {
    'js/data-math-extra.js': HEADER + 'export const mathQuizExtra = ' + JSON.stringify(mathExtra, null, 2) + ';\n',
    'js/data-grammar-extra.js': HEADER +
      'export const grammarExtra = ' + JSON.stringify(grammarTopicQ, null, 2) + ';\n\n' +
      'export const grammarTopicsExtra = ' + JSON.stringify(grammarTopicsExtra, null, 2) + ';\n',
    'js/data-words-extra.js': HEADER + 'export const unitsWordsExtra = ' + JSON.stringify(unitsWordsExtra, null, 2) + ';\n',
    'js/data-math-examples-extra.js': HEADER + 'export const mathExamples = ' + JSON.stringify(normalized.examples || [], null, 2) + ';\n',
  };

  const manifest = computeManifest(base, normalized);
  return { files, manifest };
}

// 不依赖写文件，直接根据基线 + 新内容计算最终数量（测试和构建都用它）
export function computeManifest(base, normalized) {
  const unitCounts = new Map();
  for (const u of base.units) unitCounts.set(u.unit, u.words.length);
  for (const w of normalized.words) unitCounts.set(w.unit, (unitCounts.get(w.unit) || 0) + 1);

  const mathPerChapter = {};
  for (const [ch, info] of base.mathChapters) mathPerChapter[ch] = info.count;
  let mathQuestions = 0;
  for (const k of Object.keys(mathPerChapter)) mathQuestions += mathPerChapter[k];
  for (const item of normalized.math) {
    mathPerChapter[item.chapter] = (mathPerChapter[item.chapter] || 0) + 1;
    mathQuestions += 1;
  }
  const mathFigures = base.mathFigures + normalized.math.filter(x => x.question.fig).length;

  const grammarPerTopic = {};
  for (const [id, info] of base.grammarTopics) grammarPerTopic[id] = info.count;
  let grammarQuestions = 0;
  for (const k of Object.keys(grammarPerTopic)) grammarQuestions += grammarPerTopic[k];
  for (const t of normalized.grammar.newTopics) {
    grammarPerTopic[t.id] = t.quiz.length;
    grammarQuestions += t.quiz.length;
  }
  for (const item of normalized.grammar.topicQuestions) {
    grammarPerTopic[item.topicId] = (grammarPerTopic[item.topicId] || 0) + 1;
    grammarQuestions += 1;
  }

  const words = [...unitCounts.values()].reduce((a, b) => a + b, 0);
  return {
    english: {
      units: unitCounts.size,
      words,
      basicWords: unitCounts.get(9) || 0,
      perUnit: Object.fromEntries([...unitCounts.entries()].sort((a, b) => a[0] - b[0])),
    },
    math: {
      chapters: Object.keys(mathPerChapter).length,
      questions: mathQuestions,
      figures: mathFigures,
      perChapter: mathPerChapter,
    },
    grammar: {
      topics: Object.keys(grammarPerTopic).length,
      questions: grammarQuestions,
      perTopic: grammarPerTopic,
    },
    examples: {
      total: (normalized.examples || []).length,
    },
  };
}
