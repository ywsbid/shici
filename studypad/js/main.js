import { units } from './data-part4.js';
import { mathUnits, mathQuiz } from './data-math.js';
import { mathExamples } from './data-math-examples-extra.js';
import { chemUnits } from './data-chemistry.js';
import { grammarTopics } from './data-grammar.js';
import { generateMathQuestions, getGenerators } from './question-gen.js';
import { judgeWordProblem } from './word-problem.js';
import { judgeChemCard, chemCheckSummary } from './chem-check.js';
import { artsSubjects } from './data-arts.js';
import { mountTools } from './tools.js';
import { syllableHint, pronTips, scoreLevelLabel } from './pron-check.js';
import { analyzeSpeech, encodeWav, comparePronAudio } from './pron-audio.js';
import { formulaInfo as chemFormulaInfo, REACTION_LIBRARY } from './chem-reactor.js';
import { loadProgress, markLearned, markDictation, markWeak, loadFavorites, toggleFavorite, loadWrong, loadToday, loadStreak, loadSettings, saveSettings, exportData, importData, clearSaved, loadDailyGoal, STAGE, setTotalWords, loadRecentDays, useLibrary, loadStudyState, saveStudyState, clearStudyState, snapshotRecord, restoreRecord, undoWrong, undoDailyLearned, saveProgressRecord, addWrong, removeWrong, markMathDone, markGrammarDone, clearWrongDone, resetRecords, loadPronRecords, savePronAttempt, loadPapers, addPaper, loadDrafts, saveDraft, loadPaperConfig, savePaperConfig, loadWrongDone, markWrongDone, restoreWrongDone, loadPaperDraft, savePaperDraft, clearPaperDraft, loadFocusDays, loadSentenceRecords } from './store.js';

// 科目注册表：每个科目有自己的单元与条目；条目统一字段 en(正面) / cn(背面)
// 把 mathQuiz 转到和英语一样的 units 结构（仅用于首页科目卡片统计）
function normalizeMathQuizUnits(list) {
  return list.map(c => ({
    unit: c.chapter,
    title: c.title,
    words: c.questions.map((q, i) => ({ id: `m${c.chapter}-q${i}`, en: '', ph: '', pos: '', cn: q.stem, ex: '', exCn: '', unit: c.chapter })),
  }));
}

const SUBJECTS = {
  en: {
    id: 'en', name: '英语', mark: 'Aa', version: '人教版（2024）',
    units: units,
    unitLabel: 'Unit',
    wordLabel: '词',
    searchPlaceholder: '搜索单词 / 中文释义',
  },
  math: {
    id: 'math', name: '数学', mark: '∑', version: '人教版（2024）',
    units: normalizeMathQuizUnits(mathQuiz),
    unitLabel: '章',
    wordLabel: '题',
    searchPlaceholder: '搜索题目 / 关键词',
  },
  chem: {
    id: 'chem', name: '化学', mark: '化', version: '人教版（2024）',
    units: chemUnits.map(u => ({
      unit: u.unit, title: u.title,
      words: u.questions.map(q => ({ id: q.id, en: '', ph: '', pos: '', cn: q.stem, ex: '', exCn: '', unit: u.unit })),
    })),
    unitLabel: '单元',
    wordLabel: '题',
    searchPlaceholder: '搜索知识点 / 题目',
  },
};

// ---------- 化学数据辅助 ----------
function chemAllQuestions() {
  return chemUnits.flatMap(u => u.questions.map(q => ({ ...q, unit: u.unit, unitTitle: u.title })));
}
function chemProgress() {
  const all = chemAllQuestions();
  return {
    total: all.length,
    done: all.filter(q => app.progress[q.id]?.stage >= STAGE.LEARNING).length,
    right: all.filter(q => (app.progress[q.id]?.ok || 0) > 0).length,
  };
}
function chemProgRight() { return chemProgress().right; }
function chemWrongCount() { return [...app.wrong].filter(id => id.startsWith('c')).length; }

// 年级规划：当前只有九年级上册，其余年级作为占位入口（暂未开放）
const CURRENT_GRADE = '九年级上册';
const UPCOMING_GRADES = [
  { id: 'g7a', name: '七年级上册' },
  { id: 'g7b', name: '七年级下册' },
  { id: 'g8a', name: '八年级上册' },
  { id: 'g8b', name: '八年级下册' },
  { id: 'g9b', name: '九年级下册' },
];

// 规划中的学科（占位，暂未开放；不含生物、地理）
// 后续按「单元/知识点/题目」结构与现有 data-* 一致接入，id 前缀不要与现有 u/m/g/c 冲突
const UPCOMING_SUBJECTS = [
  { id: 'history', name: '历史', mark: '史', plan: '时间线 · 事件 · 材料题' },
  { id: 'politics', name: '道法', mark: '道', plan: '知识点 · 时政 · 简答题' },
];

function renderArtsSubject(id, backTo = renderSubjects) {
  const sj = artsSubjects[id];
  if (!sj) return renderSubjects();
  resetCleanups();
  refreshStats();
  setTop(sj.name, '资料速查 · 暂不含练习', backTo);
  app.pageRemember = false;
  const view = el(`
    <section class="view arts-view">
      <div class="search-wrap">
        <input class="search-input" id="artsSearch" placeholder="搜索${esc(sj.name)}资料（篇目 / 作者 / 关键词）" autocomplete="off" autocapitalize="off" spellcheck="false">
      </div>
      <div id="artsList"></div>
    </section>
  `);
  const input = view.querySelector('#artsSearch');
  const list = view.querySelector('#artsList');
  const paint = () => {
    const q = input.value.trim().toLowerCase();
    let html = '';
    for (const g of sj.groups) {
      const items = g.items.filter(it => !q || [it.title, it.author, it.tag, it.body, it.note].join(' ').toLowerCase().includes(q));
      if (!items.length) continue;
      html += `<div class="section-label"><h2>${esc(g.title)}</h2><span class="tiny">${items.length} 条</span></div>
        <div class="card">
          ${items.map(it => `
            <details class="arts-item">
              <summary>
                <span class="arts-title">${esc(it.title)}</span>
                <span class="arts-meta">${esc(it.author)} · ${esc(it.tag)}</span>
              </summary>
              <div class="arts-body">${esc(it.body).replace(/\n/g, '<br>')}</div>
              ${it.note ? `<div class="arts-note"><b>提示</b>${esc(it.note)}</div>` : ''}
            </details>`).join('')}
        </div>`;
    }
    list.innerHTML = html || '<div class="empty" style="padding:30px 0">没有找到相关资料</div>';
  };
  input.addEventListener('input', paint);
  paint();
  show(view);
  showTabbar('learn');
}

let curSubjectId = 'en';
const subject = () => SUBJECTS[curSubjectId];
const allWords = () => subject().units.flatMap(u => u.words);
const curUnits = () => subject().units;
const unitName = u => (subject().id === 'math' ? `第 ${u} 章` : `Unit ${u}`);

setTotalWords(SUBJECTS.en.units.flatMap(u => u.words).length);
useLibrary('renjiao-9a-2024-v1');

const ICON = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
  chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z"/></svg>',
  starFill: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5V6.5A2.5 2.5 0 016.5 4H20v13.5H6.5A2.5 2.5 0 004 20z"/><path d="M4 19.5A2.5 2.5 0 016.5 17H20"/><path d="M8.5 8.5h7"/><path d="M8.5 12h4.5"/></svg>',
  pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l4-.8L19 8.2a2 2 0 000-2.8l-.4-.4a2 2 0 00-2.8 0L4.8 16z"/></svg>',
  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/></svg>',
  more: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="5" cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="19" cy="12" r="1.2" fill="currentColor"/></svg>',
  sound: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 010 6"/><path d="M18 6.5a7.5 7.5 0 010 11"/></svg>',
  flag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 20V4"/><path d="M5 5h12l-2 3.5 2 3.5H5"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 6.5"/></svg>',
  flame: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5c1 3-1.5 4.5-1.5 7 0 1.4 1 2.5 2.5 2.5s2.5-1.1 2.5-2.5c1.5 1.5 2 3.2 2 5a5.5 5.5 0 01-11 0c0-3.5 2.5-5.5 5.5-12z"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10.5L12 4l8 6.5"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/></svg>',
  paper: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3.5h7l4 4V20.5H7z"/><path d="M14 3.5v4h4"/><path d="M10 12h5"/><path d="M10 15.5h5"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.4 3.6-5.5 7-5.5s6.2 2.1 7 5.5"/></svg>',
  grammar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 6.5h14"/><path d="M5 12h14"/><path d="M5 17.5h9"/><path d="M18 14.5l-3.2 3.2-1.3.4.4-1.3 3.2-3.2a.6.6 0 01.9 0z"/></svg>',
  headphones: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 14v-2a7.5 7.5 0 0115 0v2"/><rect x="3" y="13" width="4" height="7" rx="1.8"/><rect x="17" y="13" width="4" height="7" rx="1.8"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0"/><path d="M12 17.5V21"/><path d="M8.5 21h7"/></svg>',
  flask: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3.5h6"/><path d="M10 3.5v6L5.6 17a2.4 2.4 0 002.1 3.5h8.6A2.4 2.4 0 0018.4 17L14 9.5v-6"/><path d="M7.6 15h8.8"/></svg>',
  shuffle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h3.5l8 10H20"/><path d="M4 17h3.5l2.5-3.1"/><path d="M15.5 7H20"/><path d="M18 5l2 2-2 2"/><path d="M18 15l2 2-2 2"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5l3.2 2"/></svg>',
};

const app = {
  el: document.getElementById('views'),
  bar: document.getElementById('topbar'),
  progress: loadProgress(),
  favs: loadFavorites(),
  wrong: new Set(loadWrong()),
  wrongDone: new Set(),
  settings: loadSettings(),
  study: null,
  dictation: null,
  mathQuiz: null,
  paper: null,
  tab: 'home',
  backFn: null,
  cleanups: [],
  tabbar: document.getElementById('tabbar'),
  pageKey: '',
  pageRemember: true,
  navStack: [],
};

// 当前版本（与 android/app/build.gradle 和根目录 version.json 保持一致；安卓里优先读原生包版本）
const APP_VERSION_NAME = '2.19';
const APP_VERSION_CODE = 18;
const UPDATE_MANIFEST_URLS = [
  'https://raw.githubusercontent.com/ywsbid/shici/main/version.json',
  'https://cdn.jsdelivr.net/gh/ywsbid/shici@main/version.json',
];

// 更新日志（新→旧）
const CHANGELOG = [
  {
    version: 'v2.19', date: '2026-12-17', title: '内容全面扩充、化学判断与应用题引擎、英语学习闭环', items: [
      '数学自动出题模板从 23 个扩到 51 个：新增直接开平方、配方法、判别式含参、韦达定理、增长率/面积/利润/握手/传染应用、二次函数平移与最值、反比例性质、概率、圆、坐标旋转、因式分解、二次根式等；自动出题菜单按 11 个知识点分组',
      '数学静态题库新增 30 题（209 → 239），英语语法题库新增 32 题（56 → 88），化学题库新增 15 题（25 → 40，24 选择 + 16 简答/实验/计算）',
      '新增化学简答自动判断引擎：按答案要点匹配关键词、方程式、数值和单位，显示命中/缺失要点并自动判定，不再只能自查',
      '新增应用题判断引擎：支持单位换算、百分数与小数互通、中文数字/分数、整数/正数/范围约束与错误原因提示，已接入 5 个应用类自动出题模板',
      '语文、物理资料页正式开放：古诗文、名著、文言实词、现代文阅读、写作方法、易错字词，物理热学/电学/电与磁/实验专题/公式速查，共 73 条可搜索资料',
      '英语录音与造句入口扩展：背词卡片、单词详情、英语科目页、听音选义结果页、错题本均可跟读或造句',
      '学习报告新增造句练习统计与发音待提高词；学习页新增每日一句；随机题目工具新增化学随机题与化学简答',
    ],
  },
  {
    version: 'v2.18', date: '2026-12-16', title: '自定义设置、学科年级规划占位、发音评分与造句引擎完善', items: [
      '设置新增「自定义主题色」：推荐色 + 取色器任意选色，深浅色模式自动调整亮度',
      '新增「卡片质感」柔和/极简平面切换，以及背词音标显示、收藏优先、左右滑动切词、震动反馈、简答题作答框等学习偏好开关',
      '学习页新增规划中学科占位（语文、物理、历史、道法，暂未开放不可点击）与年级规划条（七/八年级上下册、九年级下册）',
      '发音跟读评分修复：标准发音对比回调为参考权重，加入底噪过滤与频谱形状归一化，读对不再被压分或误报“音标不对”',
      '英语造句引擎全面完善：目标词变形识别（比较级/不规则过去式/分词等）、自动修改错误修复、并列主语/动名词/虚拟语气等误报修复，并补充反意疑问句、使役宾格、感官动词、不可数名词等规则',
    ],
  },
  {
    version: 'v2.17', date: '2026-12-16', title: '专注计时、单词筛选、发音音标对比与多项修复', items: [
      '新增「专注计时」番茄钟：15/25/45 分钟、暂停继续、每日专注时长记录与近 7 天统计，并接入学习报告',
      '英语单元单词列表升级：进度条、本单元搜索、全部/未学/学习中/已掌握/收藏筛选，可按筛选结果背词默写',
      '发音跟读新增与标准发音的「音标相似度」对比（log-mel + DTW）、包络峰音节检测，读错词不再给高分',
      '化学 4 道选择题改为真正四选一（实验操作/化学用语/化学式/化学式计算），9 道简答题新增作答输入框并保留我的答案',
      '草稿纸修复字号缩放下的落笔偏移，修复双指缩放被误判双击导致缩放失效的问题',
      '英语造句修复代词/副词被误当名词动词、缩写缺谓语、名词堆叠误报，并补充双比较级/双重否定/过去分词/介词后 -ing/There be 等规则',
      '细节：收藏统计按科目区分、收藏夹补化学题、我的页与报告补化学/语法/专注统计、错题本按钮文案、函数绘图空提示、造句目标词输入、语法点页题目列表',
    ],
  },
  {
    version: 'v2.16', date: '2026-12-16', title: '化学科目页扩充、发音跟读升级与细节完善', items: [
      '化学科目页扩充：四宫格快捷入口（综合练习/错题重练/知识点速查/化学反应器）、新增「方程式」标签，自动提取本单元方程式并可一键带入反应器，附 34 条常见反应速查',
      '化学反应器输入自动大写：h2o → H2O、caco3 → CaCO3、2naoh + cucl2 → 2NaOH + CuCl2',
      '发音跟读升级：支持回放自己的录音、检测重读音节位置、信噪比/环境噪声提示、吞音检测，结果指标更完整，自动结束等待更宽松',
      '英语科目页与学习页补齐图标：语法/听音选义/发音跟读分别使用专属图标',
      '细节修复：收藏统计按科目正确区分、收藏夹补化学题区、我的页/学习报告补化学与语法统计、错题本按钮改为「标为已掌握」、函数绘图空提示不再被坐标轴穿过、英语造句目标词输入去重、语法点页展示题目列表',
    ],
  },
  {
    version: 'v2.15', date: '2026-12-16', title: '化学页重做、发音音频分析与细节修复', items: [
      '化学科目页重做：单元快捷切换、练习/知识点分栏、知识点折叠卡片与全单元搜索、错题入口，修正题干与标点',
      '发音跟读重做：录音后本地分析音量、时长、音节节奏、音高起伏、停顿，实时波形与自动停止，不再依赖语音识别',
      '化学反应器新增元素快捷键、系数/下标分开预览、34 个常见反应的「自动生成结果」',
      '草稿纸修复落笔坐标偏移，新增双指缩放平移（不画线）、缩放条与双击/滚轮缩放',
      '修复英语造句对 every day 的误判、数学数字 12 被误显示成上标、化学方程式质量块排版错位',
    ],
  },
  {
    version: 'v2.1', date: '2026-12-16', title: '化学科目与化学反应器', items: [
      '新增化学科目：9 上 7 个单元 87 条知识点 + 25 道题（12 道选择自动判分，13 道实验/探究/计算为答案要点卡片）',
      '化学练习支持做对/没把握记录进度，接入错题本「化学错题」分区与学习报告统计',
      '新增「化学反应器」工具：化学式解析（相对分子质量、元素质量分数/质量比）、方程式自动配平、反应类型判断、常用相对原子质量、关联知识点与题目',
      '数学自动出题新增 9 个挑战级模板（垂径、圆周角、内切圆、切线、旋转、二次函数与反比例综合）和「几何挑战 / 函数综合」等预设',
      '英语造句引擎加强结构检查：多谓语动词、冠词后接错词、连续名词堆叠、口语词插句中等规则，并支持不规则动词',
      '草稿纸内支持把题目配图作为画布底图，可一键切换显示/隐藏',
    ],
  },
  {
    version: 'v2.0', date: '2026-12-16', title: '内容流水线、压轴例题与极简改版', items: [
      '新增内容流水线：加题/加词/加例题改 content/*.json 后运行 npm run content:build 自动校验并追加（只有末尾追加，不影响已有 id 与进度）',
      '数学题库新增 13 道挑战（level 4）真题：利润/增长率/篱笆/拱桥等应用题与反比例、旋转、圆、切线、内切圆几何大题，带图 9 道',
      '新增「压轴例题」页：收录 19 道真题高难与几何大题（T01–T11、G1–G10），含来源、难度、图形与可展开答案要点，支持按章节筛选',
      '配图生成器升级：新增 figParabolaRich / figHyperbolaRich / figCustom 与 10+ 几何旋转预设图，支持顶点、对称轴、交点、已知点标注',
      '英语造句引擎加强：不认识的词按单数主语处理，补全主谓一致/情态动词后原形/There is are/缺 be/不可数名词规则，不再判断语义',
      '草稿纸升级：重做（撤销后可恢复）、清空可撤销、笔粗切换、平滑笔迹、Ctrl+Z/Y 快捷键',
      '极简改版：去掉多余渐变/阴影/重复入口；首页新增右滑快捷面板（含今日进度、快捷开始、主题切换）',
      '新增「发音跟读」（听示范、慢速、语音识别打分、提示与记录）；新增听音选义、数学知识点速查、深色模式、按单元重置进度、导出分享备份',
      '修复提示条看不清（深色实底单行）、旧 WebView 兼容、返回页面滚动位置丢失与返回目标错误、选择层展开震动',
      '新增选择层原位展开、错题本搜索/语法错题/清空已掌握、背词滑动与键盘操作、空状态滚动条',
    ],
  },
  {
    version: 'v1.10', date: '2026-12-16', title: '发音跟读训练', items: [
      '新增「发音跟读」：听标准发音后跟读，语音识别自动打分（安卓走系统语音识别，浏览器走 Web Speech）',
      '跟读提示：音节拆分、重音位置、常见发音要点（th 咬舌、v/w、r、词尾 -ed/-s 等）与例句',
      '评分反馈：听到的内容、可能没读准的字母、再读一次；记录每个词的最佳分数与练习次数',
      '新增「慢速示范」读出单词；支持自查模式（设备不支持语音识别时）',
      '单词详情新增「跟读这个词」；修复返回页面时滚动位置丢失与几处返回目标不对的问题',
      '选择层展开去掉缩放/位移动画，避免点击时的“震动”感',
    ],
  },
  {
    version: 'v1.9', date: '2026-12-16', title: '体验升级与新练习', items: [
      '修复提示条看不清：改为深色实底、单行自适应，不再模糊',
      '兼容旧版手机 WebView：样式不再依赖 color-mix，卡片边框不再变黑',
      '多选项选择改为在按钮下方原位展开：再点收起、点外部或按 Esc 收起，级联选择原位替换',
      '视觉打磨：章节竖条、卡片细边高光、选择器展开高亮；滚动时关闭底栏毛玻璃更流畅',
      '语法练习接入每日统计与错题本，错题本支持语法错题重练、搜索、清空已掌握',
      '新增「听音选义」练习：听发音选中文释义，计入默写统计与错题本',
      '新增数学「知识点速查」：6 章定义、公式与性质',
      '新增外观模式：浅色 / 深色 / 跟随系统',
      '新增按单元/章节重置进度；导出支持分享/保存备份文件',
      '错题本、收藏夹、设置操作后不再跳回顶部；回到前台会补查每日提醒',
      '背词卡片支持左右滑动：左滑还不熟、右滑记住了',
    ],
  },
  {
    version: 'v1.8', date: '2026-12-15', title: '配图数据增强', items: [
      '坐标图增加坐标轴刻度数字与网格，抛物线/反比例/旋转坐标更直观',
      '反比例图标注已知点坐标，旋转图标注点 A 坐标，垂径/切线/圆周角图标注已知数据',
      '题库 87 题配图同步更新，图形改为程序生成、样式统一',
      '草稿纸可折叠显示题目与配图，新增手写撤销、Esc 关闭，修复草稿时答题快捷键误触',
      '修复错题本「只看英语/只看数学」时渲染报错导致已掌握操作不刷新',
      '错题本已掌握列表跟随科目/章节筛选，章节筛选选项显示待攻克/已掌握数量，顶部统计跟随筛选',
      '修复背词/默写选择「全部单元」后返回设置被重置为 Unit 1',
      '错题本试卷式复盘会先确认是否放弃未完成的试卷',
      '设置 → 关于新增「软件介绍」页：功能介绍、内容规模、内部系统与数据存储说明',
      '英语造句分析重构为独立引擎：语法/语义问题优先（反身代词作主语、people 单复数、主格宾格、There have 等），问题带类别标签',
      '造句参考修改更准确：herself is people → She is a person.',
    ],
  },
  {
    version: 'v1.7', date: '2026-12-15', title: '题目生成器与配图', items: [
      '新增通用题目生成器：按学科注册模板，内置 14 个数学模板，自动生成选择/填空题与解析',
      '生成器支持程序配图：函数图、圆、旋转坐标、正多边形、直线与圆',
      '数学科目页新增「随机出题」（5/10/15 题），不污染错题与进度，只计入今日数学',
      '随机题目工具数学新增「自动出题」题型',
      '数学题库补配图：二次函数、反比例函数、旋转、圆等 70 道旧题加入 SVG 图（共 87 题带图）',
    ],
  },
  {
    version: 'v1.6', date: '2026-12-15', title: '随机题目与体验完善', items: [
      '新增「随机题目」工具：各学科统一的随机抽题入口（英语造句、语法单选、数学题库随机）',
      '英语语法题由 24 题扩充到 56 题',
      '英语词库新增 273 个基础常用词（Unit 9 Basic Words，均带音标/词性/释义/例句）',
      '修复字体大小设置无效（改为整页缩放）',
      '多选项统一为「按钮 → 底部选择层」：每日目标、提醒时间、背景预设、随机题目学科/题型',
      '英语/数学科目页的单元、章节列表收进「年级」按钮，点开选择层再选单元/章节',
      '修复多处返回目标错误：设置/背词/默写/单词详情/错题试卷等改为从哪进回哪',
      '错题本数学错题支持按章节筛选，重练/试卷复盘只针对当前章节',
      '学习报告新增英语各单元、数学各章节的掌握进度',
    ],
  },
  {
    version: 'v1.5', date: '2026-12-15', title: '检查更新', items: [
      '设置新增「检查更新」：联网获取最新版本号与更新说明',
      '有新版本时可打开下载链接，覆盖安装即可保留学习记录',
      '设置里显示当前安装包版本号，并新增更新日志入口',
      '每日提醒改为到点自动触发，不再只在首页渲染时检查',
      '修复：「背词自动显示释义」开关逻辑相反、切到下一词失效',
      '安卓系统返回键支持页内返回（先关弹层/返回上一页，首页再退出）',
      '视觉升级：柔和渐变背景、卡片软阴影、毛玻璃悬浮底部导航',
      '背词卡改为居中质感卡片；按钮/进度条渐变；卡片与选项按压反馈、揭示与弹层过渡动效',
    ],
  },
  {
    version: 'v1.4', date: '2026-12-15', title: '操作与逻辑增强', items: [
      '首页显示「继续未完成的试卷」入口',
      '错题本数学新增「试卷式复盘」，整卷统一判分',
      '学习报告近 7 天柱子可点击，查看当天学习明细',
      '单词详情可加入/移出错题本、标记已掌握、移回学习中',
      '导出/导入包含设置（背景图除外）；导入后立即应用外观',
      '修复：清除记录/换词库/导入时残留的继续学习、未完成试卷等状态',
      '未完成试卷每 10 秒自动保存计时；每日提醒到点自动触发',
    ],
  },
  {
    version: 'v1.3', date: '2026-12-15', title: '试卷自动保存', items: [
      '试卷做到一半退出时自动保存，回到试卷页可点「继续作答」',
      '作答、选项、解题区实时保存，重新进入后计时接着累计',
      '可放弃未完成的试卷；交卷后自动清除保存',
    ],
  },
  {
    version: 'v1.2', date: '2026-12-15', title: '数学题库扩充', items: [
      '数学题库新增 14 题：新定义 5 题、数学史 4 题、趣味 4 题、应用题 1 题',
      '新题出自《九章算术》《墨经》等，全部附分步解析',
      '题库共 6 章 196 题，原有题目顺序与进度不受影响',
    ],
  },
  {
    version: 'v1.1', date: '2026-12-15', title: '设置与体验增强', items: [
      '设置新增自定义背景（预设/相册选图 + 透明度）、字体大小、主题色',
      '设置新增背词自动显示释义、英语发音口音、每日目标、每日提醒',
      '英语语法复习：8 个语法点，要点 + 练习 + 结果页',
      '工具：函数绘图、英语造句（本地规则检查与参考修改）',
      '错题本分「待攻克 / 已掌握」，可手动标记',
      '背词学习顺序、各组选择层、跳过按钮；界面整体精简紧凑',
    ],
  },
  {
    version: 'v1.0', date: '2026-12-14', title: '墨知上线', items: [
      '应用改名「墨知 / MoZhi」，启用新图标',
      '数学题库 182 题：选择 + 填空、几何图形、应用题分步解析',
      '真试卷纸面试卷模式：数学卷 / 英语卷，计时、答题卡、历史回看',
      '数学草稿纸、解题区、符号快捷键盘；错题复盘',
      '首页今日目标、学习/练习/工具/错题与收藏分区',
      '底部四个 Tab：首页 / 学习 / 试卷 / 我的',
    ],
  },
];

// ---------- 底部导航 ----------
const TABS = [
  { id: 'home', label: '首页', icon: ICON.home },
  { id: 'learn', label: '学习', icon: ICON.grid },
  { id: 'paper', label: '试卷', icon: ICON.paper },
  { id: 'me', label: '我的', icon: ICON.user },
];

function showTabbar(active) {
  app.tab = active;
  app.tabbar.innerHTML = '';
  TABS.forEach(t => {
    const b = el(`<button class="tab ${t.id === active ? 'on' : ''}" data-tab="${t.id}" aria-label="${t.label}"><span class="tab-ico">${t.icon}</span><span class="tab-lb">${t.label}</span></button>`);
    b.addEventListener('click', () => { if (app.tab !== t.id) renderTab(t.id); });
    app.tabbar.appendChild(b);
  });
  app.tabbar.classList.add('show');
  app.el.classList.add('has-tab');
}

function hideTabbar() {
  app.tabbar.classList.remove('show');
  app.el.classList.remove('has-tab');
}

function renderTab(id) {
  app.tab = id;
  if (id === 'learn') renderSubjects();
  else if (id === 'paper') renderPaperSetup();
  else if (id === 'me') renderMe();
  else renderHome();
}

function backToTab() {
  renderTab(app.tab);
}

// ---------- 工具 ----------
function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

let toastTimer;
function toast(msg) {
  let node = document.querySelector('.toast');
  if (!node) {
    node = el('<div class="toast"></div>');
    document.body.appendChild(node);
  }
  node.textContent = msg;
  node.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove('show'), 1600);
}

function buzz(ms) {
  try { if (ms > 0 && navigator.vibrate) navigator.vibrate(ms); } catch {}
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function learnedCount(words) {
  return words.filter(w => (app.progress[w.id]?.stage || 0) >= STAGE.LEARNING).length;
}

// 词性可能合并在释义里（如「有耐心的；n. 病人」），拆成 [词性, 释义] 列表展示；
// 没带词性前缀的后续义项并入上一项（用「；」连在同一行）
function cnParts(w) {
  const parts = w.cn.split(/[；;]/).map(s => s.trim()).filter(Boolean);
  const out = [];
  parts.forEach((p, i) => {
    const m = p.match(/^(n|v|adj|adv|prep|pron|phr|conj|num)\.\s*(.+)$/);
    if (m) out.push({ pos: m[1] + '.', text: m[2] });
    else if (i === 0) out.push({ pos: w.pos || '', text: p });
    else if (out.length) out[out.length - 1].text += '；' + p;
    else out.push({ pos: '', text: p });
  });
  return out;
}

// 按状态机读词的阶段：0 未学，1 学习中，2 熟悉，3 已掌握
function masteryOf(w) {
  return app.progress[w.id]?.stage || 0;
}

// 错题本/收藏按科目分：数学题 id 以 m 开头，英语词 id 以 u 开头
function wrongIdsOf(sid = curSubjectId) {
  return [...app.wrong].filter(id => {
    if (sid === 'math') return id.startsWith('m');
    if (sid === 'chem') return id.startsWith('c');
    return !id.startsWith('m') && !id.startsWith('g') && !id.startsWith('c');
  });
}
function grammarWrongCount() {
  return [...app.wrong].filter(id => id.startsWith('g')).length;
}
function wrongCountOf(sid = curSubjectId) {
  return wrongIdsOf(sid).length;
}
function favIdsOf(sid = curSubjectId) {
  return [...app.favs].filter(id => {
    if (sid === 'math') return id.startsWith('m');
    if (sid === 'chem') return id.startsWith('c');
    if (sid === 'grammar') return id.startsWith('g');
    return !id.startsWith('m') && !id.startsWith('g') && !id.startsWith('c');
  });
}
function favCountOf(sid = curSubjectId) {
  return favIdsOf(sid).length;
}

function refreshStats() {
  app.progress = loadProgress();
  app.favs = loadFavorites();
  app.wrong = new Set(loadWrong());
  app.wrongDone = loadWrongDone();
}

let ttsWarned = false;
let audioEl = null;

// 在线真人发音（有道词典）：音色标准，单词和短语都能读；失败时回退系统 TTS
function speakOnline(text) {
  try {
    if (audioEl) { audioEl.pause(); audioEl = null; }
    const t = app.settings.accent === 'uk' ? 1 : 2;
    const u = `https://dict.youdao.com/dictvoice?type=${t}&audio=` + encodeURIComponent(text);
    const a = new Audio(u);
    let fellBack = false;
    const fallbackOnce = () => { if (!fellBack) { fellBack = true; speakFallback(text); } };
    a.addEventListener('error', fallbackOnce);
    a.play().catch(fallbackOnce);
    audioEl = a;
    return true;
  } catch { return false; }
}

function speakFallback(text) {
  // Android 壳里 WebView 的 speechSynthesis 不可用，优先走原生 TTS 桥
  if (window.AndroidTTS && typeof window.AndroidTTS.speak === 'function') {
    try {
      if (window.AndroidTTS.failed && window.AndroidTTS.failed()) {
        if (!ttsWarned) { ttsWarned = true; toast('系统没有可用的英文语音引擎，请到系统设置里安装 TTS'); }
        return;
      }
      window.AndroidTTS.speak(text);
      return;
    } catch {}
  }
  if ('speechSynthesis' in window) {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = app.settings.accent === 'uk' ? 'en-GB' : 'en-US';
    u.rate = 0.9;
    // 部分浏览器 voices 异步加载，等一下再选英文声
    const voices = speechSynthesis.getVoices();
    const en = voices.find(v => /^en/i.test(v.lang));
    if (en) u.voice = en;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
    if (!ttsWarned && voices.length === 0) {
      ttsWarned = true;
      // 浏览器没有任何可用语音时，提示用户而不是静默失败
      setTimeout(() => { if (speechSynthesis.getVoices().length === 0) toast('当前设备没有可用的语音，发音无法播放'); }, 400);
    }
    return;
  }
  if (!ttsWarned) { ttsWarned = true; toast('当前设备不支持发音'); }
}

function speak(text) {
  if (speakOnline(text)) return;
  speakFallback(text);
}

// 慢速示范：走设备 TTS（Android 原生或浏览器语音合成）
function speakSlow(text) {
  if (window.AndroidTTS && typeof window.AndroidTTS.speakSlow === 'function') {
    try { window.AndroidTTS.speakSlow(text); return; } catch {}
  }
  if ('speechSynthesis' in window) {
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = app.settings.accent === 'uk' ? 'en-GB' : 'en-US';
      u.rate = 0.6;
      const voices = speechSynthesis.getVoices();
      const en = voices.find(v => /^en/i.test(v.lang));
      if (en) u.voice = en;
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
      return;
    } catch {}
  }
  speak(text);
}

function speakIfAuto(text) {
  if (app.settings.autoSpeak) speak(text);
}

// 每日提醒：开启后，当天还没学习且已到设定时间，首次进入首页或到点时给一次轻提示
let remindTimer = null;
function scheduleRemindCheck() {
  if (remindTimer) { clearTimeout(remindTimer); remindTimer = null; }
  if (!app.settings.remindEnabled) return;
  const [hh, mm] = String(app.settings.remindTime || '20:00').split(':').map(Number);
  const now = new Date();
  const target = new Date(now);
  target.setHours(hh || 20, mm || 0, 0, 0);
  if (target <= now) target.setDate(target.getDate() + 1);
  const delay = Math.min(target.getTime() - now.getTime(), 2147483647);
  remindTimer = setTimeout(() => { maybeRemindStudy(); scheduleRemindCheck(); }, delay);
}

// 安卓切后台时 WebView 定时器会被挂起，回到前台补查一次并重排
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    maybeRemindStudy();
    scheduleRemindCheck();
  }
});

function maybeRemindStudy() {
  if (!app.settings.remindEnabled) return;
  const now = new Date();
  const [hh, mm] = String(app.settings.remindTime || '20:00').split(':').map(Number);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  if (nowMin < (hh || 20) * 60 + (mm || 0)) return;
  const today = loadToday();
  if (today.done > 0) return;
  const d = new Date();
  const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  if (localStorage.getItem('studypad.remind-shown') === key) return;
  try { localStorage.setItem('studypad.remind-shown', key); } catch {}
  toast('今日还没有学习记录，完成今天的计划吧');
  if ('Notification' in window && Notification.permission === 'granted') {
    try { new Notification('墨知 · 今日学习提醒', { body: '今天的任务还没完成，来学一会儿吧' }); } catch {}
  }
}

function setTop(title, sub, backTo) {
  hideTabbar();
  app.pageKey = `${title}|${sub || ''}`;
  app.pageRemember = true;
  app.backFn = typeof backTo === 'function' ? backTo : null;
  app.bar.innerHTML = '';
  if (backTo) {
    const b = el(`<button class="icon-btn back" aria-label="返回">${ICON.back}</button>`);
    b.addEventListener('click', backTo);
    app.bar.appendChild(b);
  }
  const t = el(`<div class="title">${esc(title)}${sub ? `<small>${esc(sub)}</small>` : ''}</div>`);
  app.bar.appendChild(t);
}

function show(node, { noScroll = false } = {}) {
  app.navStack = app.navStack || [];
  const oldView = app.el.querySelector('.view');
  const oldKey = oldView ? (oldView.dataset.scrollKey || '') : '';
  const oldScroll = oldView ? oldView.scrollTop : 0;
  const oldRemember = !!(oldView && oldView.dataset.remember === '1');
  const key = app.pageKey || '';
  const remember = app.pageRemember !== false;
  app.pageRemember = true;
  let restore = 0;
  if (oldView && key && oldKey === key) {
    // 同一页重渲染（筛选、切换选项、标记已掌握等）：保持滚动位置
    if (remember || oldRemember) restore = oldScroll;
  } else if (key) {
    const top = app.navStack[app.navStack.length - 1];
    if (top && top.key === key) {
      // 返回上一页：恢复离开时的滚动位置
      app.navStack.pop();
      if (remember || oldRemember) restore = top.scroll;
    } else if (oldRemember && oldKey) {
      app.navStack.push({ key: oldKey, scroll: oldScroll });
      if (app.navStack.length > 30) app.navStack.shift();
    }
  }
  app.el.innerHTML = '';
  if (noScroll) node.classList.add('no-scroll');
  node.dataset.scrollKey = key;
  if (remember) node.dataset.remember = '1';
  app.el.appendChild(node);
  if (restore > 0) {
    node.scrollTop = restore;
    requestAnimationFrame(() => { if (node.isConnected && node.scrollTop === 0) node.scrollTop = restore; });
  }
}

// 同一页内操作后重渲染时保留滚动位置（避免整页跳回顶部）
function keepScroll(fn) {
  const cur = app.el.querySelector('.view');
  const top = cur ? cur.scrollTop : 0;
  fn();
  const next = app.el.querySelector('.view');
  if (next && top) next.scrollTop = top;
}

// 安卓实体返回键：先关浮层，再返回上一页；在首页时交给系统退出
function handleBackAction() {
  const drawer = document.querySelector('.side-drawer.open, .side-drawer.dragging');
  if (drawer) { closeHomeDrawer(); return true; }
  const draft = document.querySelector('.draft-overlay');
  if (draft) {
    const close = draft.querySelector('#draftClose');
    if (close) close.click(); else draft.remove();
    return true;
  }
  const inlinePick = document.querySelector('.pick-inline');
  if (inlinePick) {
    closeInlinePick(inlinePick, true);
    return true;
  }
  const sheets = document.querySelectorAll('.pick-sheet');
  if (sheets.length) {
    const top = sheets[sheets.length - 1];
    const close = top.querySelector('.pick-close');
    if (close) close.click(); else top.remove();
    return true;
  }
  const sheet = document.querySelector('.goal-sheet');
  if (sheet) {
    const close = sheet.querySelector('#sheetClose, #goalCancel, .btn.quiet');
    if (close) close.click(); else sheet.remove();
    return true;
  }
  if (app.backFn) {
    try { app.backFn(); } catch {}
    return true;
  }
  if (app.tab && app.tab !== 'home') {
    renderTab('home');
    return true;
  }
  return false;
}
window.__mozhiBack = handleBackAction;

// 每个页面渲染前先清掉上一页注册的监听，避免泄漏
function resetCleanups() {
  if (app.cleanups) {
    app.cleanups.forEach(fn => fn());
    app.cleanups = [];
  }
}

// 每日目标选择（统一用底部选择层）
function openGoalPicker(current) {
  openPickSheet('每日目标', [10, 15, 20, 30, 50].map(n => ({
    label: `${n} 项`,
    desc: n === current ? '当前目标' : (n <= 15 ? '轻松完成' : n <= 30 ? '稳步推进' : '冲刺模式'),
    on: n === current,
    onToggle: () => { app.settings = saveSettings({ dailyGoal: n }); },
  })), { onClose: () => renderHome() });
}

// ---------- 通用选择层（原位展开：选项出现在按钮下方；找不到锚点时回退到底部选择层） ----------
let lastClickEl = null;
document.addEventListener('click', e => {
  lastClickEl = e.target instanceof Element ? e.target : null;
}, true);

// 滚动期间去掉底栏毛玻璃（Android WebView 上实时模糊很吃性能），停下后恢复
let scrollEndTimer = null;
document.addEventListener('scroll', () => {
  document.body.classList.add('is-scrolling');
  clearTimeout(scrollEndTimer);
  scrollEndTimer = setTimeout(() => document.body.classList.remove('is-scrolling'), 140);
}, { capture: true, passive: true });

// 点面板外部 / 按 Esc 时收起原位面板
function closeInlinePick(panel, fireClose = true) {
  if (!panel) return;
  const trigger = panel.__trigger;
  panel.remove();
  if (trigger) trigger.classList.remove('pick-open');
  if (fireClose && typeof panel.__onClose === 'function') panel.__onClose();
}

document.addEventListener('click', e => {
  const panels = [...document.querySelectorAll('.pick-inline')];
  if (!panels.length) return;
  const t = e.target instanceof Element ? e.target : null;
  if (!t || t.closest('.pick-inline')) return;
  if (panels.some(p => (p.__trigger && p.__trigger.contains(t)) || Date.now() - (p.__t || 0) < 220)) return;
  panels.forEach(p => closeInlinePick(p, true));
});

document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const drawer = document.querySelector('.side-drawer.open, .side-drawer.dragging');
  if (drawer) { e.preventDefault(); closeHomeDrawer(); return; }
  const panel = [...document.querySelectorAll('.pick-inline')].pop();
  if (panel) { e.preventDefault(); closeInlinePick(panel, true); }
});

function closePickSheets() {
  document.querySelectorAll('.pick-sheet').forEach(n => n.remove());
  document.querySelectorAll('.pick-inline').forEach(n => {
    if (n.__trigger) n.__trigger.classList.remove('pick-open');
    n.remove();
  });
}

// 收起当前展开的原位面板（重新渲染页面时也由页面结构自动消失）
function findPickAnchor(trigger) {
  if (!trigger || !trigger.isConnected) return null;
  const old = trigger.closest('.pick-inline');
  if (old && old.parentElement) return { replace: old, trigger: old.__trigger || null };
  if (trigger.closest('.goal-sheet, .draft-overlay')) return null;
  const node = trigger.closest('button, .row, .today-goal') || trigger;
  if (!node.isConnected) return null;
  if (node.classList.contains('pick-btn')) {
    const row = node.closest('.pick-row');
    const host = row && row.parentElement ? row : node;
    return host.parentElement ? { after: host, trigger: node } : null;
  }
  if (node.classList.contains('row')) return node.parentElement ? { after: node, trigger: node } : null;
  const card = node.closest('.today-card');
  if (card && card.parentElement) return { after: card, trigger: node };
  return node.parentElement ? { after: node, trigger: node } : null;
}

function openPickSheet(title, options, opts = {}) {
  if (typeof opts === 'boolean') opts = { multi: opts };
  const anchor = findPickAnchor(lastClickEl);
  if (anchor) return openPickInline(title, options, opts, anchor);
  return openPickSheetFallback(title, options, opts);
}

function openPickInline(title, options, opts, anchor) {
  const multi = !!opts.multi;
  // 再点同一个按钮：收起
  if (anchor.after) {
    const same = [...document.querySelectorAll('.pick-inline')].find(p => p.__anchor === anchor.after);
    if (same) { closeInlinePick(same, true); return same; }
  }
  if (anchor.replace) {
    // 级联选择：保留旧面板的位置，插入新面板后再移除旧的
    document.querySelectorAll('.pick-inline').forEach(n => {
      if (n === anchor.replace) return;
      if (n.__trigger) n.__trigger.classList.remove('pick-open');
      n.remove();
    });
  } else {
    closePickSheets();
  }
  const compact = options.every(o => String(o.label).length <= 8) && (options.every(o => !o.desc) || options.length > 10);
  const panel = el(`
    <div class="pick-inline">
      <div class="pick-inline-head">
        <span class="pick-inline-title">${esc(title)}</span>
        <button class="pick-inline-close" aria-label="收起">×</button>
      </div>
      <div class="pick-inline-list ${compact ? 'is-grid' : ''}">
        ${options.map((o, i) => `
          <button class="pick-option ${o.on ? 'on' : ''}" data-i="${i}">
            <span class="pick-option-main">
              <span class="po-name">${esc(o.label)}</span>
              ${o.desc ? `<span class="po-desc">${esc(o.desc)}</span>` : ''}
            </span>
            ${o.on ? '<span class="po-check">✓</span>' : (o.more ? `<span class="po-more">${esc(o.more)} ›</span>` : '')}
          </button>`).join('')}
      </div>
      ${multi ? '<button class="btn primary pick-done">完成</button>' : ''}
    </div>
  `);
  panel.__trigger = anchor.trigger || null;
  panel.__onClose = opts.onClose;
  panel.__t = Date.now();
  if (anchor.replace) {
    panel.__trigger = anchor.trigger || anchor.replace.__trigger || null;
    anchor.replace.insertAdjacentElement('afterend', panel);
    anchor.replace.remove();
  } else {
    anchor.after.insertAdjacentElement('afterend', panel);
    panel.__anchor = anchor.after;
  }
  if (panel.__trigger) panel.__trigger.classList.add('pick-open');
  panel.querySelector('.pick-inline-close').addEventListener('click', () => closeInlinePick(panel, true));
  const done = panel.querySelector('.pick-done');
  if (done) done.addEventListener('click', () => closeInlinePick(panel, true));
  panel.querySelectorAll('.pick-option').forEach(b => {
    b.addEventListener('click', () => {
      const o = options[Number(b.dataset.i)];
      if (o.keepOpen) { o.onToggle && o.onToggle(panel); return; }
      o.onToggle && o.onToggle(panel);
      if (multi) {
        b.classList.toggle('on');
        const chk = b.querySelector('.po-check');
        if (chk) chk.remove();
        if (b.classList.contains('on')) b.insertAdjacentHTML('beforeend', '<span class="po-check">✓</span>');
        opts.onChange && opts.onChange();
      } else {
        closeInlinePick(panel, true);
      }
    });
  });
  return panel;
}

// 回退：没有可定位的触发按钮时（例如程序直接调用）仍用底部选择层
function openPickSheetFallback(title, options, opts = {}) {
  const multi = !!opts.multi;
  const sheet = el(`
    <div class="goal-sheet pick-sheet">
      <div class="goal-sheet-inner">
        <div class="pick-sheet-head">
          <div class="goal-sheet-title">${esc(title)}</div>
          <button class="pick-close" aria-label="关闭">×</button>
        </div>
        <div class="pick-list">
          ${options.map((o, i) => `
            <button class="pick-option ${o.on ? 'on' : ''}" data-i="${i}">
              <span class="pick-option-main">
                <span class="po-name">${esc(o.label)}</span>
                ${o.desc ? `<span class="po-desc">${esc(o.desc)}</span>` : ''}
              </span>
              ${o.on ? '<span class="po-check">✓</span>' : (o.more ? `<span class="po-more">${esc(o.more)} ›</span>` : '')}
            </button>`).join('')}
        </div>
        ${multi ? '<button class="btn primary pick-done">完成</button>' : ''}
      </div>
    </div>
  `);
  document.body.appendChild(sheet);
  const close = () => { sheet.remove(); opts.onClose && opts.onClose(); };
  sheet.addEventListener('click', e => { if (e.target === sheet) close(); });
  sheet.querySelector('.pick-close').addEventListener('click', close);
  const done = sheet.querySelector('.pick-done');
  if (done) done.addEventListener('click', close);
  sheet.querySelectorAll('.pick-option').forEach(b => {
    b.addEventListener('click', () => {
      const o = options[Number(b.dataset.i)];
      if (o.keepOpen) { o.onToggle && o.onToggle(); return; }
      o.onToggle && o.onToggle();
      if (multi) {
        b.classList.toggle('on');
        const chk = b.querySelector('.po-check');
        if (chk) chk.remove();
        if (b.classList.contains('on')) b.insertAdjacentHTML('beforeend', '<span class="po-check">✓</span>');
        opts.onChange && opts.onChange();
      } else {
        sheet.remove();
        opts.onClose && opts.onClose();
      }
    });
  });
  return sheet;
}

// 英语范围选择：级联到“按单元”的第二层
function openStudyScopeSheet(state, onPicked) {
  closePickSheets();
  openPickSheet('选择范围', [
    {
      label: '全部单元（九年级上册）', desc: `${allWords().length} 词`,
      on: state.source === 'grade',
      onToggle: () => { state.source = 'grade'; state.unit = null; closePickSheets(); onPicked(); },
    },
    {
      label: '按单元', desc: '选择具体单元', more: '下一层', keepOpen: true,
      on: state.source === 'unit',
      onToggle: () => {
        openPickSheet('选择单元', curUnits().map(u => ({
          label: `${unitName(u.unit)} · ${u.title}`, desc: `${u.words.length} 词`,
          on: state.source === 'unit' && state.unit === u.unit,
          onToggle: () => { state.source = 'unit'; state.unit = u.unit; closePickSheets(); onPicked(); },
        })), { onClose: () => onPicked() });
      },
    },
    {
      label: '收藏夹', desc: `${allWords().filter(w => app.favs.has(w.id)).length} 词`,
      on: state.source === 'fav',
      onToggle: () => { state.source = 'fav'; state.unit = null; closePickSheets(); onPicked(); },
    },
    {
      label: '错题本', desc: `${allWords().filter(w => app.wrong.has(w.id)).length} 词`,
      on: state.source === 'wrong',
      onToggle: () => { state.source = 'wrong'; state.unit = null; closePickSheets(); onPicked(); },
    },
  ], { onClose: () => onPicked() });
}

// ---------- 首页快捷面板（右滑拉出） ----------
let homeDrawerEls = null;

function ensureHomeDrawer() {
  if (homeDrawerEls && homeDrawerEls.root.isConnected) return homeDrawerEls;
  const backdrop = el('<div class="side-backdrop" aria-hidden="true"></div>');
  const root = el('<aside class="side-drawer" aria-label="快捷面板"></aside>');
  backdrop.addEventListener('click', closeHomeDrawer);
  document.body.appendChild(backdrop);
  document.body.appendChild(root);
  homeDrawerEls = { backdrop, root };
  return homeDrawerEls;
}

function renderHomeDrawerContent(root) {
  refreshStats();
  const goal = loadDailyGoal();
  const today = loadToday();
  const done = Math.min(today.done, goal);
  const pct = Math.max(0, Math.min(100, Math.round((goal ? done / goal : 0) * 100)));
  const streak = loadStreak();
  const knownEn = learnedCount(SUBJECTS.en.units.flatMap(u => u.words));
  const saved = restoreStudy();
  const darkOn = document.documentElement.dataset.mode === 'dark';
  const wrongAll = wrongCountOf('en') + wrongCountOf('math') + wrongCountOf('chem') + grammarWrongCount();
  const favAll = favCountOf('en') + favCountOf('math') + favCountOf('chem');
  root.innerHTML = `
    <div class="side-head">
      <div>
        <div class="side-title">快捷面板</div>
        <div class="side-sub">${new Date().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' })}</div>
      </div>
      <button class="side-close" aria-label="关闭">×</button>
    </div>
    <div class="side-progress-card">
      <div class="side-pg-row"><span>今日目标</span><b>${done} / ${goal}</b></div>
      <div class="bar"><i style="width:${pct}%"></i></div>
      <div class="side-pg-meta">${done >= goal ? '今日已完成' : `还差 ${goal - done} 项`} · 连续 ${streak} 天 · 英语已学 ${knownEn}</div>
    </div>
    <div class="side-section-label">快捷开始</div>
    <div class="side-menu">
      ${saved ? `<button class="side-item" data-act="resume"><span class="side-ico">${ICON.book}</span><span class="grow"><b>继续上次学</b><small>第 ${saved.index + 1}/${saved.queue.length} · ${esc(saved.label)}</small></span><span class="side-chev">${ICON.chev}</span></button>` : ''}
      <button class="side-item" data-act="today"><span class="side-ico">${ICON.book}</span><span class="grow"><b>背今天的词</b><small>今日待学一组词</small></span><span class="side-chev">${ICON.chev}</span></button>
      <button class="side-item" data-act="listen"><span class="side-ico">${ICON.sound}</span><span class="grow"><b>听音选义</b><small>听发音选中文释义</small></span><span class="side-chev">${ICON.chev}</span></button>
      <button class="side-item" data-act="pron"><span class="side-ico">${ICON.sound}</span><span class="grow"><b>发音跟读</b><small>听示范跟读打分</small></span><span class="side-chev">${ICON.chev}</span></button>
      <button class="side-item" data-act="dictate"><span class="side-ico">${ICON.pen}</span><span class="grow"><b>默写单词</b><small>看中文写英文</small></span><span class="side-chev">${ICON.chev}</span></button>
      <button class="side-item" data-act="wrong"><span class="side-ico">✎</span><span class="grow"><b>错题本</b><small>待攻克 ${wrongAll} 项</small></span><span class="side-chev">${ICON.chev}</span></button>
      <button class="side-item" data-act="fav"><span class="side-ico">★</span><span class="grow"><b>收藏夹</b><small>${favAll} 项收藏</small></span><span class="side-chev">${ICON.chev}</span></button>
    </div>
    <div class="side-section-label">其他</div>
    <div class="side-menu">
      <button class="side-item" data-act="stats"><span class="side-ico">${ICON.grid}</span><span class="grow"><b>学习报告</b><small>进度与近 7 天</small></span><span class="side-chev">${ICON.chev}</span></button>
      <button class="side-item" data-act="paper"><span class="side-ico">${ICON.paper}</span><span class="grow"><b>试卷模式</b><small>随机组卷 · 统一判分</small></span><span class="side-chev">${ICON.chev}</span></button>
      <button class="side-item" data-act="settings"><span class="side-ico">⚙</span><span class="grow"><b>设置</b><small>朗读、主题、备份</small></span><span class="side-chev">${ICON.chev}</span></button>
    </div>
    <button class="side-mode-btn" data-act="toggle-dark">${darkOn ? '当前深色 · 切到浅色' : '当前浅色 · 切到深色'}</button>
  `;
  root.querySelector('.side-close').addEventListener('click', closeHomeDrawer);
  root.querySelectorAll('[data-act]').forEach(b => {
    b.addEventListener('click', () => {
      const act = b.dataset.act;
      if (act === 'toggle-dark') {
        app.settings = saveSettings({ colorMode: darkOn ? 'light' : 'dark' });
        applyAppearance();
        renderHomeDrawerContent(root);
        return;
      }
      closeHomeDrawer();
      const enWords = SUBJECTS.en.units.flatMap(u => u.words);
      if (act === 'resume') continueStudy();
      else if (act === 'today') { const btn = document.querySelector('#startToday'); if (btn) btn.click(); }
      else if (act === 'listen') startListenQuiz(enWords, () => renderHome());
      else if (act === 'pron') startPronTrain(enWords, '全部单元', () => renderHome());
      else if (act === 'dictate') { curSubjectId = 'en'; renderDictateSetup(null, () => renderHome()); }
      else if (act === 'wrong') renderWrongBook(() => renderHome());
      else if (act === 'fav') renderFavBook(() => renderHome());
      else if (act === 'stats') renderStats(() => renderHome());
      else if (act === 'paper') renderTab('paper');
      else if (act === 'settings') renderSettings(() => renderHome());
    });
  });
}

function openHomeDrawer() {
  const els = ensureHomeDrawer();
  renderHomeDrawerContent(els.root);
  els.root.classList.remove('dragging');
  els.backdrop.classList.remove('dragging');
  els.root.style.transform = '';
  els.backdrop.style.opacity = '';
  els.root.classList.add('open');
  els.backdrop.classList.add('open');
}

function closeHomeDrawer() {
  if (!homeDrawerEls) return;
  const { root, backdrop } = homeDrawerEls;
  root.classList.remove('open', 'dragging');
  backdrop.classList.remove('open', 'dragging');
  root.style.transform = '';
  backdrop.style.opacity = '';
}

function homeDrawerDrag(dx) {
  const els = ensureHomeDrawer();
  if (!els.root.dataset.ready) { renderHomeDrawerContent(els.root); els.root.dataset.ready = '1'; }
  const w = els.root.offsetWidth || Math.min(window.innerWidth * 0.78, 320);
  const x = Math.max(0, Math.min(dx, w));
  els.root.classList.add('dragging');
  els.backdrop.classList.add('dragging');
  els.root.classList.toggle('open', x > w * 0.36);
  els.backdrop.classList.toggle('open', x > w * 0.36);
  els.root.style.transform = `translateX(${x - w}px)`;
  els.backdrop.style.opacity = String((x / w) * 0.38);
  return w;
}

function homeDrawerEnd(dx, quick) {
  const els = homeDrawerEls;
  if (!els) return;
  const w = els.root.offsetWidth || Math.min(window.innerWidth * 0.78, 320);
  const open = dx > w * 0.36 || (quick && dx > 48);
  els.root.classList.remove('dragging');
  els.backdrop.classList.remove('dragging');
  els.root.style.transform = '';
  els.backdrop.style.opacity = '';
  if (open) openHomeDrawer(); else closeHomeDrawer();
}

// ---------- 首页 ----------
function bindSubjectItems(root) {
  root.querySelectorAll('.subject-item').forEach(b => {
    b.addEventListener('click', () => {
      const sid = b.dataset.subject;
      if (artsSubjects[sid]) { renderArtsSubject(sid); return; }
      curSubjectId = sid;
      app.study = null;
      app.dictation = null;
      if (sid === 'math') renderMathSubject();
      else if (sid === 'chem') renderChemSubject();
      else renderSubject();
    });
  });
}

function gradePlanHtml() {
  return `
    <div class="grade-plan">
      <button class="grade-chip on" type="button" aria-current="true">${CURRENT_GRADE}<em>当前</em></button>
      ${UPCOMING_GRADES.map(g => `<button class="grade-chip soon" type="button" disabled aria-disabled="true">${esc(g.name)}<em>规划中</em></button>`).join('')}
    </div>`;
}

function subjectGridHtml() {
  const arts = Object.values(artsSubjects).map(sj => `
      <button class="subj-card subject-item" data-subject="${sj.id}">
        <span class="subj-mark">${esc(sj.mark)}</span>
        <span class="subj-name">${esc(sj.name)}</span>
        <span class="subj-pct subj-soon-tag">资料</span>
        <span class="subj-bar"><i style="width:0%"></i></span>
        <span class="subj-meta">${esc(sj.desc)}</span>
      </button>`).join('');
  const soon = UPCOMING_SUBJECTS.map(sj => `
      <button class="subj-card soon" type="button" disabled aria-disabled="true" title="${esc(sj.plan)}">
        <span class="subj-mark">${esc(sj.mark)}</span>
        <span class="subj-name">${esc(sj.name)}</span>
        <span class="subj-pct subj-soon-tag">规划中</span>
        <span class="subj-bar"><i style="width:0%"></i></span>
        <span class="subj-meta">暂未开放</span>
      </button>`).join('');
  return Object.values(SUBJECTS).map(sj => {
    const items = sj.units.flatMap(u => u.words);
    const k = sj.id === 'math' ? mathProgRight() : sj.id === 'chem' ? chemProgRight() : learnedCount(items);
    const t = items.length;
    const pct = t ? Math.round((k / t) * 100) : 0;
    return `
      <button class="subj-card subject-item" data-subject="${sj.id}">
        <span class="subj-mark">${sj.mark}</span>
        <span class="subj-name">${sj.name}</span>
        <span class="subj-pct">${pct}<small>%</small></span>
        <span class="subj-bar"><i style="width:${pct}%"></i></span>
        <span class="subj-meta">${k}/${t} ${sj.wordLabel}</span>
      </button>`;
  }).join('') + arts + soon;
}

function renderHome() {
  resetCleanups();
  app.pageKey = 'home';
  app.pageRemember = true;
  hideTabbar();
  app.bar.innerHTML = '';
  app.bar.appendChild(el('<div class="title">墨知</div>'));

  refreshStats();
  maybeRemindStudy();
  const today = loadToday();
  const streak = loadStreak();
  const dailyGoal = loadDailyGoal();
  const goalDone = today.done;
  const goalPct = Math.min(100, Math.round((goalDone / dailyGoal) * 100));
  const remain = Math.max(0, dailyGoal - goalDone);
  const enTodayCount = today.enDone || 0;
  const enRemain = Math.max(0, dailyGoal - enTodayCount);
  const todayPick = pickTodayWords(enRemain || 10);
  const savedStudy = restoreStudy();
  const unfinishedPaper = loadPaperDraft();
  const mathToday = today.math || 0;
  // today.done 是「英语词(去重) + 数学题」的混合项数；英语词数用 store 的 enDone，不把数学算进去
  const goalDoneFlag = goalPct >= 100;
  const ctaLabel = goalDoneFlag ? '今日目标已完成 · 继续复习'
    : enRemain > 0 ? `背今天的 ${todayPick.list.length} 个词`
    : `刷今天的 ${Math.max(3, dailyGoal - mathToday)} 道数学题`;
  const hour = new Date().getHours();
  const greet = hour < 6 ? '夜深了' : hour < 12 ? '早上好' : hour < 18 ? '下午好' : '晚上好';

  const view = el(`
    <section class="view home-view">
      <button class="side-handle" id="sideHandle" aria-label="打开快捷面板"><i></i></button>
      <div class="home-top">
        <div class="eyebrow">${new Date().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' })}</div>
        <h1 class="home-greet">${greet}</h1>
      </div>

      <div class="today-card ${goalPct >= 100 ? 'done' : ''}">
        <div class="today-head">
          <span class="today-label">今日目标</span>
          <button class="today-goal" id="goalEdit" aria-label="调整每日目标">${Math.min(goalDone, dailyGoal)} / ${dailyGoal} ›</button>
        </div>
        <div class="bar"><i style="width:${goalPct}%"></i></div>
        <div class="today-meta">
          <span>${goalPct >= 100 ? '今日目标已完成' : `还差 ${remain} 项`}</span>
          ${streak > 0 ? `<span class="streak">${ICON.flame}连续 ${streak} 天</span>` : ''}
        </div>
        <button class="btn primary today-cta" id="startToday">${ctaLabel}</button>
        <div class="today-note">${todayPick.list.length ? `${todayPick.hasFresh ? `还有 ${todayPick.freshCount} 个新词没学` : '复习没掌握的词'}` : '英语词已全部掌握，可以改刷数学题'}</div>
      </div>

      ${savedStudy ? `
      <button class="resume-row" id="resumeStudy">
        <div class="rr-ico">${ICON.book}</div>
        <div class="grow">
          <div class="rr-t">继续上次学 · 第 ${savedStudy.index + 1}/${savedStudy.queue.length}</div>
          <div class="rr-s">${esc(savedStudy.label)}</div>
        </div>
        <div class="chev">${ICON.chev}</div>
      </button>` : ''}

      ${unfinishedPaper ? `
      <button class="resume-row" id="resumePaperHome">
        <div class="rr-ico">${ICON.paper}</div>
        <div class="grow">
          <div class="rr-t">继续未完成的试卷</div>
          <div class="rr-s">${esc(unfinishedPaper.label || '')} · 已答 ${(unfinishedPaper.answers || []).filter(a => String(a || '').trim()).length}/${unfinishedPaper.ids.length} 题</div>
        </div>
        <div class="chev">${ICON.chev}</div>
      </button>` : ''}

      <div class="section-label"><h2>学习</h2></div>
      <div class="subject-grid">${subjectGridHtml()}</div>

      <div class="section-label"><h2>练习</h2></div>
      <div class="card">
        <button class="row" id="taskMath">
          <div class="unit-badge">∑</div>
          <div class="grow"><div class="name">刷数学题</div><div class="meta">${mathToday ? `今天已做 ${mathToday} 题 · 目标 ${dailyGoal} 题` : `今日目标 ${dailyGoal} 题（选择+填空）`}</div></div>
          <div class="chev">${ICON.chev}</div>
        </button>
        <button class="row" id="quickDict">
          <div class="unit-badge">${ICON.pen}</div>
          <div class="grow"><div class="name">默写单词</div><div class="meta">${today.dictated ? `今天已默 ${today.dictated} 词` : '看中文写英文，逐题核对'}</div></div>
          <div class="chev">${ICON.chev}</div>
        </button>
        <button class="row" id="quickGrammar">
          <div class="unit-badge">${ICON.grammar}</div>
          <div class="grow"><div class="name">语法复习</div><div class="meta">${grammarTopics.length} 个语法点 · ${grammarTopics.reduce((a, t) => a + t.quiz.length, 0)} 题</div></div>
          <div class="chev">${ICON.chev}</div>
        </button>
      </div>

      <div class="section-label"><h2>工具</h2></div>
      <div class="card" id="homeTools">
        ${tools.items.map(t => `
        <button class="row home-tool-row" data-tool="${t.id}">
          <div class="unit-badge">${esc(t.mark)}</div>
          <div class="grow"><div class="name">${esc(t.name)}</div><div class="meta">${esc(t.desc)}</div></div>
          <div class="chev">${ICON.chev}</div>
        </button>`).join('')}
      </div>

    </section>
  `);
  bindSubjectItems(view);
  view.querySelector('#sideHandle').addEventListener('click', openHomeDrawer);
  // 右滑拉出快捷面板（带跟手拖动）
  let swX = 0, swY = 0, swT = 0, tracking = false, dragging = false;
  view.addEventListener('touchstart', e => {
    const t = e.touches[0];
    if (!t || document.querySelector('.side-drawer.open')) return;
    tracking = true; dragging = false;
    swX = t.clientX; swY = t.clientY; swT = Date.now();
  }, { passive: true });
  view.addEventListener('touchmove', e => {
    if (!tracking) return;
    const t = e.touches[0];
    if (!t) return;
    const dx = t.clientX - swX;
    const dy = t.clientY - swY;
    if (dx > 14 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      dragging = true;
      homeDrawerDrag(dx);
    }
  }, { passive: true });
  view.addEventListener('touchend', e => {
    if (!tracking) return;
    tracking = false;
    const t = e.changedTouches[0];
    const dx = t ? t.clientX - swX : 0;
    const dy = t ? t.clientY - swY : 0;
    const quick = Date.now() - swT < 500;
    if (dragging) homeDrawerEnd(dx, quick);
    else if (dx > 64 && Math.abs(dx) > Math.abs(dy) * 1.3 && quick) openHomeDrawer();
    dragging = false;
  }, { passive: true });
  view.addEventListener('touchcancel', () => {
    if (dragging) homeDrawerEnd(0, false);
    tracking = false; dragging = false;
  }, { passive: true });
  view.querySelector('#goalEdit')?.addEventListener('click', () => openGoalPicker(dailyGoal));
  view.querySelector('#resumeStudy')?.addEventListener('click', continueStudy);
  view.querySelector('#resumePaperHome')?.addEventListener('click', () => {
    const d = loadPaperDraft();
    if (d) resumePaperDraft(d, () => renderHome());
  });
  view.querySelector('#favEntryHome')?.addEventListener('click', () => renderFavBook(() => renderHome()));
  view.querySelector('#startToday').addEventListener('click', () => {
    if (enRemain > 0 && todayPick.list.length) {
      curSubjectId = 'en';
      startStudy(todayPick.list, goalDoneFlag ? '额外复习' : '今日待学', renderHome, todayPick.list.length);
      return;
    }
    if (remain > 0) {
      curSubjectId = 'math';
      startMathToday();
      return;
    }
    toast('今日目标已完成，可以继续复习');
    renderHome();
  });
  view.querySelector('#taskMath').addEventListener('click', () => {
    curSubjectId = 'math';
    startMathToday();
  });
  view.querySelector('#taskWrong')?.addEventListener('click', () => renderWrongBook(() => renderHome()));
  view.querySelector('#quickDict').addEventListener('click', () => {
    curSubjectId = 'en';
    renderDictateSetup(null, () => renderHome());
  });
  view.querySelector('#quickGrammar').addEventListener('click', () => renderGrammarList());
  view.querySelectorAll('.home-tool-row').forEach(b => {
    b.addEventListener('click', () => {
      const t = tools.items.find(x => x.id === b.dataset.tool);
      if (t) t.render();
    });
  });
  show(view);
  showTabbar('home');
}

// ---------- 学习 Tab ----------
function dailyLineHtml() {
  const pool = [];
  for (const u of SUBJECTS.en.units) {
    for (const w of u.words) {
      if (w.ex && w.exCn) pool.push({ tag: '英语', text: w.ex, sub: w.exCn });
    }
  }
  try {
    for (const g of (artsSubjects.cn && artsSubjects.cn.groups) || []) {
      if (g.title.includes('古诗')) {
        for (const it of g.items || []) {
          const line = String(it.body || '').split('\n')[0].replace(/…….*$/, '').slice(0, 70);
          if (line) pool.push({ tag: '语文', text: line, sub: `${it.title} · ${it.author}` });
        }
      }
    }
  } catch {}
  if (!pool.length) return '';
  const d = new Date();
  const key = `${d.getFullYear()}${d.getMonth() + 1}${d.getDate()}`;
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  const it = pool[h % pool.length];
  return `<div class="card daily-line">
    <span class="daily-line-tag">今日一句 · ${esc(it.tag)}</span>
    <div class="daily-line-text">${esc(it.text)}</div>
    <div class="daily-line-sub">${esc(it.sub || '')}</div>
  </div>`;
}

function renderSubjects() {
  resetCleanups();
  refreshStats();
  setTop('学习');
  const today = loadToday();
  const streak = loadStreak();
  const view = el(`
    <section class="view">
      <div class="learn-summary">
        <div><b>${today.enDone || 0}</b><span>今日学词</span></div>
        <div><b>${today.math || 0}</b><span>今日数学</span></div>
        <div><b>${streak}</b><span>连续天数</span></div>
      </div>
      ${dailyLineHtml()}
      <div class="section-label"><h2>科目</h2><span class="tiny">${CURRENT_GRADE}</span></div>
      <div class="subject-grid">${subjectGridHtml()}</div>
      <div class="section-label"><h2>年级</h2><span class="tiny">更多年级规划中</span></div>
      ${gradePlanHtml()}
      <div class="section-label"><h2>专项练习</h2><span class="tiny">按题型练</span></div>
      <div class="card">
        <button class="row" id="learnGrammar">
          <div class="unit-badge">${ICON.grammar}</div>
          <div class="grow"><div class="name">语法复习</div><div class="meta">${grammarTopics.length} 个语法点 · ${grammarTopics.reduce((a, t) => a + t.quiz.length, 0)} 题</div></div>
          <div class="chev">${ICON.chev}</div>
        </button>
        <button class="row" id="learnListen">
          <div class="unit-badge">${ICON.headphones}</div>
          <div class="grow"><div class="name">听音选义</div><div class="meta">听发音选中文释义 · 一组 10 词</div></div>
          <div class="chev">${ICON.chev}</div>
        </button>
        <button class="row" id="learnPron">
          <div class="unit-badge">${ICON.mic}</div>
          <div class="grow"><div class="name">发音跟读</div><div class="meta">录音分析音量、节奏、音高 · 一组 10 词</div></div>
          <div class="chev">${ICON.chev}</div>
        </button>
        <button class="row" id="learnWrong">
          <div class="unit-badge">✎</div>
          <div class="grow"><div class="name">错题本</div><div class="meta">待攻克 ${wrongCountOf('en') + wrongCountOf('math') + wrongCountOf('chem') + grammarWrongCount()} 项</div></div>
          <div class="chev">${ICON.chev}</div>
        </button>
        <button class="row" id="learnFocus">
          <div class="unit-badge">${ICON.clock}</div>
          <div class="grow"><div class="name">专注计时</div><div class="meta">番茄钟 · 专注 15/25/45 分钟，记录每天时长</div></div>
          <div class="chev">${ICON.chev}</div>
        </button>
      </div>
    </section>
  `);
  bindSubjectItems(view);
  view.querySelector('#learnGrammar').addEventListener('click', () => renderGrammarList());
  view.querySelector('#learnListen').addEventListener('click', () => { curSubjectId = 'en'; startListenQuiz(SUBJECTS.en.units.flatMap(u => u.words), () => renderSubjects()); });
  view.querySelector('#learnPron').addEventListener('click', () => startPronTrain(SUBJECTS.en.units.flatMap(u => u.words), '全部单元', () => renderSubjects()));
  view.querySelector('#learnWrong').addEventListener('click', () => renderWrongBook(() => renderSubjects()));
  view.querySelector('#learnFocus').addEventListener('click', () => tools.renderFocusTool());
  show(view);
  showTabbar('learn');
}

// ---------- 我的 Tab ----------
function renderMe() {
  resetCleanups();
  refreshStats();
  setTop('我的');
  const enItems = SUBJECTS.en.units.flatMap(u => u.words);
  const knownEn = learnedCount(enItems);
  const knownMath = mathProgRight();
  const streak = loadStreak();
  const enWrong = wrongCountOf('en');
  const mathWrong = wrongCountOf('math');
  const chemWrong = wrongCountOf('chem');
  const enFav = favCountOf('en');
  const mathFav = favCountOf('math');
  const chemFav = favCountOf('chem');
  const view = el(`
    <section class="view">
      <button class="stats stats-link" id="meStats" aria-label="学习报告">
        <div class="stat"><div class="num">${streak}</div><div class="lbl">连续天数</div></div>
        <div class="stat"><div class="num">${knownEn}</div><div class="lbl">英语已学</div></div>
        <div class="stat"><div class="num">${knownMath}</div><div class="lbl">数学做对</div></div>
      </button>
      <div class="section-label"><h2>学习</h2></div>
      <div class="card">
        <button class="row" id="meReport">
          <div class="unit-badge">${ICON.grid}</div>
          <div class="grow"><div class="name">学习报告</div><div class="meta">各科进度、近 7 天记录</div></div>
          <div class="chev">${ICON.chev}</div>
        </button>
        <button class="row" id="meWrong">
          <div class="unit-badge">✎</div>
          <div class="grow"><div class="name">错题本</div><div class="meta">${(enWrong || mathWrong || chemWrong || grammarWrongCount()) ? [enWrong ? `英语 ${enWrong} 词` : '', grammarWrongCount() ? `语法 ${grammarWrongCount()} 题` : '', mathWrong ? `数学 ${mathWrong} 题` : '', chemWrong ? `化学 ${chemWrong} 题` : ''].filter(Boolean).join(' · ') : '还没有错题'}</div></div>
          <div class="chev">${ICON.chev}</div>
        </button>
        <button class="row" id="meFav">
          <div class="unit-badge">★</div>
          <div class="grow"><div class="name">收藏夹</div><div class="meta">${[enFav ? `英语 ${enFav} 词` : '', mathFav ? `数学 ${mathFav} 题` : '', chemFav ? `化学 ${chemFav} 题` : ''].filter(Boolean).join(' · ') || '还没有收藏'}</div></div>
          <div class="chev">${ICON.chev}</div>
        </button>
      </div>
      <div class="section-label"><h2>设置</h2></div>
      <div class="card">
        <button class="row" id="meSettings">
          <div class="unit-badge">⚙</div>
          <div class="grow"><div class="name">设置</div><div class="meta">自动朗读、导出导入、清除记录</div></div>
          <div class="chev">${ICON.chev}</div>
        </button>
      </div>
      <div class="tiny" style="margin-top:18px;line-height:1.7">学习记录只保存在本机，不会上传。</div>
    </section>
  `);
  view.querySelector('#meStats').addEventListener('click', renderStats);
  view.querySelector('#meReport').addEventListener('click', renderStats);
  view.querySelector('#meWrong').addEventListener('click', () => renderWrongBook(() => renderMe()));
  view.querySelector('#meFav').addEventListener('click', () => renderFavBook(() => renderMe()));
  view.querySelector('#meSettings').addEventListener('click', () => renderSettings());
  show(view);
  showTabbar('me');
}

// 数学：开始今天的一组题
function startMathToday() {
  const goal = loadDailyGoal();
  const t = loadToday();
  const n = Math.max(3, goal - (t.math || 0));
  const pool = mathAllQuestions().filter(q => app.wrong.has(q.id) || !(app.progress[q.id]?.stage >= STAGE.LEARNING));
  const list = shuffle(pool.length ? pool : mathAllQuestions()).slice(0, n);
  if (!list.length) { toast('题目都做完了'); return; }
  startMathQuiz(list, '今日刷题', { backTo: renderHome });
}

// 数学错题本



// 题库里的平方/立方写成 x2/x3，显示时转成 x²/x³
function prettyMath(str) {
  return String(str)
    .replace(/([a-zA-Z²³）)])2(?![0-9a-zA-Z])/g, '$1²')
    .replace(/([a-zA-Z²³）)])3(?![0-9a-zA-Z])/g, '$1³');
}


// ---------- 错题本（分科目） ----------
let wrongBookFilter = 'all'; // all | en | math
let mathWrongChapter = 0; // 0 = 全部章节
let wrongBookQuery = '';

function grammarAllQuestions() {
  return grammarTopics.flatMap(t => t.quiz.map((q, i) => ({
    ...q, id: `${t.id}-q${i}`, topicId: t.id, topicTitle: t.title,
  })));
}

function grammarMatchStatus(qid, st) {
  if (st === 'new') return !(app.progress[qid]?.stage >= STAGE.LEARNING);
  if (st === 'right') return (app.progress[qid]?.ok || 0) > 0;
  if (st === 'wrong') return app.wrong.has(qid) || (app.progress[qid]?.bad || 0) > 0;
  if (st === 'done') return !!(app.progress[qid]?.stage >= STAGE.LEARNING);
  return true;
}
const GRAMMAR_STATUS = [
  { k: 'all', name: '全部' }, { k: 'new', name: '没做过' }, { k: 'done', name: '做过' },
  { k: 'right', name: '做对过' }, { k: 'wrong', name: '错题' },
];

function renderWrongBook(backTo = backToTab) {
  resetCleanups();
  refreshStats();
  setTop('错题本', '错过的题', backTo);

  const allEn = SUBJECTS.en.units.flatMap(u => u.words);
  const allMath = mathAllQuestions();
  const enWords = allEn.filter(w => app.wrong.has(w.id));
  const mathQsAll = allMath.filter(q => app.wrong.has(q.id));
  const enDoneAll = allEn.filter(w => app.wrongDone.has(w.id));
  const mathDoneAll = allMath.filter(q => app.wrongDone.has(q.id));
  const grammarQsAll = grammarAllQuestions();
  const grammarPendingAll = grammarQsAll.filter(q => app.wrong.has(q.id));
  const grammarDoneAll = grammarQsAll.filter(q => app.wrongDone.has(q.id));
  const chemQsAll = chemAllQuestions();
  const chemPendingAll = chemQsAll.filter(q => app.wrong.has(q.id));
  const chemDoneAll = chemQsAll.filter(q => app.wrongDone.has(q.id));
  const mathChapterList = [...new Set([...mathQsAll, ...mathDoneAll].map(q => q.chapter))].sort((a, b) => a - b);
  if (mathWrongChapter && !mathChapterList.includes(mathWrongChapter)) mathWrongChapter = 0;
  const mathQs = mathQsAll.filter(q => !mathWrongChapter || q.chapter === mathWrongChapter);
  const showEn = wrongBookFilter === 'all' || wrongBookFilter === 'en';
  const showMath = wrongBookFilter === 'all' || wrongBookFilter === 'math';
  const showChem = wrongBookFilter === 'all' || wrongBookFilter === 'chem';
  const showGrammar = wrongBookFilter === 'all' || wrongBookFilter === 'en';
  const enDone = showEn ? enDoneAll : [];
  const mathDone = showMath ? mathDoneAll.filter(q => !mathWrongChapter || q.chapter === mathWrongChapter) : [];
  const grammarPending = showGrammar ? grammarPendingAll : [];
  const grammarDone = showGrammar ? grammarDoneAll : [];
  const chemPending = showChem ? chemPendingAll : [];
  const chemDone = showChem ? chemDoneAll : [];
  const doneCount = enDoneAll.length + mathDoneAll.length + grammarDoneAll.length + chemDoneAll.length;
  const doneShown = enDone.length + mathDone.length + grammarDone.length + chemDone.length;
  const pendingShown = (showEn ? enWords.length : 0) + (showMath ? mathQs.length : 0) + grammarPending.length + chemPending.length;

  const view = el(`
    <section class="view wrong-book-view">
      <div class="wrong-summary">
        <span>待攻克 <b>${pendingShown}</b></span>
        <span>已掌握 <b>${doneShown}</b></span>
      </div>
      <div class="pick-row" style="margin-top:8px">
        <button class="pick-btn" id="wbPickFilter">
          <span class="pick-label">筛选</span><span class="pick-value">${wrongBookFilter === 'all' ? '全部' : wrongBookFilter === 'en' ? '只看英语' : wrongBookFilter === 'math' ? '只看数学' : '只看化学'}</span><span class="pick-chev">${ICON.chev}</span>
        </button>
        ${wrongBookFilter !== 'en' && wrongBookFilter !== 'chem' && mathChapterList.length ? `
        <button class="pick-btn" id="wbMathChapterPick">
          <span class="pick-label">章节</span><span class="pick-value">${mathWrongChapter ? `第 ${mathWrongChapter} 章` : '全部'}</span><span class="pick-chev">${ICON.chev}</span>
        </button>` : ''}
      </div>
      <input class="search-input" id="wbSearch" style="margin-top:8px" placeholder="搜索错题（单词 / 题干）" value="${esc(wrongBookQuery)}" autocomplete="off" autocapitalize="off" spellcheck="false">

      ${showEn ? `
      <div class="section-label"><h2>英语错题本</h2><span class="tiny">${enWords.length} 词待攻克</span></div>
      ${enWords.length ? `
        <div class="card" id="wbEnList">
          ${enWords.map(w => `
            <div class="word-row wrong-word-row" data-q="${esc((w.en + ' ' + w.cn).toLowerCase())}">
              <div class="grow">
                <div><span class="en">${esc(w.en)}</span><span class="ph">${esc(w.ph)}</span></div>
                <div class="cn">${esc(w.cn)}</div>
              </div>
              <div class="wrong-word-acts">
                <button class="text-btn wb-pron-btn" data-id="${w.id}">跟读</button>
                <button class="text-btn wb-sent-btn" data-id="${w.id}">造句</button>
                <button class="wrong-review-btn" data-id="${w.id}" aria-label="标记已掌握">标为已掌握</button>
              </div>
            </div>`).join('')}
        </div>
        <div style="margin-top:12px"><button class="btn ghost" id="wbEnStart">开始默写这 ${enWords.length} 个错词</button></div>
      ` : `<div class="card"><div class="row"><div class="grow"><div class="meta">还没有待攻克的英语错题</div></div></div></div>`}
      ` : ''}

      ${wrongBookFilter !== 'math' && grammarPending.length ? `
      <div class="section-label"><h2>语法错题</h2><span class="tiny">${grammarPending.length} 题待攻克</span></div>
      <div class="card" id="wbGrammarList">
        ${grammarPending.map(q => `
          <div class="result-item" data-q="${esc((q.stem + ' ' + (q.explain || '')).toLowerCase())}">
            <div class="grow">
              <div class="wb-stem">${esc(q.stem)}</div>
              <div class="wb-ans"><span class="q-tag">${esc(q.topicTitle)}</span> 答案：${esc(q.answer)}</div>
              <div class="wb-explain">${esc(q.explain)}</div>
            </div>
            <button class="wrong-review-btn" data-id="${q.id}" aria-label="标记已掌握">标为已掌握</button>
          </div>`).join('')}
      </div>
      <div style="margin-top:12px"><button class="btn ghost" id="wbGrammarStart">重练这 ${grammarPending.length} 道语法错题</button></div>
      ` : ''}

      ${showMath ? `
      <div class="section-label"><h2>数学错题本</h2><span class="tiny">${mathQs.length} 题待攻克${mathWrongChapter ? `（第 ${mathWrongChapter} 章）` : ''}</span></div>
      ${mathQs.length ? `
        <div class="card" id="wbMathList">
          ${mathQs.map((q, i) => `
            <div class="result-item" data-q="${esc((q.stem + ' ' + (q.explain || '')).toLowerCase())}">
              <div class="grow">
                <div class="wb-stem">${i + 1}. ${esc(prettyMath(q.stem))}</div>
                ${q.fig ? `<div class="q-fig wb-fig">${q.fig}</div>` : ''}
                <div class="wb-ans">${q.tag ? `<span class="q-tag">${esc(q.tag)}</span> ` : ''}答案：${esc(prettyMath(String(q.type === 'fill' ? (q.answers || [])[0] : q.answer)))}</div>
                ${q.explain ? `<div class="wb-explain">${esc(prettyMath(q.explain))}</div>` : ''}
              </div>
              <button class="wrong-review-btn" data-id="${q.id}" aria-label="标记已掌握">标为已掌握</button>
            </div>`).join('')}
        </div>
        <div style="display:flex;gap:12px;margin-top:12px">
          <button class="btn ghost" id="wbMathStart">直接重练</button>
          <button class="btn primary" id="wbMathPaper">试卷式复盘（${mathQs.length} 题）</button>
        </div>
      ` : `<div class="card"><div class="row"><div class="grow"><div class="meta">${mathWrongChapter ? `第 ${mathWrongChapter} 章没有待攻克的数学错题` : '还没有待攻克的数学错题'}</div></div></div></div>`}
      ` : ''}

      ${showChem && (wrongBookFilter === 'chem' || chemPendingAll.length || chemDoneAll.length) ? `
      <div class="section-label"><h2>化学错题</h2><span class="tiny">${chemPending.length} 题待攻克</span></div>
      ${chemPending.length ? `
        <div class="card" id="wbChemList">
          ${chemPending.map(q => `
            <div class="result-item" data-q="${esc((q.stem + ' ' + (q.answer || '')).toLowerCase())}">
              <div class="grow">
                <div class="wb-stem"><span class="q-tag">${esc(q.kind)}</span> ${esc(chemFmt(q.stem))}</div>
                <div class="wb-ans">答案：${esc(chemFmt(q.type === 'choice' ? q.answer + (q.explain ? ' · ' + q.explain : '') : q.answer))}</div>
                ${q.type === 'card' && q.answer !== q.explain ? `<div class="wb-explain">${esc(chemFmt(q.explain || ''))}</div>` : ''}
              </div>
              <button class="wrong-review-btn" data-id="${q.id}" aria-label="标记已掌握">标为已掌握</button>
            </div>`).join('')}
        </div>
        <div style="margin-top:12px"><button class="btn ghost" id="wbChemStart">重练这 ${chemPending.length} 道化学错题</button></div>
      ` : `<div class="card"><div class="row"><div class="grow"><div class="meta">还没有待攻克的化学错题</div></div></div></div>`}
      ` : ''}

      <div class="section-label"><h2>已掌握</h2><span class="tiny">${doneShown} 项${doneCount ? ' · <button class="text-btn" id="wbClearDone" style="padding:2px 4px">清空已掌握</button>' : ''}</span></div>
      ${doneShown ? `
        <div class="card" id="wbDoneList">
          ${enDone.map(w => `
            <div class="word-row wrong-word-row" data-q="${esc((w.en + ' ' + w.cn).toLowerCase())}">
              <div class="grow"><span class="wrong-subj">英</span><span class="en">${esc(w.en)}</span><div class="cn">${esc(w.cn)}</div></div>
              <button class="wrong-restore-btn" data-id="${w.id}">移回待攻克</button>
            </div>`).join('')}
          ${grammarDone.map(q => `
            <div class="result-item" data-q="${esc((q.stem + ' ' + (q.explain || '')).toLowerCase())}">
              <div class="grow"><div class="wb-stem"><span class="wrong-subj">语</span>${esc(q.stem)}</div></div>
              <button class="wrong-restore-btn" data-id="${q.id}">移回</button>
            </div>`).join('')}
          ${chemDone.map(q => `
            <div class="result-item" data-q="${esc(q.stem.toLowerCase())}">
              <div class="grow"><div class="wb-stem"><span class="wrong-subj">化</span>${esc(q.stem)}</div></div>
              <button class="wrong-restore-btn" data-id="${q.id}">移回</button>
            </div>`).join('')}
          ${mathDone.map(q => `
            <div class="result-item">
              <div class="grow"><div class="wb-stem"><span class="wrong-subj">数</span>${esc(prettyMath(q.stem))}</div></div>
              <button class="wrong-restore-btn" data-id="${q.id}">移回</button>
            </div>`).join('')}
        </div>
      ` : `<div class="card"><div class="row"><div class="grow"><div class="meta">${doneCount ? '当前筛选下没有已掌握的错题' : '还没有标记为已掌握的错题'}</div></div></div></div>`}
    </section>
  `);

  view.querySelector('#wbPickFilter').addEventListener('click', () => {
    openPickSheet('筛选错题本', [
      { label: '全部', desc: '各科错题一起看', on: wrongBookFilter === 'all', onToggle: () => { wrongBookFilter = 'all'; } },
      { label: '只看英语', desc: `英语 ${enWords.length} 词 · 语法 ${grammarPendingAll.length} 题 · 已掌握 ${enDoneAll.length + grammarDoneAll.length}`, on: wrongBookFilter === 'en', onToggle: () => { wrongBookFilter = 'en'; } },
      { label: '只看数学', desc: `数学 ${mathQsAll.length} 题 · 已掌握 ${mathDoneAll.length}`, on: wrongBookFilter === 'math', onToggle: () => { wrongBookFilter = 'math'; } },
      { label: '只看化学', desc: `化学 ${chemPendingAll.length} 题 · 已掌握 ${chemDoneAll.length}`, on: wrongBookFilter === 'chem', onToggle: () => { wrongBookFilter = 'chem'; } },
    ], { onClose: () => renderWrongBook(backTo) });
  });
  view.querySelector('#wbMathChapterPick')?.addEventListener('click', () => {
    openPickSheet('按章节筛选', [
      { label: '全部章节', desc: `待攻克 ${mathQsAll.length} 题 · 已掌握 ${mathDoneAll.length} 题`, on: mathWrongChapter === 0, onToggle: () => { mathWrongChapter = 0; } },
      ...mathChapterList.map(ch => {
        const pd = mathQsAll.filter(q => q.chapter === ch).length;
        const dn = mathDoneAll.filter(q => q.chapter === ch).length;
        return {
          label: `第 ${ch} 章 ${mathQuiz.find(c => c.chapter === ch)?.title || ''}`,
          desc: `待攻克 ${pd} 题 · 已掌握 ${dn} 题`,
          on: mathWrongChapter === ch,
          onToggle: () => { mathWrongChapter = ch; },
        };
      }),
    ], { onClose: () => renderWrongBook(backTo) });
  });
  view.querySelector('#wbEnStart')?.addEventListener('click', () => {
    curSubjectId = 'en';
    renderDictateSetup('wrong', () => renderWrongBook(backTo));
  });
  if (mathQs.length) {
    const list = view.querySelector('#wbMathList');
    if (list) {
      const tip = el(`<div class="wrong-tip">答对后自动移出；也可点右侧「已掌握」手动归档。</div>`);
      list.after(tip);
    }
  }
  const applyWbSearch = () => {
    const kw = wrongBookQuery.trim().toLowerCase();
    view.querySelectorAll('#wbEnList .word-row, #wbGrammarList .result-item, #wbMathList .result-item, #wbChemList .result-item, #wbDoneList .word-row, #wbDoneList .result-item').forEach(row => {
      row.hidden = !!kw && !(row.dataset.q || '').includes(kw);
    });
  };
  view.querySelector('#wbSearch').addEventListener('input', () => {
    wrongBookQuery = view.querySelector('#wbSearch').value;
    applyWbSearch();
  });
  if (wrongBookQuery) applyWbSearch();
  view.querySelectorAll('.wb-pron-btn').forEach(b => b.addEventListener('click', e => {
    e.stopPropagation();
    const w = allEn.find(x => x.id === b.dataset.id);
    if (w) startPronTrain([w], '单词跟读', () => renderWrongBook(backTo));
  }));
  view.querySelectorAll('.wb-sent-btn').forEach(b => b.addEventListener('click', e => {
    e.stopPropagation();
    const w = allEn.find(x => x.id === b.dataset.id);
    if (w) tools.renderSentenceTool({ word: w, backTo: () => renderWrongBook(backTo) });
  }));
  view.querySelectorAll('.wrong-review-btn').forEach(b => {
    b.addEventListener('click', e => {
      e.stopPropagation();
      markWrongDone(b.dataset.id);
      refreshStats();
      toast('已移入「已掌握」');
      keepScroll(() => renderWrongBook(backTo));
    });
  });
  view.querySelectorAll('.wrong-restore-btn').forEach(b => {
    b.addEventListener('click', e => {
      e.stopPropagation();
      restoreWrongDone(b.dataset.id);
      refreshStats();
      toast('已移回待攻克');
      keepScroll(() => renderWrongBook(backTo));
    });
  });
  view.querySelector('#wbClearDone')?.addEventListener('click', () => {
    if (!window.confirm('清空「已掌握」列表？学习进度和错题不受影响')) return;
    clearWrongDone();
    refreshStats();
    toast('已清空「已掌握」');
    keepScroll(() => renderWrongBook(backTo));
  });
  view.querySelector('#wbChemStart')?.addEventListener('click', () => {
    startChemQuiz(chemPending, `化学错题（${chemPending.length} 题）`, () => renderWrongBook(backTo));
  });
  view.querySelector('#wbGrammarStart')?.addEventListener('click', () => {
    const topic = {
      id: 'gwrong', unit: '错题', title: '语法错题', points: [],
      quiz: grammarPending.map(q => ({ stem: q.stem, options: q.options, answer: q.answer, explain: q.explain })),
      __ids: grammarPending.map(q => q.id),
      __back: () => renderWrongBook(backTo),
    };
    grammarState = { topic, index: 0, chosen: null, results: [] };
    renderGrammarQuiz();
  });
  view.querySelector('#wbMathStart')?.addEventListener('click', () => {
    curSubjectId = 'math';
    startMathQuiz(mathQs, '错题本', { wrongMode: true, backTo: () => renderWrongBook(backTo) });
  });
  view.querySelector('#wbMathPaper')?.addEventListener('click', () => {
    curSubjectId = 'math';
    if (loadPaperDraft()) {
      if (!window.confirm('开始错题复盘将放弃未完成的试卷，确定继续？')) return;
      clearPaperDraft();
    }
    startPaper({
      subject: 'math', label: `错题复盘 · ${mathQs.length} 题`, list: mathQs, dirs: [],
      answers: mathQs.map(() => ''), works: mathQs.map(() => ''), index: 0, startedAt: Date.now(), config: null,
      backTo: () => renderWrongBook(backTo),
    });
  });
  show(view);
}

// ---------- 收藏夹预览（英语单词 + 数学题） ----------
function renderFavBook(backTo = backToTab) {
  resetCleanups();
  refreshStats();
  setTop('收藏夹', '', backTo);
  const words = SUBJECTS.en.units.flatMap(u => u.words).filter(w => app.favs.has(w.id));
  const mathQs = mathAllQuestions().filter(q => app.favs.has(q.id));
  const chemQs = chemAllQuestions().filter(q => app.favs.has(q.id));
  const view = el(`
    <section class="view">
      <div class="section-label"><h2>英语单词</h2><span class="tiny">${words.length} 词</span></div>
      ${words.length ? `
        <div class="card" id="favList">
          ${words.map(w => `
            <div class="word-row">
              <div class="grow">
                <div><span class="en">${esc(w.en)}</span><span class="ph">${esc(w.ph)}</span></div>
                <div class="cn">${esc(w.cn)}</div>
              </div>
              <button class="star on" data-id="${w.id}" aria-label="收藏">${ICON.starFill}</button>
            </div>`).join('')}
        </div>
        <div style="display:flex;gap:12px;margin-top:12px">
          <button class="btn ghost" id="favStudy">背这些词</button>
          <button class="btn primary" id="favDict">默写这些词</button>
        </div>
      ` : `<div class="card"><div class="row"><div class="grow"><div class="meta">还没有收藏单词，在单词列表或详情页点星标即可加入</div></div></div></div>`}

      <div class="section-label"><h2>数学题</h2><span class="tiny">${mathQs.length} 题</span></div>
      ${mathQs.length ? `
        <div class="card" id="favMathList">
          ${mathQs.map((q, i) => `
            <div class="result-item">
              <div class="grow">
                <div class="wb-stem">${i + 1}. ${esc(prettyMath(q.stem))}</div>
                ${q.fig ? `<div class="q-fig wb-fig">${q.fig}</div>` : ''}
                <div class="wb-ans">${q.tag ? `<span class="q-tag">${esc(q.tag)}</span> ` : ''}答案：${esc(q.type === 'fill' ? (q.answers || [])[0] : q.answer)}</div>
              </div>
              <button class="star on" data-id="${q.id}" aria-label="取消收藏">${ICON.starFill}</button>
            </div>`).join('')}
        </div>
        <div style="margin-top:12px"><button class="btn primary" id="favMathStart">练这些题</button></div>
      ` : `<div class="card"><div class="row"><div class="grow"><div class="meta">还没有收藏题目，做题时点右上角星标即可加入</div></div></div></div>`}

      <div class="section-label"><h2>化学题</h2><span class="tiny">${chemQs.length} 题</span></div>
      ${chemQs.length ? `
        <div class="card" id="favChemList">
          ${chemQs.map((q, i) => `
            <div class="result-item">
              <div class="grow">
                <div class="wb-stem">${i + 1}. ${esc(chemFmt(q.stem))}</div>
                <div class="wb-ans">${q.unitTitle ? `<span class="q-tag">第 ${q.unit} 单元</span> ` : ''}答案：${esc(chemFmt(q.answer))}</div>
              </div>
              <button class="star on" data-id="${q.id}" aria-label="取消收藏">${ICON.starFill}</button>
            </div>`).join('')}
        </div>
        <div style="margin-top:12px"><button class="btn primary" id="favChemStart">练这些化学题</button></div>
      ` : `<div class="card"><div class="row"><div class="grow"><div class="meta">还没有收藏化学题，做题时点右上角星标即可加入</div></div></div></div>`}
    </section>
  `);
  view.querySelectorAll('#favList .star, #favMathList .star, #favChemList .star').forEach(b => {
    b.addEventListener('click', () => {
      toggleFavorite(b.dataset.id);
      keepScroll(() => renderFavBook(backTo));
    });
  });
  view.querySelector('#favStudy')?.addEventListener('click', () => { curSubjectId = 'en'; renderStudySetup('fav', () => renderFavBook(backTo)); });
  view.querySelector('#favDict')?.addEventListener('click', () => { curSubjectId = 'en'; renderDictateSetup('fav', () => renderFavBook(backTo)); });
  view.querySelector('#favMathStart')?.addEventListener('click', () => {
    curSubjectId = 'math';
    startMathQuiz(mathQs, '收藏题', { backTo: () => renderFavBook(backTo) });
  });
  view.querySelector('#favChemStart')?.addEventListener('click', () => {
    startChemQuiz(chemQs, '收藏化学题', () => renderFavBook(backTo));
  });
  show(view);
}

// ---------- 英语语法复习 ----------
let grammarState = { topic: null, index: 0, chosen: null, results: [] };

let grammarUnitFilter = '';
let grammarStatus = 'all';

function renderGrammarList() {
  resetCleanups();
  setTop('语法复习', '要点 + 练习', renderSubject);
  const unitList = ['', ...new Set(grammarTopics.map(t => t.unit))];
  const unitTopics = grammarUnitFilter ? grammarTopics.filter(t => t.unit === grammarUnitFilter) : grammarTopics;
  const topicInfo = unitTopics.map(t => {
    const ids = t.quiz.map((_, i) => `${t.id}-q${i}`);
    const right = ids.filter(id => (app.progress[id]?.ok || 0) > 0).length;
    const wrong = ids.filter(id => app.wrong.has(id) || (app.progress[id]?.bad || 0) > 0).length;
    const hit = ids.filter(id => grammarMatchStatus(id, grammarStatus)).length;
    return { t, total: ids.length, right, wrong, hit };
  });
  const statusCount = k => unitTopics.flatMap(t => t.quiz.map((_, i) => `${t.id}-q${i}`)).filter(id => grammarMatchStatus(id, k)).length;
  const topics = topicInfo.filter(x => grammarStatus === 'all' || x.hit > 0);
  const view = el(`
    <section class="view grammar-view">
      <div class="pick-row">
        <button class="pick-btn" id="grammarUnitPick">
          <span class="pick-label">单元</span><span class="pick-value">${grammarUnitFilter || '全部'}</span><span class="pick-chev">${ICON.chev}</span>
        </button>
      </div>
      <div class="card status-filter-card">
        <div class="status-filter-head"><span class="eyebrow">按状态筛选</span><span class="tiny">再做对应题目</span></div>
        <div class="status-chips" id="grammarStatusChips">
          ${GRAMMAR_STATUS.map(st => `<button class="status-chip ${grammarStatus === st.k ? 'on' : ''}" data-status="${st.k}">${st.name}<em>${statusCount(st.k)}</em></button>`).join('')}
        </div>
      </div>
      <div class="grammar-list">
        ${topics.map(({ t, total, right, wrong, hit }) => `
          <button class="grammar-card" data-id="${t.id}">
            <div class="grammar-card-top"><span class="grammar-unit">${esc(t.unit)}</span><span class="grammar-count">${grammarStatus === 'all' ? `${total} 题` : `${hit}/${total} 题`}</span></div>
            <div class="grammar-title">${esc(t.title)}</div>
            <div class="grammar-sub">${esc(t.points[0])}</div>
            <div class="grammar-card-meta tiny">做对过 ${right} 题 · 错题 ${wrong}</div>
          </button>`).join('')}
        ${topics.length ? '' : '<div class="card"><div class="row"><div class="grow"><div class="meta">当前筛选下没有语法题</div></div></div></div>'}
      </div>
    </section>
  `);
  view.querySelectorAll('#grammarStatusChips .status-chip').forEach(b => {
    b.addEventListener('click', () => { grammarStatus = b.dataset.status; renderGrammarList(); });
  });
  view.querySelectorAll('.grammar-card').forEach(b => {
    b.addEventListener('click', () => renderGrammarTopic(grammarTopics.find(t => t.id === b.dataset.id)));
  });
  view.querySelector('#grammarUnitPick').addEventListener('click', () => {
    openPickSheet('选择单元', unitList.map(u => ({
      label: u || '全部单元', desc: u ? `${grammarTopics.filter(t => t.unit === u).length} 个语法点` : `${grammarTopics.length} 个语法点`,
      on: grammarUnitFilter === u,
      onToggle: () => { grammarUnitFilter = u; },
    })), { onClose: () => renderGrammarList() });
  });
  show(view);
}

function renderGrammarTopic(topic) {
  resetCleanups();
  if (!topic) return renderGrammarList();
  setTop(topic.title, `语法复习 · ${topic.unit}`, renderGrammarList);
  const allItems = topic.quiz.map((q, i) => ({ q, i, id: `${topic.id}-q${i}` }));
  const items = allItems.filter(x => grammarMatchStatus(x.id, grammarStatus));
  const orderedItems = grammarStatus === 'all'
    ? [...items].sort((a, b) => Number(!!(app.progress[a.id]?.stage >= STAGE.LEARNING)) - Number(!!(app.progress[b.id]?.stage >= STAGE.LEARNING)))
    : items;
  const freshItems = grammarStatus === 'all' ? items.filter(x => !(app.progress[x.id]?.stage >= STAGE.LEARNING)) : [];
  const doneCount = allItems.filter(x => (app.progress[x.id]?.ok || 0) > 0).length;
  const wrongCount = allItems.filter(x => app.wrong.has(x.id) || (app.progress[x.id]?.bad || 0) > 0).length;
  const view = el(`
    <section class="view grammar-view">
      <div class="card grammar-points">
        <div class="section-label" style="margin-top:0"><h2>要点</h2></div>
        <ul class="grammar-point-list">
          ${topic.points.map(p => `<li>${esc(p)}</li>`).join('')}
        </ul>
      </div>
      <div class="card status-filter-card">
        <div class="status-filter-head"><span class="eyebrow">按状态筛选</span><span class="tiny">当前 ${items.length}/${topic.quiz.length} 题</span></div>
        <div class="status-chips" id="grammarTopicChips">
          ${GRAMMAR_STATUS.map(st => `<button class="status-chip ${grammarStatus === st.k ? 'on' : ''}" data-status="${st.k}">${st.name}<em>${allItems.filter(x => grammarMatchStatus(x.id, st.k)).length}</em></button>`).join('')}
        </div>
      </div>
      <button class="btn primary grammar-start-btn" id="grammarStart" ${items.length ? '' : 'disabled'}>${grammarStatus === 'all' ? (freshItems.length && freshItems.length < items.length ? `开始练习 · 先练没做过的 ${freshItems.length} 题` : `开始练习这 ${topic.quiz.length} 题`) : `练习当前筛选（${items.length} 题）`}</button>
      <button class="chem-pick-btn" id="grammarPickList">
        <span>按题号挑题</span>
        <small>${topic.quiz.length} 道题 · 做对过 ${doneCount} · 错题 ${wrongCount}</small>
        <span class="chev">${ICON.chev}</span>
      </button>
    </section>
  `);
  const startFrom = (i, list = null) => {
    if (list && list.length) {
      const st = { ...topic, quiz: list.map(x => x.q), __ids: list.map(x => x.id), __back: () => renderGrammarTopic(topic) };
      grammarState = { topic: st, index: i, chosen: null, results: [] };
    } else {
      grammarState = { topic, index: i, chosen: null, results: [] };
    }
    renderGrammarQuiz();
  };
  view.querySelector('#grammarStart').addEventListener('click', () => {
    if (grammarStatus === 'all' && orderedItems.length) {
      const ordered = orderedItems.map(x => x.q);
      const ids = orderedItems.map(x => x.id);
      grammarState = { topic: { ...topic, quiz: ordered, __ids: ids, __back: () => renderGrammarTopic(topic) }, index: 0, chosen: null, results: [] };
      renderGrammarQuiz();
    } else startFrom(0, items);
  });
  view.querySelectorAll('#grammarTopicChips .status-chip').forEach(b => {
    b.addEventListener('click', () => { grammarStatus = b.dataset.status; renderGrammarTopic(topic); });
  });
  view.querySelector('#grammarPickList').addEventListener('click', () => renderGrammarQuestionList(topic));
  show(view);
}

function renderGrammarQuestionList(topic) {
  resetCleanups();
  if (!topic) return renderGrammarList();
  setTop(topic.title, `选择题目 · ${topic.unit}`, () => renderGrammarTopic(topic));
  app.pageRemember = false;
  const allItems = topic.quiz.map((q, i) => ({ q, i, id: `${topic.id}-q${i}` }));
  const items = allItems.filter(x => grammarMatchStatus(x.id, grammarStatus));
  const freshItems = grammarStatus === 'all' ? items.filter(x => !(app.progress[x.id]?.stage >= STAGE.LEARNING)) : [];
  const view = el(`
    <section class="view grammar-view">
      <div class="card status-filter-card" style="margin-top:0">
        <div class="status-filter-head"><span class="eyebrow">按状态筛选</span><span class="tiny">当前 ${items.length}/${allItems.length} 题</span></div>
        <div class="status-chips" id="grammarListChips">
          ${GRAMMAR_STATUS.map(st => `<button class="status-chip ${grammarStatus === st.k ? 'on' : ''}" data-status="${st.k}">${st.name}<em>${allItems.filter(x => grammarMatchStatus(x.id, st.k)).length}</em></button>`).join('')}
        </div>
      </div>
      <div class="card">
        ${items.length ? items.map(({ q, i, id }) => {
          const ok = (app.progress[id]?.ok || 0) > 0;
          const wrong = app.wrong.has(id) || (app.progress[id]?.bad || 0) > 0;
          const fresh = !(app.progress[id]?.stage >= STAGE.LEARNING);
          return `
          <button class="row grammar-q-row" data-idx="${i}">
            <div class="unit-badge">${i + 1}</div>
            <div class="grow">
              <div class="name" style="font-weight:500;font-size:13.5px">${esc(q.stem)}</div>
              <div class="meta">${wrong ? '错题' : ok ? '做对过' : ''}${wrong || ok ? ' · ' : ''}${fresh ? '未做' : '已完成'}</div>
            </div>
            <div class="chev">${ICON.chev}</div>
          </button>`;
        }).join('') : '<div class="row"><div class="grow"><div class="meta">当前筛选下没有题目</div></div></div>'}
      </div>
      <div class="list-start-wrap">
        <button class="btn primary" id="grammarListStart" ${items.length ? '' : 'disabled'}>${items.length ? (grammarStatus === 'all' && freshItems.length && freshItems.length < items.length ? `开始练习 · 先练没做过的 ${freshItems.length} 题` : grammarStatus === 'all' ? `开始练习这 ${items.length} 题` : `练习当前筛选（${items.length} 题）`) : '没有可练的题'}</button>
      </div>
    </section>
  `);
  view.querySelectorAll('#grammarListChips .status-chip').forEach(b => {
    b.addEventListener('click', () => { grammarStatus = b.dataset.status; renderGrammarQuestionList(topic); });
  });
  view.querySelectorAll('.grammar-q-row').forEach(b => {
    b.addEventListener('click', () => {
      const idx = Number(b.dataset.idx);
      grammarState = { topic: { ...topic, __back: () => renderGrammarQuestionList(topic) }, index: idx, chosen: null, results: [] };
      renderGrammarQuiz();
    });
  });
  view.querySelector('#grammarListStart').addEventListener('click', () => {
    if (!items.length) return;
    const source = grammarStatus === 'all'
      ? [...items].sort((a, b) => Number(!!(app.progress[a.id]?.stage >= STAGE.LEARNING)) - Number(!!(app.progress[b.id]?.stage >= STAGE.LEARNING)))
      : items;
    const st = { ...topic, quiz: source.map(x => x.q), __ids: source.map(x => x.id), __back: () => renderGrammarQuestionList(topic) };
    grammarState = { topic: st, index: 0, chosen: null, results: [] };
    renderGrammarQuiz();
  });
  show(view);
}

function renderGrammarQuiz() {
  resetCleanups();
  const gs = grammarState;
  const topic = gs.topic;
  if (!topic) return renderGrammarList();
  if (gs.index >= topic.quiz.length) return renderGrammarResult();
  const q = topic.quiz[gs.index];
  const answered = gs.chosen !== null;
  setTop(topic.title, `第 ${gs.index + 1}/${topic.quiz.length} 题`, topic.__back || (() => renderGrammarTopic(topic.__from || topic)));
  app.pageRemember = false;
  const answeredRight = answered && gs.chosen === q.answer;
  const view = el(`
    <section class="view grammar-view">
      <div class="bar qd-bar"><i style="width:${Math.round(((gs.index + 1) / topic.quiz.length) * 100)}%"></i></div>
      <div class="grammar-stem">${esc(q.stem)}</div>
      <div class="quiz-options" id="grammarOpts">
        ${q.options.map((o, i) => {
          const L = 'ABCD'[i];
          let cls = '';
          if (answered && L === q.answer) cls = 'right';
          else if (answered && gs.chosen === L) cls = 'wrong';
          return `<button class="quiz-opt ${cls}" data-opt="${L}" ${answered ? 'disabled' : ''}>
            <span class="opt-letter">${L}</span><span class="opt-text">${esc(chemFmt(o))}</span>
          </button>`;
        }).join('')}
      </div>
      ${!answered ? `<div class="quiz-hint tiny">点击选项作答，也可按 A-D / 1-4 快捷键</div><div class="quiz-skip-row"><button class="text-btn" id="grammarJump">跳过</button><button class="text-btn" id="grammarSkip">不会，看答案</button></div>` : ''}
      ${answered ? `
        <div class="quiz-feedback ${answeredRight ? 'ok' : 'bad'}">
          <div class="qf-mark">${answeredRight ? '✓ 答对了' : (gs.chosen === '__skipped__' ? '看了答案' : '✗ 答错了')} <span class="qf-answer">正确答案 ${esc(choiceCorrectText(q))}</span>${!answeredRight && gs.chosen !== '__skipped__' ? ` · 你选 ${esc(gs.chosen)}` : ''}</div>
          <div class="qf-explain">${esc(q.explain)}</div>
        </div>
        <div class="quiz-next-wrap"><button class="btn primary" id="grammarNext">${gs.index + 1 >= topic.quiz.length ? '看结果' : '下一题'}</button></div>
      ` : ''}
    </section>
  `);
  const recordGrammar = (choice, right) => {
    gs.chosen = choice;
    const qid = (topic.__ids && topic.__ids[gs.index]) || `${topic.id}-q${gs.index}`;
    gs.results.push({ stem: q.stem, chosen: choice, answer: q.answer, correct: right, explain: q.explain, qi: gs.index, qid });
    const prev = app.progress[qid] || { stage: 0, streak: 0, ok: 0, bad: 0, dirs: {}, last: 0 };
    prev.stage = Math.max(prev.stage || 0, STAGE.LEARNING);
    prev.last = Date.now();
    if (right) prev.ok = (prev.ok || 0) + 1; else prev.bad = (prev.bad || 0) + 1;
    app.progress[qid] = prev;
    saveProgressRecord(qid, prev);
    markGrammarDone(right);
    if (right) { app.wrong.delete(qid); removeWrong(qid); }
    else { app.wrong.add(qid); addWrong(qid); }
    renderGrammarQuiz();
  };
  view.querySelectorAll('.quiz-opt').forEach(b => {
    b.addEventListener('click', () => {
      if (gs.chosen !== null) return;
      recordGrammar(b.dataset.opt, b.dataset.opt === q.answer);
    });
  });
  view.querySelector('#grammarNext')?.addEventListener('click', () => {
    gs.index += 1; gs.chosen = null; renderGrammarQuiz();
  });
  view.querySelector('#grammarJump')?.addEventListener('click', () => {
    gs.index += 1; gs.chosen = null; renderGrammarQuiz();
  });
  view.querySelector('#grammarSkip')?.addEventListener('click', () => {
    if (gs.chosen !== null) return;
    recordGrammar('__skipped__', false);
  });
  bindQuizKeys(view, { nextSel: '#grammarNext' });
  show(view);
  if (answered) scrollFeedbackIntoView(view);
}

function renderGrammarResult() {
  resetCleanups();
  const gs = grammarState;
  const topic = gs.topic;
  const ok = gs.results.filter(r => r.correct).length;
  const total = gs.results.length || 1;
  const pct = Math.round((ok / total) * 100);
  const wrong = gs.results.filter(r => !r.correct);
  setTop('语法练习结果', topic ? topic.title : '', (topic && topic.__back) || renderGrammarList);
  app.pageRemember = false;
  const view = el(`
    <section class="view">
      <div class="score-hero">
        <div class="pct">${pct}<span>%</span></div>
        <div class="sub">答对 ${ok} · 答错 ${total - ok} · 共 ${total} 题</div>
        <div class="bar"><i style="width:${pct}%"></i></div>
      </div>
      <div class="section-label"><h2>${wrong.length ? '错题与解析' : '全部正确'}</h2></div>
      <div class="card">
        ${wrong.length ? wrong.map(r => `<div class="result-item"><div class="grow"><div class="result-stem">${esc(r.stem)}</div><div class="ans">正确答案 ${esc(r.answer)} · ${r.chosen === '__skipped__' ? '看了答案' : `你选 ${esc(r.chosen)}`}</div><div class="wb-explain">${esc(r.explain)}</div></div></div>`).join('')
          : '<div class="row"><div class="grow"><div class="name">全部答对，做得好。</div></div></div>'}
      </div>
      <div style="display:flex;flex-direction:column;gap:12px;margin-top:22px">
        <button class="btn primary" id="grammarAgain">再练一遍</button>
        ${wrong.length ? `<button class="btn ghost" id="grammarRetryWrong">只练这 ${wrong.length} 道错题</button>` : ''}
        <button class="btn quiet" id="grammarBack">返回语法列表</button>
      </div>
    </section>
  `);
  view.querySelector('#grammarAgain').addEventListener('click', () => {
    grammarState = { topic, index: 0, chosen: null, results: [] };
    renderGrammarQuiz();
  });
  view.querySelector('#grammarRetryWrong')?.addEventListener('click', () => {
    const qs = wrong.map(r => topic.quiz[r.qi]);
    const ids = wrong.map(r => r.qid);
    const nt = { ...topic, quiz: qs, __ids: ids, __from: topic.__from || (topic.__ids ? null : topic) };
    grammarState = { topic: nt, index: 0, chosen: null, results: [] };
    renderGrammarQuiz();
  });
  view.querySelector('#grammarBack').addEventListener('click', topic.__back || renderGrammarList);
  show(view);
}

// ---------- 数学：章节 + 刷题 ----------
function mathAllQuestions() {
  // 给每道题一个稳定 id
  return mathQuiz.flatMap(c => c.questions.map((q, i) => ({ ...q, id: `m${c.chapter}-q${i}`, chapter: c.chapter, chapterTitle: c.title })));
}

function mathProgress() {
  const all = mathAllQuestions();
  const done = all.filter(q => app.progress[q.id]?.stage >= STAGE.LEARNING).length;
  const right = all.filter(q => (app.progress[q.id]?.ok || 0) > 0).length;
  return { total: all.length, done, right };
}

function mathProgRight() {
  return mathProgress().right;
}

const MATH_LEVELS = [
  { level: 1, name: '基础', desc: '概念识别、直接求解' },
  { level: 2, name: '常规', desc: '套公式一步计算' },
  { level: 3, name: '进阶', desc: '两步推理、易错点' },
  { level: 4, name: '挑战', desc: '综合应用、参数讨论' },
];

// 当前难度档（0 = 全部）
function currentMathLevel() {
  const v = Number(app.settings.mathLevel) || 0;
  return v >= 0 && v <= 4 ? v : 0;
}

let mathSearchQuery = '';
let mathStatus = 'all';

function renderMathSubject() {
  resetCleanups();
  refreshStats();
  setTop('数学', '九年级上册 · 人教版（2024）', () => renderTab(app.tab === 'me' ? 'learn' : app.tab));
  const p = mathProgress();
  const allQ = mathAllQuestions();
  const lastChapter = Number(app.settings.mathLastChapter) || 0;
  const lastChapterTitle = mathQuiz.find(c => c.chapter === lastChapter)?.title;
  const TAGS = ['全部', '应用题', '几何', '新定义', '趣味', '数学史'];
  let tag = '';
  let level = currentMathLevel();
  const MATH_STATUS = [
    { k: 'all', name: '全部' }, { k: 'new', name: '没做过' }, { k: 'done', name: '做过' },
    { k: 'wrong', name: '错题' }, { k: 'right', name: '做对过' }, { k: 'fav', name: '收藏' },
  ];
  const matchMathStatus = (q, st) => {
    if (st === 'new') return !(app.progress[q.id]?.stage >= STAGE.LEARNING);
    if (st === 'done') return !!(app.progress[q.id]?.stage >= STAGE.LEARNING);
    if (st === 'wrong') return app.wrong.has(q.id) || (app.progress[q.id]?.bad || 0) > 0;
    if (st === 'right') return (app.progress[q.id]?.ok || 0) > 0;
    if (st === 'fav') return app.favs.has(q.id);
    return true;
  };

  const view = el(`
    <section class="view">
      <div class="progress-head">
        <div class="big">${p.right}<span>/${p.total} 题做对过</span></div>
        <div class="right tiny">已做 ${p.done} 题</div>
      </div>
      <div class="bar" style="margin-top:12px"><i style="width:${p.total ? (p.right / p.total) * 100 : 0}%"></i></div>

      <div class="filter-panel" id="mathFilters" style="margin-top:14px">
        <div class="status-filter-head"><span class="eyebrow">按状态筛选</span><span class="tiny">点状态快速筛题</span></div>
        <div class="status-chips" id="mathStatusChips">
          ${MATH_STATUS.map(st => `<button class="status-chip ${mathStatus === st.k ? 'on' : ''}" data-status="${st.k}">${st.name}<em></em></button>`).join('')}
        </div>
        <div class="pick-row" style="margin-top:8px">
          <button class="pick-btn" id="pickLevel">
            <span class="pick-label">难度</span><span class="pick-value" id="levelDesc">全部</span><span class="pick-chev">${ICON.chev}</span>
          </button>
          <button class="pick-btn" id="pickTag">
            <span class="pick-label">题型</span><span class="pick-value" id="tagDesc">全部</span><span class="pick-chev">${ICON.chev}</span>
          </button>
        </div>
        <div class="search-wrap">
          <input class="search-input" id="mathSearch" placeholder="搜索题目 / 关键词" autocomplete="off" autocapitalize="off" spellcheck="false">
        </div>
      </div>

      <button class="btn primary math-main-cta" id="mathStart">${lastChapter ? `继续刷题 · 第 ${lastChapter} 章` : '开始刷题'}</button>
      ${lastChapter ? `<div class="math-continue-meta">上次：${esc(lastChapterTitle || '')} · 可继续上次章节</div>` : ''}

      <div class="section-label"><h2>练习</h2></div>
      <div class="card">
        <button class="row" id="mathGen">
          <div class="unit-badge">?</div>
          <div class="grow"><div class="name">自动出题</div><div class="meta">按知识点生成：方程 / 函数 / 概率 / 圆 / 旋转等</div></div>
          <div class="chev">${ICON.chev}</div>
        </button>
        <button class="row" id="mathTerms">
          <div class="unit-badge">≡</div>
          <div class="grow"><div class="name">知识点速查</div><div class="meta">${mathUnits.length} 章 · 定义、公式与性质</div></div>
          <div class="chev">${ICON.chev}</div>
        </button>
        <button class="row" id="mathExamples">
          <div class="unit-badge">★</div>
          <div class="grow"><div class="name">压轴例题</div><div class="meta">${mathExamples.length} 道真题高难 · 应用题 / 几何大题</div></div>
          <div class="chev">${ICON.chev}</div>
        </button>
      </div>

      <div id="unitSection">
        <div class="section-label"><h2>年级</h2><span class="tiny" id="mathCount"></span></div>
        <div class="pick-row">
          <button class="pick-btn" id="mathChapterPick">
            <span class="pick-label">年级</span><span class="pick-value" id="mathGradeValue">九年级上册 · 选择章节</span><span class="pick-chev">${ICON.chev}</span>
          </button>
        </div>
      </div>
      <div id="mathSearchResults" hidden></div>
    </section>
  `);

  const desc = view.querySelector('#levelDesc');
  const tagDesc = view.querySelector('#tagDesc');
  const count = view.querySelector('#mathCount');
  const unitSection = view.querySelector('#unitSection');
  const searchInput = view.querySelector('#mathSearch');
  searchInput.value = mathSearchQuery;
  const searchResults = view.querySelector('#mathSearchResults');
  const filterPanel = view.querySelector('#mathFilters');

  const stops = [{ level: 0, name: '全部' }, ...MATH_LEVELS];
  function select(i) {
    level = stops[i].level;
    app.settings = saveSettings({ mathLevel: level });
    paint();
  }

  // 点击原位展开选择（难度/题型）
  function openPickList(title, options, currentValue, onPick) {
    openPickSheet(title, options.map(o => ({
      label: o.label, desc: o.desc, on: o.value === currentValue,
      onToggle: () => onPick(o.value),
    })), { onClose: () => {} });
  }

  view.querySelector('#pickLevel').addEventListener('click', () => {
    const idx = stops.findIndex(s => s.level === level);
    openPickList('选择难度', stops.map((s, i) => ({
      value: i, label: s.name, desc: s.level ? (MATH_LEVELS.find(l => l.level === s.level)?.desc || '') : '不限难度',
    })), idx, (v) => select(v));
  });
  view.querySelector('#pickTag').addEventListener('click', () => {
    openPickList('选择题型', TAGS.map(t => ({ value: t === '全部' ? '' : t, label: t })), tag, (v) => { tag = v; paint(); });
  });
  view.querySelector('#mathChapterPick').addEventListener('click', () => {
    const idx = stops.findIndex(s => s.level === level);
    const lvName = (stops[idx] || stops[0]).name;
    const filtered = allQ.filter(q => (level === 0 || q.level === level) && (!tag || (q.tag || '') === tag) && matchMathStatus(q, mathStatus));
    openPickSheet('九年级上册 · 选择章节', mathQuiz.map(c => {
      const qs = filtered.filter(q => q.chapter === c.chapter);
      const mastered = qs.filter(q => (app.progress[q.id]?.ok || 0) > 0).length;
      return {
        label: `第 ${c.chapter} 章 ${c.title}`,
        desc: qs.length ? `共 ${qs.length} 题 · 对 ${mastered}/${qs.length}${tag ? ` · ${tag}` : ''}` : '当前筛选下没有题',
        on: false,
        onToggle: () => {
          if (!qs.length) { toast('这个条件下暂时没有题'); return; }
          startMathQuiz(qs, `第 ${c.chapter} 章 · ${lvName}`, { chapter: c.chapter, preferNew: mathStatus === 'all' });
        },
      };
    }), { onClose: () => {} });
  });

  function paint() {
    const idx = stops.findIndex(s => s.level === level);
    desc.textContent = idx > 0 ? `难度 ${stops[idx].level} · ${stops[idx].name}` : '全部';
    tagDesc.textContent = tag || '全部';

    const base = allQ.filter(q => (level === 0 || q.level === level) && (!tag || (q.tag || '') === tag));
    const filtered = base.filter(q => matchMathStatus(q, mathStatus));
    view.querySelectorAll('#mathStatusChips .status-chip').forEach(b => {
      const st = b.dataset.status;
      b.classList.toggle('on', st === mathStatus);
      const em = b.querySelector('em');
      if (em) em.textContent = base.filter(q => matchMathStatus(q, st)).length;
    });
    count.textContent = `${mathQuiz.length} 章 · 共 ${filtered.length} 题`;
    const gradeValue = view.querySelector('#mathGradeValue');
    if (gradeValue) gradeValue.textContent = `九年级上册 · ${filtered.length} 题`;
    const startBtn = view.querySelector('#mathStart');
    const activeLast = lastChapter && !tag && level === 0 && mathStatus === 'all' && filtered.some(q => q.chapter === lastChapter);
    const stName = (MATH_STATUS.find(x => x.k === mathStatus) || MATH_STATUS[0]).name;
    if (startBtn) startBtn.textContent = activeLast ? `继续刷题 · 第 ${lastChapter} 章` : `开始刷题 · ${stName}${tag ? ` · ${tag}` : ''}`;
  }
  view.querySelectorAll('#mathStatusChips .status-chip').forEach(b => {
    b.addEventListener('click', () => { mathStatus = b.dataset.status; paint(); });
  });

  // 主操作：优先继续上次章节，否则按当前难度随机刷一组
  view.querySelector('#mathStart').addEventListener('click', () => {
    const lvName = (stops.find(s => s.level === level) || stops[0]).name;
    const stName = (MATH_STATUS.find(x => x.k === mathStatus) || MATH_STATUS[0]).name;
    if (lastChapter && !tag && level === 0 && mathStatus === 'all') {
      const qs = allQ.filter(q => q.chapter === lastChapter);
      if (qs.length) { startMathQuiz(qs, `第 ${lastChapter} 章 · ${lvName}`, { chapter: lastChapter, preferNew: true }); return; }
    }
    const pool = allQ.filter(q => (level === 0 || q.level === level) && (!tag || (q.tag || '') === tag) && matchMathStatus(q, mathStatus));
    const freshPool = mathStatus === 'all' ? pool.filter(q => !(app.progress[q.id]?.stage >= STAGE.LEARNING)) : [];
    const pickSource = freshPool.length ? freshPool : pool;
    const pick = shuffle(pickSource).slice(0, Math.min(10, pickSource.length));
    if (!pick.length) { toast('这个条件下暂时没有题'); return; }
    startMathQuiz(pick, `${mathStatus === 'all' ? '随机练习' : stName + '练习'}${level ? ' · ' + lvName : ''}${tag ? ` · ${tag}` : ''}`, {});
  });
  // 错题本 / 收藏题 / 试卷
  view.querySelector('#mathTerms').addEventListener('click', renderMathTerms);
  view.querySelector('#mathExamples').addEventListener('click', renderMathExamples);
  view.querySelector('#mathGen').addEventListener('click', () => {
    openPickSheet('自动出题', [
      { label: '混合练习 · 10 题', desc: '各知识点随机，基础到挑战都有', on: false, onToggle: () => startGeneratedMathQuiz(10, 'mixed') },
      { label: '快速热身 · 5 题', desc: '基础题为主', on: false, onToggle: () => startGeneratedMathQuiz(5, 'basic') },
      { label: '一元二次方程 · 8 题', desc: '解法、判别式、韦达定理、增长/面积/利润/握手/传染应用', on: false, onToggle: () => startGeneratedMathQuiz(8, 'eq') },
      { label: '二次函数 · 8 题', desc: '顶点式、平移、增减性、区间最值', on: false, onToggle: () => startGeneratedMathQuiz(8, 'quad') },
      { label: '反比例函数 · 6 题', desc: '图象象限、增减性、面积模型', on: false, onToggle: () => startGeneratedMathQuiz(6, 'inverse') },
      { label: '概率初步 · 6 题', desc: '摸球、同时摸球、简单概率计算', on: false, onToggle: () => startGeneratedMathQuiz(6, 'prob') },
      { label: '圆 · 6 题', desc: '弧长、扇形面积、圆内接四边形、点线位置关系', on: false, onToggle: () => startGeneratedMathQuiz(6, 'circle') },
      { label: '坐标与旋转 · 6 题', desc: '原点对称、绕原点旋转 90° 坐标', on: false, onToggle: () => startGeneratedMathQuiz(6, 'coord') },
      { label: '代数基础 · 6 题', desc: '因式分解、二次根式化简', on: false, onToggle: () => startGeneratedMathQuiz(6, 'algebra') },
      { label: '几何挑战 · 6 题', desc: '垂径、圆周角、内切圆、切线、旋转综合（挑战难度）', on: false, onToggle: () => startGeneratedMathQuiz(6, 'geo') },
      { label: '函数综合 · 5 题', desc: '二次函数 / 反比例函数综合题（挑战难度）', on: false, onToggle: () => startGeneratedMathQuiz(5, 'func') },
    ], { onClose: () => {} });
  });

  // 搜索
  let mathSearchRaf = 0;
  searchInput.addEventListener('input', () => {
    mathSearchQuery = searchInput.value;
    if (mathSearchRaf) return;
    mathSearchRaf = requestAnimationFrame(() => { mathSearchRaf = 0; runMathSearch(); });
  });
  const runMathSearch = () => {
    const q = searchInput.value.trim().toLowerCase();
    if (!q) {
      searchResults.hidden = true;
      filterPanel.hidden = false;
      unitSection.hidden = false;
      return;
    }
    searchResults.hidden = false;
    filterPanel.hidden = true;
    unitSection.hidden = true;
    const hits = allQ.filter(it => [it.stem, it.tag || '', it.explain || '', ...(it.answers || []), ...(it.options || [])]
      .join(' ').toLowerCase().includes(q));
    if (!hits.length) { searchResults.innerHTML = '<div class="empty" style="padding:30px 0">没有找到相关题目</div>'; return; }
    searchResults.innerHTML = `<div class="tiny" style="margin:12px 0 8px">找到 ${hits.length} 题</div><div class="card" id="mathHits"></div>`;
    const box = searchResults.querySelector('#mathHits');
    hits.forEach(it => {
      const row = el(`<button class="row" style="text-align:left;width:100%"><div class="grow"><div class="name" style="font-weight:500;font-size:14px">${esc(prettyMath(it.stem))}</div><div class="meta">第 ${it.chapter} 章 · 难度 ${it.level}</div></div><div class="chev">${ICON.chev}</div></button>`);
      row.addEventListener('click', () => startMathQuiz([it], `第 ${it.chapter} 章`, { chapter: it.chapter }));
      box.appendChild(row);
    });
  };

  paint();
  show(view);
  if (mathSearchQuery) searchInput.dispatchEvent(new Event('input'));
}

function preferNewQuestions(list, isDone = q => app.progress[q.id]?.stage >= STAGE.LEARNING) {
  const fresh = [];
  const done = [];
  list.forEach(q => (isDone(q) ? done : fresh).push(q));
  return [...fresh, ...done];
}

function startMathQuiz(questions, label, opt = {}) {
  if (opt.chapter) app.settings = saveSettings({ mathLastChapter: opt.chapter });
  let list = shuffle(questions);
  if (opt.preferNew) list = preferNewQuestions(list);
  app.mathQuiz = { list, index: 0, chosen: null, results: [], label, backTo: opt.backTo || renderMathSubject, wrongMode: !!opt.wrongMode, generated: !!opt.generated, genPreset: opt.genPreset || '', chapter: opt.chapter || 0 };
  renderMathQuestion();
}

// 自动出题预设：综合 + 按知识点分组
const GEN_PRESETS = {
  mixed: { label: '混合练习', opts: {} },
  eq: { label: '一元二次方程', opts: { tags: ['一元二次方程'] } },
  quad: { label: '二次函数', opts: { tags: ['二次函数'] } },
  inverse: { label: '反比例函数', opts: { tags: ['反比例函数'] } },
  prob: { label: '概率初步', opts: { tags: ['概率初步'] } },
  circle: { label: '圆', opts: { tags: ['圆'] } },
  coord: { label: '坐标与旋转', opts: { tags: ['坐标与旋转'] } },
  algebra: { label: '代数基础', opts: { tags: ['代数基础'] } },
  geo: { label: '几何挑战', opts: { level: 4, tags: ['几何', '旋转'] } },
  func: { label: '函数综合', opts: { level: 4, tags: ['二次函数', '反比例函数'] } },
  basic: { label: '基础热身', opts: { level: 1 } },
};

// 用题目生成器现场生成一组数学题（不写入错题/进度，只计今日数学）
function startGeneratedMathQuiz(count = 10, preset = 'mixed') {
  const p = GEN_PRESETS[preset] || GEN_PRESETS.mixed;
  const qs = generateMathQuestions({ count, ...p.opts });
  if (!qs.length) { toast('暂时无法生成题目'); return; }
  startMathQuiz(qs, `${p.label} · ${qs.length} 题`, { backTo: renderMathSubject, generated: true, genPreset: preset });
}

// 数学答案判分：宽容处理空格、全半角、正负号、分数/小数、大小写、常见等价写法
function normalizeMathAnswer(x) {
  return String(x)
    .replace(/\s+/g, '')
    .replace(/[（(]/g, '(').replace(/[）)]/g, ')')
    .replace(/[，、；;]/g, ',')
    .replace(/[−–—－]/g, '-')
    .replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
    .replace(/[ａ-ｚ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
    .replace(/[Ａ-Ｚ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
    .replace(/２/g, '2')
    .replace(/²/g, '^2')
    .replace(/\.0+$/, '')
    .toLowerCase();
}

// 把 "x=2,3" / "x₁=2，x₂=3" / "2或3" / "{2,3}" 等写法拆成值列表
function answerKeys(x) {
  const n = normalizeMathAnswer(x);
  const keys = [n];
  // 去掉 x1= / x= 等前缀
  const stripped = n.replace(/(x[12₁₂]?|y)=/g, '');
  keys.push(stripped);
  // 拆多答案
  const parts = stripped.replace(/[{}]/g, '').split(/[,或和]/).filter(Boolean);
  if (parts.length > 1) {
    keys.push(parts.slice().sort().join(','));
  }
  keys.push(stripped.replace(/[{}]/g, ''));
  // 去括号
  keys.push(n.replace(/(x[12₁₂]?|y)=/g, '').replace(/[()]/g, ''));
  return [...new Set(keys.filter(Boolean))];
}

function judgeMathFill(item, mine) {
  if (item && item.wordSpec) {
    try { return judgeWordProblem(mine, item.wordSpec).correct; } catch {}
  }
  const given = answerKeys(mine);
  const accept = item.answers || [];
  const acceptKeys = new Set();
  accept.forEach(a => answerKeys(a).forEach(k => acceptKeys.add(k)));
  // 也允许直接比较原始答案（数值等价）
  const mineNorm = normalizeMathAnswer(mine);
  if (given.some(k => acceptKeys.has(k))) return true;
  // 纯数值比较（如 0.2 与 1/5? 暂时不处理，只比数值）
  const mineNum = Number(mineNorm);
  if (!Number.isNaN(mineNum)) {
    for (const a of accept) {
      const an = Number(normalizeMathAnswer(a));
      if (!Number.isNaN(an) && Math.abs(an - mineNum) < 1e-9) return true;
    }
  }
  return false;
}

function choiceCorrectText(item) {
  const L = item && item.answer ? String(item.answer) : '';
  const idx = 'ABCD'.indexOf(L);
  if (idx >= 0 && item.options && item.options[idx] != null) return `${L}. ${item.options[idx]}`;
  return L;
}

function bindQuizKeys(root, { nextSel = '', hasOptions = true } = {}) {
  const onKey = e => {
    if (document.querySelector('.draft-overlay')) return;
    if (e.defaultPrevented) return;
    const t = e.target;
    const tag = t && t.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || (t && t.isContentEditable)) return;
    if (e.key === 'Enter') {
      if (tag === 'BUTTON' || tag === 'A') return;
      const nb = nextSel ? root.querySelector(nextSel) : null;
      if (nb && !nb.disabled) { e.preventDefault(); nb.click(); }
      return;
    }
    if (!hasOptions) return;
    const k = String(e.key || '').toLowerCase();
    let idx = -1;
    if (/^[a-d]$/.test(k)) idx = k.charCodeAt(0) - 97;
    else if (/^[1-4]$/.test(k)) idx = Number(k) - 1;
    if (idx < 0) return;
    const btns = [...root.querySelectorAll('.quiz-opt')];
    const b = btns[idx];
    if (b && !b.disabled) { e.preventDefault(); b.click(); }
  };
  document.addEventListener('keydown', onKey);
  app.cleanups.push(() => document.removeEventListener('keydown', onKey));
}

function scrollFeedbackIntoView(root) {
  setTimeout(() => {
    try {
      const fb = root && root.querySelector('.quiz-feedback');
      if (fb) fb.scrollIntoView({ block: 'center', behavior: 'smooth' });
    } catch {}
  }, 50);
}

function applyMathOutcome(item, isRight) {
  if (item.generated) { markMathDone(isRight); return; }
  const p = app.progress[item.id] || { stage: 0, streak: 0, ok: 0, bad: 0, dirs: {}, last: 0 };
  p.stage = Math.max(p.stage, STAGE.LEARNING);
  p.last = Date.now();
  if (isRight) p.ok += 1; else p.bad += 1;
  app.progress[item.id] = p;
  saveProgressRecord(item.id, p);
  if (isRight) { app.wrong.delete(item.id); undoWrong(item.id); }
  else { app.wrong.add(item.id); addWrong(item.id); }
  markMathDone(isRight);
}

function mathApplyResult(item, isRight, chosenText) {
  const q = app.mathQuiz;
  q.results.push({
    id: item.id, stem: item.stem, chosen: chosenText,
    answer: item.type === 'fill' ? item.answers[0] : item.answer,
    correct: isRight, type: item.type,
    explain: item.explain || '', tag: item.tag || '', fig: item.fig || '',
    answers: item.type === 'fill' ? (item.answers || []) : [],
    chapter: item.chapter || q.chapter || 0,
  });
  applyMathOutcome(item, isRight);
}

function renderMathQuestion() {
  resetCleanups();
  const q = app.mathQuiz;
  if (q.index >= q.list.length) { renderMathResult(); return; }
  const item = q.list[q.index];
  const isFill = item.type === 'fill';
  const isWord = isFill && (item.tag === '应用题' || !!item.wordSpec);
  const answered = q.chosen !== null;
  const correct = answered && (isFill ? q.chosen === '__right__' : q.chosen === item.answer);
  setTop(q.wrongMode ? '错题重练' : q.label, `第 ${q.index + 1}/${q.list.length} 题`, () => q.backTo());
  app.pageRemember = false;

  const view = el(`
    <section class="view">
      <div class="quiz-wrap">
        <div class="bar qd-bar"><i style="width:${Math.round(((q.index + 1) / q.list.length) * 100)}%"></i></div>
        <div class="quiz-tags">
          <span class="quiz-tags-left">${q.wrongMode ? '<span class="q-tag wrong-mode-tag">错题复盘</span>' : ''}${item.tag ? `<span class="q-tag">${esc(item.tag)}</span>` : ''}</span>
          <span class="quiz-tool-btns">
            <button class="draft-open" id="openDraft">草稿纸</button>
            ${item.generated ? '' : `<button class="star ${app.favs.has(item.id) ? 'on' : ''}" id="qFav" aria-label="收藏">${app.favs.has(item.id) ? ICON.starFill : ICON.star}</button>`}
          </span>
        </div>
        <div class="quiz-stem">${esc(prettyMath(item.stem))}</div>
        ${item.fig ? `<div class="q-fig">${item.fig}</div>` : ''}
        ${isFill ? `
          ${isWord ? `
          <div class="work-block">
            <div class="work-side">
              <div class="work-label">解：</div>
              ${!answered ? `<button class="work-expand" id="workExpand">全屏</button>` : ''}
            </div>
            <textarea class="work-input" id="workInput" rows="4" placeholder="写出解题过程：设未知数、列方程、求解……（过程不判分）" ${answered ? 'disabled' : ''}>${esc(q.work || '')}</textarea>
          </div>` : ''}
          <div class="fill-answer-line ${isWord ? 'word-answer-line' : ''}">
            ${isWord ? `<span class="ans-prefix">答：</span>` : ''}
            <input class="qd-input fill-input" id="fillInput" placeholder="${isWord ? '写出最终答案' : '输入答案'}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" ${answered ? 'disabled' : ''}>
            ${!answered ? `<button class="qd-submit" id="fillSubmit">提交</button>` : ''}
          </div>
          ${!answered ? `
          <div class="fill-keys" id="fillKeys">
            ${['²', '³', '√', '%', '/', '(', ')', '−', 'x'].map(k => `<button class="fill-key" type="button" data-k="${k}">${k}</button>`).join('')}
          </div>` : ''}
        ` : `
        <div class="quiz-options" id="quizOptions">
          ${item.options.map((o, i) => {
            const L = 'ABCD'[i];
            const isAns = L === item.answer;
            const isChosen = answered && q.chosen === L;
            let cls = '';
            if (answered && isAns) cls = 'right';
            else if (answered && isChosen) cls = 'wrong';
            return `<button class="quiz-opt ${cls}" data-opt="${L}" ${answered ? 'disabled' : ''}>
              <span class="opt-letter">${L}</span><span class="opt-text">${esc(o)}</span>
            </button>`;
          }).join('')}
        </div>`}
        ${!answered ? `
          <div class="quiz-hint tiny">${isFill ? (isWord ? '在「答：」里写最终答案，过程不判分；按回车提交' : '输入答案后按回车提交，可用下方符号键') : '点击选项作答，也可按 A-D / 1-4 快捷键'}</div>
          <div class="quiz-skip-row">
            <button class="text-btn" id="quizJump">跳过</button>
            <button class="text-btn" id="quizSkip">不会，看答案</button>
          </div>` : ''}
        ${answered ? `
          ${isWord && q.work ? `<div class="work-saved"><b>你的解题过程</b><pre>${esc(q.work)}</pre></div>` : ''}
          <div class="quiz-feedback ${correct ? 'ok' : 'bad'}">
            <div class="qf-mark">${correct ? '✓ 答对了' : (q.chosen === '__skipped__' ? '看了答案' : '✗ 答错了')} <span class="qf-answer">正确答案 ${esc(prettyMath(isFill ? String((item.answers || [])[0] || '') : choiceCorrectText(item)))}</span>${!correct && !isFill && q.chosen && q.chosen !== '__skipped__' ? ` · 你选 ${esc(q.chosen)}` : ''}</div>
            ${(isFill && item.wordSpec && !correct && q.chosen && q.chosen !== '__skipped__') ? (() => {
              try {
                const diag = judgeWordProblem(q.chosen, item.wordSpec);
                return diag.issues.length ? `<div class="qf-word-issues">${diag.issues.map(x => `<div class="qf-word-issue"><b>${esc(x.title)}</b>${x.detail ? `：${esc(x.detail)}` : ''}</div>`).join('')}</div>` : '';
              } catch { return ''; }
            })() : ''}
            ${item.explain ? `<div class="qf-explain">${esc(prettyMath(item.explain))}</div>` : ''}
          </div>
          <div class="quiz-next-wrap">
            <button class="btn primary" id="quizNext">${q.index + 1 >= q.list.length ? '看结果' : '下一题'}</button>
          </div>
        ` : ''}
      </div>
    </section>
  `);

  let input = null;
  let workInput = null;
  const autoGrow = (ta) => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 480) + 'px'; };
  const openDraft = () => openDraftPad(item, {
    title: isWord ? '应用题 · 解答区' : '草稿纸',
    stem: item.stem,
    fig: item.fig,
    startTab: isWord ? 'text' : 'draw',
    hint: isWord ? '写解题过程；最终答案填在页面「答：」里' : '画图、列式都可以，草稿不判分',
    getText: isWord ? () => (q.work || '') : null,
    setText: isWord ? (v) => {
      q.work = v;
      const wi = view.querySelector('#workInput');
      if (wi) { wi.value = v; autoGrow(wi); }
    } : null,
  });
  view.querySelector('#openDraft')?.addEventListener('click', openDraft);
  view.querySelector('#workExpand')?.addEventListener('click', openDraft);
  if (isFill) {
    input = view.querySelector('#fillInput');
    workInput = view.querySelector('#workInput');
    workInput?.addEventListener('input', () => autoGrow(workInput));
    const submit = view.querySelector('#fillSubmit');
    const doSubmit = () => {
      if (q.chosen !== null) return;
      if (workInput) q.work = workInput.value;
      const mine = input.value.trim();
      if (!mine) { toast('先写出答案吧'); return; }
      const ok = judgeMathFill(item, mine);
      q.chosen = ok ? '__right__' : mine;
      mathApplyResult(item, ok, mine);
      renderMathQuestion();
    };
    submit?.addEventListener('click', doSubmit);
    input?.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); doSubmit(); } });
    // 快捷符号键：在光标处插入，方便输入 ² √ % 等
    view.querySelectorAll('.fill-key').forEach(b => {
      b.addEventListener('mousedown', e => e.preventDefault());
      b.addEventListener('click', () => {
        const k = b.dataset.k;
        const start = input.selectionStart ?? input.value.length;
        const end = input.selectionEnd ?? start;
        input.value = input.value.slice(0, start) + k + input.value.slice(end);
        const pos = start + k.length;
        input.focus();
        try { input.setSelectionRange(pos, pos); } catch {}
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
    });
    if (answered) {
      // 回显用户写的答案（跳过的题目不回显）
      const shown = q.chosen === '__skipped__' ? '' : (q.results[q.results.length - 1]?.chosen || '');
      input.value = shown;
      input.classList.add(correct ? 'ok' : 'bad');
    }
  }

  view.querySelectorAll('.quiz-opt').forEach(b => {
    b.addEventListener('click', () => {
      if (q.chosen !== null) return;
      q.chosen = b.dataset.opt;
      const isRight = q.chosen === item.answer;
      mathApplyResult(item, isRight, q.chosen);
      renderMathQuestion();
    });
  });
  view.querySelector('#quizSkip')?.addEventListener('click', () => {
    if (q.chosen !== null) return;
    if (workInput) q.work = workInput.value;
    q.chosen = '__skipped__';
    mathApplyResult(item, false, '');
    renderMathQuestion();
  });
  view.querySelector('#quizJump')?.addEventListener('click', () => {
    if (q.chosen !== null) return;
    q.index += 1;
    q.chosen = null;
    q.work = '';
    renderMathQuestion();
  });
  view.querySelector('#qFav')?.addEventListener('click', e => {
    e.stopPropagation();
    const on = toggleFavorite(item.id);
    app.favs = loadFavorites();
    const btn = e.currentTarget;
    btn.classList.toggle('on', on);
    btn.innerHTML = on ? ICON.starFill : ICON.star;
    toast(on ? '已收藏这道题' : '已取消收藏');
  });
  const advanceMath = () => {
    q.index += 1;
    q.chosen = null;
    q.work = '';
    renderMathQuestion();
  };
  view.querySelector('#quizNext')?.addEventListener('click', advanceMath);
  // 键盘：选择题按 A/B/C/D 直接选；答完按回车进下一题
  const onKey = (e) => {
    if (document.querySelector('.draft-overlay')) return; // 草稿纸打开时不误触答题
    if (e.defaultPrevented) return; // 输入框自己的回车已处理
    if (e.target instanceof Element && e.target.closest('input, textarea')) return;
    if (e.key === 'Enter') {
      if (q.chosen !== null) {
        e.preventDefault();
        advanceMath();
      }
      return;
    }
    if (q.chosen === null && !isFill) {
      const key = String(e.key || '').toLowerCase();
      let L = '';
      if (/^[a-d]$/.test(key)) L = key.toUpperCase();
      else if (/^[1-4]$/.test(key)) L = 'ABCD'[Number(key) - 1];
      if (L) {
        const btn = view.querySelector(`.quiz-opt[data-opt="${L}"]`);
        if (btn) { e.preventDefault(); btn.click(); }
      }
    }
  };
  document.addEventListener('keydown', onKey);
  app.cleanups.push(() => document.removeEventListener('keydown', onKey));

  show(view);
  if (workInput) autoGrow(workInput);
  if (isFill && !answered) setTimeout(() => { try { (workInput || input)?.focus({ preventScroll: true }); } catch { (workInput || input)?.focus(); } }, 40);
  if (answered) scrollFeedbackIntoView(view);
}

function mathWrongItemHtml(r, i = -1) {
  return `
    <div class="result-item math-wrong-item">
      <div class="grow">
        <div class="result-stem">${i >= 0 ? `${i + 1}. ` : ''}${esc(prettyMath(r.stem))}</div>
        ${r.fig ? `<div class="q-fig wb-fig">${r.fig}</div>` : ''}
        ${r.tag ? `<div class="result-tag"><span class="q-tag">${esc(r.tag)}</span>${r.type === 'fill' ? '<span class="result-kind">填空</span>' : '<span class="result-kind">选择</span>'}</div>` : ''}
        <div class="ans ${r.correct ? 'ok' : ''}">正确答案 ${esc(prettyMath(String(r.answer ?? '')))} · ${r.chosen && r.chosen !== '__skipped__' ? (r.type === 'fill' ? `你的答案 ${esc(r.chosen)}` : `你选 ${esc(r.chosen)}`) : '看了答案'}</div>
        ${r.explain ? `<div class="wb-explain">${esc(prettyMath(r.explain))}</div>` : ''}
      </div>
    </div>`;
}

function renderMathResult() {
  resetCleanups();
  const q = app.mathQuiz;
  const ok = q.results.filter(r => r.correct).length;
  const total = q.results.length || 1;
  const pct = Math.round((ok / total) * 100);
  const wrong = q.results.filter(r => !r.correct);
  setTop(q.wrongMode ? '错题复盘' : '结果', q.label, () => q.backTo());
  app.pageRemember = false;
  const view = el(`
    <section class="view">
      <div class="score-hero">
        <div class="pct">${pct}<span>%</span></div>
        <div class="sub">答对 ${ok} · 答错 ${total - ok}</div>
        <div class="bar"><i style="width:${pct}%"></i></div>
      </div>
      <div class="section-label"><h2>${wrong.length ? '错题与解析' : '全部正确'}</h2>${wrong.length ? `<span class="tiny">${wrong.length} 题</span>` : ''}</div>
      <div class="card">
        ${wrong.length ? wrong.map((r, i) => mathWrongItemHtml(r, i)).join('')
          : '<div class="row"><div class="grow"><div class="name">这组题全对，做得好。</div></div></div>'}
      </div>
      <div class="math-result-actions">
        ${wrong.length ? `<button class="btn primary" id="quizRetryWrong">只重做错题</button>` : ''}
        <button class="btn ghost" id="quizAgain">${q.generated ? '再出一组新题' : '再做一遍'}</button>
        <button class="btn quiet" id="quizBack">返回</button>
      </div>
    </section>
  `);
  view.querySelector('#quizAgain').addEventListener('click', () => {
    if (q.generated) { startGeneratedMathQuiz(q.list.length, q.genPreset || 'mixed'); return; }
    startMathQuiz(q.list, q.label, { chapter: q.chapter, backTo: q.backTo, wrongMode: q.wrongMode });
  });
  view.querySelector('#quizRetryWrong')?.addEventListener('click', () => {
    const ids = wrong.map(r => r.id);
    const pool = q.generated ? q.list : mathAllQuestions();
    const qs = pool.filter(x => ids.includes(x.id));
    if (!qs.length) { toast('错题找不到了'); return; }
    startMathQuiz(qs, q.label + ' · 错题', { chapter: q.chapter, backTo: q.backTo, wrongMode: true, generated: q.generated });
  });
  view.querySelector('#quizBack').addEventListener('click', () => q.backTo());
  show(view);
}

// ---------- 听音选义 ----------
let listenState = null;

function startListenQuiz(words, backTo = renderSubject) {
  const pool = words.filter(w => w.en && w.cn);
  if (pool.length < 4) { toast('词库太少，无法生成听音选义'); return; }
  const picked = shuffle(pool).slice(0, Math.min(10, pool.length));
  const list = picked.map(w => {
    const others = shuffle(pool.filter(x => x.id !== w.id && x.cn !== w.cn)).slice(0, 3).map(x => x.cn);
    const opts = shuffle([w.cn, ...others]);
    return { word: w, options: opts, answer: opts.indexOf(w.cn) };
  });
  listenState = { pool, list, index: 0, chosen: null, results: [], backTo };
  renderListenQuestion();
}

function renderListenQuestion() {
  resetCleanups();
  const st = listenState;
  if (!st) return renderSubject();
  if (st.index >= st.list.length) return renderListenResult();
  const item = st.list[st.index];
  const w = item.word;
  const answered = st.chosen !== null;
  setTop('听音选义', `第 ${st.index + 1}/${st.list.length} 题`, () => { listenState = null; st.backTo(); });
  app.pageRemember = false;
  const view = el(`
    <section class="view listen-view">
      <div class="bar qd-bar"><i style="width:${Math.round((st.index / st.list.length) * 100)}%"></i></div>
      <div class="listen-card">
        <button class="listen-play" id="listenPlay" aria-label="播放发音">${ICON.sound}</button>
        <div class="listen-tip">听发音，选出正确的释义</div>
        <div class="listen-count tiny">第 ${st.index + 1} / ${st.list.length} 题</div>
      </div>
      ${answered ? `<div class="listen-word"><span class="en">${esc(w.en)}</span><span class="ph">${esc(w.ph)}</span></div>` : ''}
      <div class="quiz-options" id="listenOpts">
        ${item.options.map((o, i) => {
          const L = 'ABCD'[i];
          let cls = '';
          if (answered && i === item.answer) cls = 'right';
          else if (answered && st.chosen === i) cls = 'wrong';
          return `<button class="quiz-opt ${cls}" data-i="${i}" ${answered ? 'disabled' : ''}>
            <span class="opt-letter">${L}</span><span class="opt-text">${esc(o)}</span>
          </button>`;
        }).join('')}
      </div>
      ${answered ? `
        <div class="quiz-feedback ${st.chosen === item.answer ? 'ok' : 'bad'}">
          <div class="qf-mark">${st.chosen === item.answer ? '✓ 答对了' : '✗ 答错了'} <span class="qf-answer">${esc(w.en)} · ${esc(w.cn)}</span></div>
          ${w.ex ? `<div class="qf-explain">${esc(w.ex)}${w.exCn ? ` ${esc(w.exCn)}` : ''}</div>` : ''}
        </div>
        <div style="margin-top:16px"><button class="btn primary" id="listenNext">${st.index + 1 >= st.list.length ? '看结果' : '下一题'}</button></div>
      ` : `<div class="quiz-skip-row"><button class="text-btn" id="listenJump">跳过</button></div>`}
    </section>
  `);
  view.querySelector('#listenPlay').addEventListener('click', () => speak(w.en));
  view.querySelectorAll('.quiz-opt').forEach(b => {
    b.addEventListener('click', () => {
      if (st.chosen !== null) return;
      st.chosen = Number(b.dataset.i);
      const isRight = st.chosen === item.answer;
      st.results.push({ word: w, chosen: st.chosen, answer: item.answer, correct: isRight });
      markDictation(w.id, isRight, 'cn');
      app.progress = loadProgress();
      app.wrong = new Set(loadWrong());
      renderListenQuestion();
    });
  });
  view.querySelector('#listenNext')?.addEventListener('click', () => { st.index += 1; st.chosen = null; renderListenQuestion(); });
  view.querySelector('#listenJump')?.addEventListener('click', () => { st.index += 1; st.chosen = null; renderListenQuestion(); });
  show(view);
  speak(w.en);
}

function renderListenResult() {
  resetCleanups();
  const st = listenState;
  const ok = st.results.filter(r => r.correct).length;
  const total = st.results.length || 1;
  const pct = Math.round((ok / total) * 100);
  const wrong = st.results.filter(r => !r.correct);
  setTop('听音选义结果', `答对 ${ok}/${total}`, () => { listenState = null; st.backTo(); });
  app.pageRemember = false;
  const view = el(`
    <section class="view">
      <div class="score-hero">
        <div class="pct">${pct}<span>%</span></div>
        <div class="sub">答对 ${ok} · 答错 ${total - ok} · 共 ${total} 题</div>
        <div class="bar"><i style="width:${pct}%"></i></div>
      </div>
      <div class="section-label"><h2>${wrong.length ? '没听出来的词' : '全部正确'}</h2></div>
      <div class="card">
        ${wrong.length ? wrong.map(r => `
          <div class="result-item">
            <div class="grow">
              <div><span class="en">${esc(r.word.en)}</span><span class="ph">${esc(r.word.ph)}</span></div>
              <div class="cn">${esc(r.word.cn)}</div>
            </div>
            <div class="listen-wrong-acts">
              <button class="text-btn listen-again-pron" data-id="${esc(r.word.id)}">跟读</button>
              <button class="speak listen-again-speak" data-en="${esc(r.word.en)}" aria-label="播放发音">${ICON.sound}</button>
            </div>
          </div>`).join('')
          : '<div class="row"><div class="grow"><div class="name">全部答对，听力不错。</div></div></div>'}
      </div>
      <div style="display:flex;flex-direction:column;gap:12px;margin-top:22px">
        <button class="btn primary" id="listenAgain">再听一组</button>
        <button class="btn quiet" id="listenBack">返回</button>
      </div>
    </section>
  `);
  view.querySelectorAll('.listen-again-speak').forEach(b => b.addEventListener('click', () => speak(b.dataset.en)));
  view.querySelectorAll('.listen-again-pron').forEach(b => b.addEventListener('click', () => {
    const w = wrong.map(r => r.word).find(x => x.id === b.dataset.id);
    if (w) startPronTrain([w], '单词跟读', () => renderListenResult());
  }));
  view.querySelector('#listenAgain').addEventListener('click', () => startListenQuiz(st.pool, st.backTo));
  view.querySelector('#listenBack').addEventListener('click', () => { const b = st.backTo; listenState = null; b(); });
  show(view);
}

// ---------- 发音跟读（本地音频分析，不依赖语音识别） ----------
let pronState = null;

function getPronSupport() {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return '';
  if (!(window.AudioContext || window.webkitAudioContext)) return '';
  return 'rec';
}

function startPronTrain(words, label, backTo) {
  const pool = (words || []).filter(w => w && w.en && /[a-zA-Z]/.test(w.en));
  if (!pool.length) { toast('没有可练习的单词'); return; }
  const picked = shuffle(pool).slice(0, Math.min(10, pool.length));
  pronState = {
    pool, list: picked, index: 0, results: [], label: label || '全部单元',
    backTo: backTo || renderSubject, phase: 'idle', res: null, hintOpen: false, listening: false, errCode: '',
  };
  renderPron();
}

function stopRecTracks(rec) {
  if (!rec) return;
  try { rec.proc && rec.proc.disconnect(); } catch {}
  try { rec.source && rec.source.disconnect(); } catch {}
  try { rec.mute && rec.mute.disconnect(); } catch {}
  try { rec.stream && rec.stream.getTracks().forEach(t => t.stop()); } catch {}
  try { if (rec.ctx && rec.ctx.state !== 'closed') rec.ctx.close(); } catch {}
}

function abortPronRec(st) {
  if (!st || !st.__rec) return;
  const rec = st.__rec;
  st.__rec = null;
  stopRecTracks(rec);
}

function revokePronAudio(st) {
  if (st && st.res && st.res.audioUrl) {
    try { URL.revokeObjectURL(st.res.audioUrl); } catch {}
    st.res.audioUrl = '';
  }
}

function drawLiveWave(rec) {
  const cv = document.querySelector('#pronLive');
  if (!cv) return;
  const c2 = cv.getContext('2d');
  const w = cv.width, h = cv.height;
  c2.clearRect(0, 0, w, h);
  const levels = rec.levels || [];
  const n = Math.max(1, levels.length);
  const max = Math.max(0.03, ...levels);
  const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#1E6B52';
  c2.fillStyle = accent;
  const bw = w / Math.max(32, n);
  for (let i = 0; i < levels.length; i++) {
    const v = Math.min(1, levels[i] / max);
    const bh = Math.max(3, v * (h - 14));
    c2.globalAlpha = 0.35 + 0.65 * (i / Math.max(1, levels.length - 1));
    c2.fillRect(i * bw + 1, (h - bh) / 2, Math.max(1, bw - 2), bh);
  }
  c2.globalAlpha = 1;
}

function startPronRecording() {
  const st = pronState;
  if (!st || st.listening) return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !Ctx) {
    st.phase = 'error'; st.errCode = 'unsupported'; renderPron(); return;
  }
  revokePronAudio(st);
  st.listening = true;
  st.phase = 'listening';
  st.res = null;
  st.errCode = '';
  renderPron();
  navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then(stream => {
    if (pronState !== st || !st.listening) { stream.getTracks().forEach(t => t.stop()); return; }
    try {
      const ctx = new Ctx();
      const source = ctx.createMediaStreamSource(stream);
      const proc = ctx.createScriptProcessor(2048, 1, 1);
      const mute = ctx.createGain();
      mute.gain.value = 0;
      const rec = {
        stream, ctx, source, proc, mute, chunks: [], total: 0, sampleRate: ctx.sampleRate,
        levels: new Array(40).fill(0), startAt: performance.now(), spoke: false, silenceMs: 0, maxMs: 10000, live: true,
      };
      st.__rec = rec;
      proc.onaudioprocess = ev => {
        if (pronState !== st || st.__rec !== rec) return;
        const input = ev.inputBuffer.getChannelData(0);
        const copy = new Float32Array(input.length);
        copy.set(input);
        rec.chunks.push(copy);
        rec.total += copy.length;
        let sum = 0;
        for (let i = 0; i < copy.length; i++) sum += copy[i] * copy[i];
        const rms = Math.sqrt(sum / copy.length);
        rec.levels.push(rms);
        if (rec.levels.length > 48) rec.levels.shift();
        const chunkMs = (copy.length / rec.sampleRate) * 1000;
        if (rms > 0.015) { rec.spoke = true; rec.silenceMs = 0; }
        else if (rec.spoke) rec.silenceMs += chunkMs;
        const elapsed = performance.now() - rec.startAt;
        const tm = document.querySelector('#pronTimer');
        if (tm) tm.textContent = `${(rec.total / rec.sampleRate).toFixed(1)}s`;
        drawLiveWave(rec);
        if ((rec.spoke && rec.silenceMs > 1500) || elapsed > rec.maxMs) stopPronRecording();
      };
      source.connect(proc);
      proc.connect(mute);
      mute.connect(ctx.destination);
      if (ctx.state === 'suspended') { try { ctx.resume(); } catch {} }
      app.cleanups.push(() => abortPronRec(st));
    } catch (e) {
      stopRecTracks(stream);
      st.listening = false; st.phase = 'error'; st.errCode = 'audio'; renderPron();
    }
  }).catch(err => {
    if (pronState !== st) return;
    st.listening = false;
    st.phase = 'error';
    const name = (err && err.name) || '';
    st.errCode = (name === 'NotAllowedError' || name === 'SecurityError') ? 'permission'
      : name === 'NotFoundError' || name === 'OverconstrainedError' ? 'nomic'
      : 'audio';
    renderPron();
  });
}

const pronRefCache = new Map();
function base64ToBuffer(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}
function canFetchPronRef() {
  return !!(window.AndroidTTS && typeof window.AndroidTTS.fetchBase64 === 'function') || typeof window.__pronRefFetcher === 'function';
}
async function getPronReference(word) {
  const accent = app.settings.accent === 'uk' ? 'uk' : 'us';
  const key = word.toLowerCase() + '|' + accent;
  if (pronRefCache.has(key)) return pronRefCache.get(key);
  const task = (async () => {
    try {
      const url = `https://dict.youdao.com/dictvoice?type=${accent === 'uk' ? 1 : 2}&audio=${encodeURIComponent(word)}`;
      let buf = null;
      if (window.AndroidTTS && typeof window.AndroidTTS.fetchBase64 === 'function') {
        const b64 = window.AndroidTTS.fetchBase64(url);
        if (b64) buf = base64ToBuffer(b64);
      } else if (typeof window.__pronRefFetcher === 'function') {
        const r = await window.__pronRefFetcher(word);
        if (r && r.samples) return r;
        if (r && r.base64) buf = base64ToBuffer(r.base64);
        else if (r instanceof ArrayBuffer) buf = r;
      }
      if (!buf) return null;
      const Ctx = window.AudioContext || window.webkitAudioContext;
      const ctx = new Ctx();
      const decoded = await new Promise((resolve, reject) => {
        try { ctx.decodeAudioData(buf.slice(0), resolve, reject); } catch (e) { reject(e); }
      });
      const ch = decoded.getChannelData(0);
      const samples = new Float32Array(ch.length);
      samples.set(ch);
      try { ctx.close(); } catch {}
      return { samples, sampleRate: decoded.sampleRate };
    } catch { return null; }
  })();
  pronRefCache.set(key, task);
  return task;
}

function stopPronRecording() {
  const st = pronState;
  const rec = st && st.__rec;
  if (!st || !rec) return;
  st.__rec = null;
  st.listening = false;
  stopRecTracks(rec);
  const samples = new Float32Array(rec.total);
  let off = 0;
  for (const c of rec.chunks) { samples.set(c, off); off += c.length; }
  if (!samples.length) { st.phase = 'error'; st.errCode = 'empty'; renderPron(); return; }
  st.phase = 'analyzing';
  renderPron();
  setTimeout(async () => {
    if (pronState !== st) return;
    const w = st.list[st.index];
    const r = analyzeSpeech(samples, rec.sampleRate, { word: w.en, ph: w.ph });
    // 下载标准发音并比较音素序列（Android 走原生桥，浏览器可用 __pronRefFetcher 注入测试）
    let ref = null;
    if (canFetchPronRef()) {
      try {
        ref = await Promise.race([
          getPronReference(w.en),
          new Promise(resolve => setTimeout(() => resolve(null), 4000)),
        ]);
      } catch {}
    }
    if (pronState !== st) return;
    if (ref && ref.samples && ref.samples.length) {
      let cmp = null;
      try { cmp = comparePronAudio(samples, rec.sampleRate, ref.samples, ref.sampleRate); } catch {}
      if (cmp && typeof cmp.similarity === 'number') {
        r.ref = cmp;
        r.metrics.refSimilarity = cmp.similarity;
        const baseScore = r.score;
        const sim = cmp.similarity;
        const exp = r.metrics.expectedSyllables, det = r.metrics.syllables;
        const syllableMismatch = !!(exp && det && det !== exp);
        // 本地声学特征占主导，标准发音对比只做参考；不同口音/嗓音/麦克风都会拉低声学相似度
        let final = Math.round(baseScore * 0.78 + sim * 0.22);
        const tips = [...(r.tips || [])];
        if (sim >= 62) {
          tips.unshift(`和标准发音整体接近（音标相似度 ${sim}%，声学对比仅供参考）`);
        } else if (sim >= 38) {
          tips.unshift(`和标准发音大体一致（音标相似度 ${sim}%，口音、语速和录音环境都会影响，仅供参考）`);
        } else if (!syllableMismatch) {
          tips.unshift(`和标准发音的声学相似度 ${sim}%（音节数一致；口音和录音环境会影响这项对比，仅供参考）`);
        } else {
          tips.unshift(`和标准发音差异较明显（音标相似度 ${sim}%）：音节数也对不上，可能漏读/多读了音或读成了别的词，先听标准发音再跟读`);
          final = Math.min(final, 60);
        }
        r.score = Math.max(0, Math.min(100, final));
        r.level = r.score >= 90 ? 'great' : r.score >= 70 ? 'good' : 'try';
        r.tips = tips;
      }
    } else {
      // 没有参考音频时，音节数对不上不能给高分
      const exp = r.metrics.expectedSyllables, det = r.metrics.syllables;
      if (exp && det && det !== exp && r.score > 72) {
        r.score = 72;
        r.level = r.score >= 90 ? 'great' : r.score >= 70 ? 'good' : 'try';
        const tip = `音节数对不上：目标约 ${exp} 个音节，检测到 ${det} 个；可能读成了别的词或漏读、多读音节，先听标准发音再跟读`;
        if (!(r.tips || []).some(t => t.includes('音节数对不上'))) r.tips = [tip, ...(r.tips || [])];
      }
    }
    const saved = savePronAttempt(w.id, r.score);
    let audioUrl = '';
    try {
      const wav = encodeWav(samples, rec.sampleRate);
      audioUrl = URL.createObjectURL(new Blob([wav], { type: 'audio/wav' }));
    } catch {}
    revokePronAudio(st);
    st.res = { ...r, rec: saved, audioUrl };
    st.phase = 'done';
    const entry = { id: w.id, en: w.en, cn: w.cn, ph: w.ph, score: r.score, level: r.level, heard: '' };
    const idx = st.results.findIndex(x => x.id === w.id);
    if (idx >= 0) st.results[idx] = entry; else st.results.push(entry);
    renderPron();
  }, 40);
}

function cancelPronRecording() {
  const st = pronState;
  if (!st) return;
  abortPronRec(st);
  st.listening = false;
  st.phase = st.res ? 'done' : 'idle';
  renderPron();
}

function nextPron() {
  const st = pronState;
  if (!st) return;
  abortPronRec(st);
  revokePronAudio(st);
  st.index += 1;
  st.phase = 'idle';
  st.res = null;
  st.hintOpen = false;
  renderPron();
}

function skipPron() {
  const st = pronState;
  if (!st) return;
  abortPronRec(st);
  revokePronAudio(st);
  const w = st.list[st.index];
  const entry = { id: w.id, en: w.en, cn: w.cn, ph: w.ph, score: null, heard: '', level: 'skip' };
  const idx = st.results.findIndex(x => x.id === w.id);
  if (idx >= 0) st.results[idx] = entry; else st.results.push(entry);
  nextPron();
}

function drawPronResultWave(res) {
  const cv = document.querySelector('#pronWave');
  if (!cv) return;
  const c2 = cv.getContext('2d');
  const w = cv.width, h = cv.height;
  c2.clearRect(0, 0, w, h);
  const total = (res.metrics && res.metrics.duration) || 1;
  // 发声段底色
  c2.fillStyle = 'rgba(30, 107, 82, .15)';
  for (const s of res.segments || []) {
    const x = (s.start / total) * w;
    const sw = Math.max(2, ((s.end - s.start) / total) * w);
    c2.fillRect(x, 0, sw, h);
  }
  const env = res.envelope || [];
  const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#1E6B52';
  c2.fillStyle = accent;
  const n = env.length || 1;
  const bw = w / n;
  for (let i = 0; i < n; i++) {
    const bh = Math.max(2, env[i] * (h - 14));
    c2.fillRect(i * bw + 1, (h - bh) / 2, Math.max(1, bw - 2), bh);
  }
  c2.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--ink-3').trim() || '#888';
  c2.font = '10px sans-serif';
  c2.fillText('绿底 = 检测到的发声段', 6, h - 4);
}

function renderPron() {
  resetCleanups();
  const st = pronState;
  if (!st) return renderSubject();
  if (st.index >= st.list.length) return renderPronResult();
  const w = st.list[st.index];
  const support = getPronSupport();
  const bestRec = loadPronRecords()[w.id];
  setTop('发音跟读', `${st.label} · 第 ${st.index + 1}/${st.list.length} 题`, () => {
    abortPronRec(st);
    revokePronAudio(st);
    pronState = null;
    st.backTo();
  });
  app.pageRemember = false;
  const listening = st.phase === 'listening';
  const analyzing = st.phase === 'analyzing';
  const res = st.res;
  let feedback = '';
  if (listening) {
    feedback = `<div class="pron-feedback listening">
      <div class="pron-listening"><span class="pron-dot"></span>正在录音…请读出单词 <span id="pronTimer" class="pron-timer">0.0s</span></div>
      <canvas class="pron-live" id="pronLive" width="520" height="96"></canvas>
      <div class="pron-listen-actions">
        <button class="btn primary" id="pronDoneTalk">说完了</button>
        <button class="btn ghost" id="pronCancel">取消</button>
      </div>
      <div class="tiny" style="margin-top:6px;text-align:center">不说话约 1.5 秒会自动结束，最长录 10 秒</div>
    </div>`;
  } else if (analyzing) {
    feedback = `<div class="pron-feedback listening"><div class="pron-listening"><span class="pron-dot"></span>正在分析你的发音…</div></div>`;
  } else if (st.phase === 'done' && res) {
    const m = res.metrics || {};
    const stressVal = (m.expectedStress >= 0 && m.syllables >= 2 && m.syllables === m.expectedSyllables)
      ? (m.stressOk ? `第 ${m.expectedStress + 1} 音节 ✓` : `应第 ${m.expectedStress + 1} 音节`)
      : '—';
    const metrics = [
      { label: '时长', val: `${m.speakingDuration ?? 0}s / ${m.duration ?? 0}s` },
      { label: '音量', val: `${m.volumeDb ?? -90} dB · 噪声 ${m.snrDb != null ? m.snrDb + ' dB' : '—'}` },
      { label: '音节', val: `${m.syllables ?? 0} / 目标 ${m.expectedSyllables ?? '-'}` },
      { label: '音标相似度', val: m.refSimilarity != null ? `${m.refSimilarity}%（参考）` : '未对比' },
      { label: '重音', val: stressVal },
      { label: '音高', val: m.pitchMean ? `${m.pitchMean} Hz · 起伏 ${m.pitchVariation} 半音` : '未测出' },
      { label: '停顿', val: `${m.pauses ?? 0} 次` },
    ];
    feedback = `
      <div class="pron-feedback ${res.level === 'great' ? 'ok' : res.level === 'good' ? 'mid' : 'bad'}">
        <div class="pron-score-row">
          <span class="pron-score">${res.score}</span><span class="pron-score-unit">分</span>
          <span class="pron-level">${esc(scoreLevelLabel(res.level === 'great' || res.level === 'good' ? res.level : 'try'))}</span>
        </div>
        <canvas class="pron-wave" id="pronWave" width="520" height="120"></canvas>
        <div class="pron-metric-grid">
          ${metrics.map(x => `<div class="pron-metric"><span>${esc(x.label)}</span><b>${esc(x.val)}</b></div>`).join('')}
        </div>
        <ul class="pron-tips">${(res.tips || []).map(t => `<li>${esc(t)}</li>`).join('')}</ul>
        <div class="pron-fb-actions">
          <button class="btn ghost" id="pronRetry">再录一次</button>
          ${res.audioUrl ? '<button class="btn ghost" id="pronPlayMine">听我的录音</button>' : ''}
          <button class="btn primary" id="pronNext">${st.index + 1 >= st.list.length ? '看结果' : '下一个词'}</button>
        </div>
      </div>`;
  } else if (st.phase === 'error') {
    const code = String(st.errCode || '');
    const msg = code === 'permission' ? '没有麦克风权限：请在系统设置里允许录音后再试'
      : code === 'nomic' ? '没有检测到麦克风设备'
      : code === 'unsupported' ? '当前设备不支持录音分析，可以用「听示范 + 跟读自查」'
      : code === 'empty' ? '没录到声音，靠近麦克风再读一次'
      : '录音启动失败，可能被其他应用占用了麦克风，再试一次';
    feedback = `
      <div class="pron-feedback bad">
        <div class="pron-err">${esc(msg)}</div>
        <div class="pron-fb-actions">
          ${support ? '<button class="btn ghost" id="pronRetry">再试一次</button>' : ''}
          <button class="btn primary" id="pronNext">跳过这个词</button>
        </div>
      </div>`;
  }
  let hint = '';
  if (st.hintOpen) {
    const sy = syllableHint(w.ph);
    const tips = pronTips(w.en);
    hint = `
      <div class="pron-hint">
        <div class="pron-hint-title">发音提示</div>
        ${w.ph ? `<div class="pron-hint-line"><b>音标</b> ${esc(w.ph)}</div>` : ''}
        ${sy.parts.length > 1 ? `<div class="pron-hint-line"><b>音节</b> ${esc(sy.parts.join(' · '))}</div>` : ''}
        ${sy.stress ? `<div class="pron-hint-line"><b>重音</b> ${esc(sy.stress)}</div>` : ''}
        ${tips.length ? `<ul class="pron-tips">${tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
        ${w.ex ? `<div class="pron-hint-ex"><span>${esc(w.ex)}</span><span class="ex-cn">${esc(w.exCn || '')}</span></div>` : ''}
      </div>`;
  }
  const supportNote = support ? '' : '<div class="pron-support-note">当前设备不支持录音分析：先点「标准发音」听示范，自己跟读几遍，再点「下一个词」继续。</div>';
  const micLabel = listening ? '正在录音…' : analyzing ? '正在分析…' : (st.phase === 'done' ? '再录一次' : '开始跟读（录音分析）');
  const view = el(`
    <section class="view pron-view">
      <div class="bar qd-bar"><i style="width:${Math.round((st.index / st.list.length) * 100)}%"></i></div>
      <div class="pron-card">
        <div class="pron-word">${esc(w.en)}</div>
        <div class="pron-ph">${esc(w.ph || '')}</div>
        <div class="pron-cn">${esc(w.cn)}</div>
        ${bestRec ? `<div class="pron-best">最佳 ${bestRec.best} 分 · 已练 ${bestRec.tries} 次</div>` : ''}
      </div>
      <div class="pron-btns">
        <button class="btn ghost" id="pronPlay">${ICON.sound}<span>标准发音</span></button>
        <button class="btn ghost" id="pronPlaySlow">慢速示范</button>
        ${st.phase === 'idle' ? `<button class="btn primary" id="pronMic">${micLabel}</button>` : ''}
      </div>
      ${feedback}
      ${hint}
      <div class="pron-tools">
        <button class="text-btn" id="pronHint">${st.hintOpen ? '收起提示' : '发音提示'}</button>
        ${st.phase === 'done' ? '' : '<button class="text-btn" id="pronSkip">跳过</button>'}
      </div>
      ${supportNote}
    </section>
  `);
  view.querySelector('#pronPlay').addEventListener('click', () => speak(w.en));
  view.querySelector('#pronPlaySlow').addEventListener('click', () => speakSlow(w.en));
  view.querySelector('#pronMic')?.addEventListener('click', () => {
    if (!support) { skipPron(); return; }
    startPronRecording();
  });
  view.querySelector('#pronDoneTalk')?.addEventListener('click', stopPronRecording);
  view.querySelector('#pronCancel')?.addEventListener('click', cancelPronRecording);
  view.querySelector('#pronRetry')?.addEventListener('click', () => { if (support) startPronRecording(); });
  view.querySelector('#pronNext')?.addEventListener('click', nextPron);
  view.querySelector('#pronPlayMine')?.addEventListener('click', () => {
    const src = st.res && st.res.audioUrl;
    if (!src) return;
    try { if (audioEl) { audioEl.pause(); audioEl = null; } if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch {}
    const a = new Audio(src);
    a.play().catch(() => toast('播放录音失败'));
  });
  view.querySelector('#pronSkip')?.addEventListener('click', skipPron);
  view.querySelector('#pronHint').addEventListener('click', () => { st.hintOpen = !st.hintOpen; renderPron(); });
  show(view);
  if (st.phase === 'done' && st.res) requestAnimationFrame(() => drawPronResultWave(st.res));
}

function renderPronResult() {
  resetCleanups();
  const st = pronState;
  const scored = st.results.filter(r => typeof r.score === 'number');
  const avg = scored.length ? Math.round(scored.reduce((a, r) => a + r.score, 0) / scored.length) : null;
  setTop('发音跟读结果', avg === null ? '本组完成' : `平均 ${avg} 分`, () => { pronState = null; st.backTo(); });
  app.pageRemember = false;
  const view = el(`
    <section class="view">
      <div class="score-hero">
        <div class="pct">${avg === null ? '—' : avg}${avg === null ? '' : '<span>分</span>'}</div>
        <div class="sub">评分 ${scored.length} 词 · 跳过 ${st.results.length - scored.length} 词</div>
        <div class="bar"><i style="width:${avg === null ? 0 : avg}%"></i></div>
      </div>
      <div class="section-label"><h2>本组单词</h2><span class="tiny">${st.results.length} 词</span></div>
      <div class="card">
        ${st.results.map(r => `
          <div class="result-item">
            <div class="grow">
              <div><span class="en">${esc(r.en)}</span><span class="ph">${esc(r.ph || '')}</span></div>
              <div class="cn">${esc(r.cn)}</div>
            </div>
            ${r.score === null ? '<span class="pron-badge skip">跳过</span>' : `<span class="pron-badge ${r.level}">${r.score}</span>`}
            <button class="speak pron-say" data-en="${esc(r.en)}" aria-label="播放发音">${ICON.sound}</button>
          </div>`).join('')}
      </div>
      <div style="display:flex;flex-direction:column;gap:12px;margin-top:22px">
        <button class="btn primary" id="pronAgain">再练一组</button>
        <button class="btn quiet" id="pronBack">返回</button>
      </div>
    </section>
  `);
  view.querySelectorAll('.pron-say').forEach(b => b.addEventListener('click', () => speak(b.dataset.en)));
  view.querySelector('#pronAgain').addEventListener('click', () => startPronTrain(st.pool, st.label, st.backTo));
  view.querySelector('#pronBack').addEventListener('click', () => { const b = st.backTo; revokePronAudio(st); pronState = null; b(); });
  show(view);
}

// ---------- 数学知识点速查 ----------
function renderMathTerms() {
  resetCleanups();
  setTop('知识点速查', '公式、定义与性质', () => renderMathSubject());
  const view = el(`
    <section class="view math-terms-view">
      <div class="tiny" style="margin:12px 0 4px;line-height:1.7">按章节整理的概念、公式与性质，考前速查用。</div>
      ${mathUnits.map(u => `
        <div class="section-label"><h2>第 ${u.unit} 章 ${esc(u.title)}</h2><span class="tiny">${u.items.length} 条</span></div>
        <div class="card">
          ${u.items.map(it => `
            <div class="term-row">
              <div class="term-name">${esc(it.term)}</div>
              <div class="term-body">${esc(it.body)}</div>
            </div>`).join('')}
        </div>`).join('')}
    </section>
  `);
  show(view);
}

// ---------- 数学压轴例题 ----------
let mathExampleChapter = '';

function renderMathExamples() {
  resetCleanups();
  setTop('压轴例题', `${mathExamples.length} 道 · 真题高难`, () => renderMathSubject());
  const chapters = [...new Set(mathExamples.map(e => e.chapter))];
  if (mathExampleChapter && !chapters.includes(mathExampleChapter)) mathExampleChapter = '';
  const list = mathExampleChapter ? mathExamples.filter(e => e.chapter === mathExampleChapter) : mathExamples;
  const levelClass = lv => (lv === '极高' ? 'lv-max' : lv === '高' ? 'lv-high' : 'lv-mid');
  const view = el(`
    <section class="view examples-view">
      <div class="pick-row" style="margin-top:8px">
        <button class="pick-btn" id="exChapterPick">
          <span class="pick-label">章节</span><span class="pick-value">${esc(mathExampleChapter || '全部')}</span><span class="pick-chev">${ICON.chev}</span>
        </button>
      </div>
      <div class="tiny" style="margin:12px 2px 4px;line-height:1.6">真题高难与几何大题，按“题干 → 答案要点”整理，适合考前拆解思路。</div>
      ${list.map(e => `
        <article class="card example-card">
          <div class="example-head">
            <span class="example-id">${esc(e.id)}</span>
            <span class="example-tag">${esc(e.chapter)}</span>
            <span class="example-level ${levelClass(e.level)}">${esc(e.level)}</span>
            ${e.source ? `<span class="example-source">${esc(e.source)}</span>` : ''}
          </div>
          ${e.figureDesc ? `<div class="example-figdesc">图形：${esc(e.figureDesc)}</div>` : ''}
          ${e.fig ? `<div class="example-fig">${e.fig}</div>` : ''}
          <div class="example-stem">${esc(e.stem)}</div>
          ${e.note ? `<div class="example-note">备注：${esc(e.note)}</div>` : ''}
          <details class="example-answer">
            <summary>答案要点</summary>
            <div class="example-answer-body">${esc(e.answer)}</div>
          </details>
        </article>`).join('')}
    </section>
  `);
  view.querySelector('#exChapterPick').addEventListener('click', () => {
    openPickSheet('选择章节', [
      { label: '全部章节', desc: `${mathExamples.length} 道`, on: !mathExampleChapter, onToggle: () => { mathExampleChapter = ''; } },
      ...chapters.map(c => ({ label: c, desc: `${mathExamples.filter(e => e.chapter === c).length} 道`, on: mathExampleChapter === c, onToggle: () => { mathExampleChapter = c; } })),
    ], { onClose: () => renderMathExamples() });
  });
  show(view);
}

// ---------- 化学 ----------
let chemUnitFilter = 1;
let chemStatus = 'all';
let chemQuizState = null;
const CHEM_LEVEL_NAME = { 1: '基础', 2: '中档', 3: '拔高' };


function recordChemOutcome(q, isRight) {
  const p = app.progress[q.id] || { stage: 0, streak: 0, ok: 0, bad: 0, dirs: {}, last: 0 };
  p.stage = Math.max(p.stage || 0, STAGE.LEARNING);
  p.last = Date.now();
  if (isRight) p.ok = (p.ok || 0) + 1; else p.bad = (p.bad || 0) + 1;
  app.progress[q.id] = p;
  saveProgressRecord(q.id, p);
  if (isRight) { app.wrong.delete(q.id); undoWrong(q.id); }
  else { app.wrong.add(q.id); addWrong(q.id); }
}

let chemTab = 'points';
let chemPointQuery = '';
let chemPointAllOpen = false;

function chemFmt(raw) {
  return String(raw == null ? '' : raw)
    .replace(/([\u4e00-\u9fff）)])\s*,\s*(?=[\u4e00-\u9fff（(])/g, '$1，')
    .replace(/([\u4e00-\u9fff）)])\s*;\s*/g, '$1；')
    .replace(/([\u4e00-\u9fff）)])\s*:\s*/g, '$1：')
    .replace(/\(\s*(?=[\u4e00-\u9fff])/g, '（')
    .replace(/([\u4e00-\u9fff])\s*\)/g, '$1）');
}

function chemSplitPoint(text) {
  const s = chemFmt(text);
  const m = s.match(/^([^：；]{1,16})：(.+)$/);
  if (m) return { title: m[1], body: m[2] };
  const short = s.length > 22 ? s.slice(0, 22) + '…' : s;
  return { title: short, body: s };
}

function chemSearchPoints(query) {
  const q = String(query || '').trim().toLowerCase();
  const out = [];
  for (const u of chemUnits) {
    u.points.forEach((t, i) => {
      if (!q || String(t).toLowerCase().includes(q)) out.push({ unit: u.unit, unitTitle: u.title, idx: i, text: t });
    });
  }
  return out;
}

function chemEqHtml(raw) {
  const s = chemFmt(raw).trim();
  let left, right, cond = null, sep = '=';
  let am = s.match(/^(.*?)—([^—→]{0,14})→(.*)$/);
  if (am) { left = am[1]; cond = am[2].trim(); right = am[3]; sep = '→'; }
  else if (/→|->/.test(s)) {
    const m = s.match(/^(.*?)(?:→|->)(.*)$/);
    left = m[1]; right = m[2]; sep = '→';
  } else {
    const m = s.match(/^(.*?)(?:=|＝)(.*)$/);
    if (!m) return esc(s);
    left = m[1]; right = m[2];
  }
  const fmtSide = side => String(side).split(/\s*\+\s*/).map(t => {
    t = t.trim();
    const m = t.match(/^(\d+)?([A-Za-z][A-Za-z0-9()]*)([↑↓]?)$/);
    if (!m) return esc(t);
    return `${m[1] ? `<span class="cr-coeff">${m[1]}</span>` : ''}${esc(m[2]).replace(/(\d+)/g, '<sub>$1</sub>')}${m[3] ? esc(m[3]) : ''}`;
  }).join(' + ');
  const op = sep === '→'
    ? `<span class="chem-eq-op">${cond ? `<span class="chem-eq-cond">${esc(cond)}</span>` : ''}<span>→</span></span>`
    : '<span class="chem-eq-op">=</span>';
  return `${fmtSide(left)} ${op} ${fmtSide(right)}`;
}

function chemEqValid(eq) {
  const m = String(eq).match(/^(.*?)(?:—([^—→]{0,14})→|→|->|=|＝)(.*)$/);
  if (!m) return false;
  for (const side of [m[1], m[3]]) {
    const terms = side.split('+').map(x => x.trim()).filter(Boolean);
    if (!terms.length) return false;
    for (let t of terms) {
      t = t.replace(/^\d+/, '').replace(/[↑↓]$/, '');
      if (!t || !/^[A-Za-z0-9()]+$/.test(t)) return false;
      try { chemFormulaInfo(t); } catch { return false; }
    }
  }
  return true;
}

function chemExtractEquations(unit) {
  const texts = [...unit.points, ...unit.questions.flatMap(q => [q.stem, String(q.answer || ''), String(q.explain || ''), ...(q.options || [])])];
  const seen = new Set();
  const out = [];
  for (const t of texts) {
    const parts = String(t).split(/[；;。，,：:\n]/);
    for (const part of parts) {
      if (!/[=→＝]|->/.test(part)) continue;
      let cand = part.trim().replace(/^.*?(?=[0-9]?[A-Z])/, '');
      cand = cand.replace(/[（(][^()A-Za-z]*[)）]/g, '').replace(/[（(]\s*$/, '').replace(/^[）)]+/, '').trim();
      if (cand.length < 5 || cand.length > 90) continue;
      if (!chemEqValid(cand)) continue;
      const clean = cand.replace(/\s*\+\s*/g, ' + ').replace(/\s*(=|→|＝)\s*/g, ' $1 ').replace(/\s+/g, ' ').trim();
      if (seen.has(clean)) continue;
      seen.add(clean);
      out.push(clean);
    }
  }
  return out;
}

function renderChemSubject() {
  resetCleanups();
  refreshStats();
  setTop('化学', '九年级上册 · 人教版（2024）', backToTab);
  const unit = chemUnits.find(u => u.unit === chemUnitFilter) || chemUnits[0];
  chemUnitFilter = unit.unit;
  const allQs = chemUnits.flatMap(u => u.questions.map(q => ({ ...q, unit: u.unit, unitTitle: u.title })));
  const unitQs = unit.questions.map(q => ({ ...q, unit: unit.unit, unitTitle: unit.title }));
  const rightAll = allQs.filter(q => (app.progress[q.id]?.ok || 0) > 0).length;
  const unitRight = unitQs.filter(q => (app.progress[q.id]?.ok || 0) > 0).length;
  const wrongQs = allQs.filter(q => app.wrong && app.wrong.has(q.id));
  const unitWrong = wrongQs.filter(q => q.unit === unit.unit);
  const unitEqs = chemExtractEquations(unit);
  const chemMatch = (q, st) => {
    if (st === 'new') return !(app.progress[q.id]?.stage >= STAGE.LEARNING);
    if (st === 'done') return !!(app.progress[q.id]?.stage >= STAGE.LEARNING);
    if (st === 'wrong') return app.wrong.has(q.id) || (app.progress[q.id]?.bad || 0) > 0;
    if (st === 'right') return (app.progress[q.id]?.ok || 0) > 0;
    return true;
  };
  const unitStatusCount = k => unitQs.filter(q => chemMatch(q, k)).length;
  const unitFreshCount = unitStatusCount('new');
  const view = el(`
    <section class="view chem-view">
      <div class="chem-head card">
        <div class="chem-head-row">
          <div class="chem-head-ico">${ICON.flask}</div>
          <div class="grow">
            <div class="chem-unit-title">第 ${unit.unit} 单元 · ${esc(unit.title)}</div>
            <div class="chem-unit-sub">${unit.points.length} 条知识点 · ${unit.questions.length} 道题 · 本单元已做对 ${unitRight}</div>
          </div>
        </div>
        <div class="chem-unit-chips" role="tablist" aria-label="切换单元">
          ${chemUnits.map(u => `<button class="chem-unit-chip ${u.unit === unit.unit ? 'on' : ''}" data-unit="${u.unit}" role="tab" aria-selected="${u.unit === unit.unit}">${u.unit}</button>`).join('')}
        </div>
        <div class="chem-overall">
          <span class="tiny">总进度</span>
          <div class="bar"><i style="width:${allQs.length ? (rightAll / allQs.length) * 100 : 0}%"></i></div>
          <b>${rightAll}/${allQs.length}</b>
        </div>
      </div>
      <div class="chem-actions">
        <button class="btn primary chem-main-btn" id="chemStartUnit">${ICON.pen}<span>${unitFreshCount ? `开始练第 ${unit.unit} 单元（先练没做过的 ${unitFreshCount} 题）` : `复习第 ${unit.unit} 单元（${unit.questions.length} 题）`}</span></button>
        <button class="chem-pick-btn" id="chemPickList">
          <span>按题号 / 状态挑题</span>
          <small>${unit.questions.length} 道题 · ${unitFreshCount} 道没做过</small>
          <span class="chev">${ICON.chev}</span>
        </button>
        <div class="chem-action-grid">
          <button class="chem-action-card" id="chemRandomAll">
            <span class="chem-ai-ico">${ICON.shuffle}</span>
            <b>综合练习</b><small>全册随机 10 题</small>
          </button>
          <button class="chem-action-card" id="chemWrongCard">
            <span class="chem-ai-ico">${ICON.pen}</span>
            <b>错题重练</b><small>${unitWrong.length ? `本单元 ${unitWrong.length} 题` : wrongQs.length ? `全部 ${wrongQs.length} 题` : '暂无错题'}</small>
          </button>
          <button class="chem-action-card" id="chemPointsShortcut">
            <span class="chem-ai-ico">${ICON.grammar}</span>
            <b>知识点速查</b><small>${unit.points.length} 条 · 可搜索</small>
          </button>
          <button class="chem-action-card" id="chemReactor">
            <span class="chem-ai-ico">${ICON.flask}</span>
            <b>化学反应器</b><small>配平 / 查反应</small>
          </button>
        </div>
      </div>
      <div class="seg chem-tabs" id="chemTabs">
        <button data-tab="points" class="${chemTab === 'points' ? 'on' : ''}">知识点 ${unit.points.length}</button>
        <button data-tab="equations" class="${chemTab === 'equations' ? 'on' : ''}">方程式 ${unitEqs.length}</button>
      </div>
      <div id="chemPointsPane" ${chemTab === 'points' ? '' : 'hidden'}>
        <div class="chem-search-wrap">
          <input class="search-input" id="chemPointSearch" placeholder="搜索知识点，如 氧气 / CO2 / 质量守恒" value="${esc(chemPointQuery)}" autocomplete="off" autocapitalize="off" spellcheck="false">
        </div>
        <div class="chem-points-bar">
          <span class="tiny" id="chemPointCount"></span>
          <button class="text-btn" id="chemPointsToggle">展开全部</button>
        </div>
        <div class="card chem-points" id="chemPointsList"></div>
      </div>
      <div id="chemEqPane" ${chemTab === 'equations' ? '' : 'hidden'}>
        <div class="tiny chem-eq-tip">点任意方程式可打开化学反应器，查看配平、反应类型、质量比和关联知识点。</div>
        ${unitEqs.length ? `
        <div class="section-label"><h2>第 ${unit.unit} 单元方程式</h2><span class="tiny">${unitEqs.length} 个</span></div>
        <div class="card chem-eq-list" id="chemEqList">
          ${unitEqs.map(eq => `<button class="chem-eq-card" data-eq="${esc(eq)}"><span class="chem-eq-line">${chemEqHtml(eq)}</span><span class="chev">${ICON.chev}</span></button>`).join('')}
        </div>` : `
        <div class="card"><div class="empty" style="padding:26px 14px">本单元没有提取到方程式，可以在下面的常见反应速查里找，或用化学反应器输入。</div></div>`}
        <details class="chem-lib-group">
          <summary><span>常见反应速查</span><span class="tiny">${REACTION_LIBRARY.length} 条</span><span class="chem-chev">${ICON.chev}</span></summary>
          <div class="card chem-eq-list" id="chemLibList">
            ${REACTION_LIBRARY.map(eq => `<button class="chem-eq-card" data-eq="${esc(eq)}"><span class="chem-eq-line">${chemEqHtml(eq)}</span><span class="chev">${ICON.chev}</span></button>`).join('')}
          </div>
        </details>
      </div>
    </section>
  `);
  view.querySelectorAll('.chem-unit-chip').forEach(b => {
    b.addEventListener('click', () => {
      const u = Number(b.dataset.unit);
      if (u === chemUnitFilter) return;
      chemUnitFilter = u;
      chemPointQuery = '';
      chemPointAllOpen = false;
      renderChemSubject();
    });
  });
  view.querySelector('#chemStartUnit').addEventListener('click', () => {
    startChemQuiz(preferNewQuestions(unitQs), `第 ${unit.unit} 单元`, () => renderChemSubject());
  });
  view.querySelector('#chemPickList').addEventListener('click', () => renderChemQuestionList());
  view.querySelector('#chemRandomAll').addEventListener('click', () => {
    const freshAll = allQs.filter(q => !(app.progress[q.id]?.stage >= STAGE.LEARNING));
    const pool = freshAll.length ? freshAll : allQs;
    startChemQuiz(shuffle(pool).slice(0, Math.min(10, pool.length)), '综合练习', () => renderChemSubject());
  });
  view.querySelector('#chemWrongCard').addEventListener('click', () => {
    if (unitWrong.length) startChemQuiz(unitWrong, `第 ${unit.unit} 单元错题`, () => renderChemSubject());
    else if (wrongQs.length) startChemQuiz(wrongQs, '化学错题', () => renderChemSubject());
    else toast('还没有化学错题，先做几道题吧');
  });
  view.querySelector('#chemPointsShortcut').addEventListener('click', () => {
    view.querySelector('#chemTabs [data-tab="points"]').click();
  });
  view.querySelector('#chemReactor').addEventListener('click', () => tools.renderChemReactor({ backTo: () => renderChemSubject() }));
  view.querySelectorAll('.chem-eq-card').forEach(b => {
    b.addEventListener('click', () => tools.renderChemReactor({ preset: b.dataset.eq, backTo: () => renderChemSubject() }));
  });

  const pointsList = view.querySelector('#chemPointsList');
  const pointCount = view.querySelector('#chemPointCount');
  const pointsToggle = view.querySelector('#chemPointsToggle');
  const searchInput = view.querySelector('#chemPointSearch');
  const drawPoints = () => {
    const q = chemPointQuery.trim();
    const items = q
      ? chemSearchPoints(q)
      : unit.points.map((t, i) => ({ unit: unit.unit, unitTitle: unit.title, idx: i, text: t }));
    pointCount.textContent = q ? `全部单元匹配到 ${items.length} 条` : `第 ${unit.unit} 单元共 ${items.length} 条`;
    if (!items.length) {
      pointsList.innerHTML = '<div class="empty">没有找到相关知识点，换个关键词试试</div>';
      pointsToggle.hidden = true;
      return;
    }
    pointsToggle.hidden = false;
    pointsToggle.textContent = chemPointAllOpen ? '全部收起' : '展开全部';
    pointsList.innerHTML = items.map(it => {
      const p = chemSplitPoint(it.text);
      return `<details class="chem-point" ${chemPointAllOpen ? 'open' : ''}>
        <summary>
          <span class="chem-point-no">${it.idx + 1}</span>
          <span class="chem-point-title grow">${q ? `<span class="chem-point-unit">第${it.unit}单元</span>` : ''}${esc(p.title)}</span>
          <span class="chem-chev">${ICON.chev}</span>
        </summary>
        <div class="chem-point-body">${esc(p.body)}</div>
      </details>`;
    }).join('');
  };
  drawPoints();
  view.querySelectorAll('#chemTabs button').forEach(b => {
    b.addEventListener('click', () => {
      chemTab = b.dataset.tab;
      view.querySelectorAll('#chemTabs button').forEach(x => x.classList.toggle('on', x === b));
      view.querySelector('#chemPointsPane').hidden = chemTab !== 'points';
      view.querySelector('#chemEqPane').hidden = chemTab !== 'equations';
      if (chemTab === 'points') drawPoints();
    });
  });
  let chemSearchTimer = 0;
  searchInput.addEventListener('input', () => {
    clearTimeout(chemSearchTimer);
    chemSearchTimer = setTimeout(() => {
      chemPointQuery = searchInput.value;
      chemPointAllOpen = false;
      drawPoints();
    }, 120);
  });
  pointsToggle.addEventListener('click', () => {
    chemPointAllOpen = !chemPointAllOpen;
    pointsList.querySelectorAll('details').forEach(d => { d.open = chemPointAllOpen; });
    pointsToggle.textContent = chemPointAllOpen ? '全部收起' : '展开全部';
  });
  show(view);
}

function chemListStem(q) {
  let stem = String(q && q.stem || '');
  const m = stem.match(/^(.*?[：:？?])\s*A(?=[\u4e00-\u9fa5A-Za-z0-9（(])/);
  if (m && /B/.test(stem.slice(m[0].length))) stem = m[1].replace(/[：:]$/, '');
  return stem;
}

function renderChemQuestionList() {
  resetCleanups();
  refreshStats();
  const unit = chemUnits.find(u => u.unit === chemUnitFilter) || chemUnits[0];
  chemUnitFilter = unit.unit;
  const unitQs = unit.questions.map(q => ({ ...q, unit: unit.unit, unitTitle: unit.title }));
  const match = (q, st) => {
    if (st === 'new') return !(app.progress[q.id]?.stage >= STAGE.LEARNING);
    if (st === 'done') return !!(app.progress[q.id]?.stage >= STAGE.LEARNING);
    if (st === 'wrong') return app.wrong.has(q.id) || (app.progress[q.id]?.bad || 0) > 0;
    if (st === 'right') return (app.progress[q.id]?.ok || 0) > 0;
    return true;
  };
  const statusList = [
    { k: 'all', name: '全部' }, { k: 'new', name: '没做过' }, { k: 'done', name: '做过' },
    { k: 'wrong', name: '错题' }, { k: 'right', name: '做对过' },
  ];
  const shown = unitQs.filter(q => match(q, chemStatus));
  const startName = (statusList.find(x => x.k === chemStatus) || statusList[0]).name;
  setTop(`第 ${unit.unit} 单元 · 题目`, `${unit.title} · 共 ${unitQs.length} 题`, () => renderChemSubject());
  app.pageRemember = false;
  const view = el(`
    <section class="view chem-view">
      <div class="card status-filter-card" style="margin-top:0">
        <div class="status-filter-head"><span class="eyebrow">按状态筛选</span><span class="tiny">当前 ${shown.length}/${unitQs.length} 题</span></div>
        <div class="status-chips" id="chemListChips">
          ${statusList.map(st => `<button class="status-chip ${chemStatus === st.k ? 'on' : ''}" data-status="${st.k}">${st.name}<em>${unitQs.filter(q => match(q, st.k)).length}</em></button>`).join('')}
        </div>
      </div>
      <div class="card chem-q-list">
        ${shown.length ? shown.map(q => {
          const i = unitQs.findIndex(x => x.id === q.id);
          const ok = (app.progress[q.id]?.ok || 0) > 0;
          const wrong = app.wrong && app.wrong.has(q.id);
          const fresh = !(app.progress[q.id]?.stage >= STAGE.LEARNING);
          return `
          <button class="row chem-q-row" data-qid="${esc(q.id)}">
            <div class="unit-badge">${i + 1}</div>
            <div class="grow">
              <div class="name">${esc(chemFmt(chemListStem(q)))}</div>
              <div class="meta">${esc(q.kind)} · ${esc(q.levelName || CHEM_LEVEL_NAME[q.level] || '')}${wrong ? ' · 错题' : ''}${ok ? ' · 已做对' : ''}${fresh ? ' · 未做' : ''}</div>
            </div>
            <div class="chev">${ICON.chev}</div>
          </button>`;
        }).join('') : '<div class="row"><div class="grow"><div class="meta">当前筛选下没有题目</div></div></div>'}
      </div>
      <div class="list-start-wrap">
        <button class="btn primary" id="chemListStart" ${shown.length ? '' : 'disabled'}>${shown.length ? (chemStatus === 'all' ? `开始练第 ${unit.unit} 单元（${shown.length} 题）` : `开始练 · ${startName}（${shown.length} 题）`) : '没有可练的题'}</button>
      </div>
    </section>
  `);
  view.querySelectorAll('#chemListChips .status-chip').forEach(b => {
    b.addEventListener('click', () => { chemStatus = b.dataset.status; renderChemQuestionList(); });
  });
  view.querySelectorAll('.chem-q-row').forEach(b => {
    b.addEventListener('click', () => {
      const q = unitQs.find(x => x.id === b.dataset.qid);
      if (q) startChemQuiz([q], `第 ${unit.unit} 单元 · 第 ${unitQs.findIndex(x => x.id === q.id) + 1} 题`, () => renderChemQuestionList());
    });
  });
  view.querySelector('#chemListStart').addEventListener('click', () => {
    if (!shown.length) return;
    const ordered = chemStatus === 'all' ? preferNewQuestions(shown) : shown;
    startChemQuiz(ordered, chemStatus === 'all' ? `第 ${unit.unit} 单元` : `第 ${unit.unit} 单元 · ${startName}`, () => renderChemQuestionList());
  });
  show(view);
}

function startChemQuiz(questions, label, backTo) {
  if (!Array.isArray(questions) || !questions.length) { toast('这里还没有题目'); return; }
  chemQuizState = { list: questions.slice(), index: 0, label, backTo: backTo || renderChemSubject, chosen: null, revealed: false, results: [], cardText: '', checkRes: null };
  renderChemQuestion();
}

function renderChemQuestion() {
  resetCleanups();
  const st = chemQuizState;
  if (!st) return renderChemSubject();
  if (st.index >= st.list.length) return renderChemResult();
  const q = st.list[st.index];
  setTop(`化学 · ${st.label}`, `第 ${st.index + 1}/${st.list.length} 题`, () => { chemQuizState = null; st.backTo(); });
  app.pageRemember = false;
  const isChoice = q.type === 'choice';
  const answered = isChoice ? st.chosen !== null : st.revealed;
  const right = isChoice ? st.chosen === q.answer : st.lastRight === true;
  const view = el(`
    <section class="view chem-quiz-view">
      <div class="bar qd-bar"><i style="width:${Math.round(((st.index + 1) / st.list.length) * 100)}%"></i></div>
      <div class="quiz-tags">
        <span class="q-tag">${esc(q.kind || '化学')}</span>
        <span class="q-tag">${esc(q.levelName || CHEM_LEVEL_NAME[q.level] || '')}</span>
        ${q.unitTitle ? `<span class="q-tag">第 ${q.unit} 单元</span>` : ''}
      </div>
      <div class="quiz-stem">${esc(chemFmt(q.stem))}</div>
      ${isChoice ? `
        <div class="quiz-options" id="chemOpts">
          ${q.options.map((o, i) => {
            const L = 'ABCD'[i];
            let cls = '';
            if (answered && L === q.answer) cls = 'right';
            else if (answered && st.chosen === L) cls = 'wrong';
            return `<button class="quiz-opt ${cls}" data-opt="${L}" ${answered ? 'disabled' : ''}>
              <span class="opt-letter">${L}</span><span class="opt-text">${esc(o)}</span>
            </button>`;
          }).join('')}
        </div>
        ${answered ? `
          <div class="quiz-feedback ${right ? 'ok' : 'bad'}">
            <div class="qf-mark">${right ? '✓ 答对了' : '✗ 答错了'} <span class="qf-answer">正确答案 ${esc(choiceCorrectText(q))}</span>${!right && st.chosen ? ` · 你选 ${esc(st.chosen)}` : ''}</div>
            <div class="qf-explain">${esc(chemFmt(q.explain || ''))}</div>
          </div>
          <div class="quiz-next-wrap"><button class="btn primary" id="chemNext">${st.index + 1 >= st.list.length ? '看结果' : '下一题'}</button></div>
        ` : '<div class="quiz-hint tiny">点击选项作答，也可按 A-D / 1-4 快捷键</div><div class="quiz-skip-row"><button class="text-btn" id="chemJump">跳过</button></div>'}
      ` : `
        ${st.revealed ? `
          ${st.cardText && st.cardText.trim() ? `<div class="chem-my-answer"><span class="tiny">我的答案</span><div>${esc(st.cardText.trim())}</div></div>` : ''}
          ${st.checkRes ? `
            <div class="quiz-feedback ${st.checkRes.ok ? 'ok' : 'bad'} chem-check-box">
              <div class="qf-mark">${esc(chemCheckSummary(st.checkRes))}</div>
              ${st.checkRes.hit && st.checkRes.hit.length ? `<div class="chem-check-hit"><span class="tiny">已答到</span>${st.checkRes.hit.map(x => `<span class="chem-check-chip">${esc(x)}</span>`).join('')}</div>` : ''}
              ${st.checkRes.missing && st.checkRes.missing.length ? `<div class="chem-check-miss"><span class="tiny">还缺</span>${st.checkRes.missing.map(x => `<div class="chem-check-miss-line">${esc(x)}</div>`).join('')}</div>` : ''}
            </div>
          ` : ''}
          <div class="quiz-feedback ok chem-answer">
            <div class="qf-mark">答案要点</div>
            <div class="qf-explain">${esc(chemFmt(q.answer))}</div>
          </div>
          ${st.checkRes && !st.checkRes.manual ? `
            <div class="chem-self-row">
              ${!st.checkRes.ok ? `<button class="btn ghost" id="chemRetry">再改一改</button><button class="btn ghost" id="chemGotIt">我答对了</button>` : ''}
              <button class="btn primary" id="chemAutoNext">${st.checkRes.ok ? '答对了，下一题' : '下一题'}</button>
            </div>
          ` : `
            <div class="chem-self-row">
              <button class="btn ghost" id="chemNotSure">没把握</button>
              <button class="btn primary" id="chemGotIt">我答对了</button>
            </div>
          `}
        ` : `
          ${app.settings.cardInput !== false ? `<textarea class="search-input chem-card-input" id="chemCardInput" rows="3" placeholder="写下你的答案（检查后自动匹配要点；Ctrl+Enter 快速检查）">${esc(st.cardText || '')}</textarea>` : ''}
          <div class="chem-card-acts">
            <button class="btn primary" id="chemCheck">检查答案</button>
            <button class="btn ghost" id="chemReveal">直接看要点</button>
          </div>
          <div class="quiz-skip-row"><button class="text-btn" id="chemJump">跳过</button></div>
        `}
      `}
    </section>
  `);
  const pushResult = (correct, chosen) => {
    st.results.push({ id: q.id, stem: q.stem, kind: q.kind, correct, chosen: chosen || '', answer: q.answer, explain: q.explain || q.answer || '' });
  };
  if (isChoice) {
    view.querySelectorAll('.quiz-opt').forEach(b => {
      b.addEventListener('click', () => {
        if (st.chosen !== null) return;
        st.chosen = b.dataset.opt;
        const correct = st.chosen === q.answer;
        recordChemOutcome(q, correct);
        pushResult(correct, st.chosen);
        renderChemQuestion();
      });
    });
  } else {
    view.querySelector('#chemCardInput')?.addEventListener('input', e => { st.cardText = e.target.value; });
    view.querySelector('#chemCardInput')?.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); view.querySelector('#chemCheck')?.click(); }
    });
    const advance = (correct) => {
      recordChemOutcome(q, correct);
      pushResult(correct, st.cardText || '');
      st.index += 1; st.revealed = false; st.chosen = null; st.cardText = ''; st.checkRes = null;
      renderChemQuestion();
    };
    view.querySelector('#chemCheck')?.addEventListener('click', () => {
      st.cardText = view.querySelector('#chemCardInput')?.value ?? st.cardText;
      if (!String(st.cardText || '').trim()) { toast('先写下你的答案再检查'); return; }
      const res = judgeChemCard(st.cardText, q);
      if (res.manual) { st.revealed = true; st.checkRes = null; renderChemQuestion(); return; }
      st.checkRes = res;
      st.revealed = true;
      renderChemQuestion();
    });
    view.querySelector('#chemReveal')?.addEventListener('click', () => {
      st.cardText = view.querySelector('#chemCardInput')?.value ?? st.cardText;
      st.checkRes = null; st.revealed = true; renderChemQuestion();
    });
    view.querySelector('#chemAutoNext')?.addEventListener('click', () => advance(!!st.checkRes.ok));
    view.querySelector('#chemGotIt')?.addEventListener('click', () => advance(true));
    view.querySelector('#chemNotSure')?.addEventListener('click', () => advance(false));
    view.querySelector('#chemRetry')?.addEventListener('click', () => { st.revealed = false; st.checkRes = null; renderChemQuestion(); });
  }
  view.querySelector('#chemNext')?.addEventListener('click', () => { st.index += 1; st.chosen = null; st.revealed = false; st.cardText = ''; st.checkRes = null; renderChemQuestion(); });
  view.querySelector('#chemJump')?.addEventListener('click', () => { pushResult(null, ''); st.index += 1; st.chosen = null; st.revealed = false; st.cardText = ''; st.checkRes = null; renderChemQuestion(); });
  bindQuizKeys(view, { nextSel: isChoice ? '#chemNext' : (st.checkRes && !st.checkRes.manual ? '#chemAutoNext' : '') });
  show(view);
  if (isChoice && answered) scrollFeedbackIntoView(view);
  else if (!isChoice) {
    if (answered) scrollFeedbackIntoView(view);
    else setTimeout(() => { try { view.querySelector('#chemCardInput')?.focus({ preventScroll: true }); } catch {} }, 40);
  }
}

function renderChemResult() {
  resetCleanups();
  const st = chemQuizState;
  const done = st.results.filter(r => r.correct !== null);
  const ok = st.results.filter(r => r.correct === true).length;
  const pct = done.length ? Math.round((ok / done.length) * 100) : 0;
  const wrong = st.results.filter(r => r.correct === false);
  setTop('化学练习结果', `答对 ${ok}/${done.length} 题`, () => { chemQuizState = null; st.backTo(); });
  app.pageRemember = false;
  const view = el(`
    <section class="view">
      <div class="score-hero">
        <div class="pct">${done.length ? pct : '—'}${done.length ? '<span>%</span>' : ''}</div>
        <div class="sub">答对 ${ok} · 答错 ${done.length - ok}${st.results.length > done.length ? ` · 跳过 ${st.results.length - done.length}` : ''}</div>
        <div class="bar"><i style="width:${pct}%"></i></div>
      </div>
      <div class="section-label"><h2>${wrong.length ? '错题与答案' : '全部正确'}</h2>${wrong.length ? `<span class="tiny">${wrong.length} 题</span>` : ''}</div>
      <div class="card">
        ${wrong.length ? wrong.map(r => `
          <div class="result-item">
            <div class="grow">
              <div class="wb-stem">${esc(r.stem)}</div>
              <div class="wb-ans">${r.kind === '选择' ? `正确答案 ${esc(r.answer)} · ` : ''}${esc(r.explain)}</div>
            </div>
          </div>`).join('') : '<div class="row"><div class="grow"><div class="name">这组题全对，做得好。</div></div></div>'}
      </div>
      <div class="math-result-actions">
        ${wrong.length ? '<button class="btn primary" id="chemRetryWrong">只重做错题</button>' : ''}
        <button class="btn ghost" id="chemAgain">再做一遍</button>
        <button class="btn quiet" id="chemBack">返回</button>
      </div>
    </section>
  `);
  view.querySelector('#chemRetryWrong')?.addEventListener('click', () => {
    const ids = wrong.map(r => r.id);
    startChemQuiz(st.list.filter(q => ids.includes(q.id)), st.label, st.backTo);
  });
  view.querySelector('#chemAgain').addEventListener('click', () => startChemQuiz(st.list, st.label, st.backTo));
  view.querySelector('#chemBack').addEventListener('click', () => { const b = st.backTo; chemQuizState = null; b(); });
  show(view);
}

// ---------- 科目页 ----------
let enSearchQuery = '';
let wordListFilter = 'all';
let wordListQuery = '';
let wordListUnitKey = '';

function renderSubject() {
  curSubjectId = 'en';
  resetCleanups();
  refreshStats();
  const sj = subject();
  setTop(sj.name, `九年级上册 · ${sj.version}`, backToTab);

  const known = learnedCount(allWords());
  const total = allWords().length;
  // 继续学习：优先错题本，其次还没学过的词
  const unlearned = allWords().filter(w => masteryOf(w) < STAGE.LEARNING);
  const nextUnit = curUnits().find(u => learnedCount(u.words) < u.words.length);
  const allEnNow = allWords();
  const enStatLists = {
    new: allEnNow.filter(w => masteryOf(w) < STAGE.LEARNING),
    learning: allEnNow.filter(w => { const m = masteryOf(w); return m >= STAGE.LEARNING && m < STAGE.MASTERED; }),
    mastered: allEnNow.filter(w => masteryOf(w) === STAGE.MASTERED),
    wrong: allEnNow.filter(w => app.wrong.has(w.id)),
    fav: allEnNow.filter(w => app.favs.has(w.id)),
  };
  const enStatNames = { new: '没学过', learning: '学习中', mastered: '已掌握', wrong: '错题', fav: '收藏' };

  const view = el(`
    <section class="view">
      <div class="progress-head">
        <div class="big">${known}<span>/${total} ${sj.wordLabel}</span></div>
        <div class="right tiny">已学 ${Math.round((known / total) * 100)}%</div>
      </div>
      <div class="bar" style="margin-top:12px"><i style="width:${(known / total) * 100}%"></i></div>

      ${unlearned.length && nextUnit ? `
      <button class="continue-row" id="continue">
        <div class="cr-mark">${ICON.book}</div>
        <div class="grow">
          <div class="cr-t">继续学习 · ${unitName(nextUnit.unit)}</div>
          <div class="cr-s">${esc(nextUnit.title)} · 剩 ${unlearned.length} ${sj.wordLabel}</div>
        </div>
        <div class="chev">${ICON.chev}</div>
      </button>` : ''}

      <div class="mode-grid">
        <button class="mode-card primary-mode" id="learn">
          ${ICON.book.replace('<svg', '<svg class="ico"')}
          <div><div class="mt">${sj.id === 'math' ? '学知识点' : '背单词'}</div><div class="ms">${unlearned.length} 个${sj.wordLabel}还没学完</div></div>
        </button>
        <button class="mode-card" id="dictate">
          ${ICON.pen.replace('<svg', '<svg class="ico"')}
          <div><div class="mt">默写</div><div class="ms">${sj.id === 'math' ? '看知识点写内容' : '看中文写英文'}</div></div>
        </button>
      </div>

      <div class="card status-filter-card">
        <div class="status-filter-head"><span class="eyebrow">按状态练</span><span class="tiny">点一下直接开始一组</span></div>
        <div class="status-chips" id="enStatusChips">
          ${Object.keys(enStatLists).map(k => `<button class="status-chip" data-stat="${k}">${enStatNames[k]}<em>${enStatLists[k].length}</em></button>`).join('')}
        </div>
      </div>

      <div class="section-label"><h2>练习工具</h2></div>
      <div class="card">
        <button class="row" id="grammarEntry">
          <div class="unit-badge">${ICON.grammar}</div>
          <div class="grow"><div class="name">语法复习</div><div class="meta">${grammarTopics.length} 个语法点 · 要点 + 练习</div></div>
          <div class="chev">${ICON.chev}</div>
        </button>
        <button class="row" id="listenQuiz">
          <div class="unit-badge">${ICON.headphones}</div>
          <div class="grow"><div class="name">听音选义</div><div class="meta">听发音选中文释义 · 一组 10 词</div></div>
          <div class="chev">${ICON.chev}</div>
        </button>
        <button class="row" id="pronEntry">
          <div class="unit-badge">${ICON.mic}</div>
          <div class="grow"><div class="name">发音跟读</div><div class="meta">录音分析音量、节奏、音高 · 一组 10 词</div></div>
          <div class="chev">${ICON.chev}</div>
        </button>
        <button class="row" id="sentenceEntry">
          <div class="unit-badge">Aa</div>
          <div class="grow"><div class="name">英语造句</div><div class="meta">随机抽一个词，写句子并检查语法</div></div>
          <div class="chev">${ICON.chev}</div>
        </button>
      </div>

      <div class="search-wrap">
        <input class="search-input" id="searchInput" placeholder="${sj.searchPlaceholder}" autocomplete="off" autocapitalize="off" spellcheck="false">
      </div>
      <div id="unitSection">
        <div class="section-label"><h2>年级</h2><span class="tiny">${curUnits().length} 个单元 · ${total} 词</span></div>
        <div class="pick-row">
          <button class="pick-btn" id="enUnitPick">
            <span class="pick-label">年级</span><span class="pick-value">九年级上册 · 选择单元</span><span class="pick-chev">${ICON.chev}</span>
          </button>
        </div>
      </div>
      <div id="searchResults" hidden></div>
    </section>
  `);

  view.querySelector('#enUnitPick').addEventListener('click', () => {
    openPickSheet('九年级上册 · 选择单元', curUnits().map(u => {
      const k = learnedCount(u.words);
      const done = k === u.words.length;
      return {
        label: `Unit ${u.unit} ${u.title}`,
        desc: `${u.words.length} 词 · 已学 ${k}/${u.words.length}${done ? ' · 已完成' : ''}`,
        on: false,
        onToggle: () => renderWordList(u),
      };
    }), { onClose: () => {} });
  });

  // 搜索（保留关键词，从单词详情返回仍回到搜索结果）
  const searchInput = view.querySelector('#searchInput');
  const searchResults = view.querySelector('#searchResults');
  const unitSection = view.querySelector('#unitSection');
  const paintSearch = () => {
    const q = searchInput.value.trim().toLowerCase();
    if (!q) {
      searchResults.hidden = true;
      searchResults.innerHTML = '';
      unitSection.hidden = false;
      return;
    }
    unitSection.hidden = true;
    searchResults.hidden = false;
    const hits = allWords().filter(w => w.en.toLowerCase().includes(q) || w.cn.toLowerCase().includes(q));
    if (!hits.length) {
      searchResults.innerHTML = `<div class="empty" style="padding:30px 0">没找到匹配的${subject().wordLabel}</div>`;
      return;
    }
    const box = el('<div class="card" id="srList"></div>');
    hits.slice(0, 50).forEach(w => {
      const row = el(`
        <button class="word-row" style="width:100%;text-align:left">
          <div class="grow">
            <div><span class="en">${esc(w.en)}</span><span class="ph">${esc(w.ph)}</span></div>
            <div class="cn">${esc(w.cn)}</div>
          </div>
          ${masterDot(w)}
        </button>
      `);
      row.addEventListener('click', () => renderWordDetail(w, curUnits().find(u => u.unit === w.unit), () => renderSubject()));
      box.appendChild(row);
    });
    searchResults.innerHTML = `<div class="tiny" style="margin:12px 0 8px">找到 ${hits.length} 个${hits.length > 50 ? '（显示前 50 个）' : ''}</div>`;
    searchResults.appendChild(box);
  };
  searchInput.value = enSearchQuery || '';
  let searchRaf = 0;
  searchInput.addEventListener('input', () => {
    enSearchQuery = searchInput.value;
    if (searchRaf) return;
    searchRaf = requestAnimationFrame(() => { searchRaf = 0; paintSearch(); });
  });
  if (searchInput.value) paintSearch();

  view.querySelectorAll('#enStatusChips .status-chip').forEach(b => {
    b.addEventListener('click', () => {
      const k = b.dataset.stat;
      const list = enStatLists[k] || [];
      if (!list.length) { toast(`「${enStatNames[k]}」下暂时没有单词`); return; }
      startStudy(list, `英语 · ${enStatNames[k]}`, () => renderSubject());
    });
  });
  view.querySelector('#grammarEntry').addEventListener('click', () => renderGrammarList());
  view.querySelector('#listenQuiz').addEventListener('click', () => startListenQuiz(allWords(), () => renderSubject()));
  view.querySelector('#pronEntry').addEventListener('click', () => startPronTrain(allWords(), '全部单元', () => renderSubject()));
  view.querySelector('#sentenceEntry').addEventListener('click', () => {
    const pool = allWords();
    const w = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
    tools.renderSentenceTool({ word: w, backTo: () => renderSubject() });
  });
  view.querySelector('#learn').addEventListener('click', () => renderStudySetup());
  view.querySelector('#dictate').addEventListener('click', renderDictateSetup);
  view.querySelector('#continue')?.addEventListener('click', () => {
    if (!nextUnit) return;
    const left = nextUnit.words.filter(w => masteryOf(w) < STAGE.LEARNING);
    startStudy(left, unitName(nextUnit.unit), renderSubject);
  });
  show(view);
}

// ---------- 学习报告 ----------

function renderStats(backTo = renderMe) {
  resetCleanups();
  refreshStats();
  setTop('学习报告', '', backTo);

  const enWords = SUBJECTS.en.units.flatMap(u => u.words);
  const enKnown = learnedCount(enWords);
  const enMastered = enWords.filter(w => masteryOf(w) === STAGE.MASTERED).length;
  const mp = mathProgress();
  const mathTotal = mp.total, mathDone = mp.done, mathRight = mp.right;
  const cp = chemProgress();
  const days = loadRecentDays(7);
  const maxDay = Math.max(1, ...days.map(d => d.learned + d.total + (d.math || 0) + (d.grammar || 0)));
  const today = loadToday();
  const streak = loadStreak();
  const acc = today.total ? Math.round((today.correct / today.total) * 100) : null;
  const mathAcc = today.math ? Math.round((today.mathOk / today.math) * 100) : null;
  const grammarAcc = today.grammar ? Math.round((today.grammarOk / today.grammar) * 100) : null;
  const focusDays = loadFocusDays(7);
  const focusToday = focusDays[focusDays.length - 1] || { seconds: 0, sessions: 0 };
  const focusWeekSec = focusDays.reduce((a, d) => a + d.seconds, 0);
  const pronRecs = loadPronRecords();
  const sentRecs = loadSentenceRecords();
  const sentList = Object.values(sentRecs);
  const sentTries = sentList.reduce((a, x) => a + (x.tries || 0), 0);
  const sentBest = sentList.length ? Math.max(...sentList.map(x => x.best || 0)) : 0;
  const sentErr = {};
  sentList.forEach(x => Object.entries(x.issues || {}).forEach(([k, v]) => { sentErr[k] = (sentErr[k] || 0) + v; }));
  const sentTop = Object.entries(sentErr).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const pronWeak = enWords
    .filter(w => pronRecs[w.id] && (pronRecs[w.id].tries || 0) > 0 && (pronRecs[w.id].best || 0) < 70)
    .sort((a, b) => (pronRecs[a.id].best || 0) - (pronRecs[b.id].best || 0))
    .slice(0, 5);

  const enPct = enWords.length ? Math.round((enKnown / enWords.length) * 100) : 0;
  const mathPct = mathTotal ? Math.round((mathRight / mathTotal) * 100) : 0;

  const enUnitRows = SUBJECTS.en.units.map(u => {
    const total = u.words.length;
    const known = learnedCount(u.words);
    const mastered = u.words.filter(w => masteryOf(w) === STAGE.MASTERED).length;
    const pct = total ? Math.round((mastered / total) * 100) : 0;
    return `
      <div class="row unit-detail-row">
        <div class="unit-badge">${u.unit}</div>
        <div class="grow">
          <div class="name">Unit ${u.unit} <span class="unit-title-sub">${esc(u.title)}</span></div>
          <div class="meta">已学 ${known}/${total} · 已掌握 ${mastered}</div>
          <div class="bar"><i style="width:${pct}%"></i></div>
        </div>
        <span class="unit-pct">${pct}%</span>
      </div>`;
  }).join('');

  const mathChapterRows = mathQuiz.map(c => {
    const qs = c.questions.map((q, i) => ({ ...q, id: `m${c.chapter}-q${i}` }));
    const total = qs.length;
    const done = qs.filter(q => app.progress[q.id]?.stage >= STAGE.LEARNING).length;
    const right = qs.filter(q => (app.progress[q.id]?.ok || 0) > 0).length;
    const pct = total ? Math.round((right / total) * 100) : 0;
    return `
      <div class="row unit-detail-row">
        <div class="unit-badge">${c.chapter}</div>
        <div class="grow">
          <div class="name">第 ${c.chapter} 章 <span class="unit-title-sub">${esc(c.title)}</span></div>
          <div class="meta">做过 ${done}/${total} · 做对过 ${right}</div>
          <div class="bar"><i style="width:${pct}%"></i></div>
        </div>
        <span class="unit-pct">${pct}%</span>
      </div>`;
  }).join('');

  const view = el(`
    <section class="view">
      <div class="stats stats-4" style="margin-top:10px">
        <div class="stat"><div class="num">${enKnown}</div><div class="lbl">英语已学</div></div>
        <div class="stat"><div class="num">${mathRight}</div><div class="lbl">数学做对</div></div>
        <div class="stat"><div class="num">${cp.right}</div><div class="lbl">化学做对</div></div>
        <div class="stat"><div class="num">${streak}</div><div class="lbl">连续天数</div></div>
      </div>

      <div class="section-label"><h2>英语</h2><span class="tiny">${enWords.length} 词</span></div>
      <div class="card" style="padding:14px 16px 12px">
        <div class="bar"><i style="width:${enPct}%"></i></div>
        <div class="dist-legend">
          <span>已学 <b>${enKnown}</b></span>
          <span>已掌握 <b>${enMastered}</b></span>
          <span>收藏 <b>${favCountOf('en')}</b></span>
          <span>错题 <b>${wrongCountOf('en')}</b></span>
          ${grammarWrongCount() ? `<span>语法错题 <b>${grammarWrongCount()}</b></span>` : ''}
        </div>
      </div>

      <div class="section-label"><h2>数学</h2><span class="tiny">${mathTotal} 题</span></div>
      <div class="card" style="padding:14px 16px 12px">
        <div class="bar"><i style="width:${mathPct}%"></i></div>
        <div class="dist-legend">
          <span>做过 <b>${mathDone}</b></span>
          <span>做对过 <b>${mathRight}</b></span>
          <span>错题 <b>${wrongCountOf('math')}</b></span>
        </div>
      </div>

      <div class="section-label"><h2>化学</h2><span class="tiny">${cp.total} 题</span></div>
      <div class="card" style="padding:14px 16px 12px">
        <div class="bar"><i style="width:${cp.total ? Math.round((cp.right / cp.total) * 100) : 0}%"></i></div>
        <div class="dist-legend">
          <span>做过 <b>${cp.done}</b></span>
          <span>做对过 <b>${cp.right}</b></span>
          <span>错题 <b>${chemWrongCount()}</b></span>
        </div>
      </div>

      <div class="section-label"><h2>语法</h2><span class="tiny">${grammarTopics.length} 个语法点 · ${grammarTopics.reduce((a, t) => a + t.quiz.length, 0)} 题</span></div>
      <div class="card" style="padding:14px 16px 12px">
        <div class="dist-legend">
          <span>今日练习 <b>${today.grammar || 0}</b></span>
          <span>正确率 <b>${grammarAcc === null ? '—' : grammarAcc + '%'}</b></span>
          <span>错题 <b>${grammarWrongCount()}</b></span>
        </div>
      </div>

      <div class="section-label"><h2>专注</h2><span class="tiny">番茄钟</span></div>
      <div class="card" style="padding:14px 16px 12px">
        <div class="dist-legend">
          <span>今日专注 <b>${focusToday.seconds >= 60 ? Math.round(focusToday.seconds / 60) + ' 分钟' : focusToday.seconds + ' 秒'}</b></span>
          <span>完成番茄 <b>${focusToday.sessions}</b></span>
          <span>近 7 天 <b>${Math.round(focusWeekSec / 60)} 分钟</b></span>
        </div>
      </div>

      ${sentTries ? `
      <div class="section-label"><h2>造句练习</h2><span class="tiny">已记录 ${sentTries} 次</span></div>
      <div class="card" style="padding:14px 16px 12px">
        <div class="dist-legend">
          <span>练习 <b>${sentTries} 次</b></span>
          <span>最高分 <b>${sentBest}</b></span>
          <span>练过词 <b>${sentList.length}</b></span>
        </div>
        ${sentTop.length ? `<div class="sent-top-err"><span class="tiny">常见问题</span>${sentTop.map(([k, v]) => `<span class="sent-err-chip">${esc(k)} ×${v}</span>`).join('')}</div>` : ''}
      </div>
      ` : ''}
      ${pronWeak.length ? `
      <div class="section-label"><h2>发音待提高</h2><span class="tiny">最近跟读低于 70 分的词</span></div>
      <div class="card" style="padding:12px 14px 12px">
        <div class="pron-weak-list">
          ${pronWeak.map(w => `<div class="pron-weak-row"><span class="en">${esc(w.en)}</span><span class="ph">${esc(w.ph || '')}</span><b>${Math.round(pronRecs[w.id].best || 0)} 分</b></div>`).join('')}
        </div>
        <button class="btn ghost" id="pronWeakStart" style="margin-top:10px;height:38px;font-size:12.5px">再跟读这 ${pronWeak.length} 个词</button>
      </div>
      ` : ''}

      <div class="week-heading">
        <h2>近 7 天</h2>
        <div class="tiny week-today">${today.learned || today.dictated || today.math || today.grammar ? `今天：${today.learned ? `学 ${today.learned} 词 ` : ''}${today.dictated ? `默写 ${today.dictated}${acc !== null ? `（${acc}%）` : ''} ` : ''}${today.math ? `数学 ${today.math} 题${mathAcc !== null ? `（${mathAcc}%）` : ''} ` : ''}${today.grammar ? `语法 ${today.grammar} 题${grammarAcc !== null ? `（${grammarAcc}%）` : ''}` : ''}` : '今天还没有学习记录'}</div>
      </div>
      <div class="card week-chart" id="weekChart"></div>
      <div class="card day-detail" id="dayDetail" hidden></div>

      <div class="section-label"><h2>单元掌握</h2><span class="tiny">英语 · 已掌握 ${enMastered}/${enWords.length}</span></div>
      <div class="card unit-detail-card">${enUnitRows}</div>

      <div class="section-label"><h2>章节掌握</h2><span class="tiny">数学 · 做对过 ${mathRight}/${mathTotal}</span></div>
      <div class="card unit-detail-card">${mathChapterRows}</div>

      <div class="section-label"><h2>化学单元掌握</h2><span class="tiny">化学 · 做对过 ${cp.right}/${cp.total}</span></div>
      <div class="card unit-detail-card">
        ${chemUnits.map(u => {
          const qs = u.questions;
          const right = qs.filter(q => (app.progress[q.id]?.ok || 0) > 0).length;
          const pct = qs.length ? Math.round((right / qs.length) * 100) : 0;
          return `
          <div class="row unit-detail-row">
            <div class="unit-badge">${u.unit}</div>
            <div class="grow">
              <div class="name">第 ${u.unit} 单元 <span class="unit-title-sub">${esc(u.title)}</span></div>
              <div class="meta">${qs.length} 题 · 做对过 ${right}</div>
              <div class="bar"><i style="width:${pct}%"></i></div>
            </div>
            <span class="unit-pct">${pct}%</span>
          </div>`;
        }).join('')}
      </div>

    </section>
  `);

  const chart = view.querySelector('#weekChart');
  if (!days.some(d => d.learned + d.total + (d.math || 0) + (d.grammar || 0) > 0)) {
    chart.innerHTML = '<div class="empty" style="padding:44px 0">近 7 天还没有学习记录</div>';
  } else {
    const dayDetail = view.querySelector('#dayDetail');
    days.forEach(d => {
      const val = d.learned + d.total + (d.math || 0) + (d.grammar || 0);
      const h = Math.round((val / maxDay) * 100);
      const col = document.createElement('div');
      col.className = 'week-col';
      col.innerHTML = `
        <div class="week-num">${val || ''}</div>
        <div class="week-track"><i style="height:${h}%"></i></div>
        <div class="week-day">${d.label}</div>
      `;
      col.addEventListener('click', () => {
        chart.querySelectorAll('.week-col').forEach(x => x.classList.toggle('on', x === col));
        const bits = [];
        if (d.learned) bits.push(`新学单词 <b>${d.learned}</b> 个`);
        if (d.total) bits.push(`默写 <b>${d.total}</b> 次 · 正确率 ${Math.round((d.correct / d.total) * 100)}%`);
        if (d.math) bits.push(`数学 <b>${d.math}</b> 题 · 正确率 ${Math.round((d.mathOk / d.math) * 100)}%`);
        if (d.grammar) bits.push(`语法 <b>${d.grammar}</b> 题 · 正确率 ${Math.round((d.grammarOk / d.grammar) * 100)}%`);
        dayDetail.innerHTML = `
          <div class="dd-head"><span>${d.key} · 周${d.label}</span></div>
          ${bits.length ? `<div class="dd-list">${bits.map(b => `<div class="dd-item">${b}</div>`).join('')}</div>` : '<div class="empty" style="padding:14px 0">当天没有学习记录</div>'}
        `;
        dayDetail.hidden = false;
      });
      chart.appendChild(col);
    });
    chart.querySelectorAll('.week-col').forEach(c => c.classList.add('clickable'));
  }

  view.querySelector('#pronWeakStart')?.addEventListener('click', () => {
    startPronTrain(pronWeak.map(w => w), '薄弱词跟读', () => renderStats(backTo));
  });
  show(view);
}

// ---------- 背单词：筛选 ----------
function renderStudySetup(initialSource, backTo = renderSubject, initialUnit) {
  curSubjectId = 'en';
  resetCleanups();
  refreshStats();
  setTop(subject().id === 'math' ? '学知识点' : '背单词', '选择范围', backTo);

  const src = typeof initialSource === 'string' ? initialSource : null;
  const state = { source: src === 'fav' || src === 'wrong' || src === 'grade' ? src : 'unit', unit: null, only: 'unmastered' };
  if (state.source === 'unit') state.unit = initialUnit || 1;

  const view = el(`
    <section class="view">
      <div class="pick-row">
        <button class="pick-btn" id="pickScope">
          <span class="pick-label">范围</span><span class="pick-value" id="scopeValue"></span><span class="pick-chev">${ICON.chev}</span>
        </button>
      </div>
      <div class="pick-row" style="margin-top:8px">
        <button class="pick-btn" id="pickOnly">
          <span class="pick-label">要背</span><span class="pick-value" id="onlyValue"></span><span class="pick-chev">${ICON.chev}</span>
        </button>
        <button class="pick-btn" id="pickSize">
          <span class="pick-label">每组</span><span class="pick-value" id="sizeValue"></span><span class="pick-chev">${ICON.chev}</span>
        </button>
      </div>
      <div class="pick-row" style="margin-top:8px">
        <button class="pick-btn" id="pickOrder">
          <span class="pick-label">顺序</span><span class="pick-value" id="orderValue"></span><span class="pick-chev">${ICON.chev}</span>
        </button>
      </div>

      <div id="summary" class="tiny" style="margin-top:16px"></div>
      <div style="margin-top:10px">
        <button class="btn primary" id="start">${subject().id === 'math' ? '开始学知识点' : '开始背单词'}</button>
      </div>
    </section>
  `);

  const summary = view.querySelector('#summary');
  const startBtn = view.querySelector('#start');
  let groupSize = 0;

  function rangeWords() {
    if (state.source === 'fav') return allWords().filter(w => app.favs.has(w.id));
    if (state.source === 'wrong') return allWords().filter(w => app.wrong.has(w.id));
    if (state.source === 'unit' && state.unit) return curUnits().find(u => u.unit === state.unit).words;
    return allWords();
  }

  function currentWords() {
    const words = rangeWords();
    if (state.only === 'unmastered') return words.filter(w => masteryOf(w) < STAGE.MASTERED);
    if (state.only === 'new') return words.filter(w => masteryOf(w) === STAGE.NEW);
    return words;
  }

  function paint() {
    const srcLabel = state.source === 'fav' ? '收藏夹'
      : state.source === 'wrong' ? '错题本'
      : state.source === 'grade' ? '全部单元'
      : unitName(state.unit);
    view.querySelector('#scopeValue').textContent = srcLabel;
    view.querySelector('#onlyValue').textContent = state.only === 'unmastered' ? '没掌握' : state.only === 'new' ? '没学过' : '全部';
    view.querySelector('#sizeValue').textContent = groupSize === 0 ? '全部' : `${groupSize} 个`;
    view.querySelector('#orderValue').textContent = app.settings.studyOrder === 'random' ? '随机' : '新词优先';
    const filtered = currentWords();
    const n = filtered.length;
    const totalInRange = rangeWords().length;
    summary.textContent = n
      ? (state.only === 'unmastered'
        ? `新词优先，再练未掌握内容 · ${n}/${totalInRange} ${subject().wordLabel}`
        : state.only === 'new'
          ? `只练没学过的内容 · ${n}/${totalInRange} ${subject().wordLabel}`
          : `本次共 ${n} 个${subject().wordLabel}（含已掌握）`)
      : (state.only === 'new' ? '当前范围没有未学内容' : '当前范围没有内容');
    startBtn.disabled = n === 0;
  }

  view.querySelector('#pickScope').addEventListener('click', () => openStudyScopeSheet(state, paint));
  view.querySelector('#pickOnly').addEventListener('click', () => {
    openPickSheet('要背哪些', [
      { label: '没掌握', desc: '新词排在前面，再复习还没掌握的词', on: state.only === 'unmastered', onToggle: () => { state.only = 'unmastered'; } },
      { label: '全部', desc: '包含已掌握的词', on: state.only === 'all', onToggle: () => { state.only = 'all'; } },
      { label: '没学过', desc: '只练新词', on: state.only === 'new', onToggle: () => { state.only = 'new'; } },
    ], { onClose: () => paint() });
  });
  view.querySelector('#pickSize').addEventListener('click', () => {
    openPickSheet('每组多少个', [
      { label: '20 个', on: groupSize === 20, onToggle: () => { groupSize = 20; } },
      { label: '40 个', on: groupSize === 40, onToggle: () => { groupSize = 40; } },
      { label: '全部', on: groupSize === 0, onToggle: () => { groupSize = 0; } },
    ], { onClose: () => paint() });
  });
  view.querySelector('#pickOrder').addEventListener('click', () => {
    openPickSheet('学习顺序', [
      { label: '新词优先', desc: '未学 → 错题 → 学习中 → 熟悉 → 已掌握', on: app.settings.studyOrder !== 'random', onToggle: () => { app.settings = saveSettings({ studyOrder: 'review' }); } },
      { label: '随机', on: app.settings.studyOrder === 'random', onToggle: () => { app.settings = saveSettings({ studyOrder: 'random' }); } },
    ], { onClose: () => paint() });
  });

  startBtn.addEventListener('click', () => {
    const words = currentWords();
    if (!words.length) { toast(state.source === 'wrong' ? '错题本是空的' : state.source === 'fav' ? '先收藏一些单词吧' : '当前范围没有单词'); return; }
    const name = state.source === 'fav' ? '收藏夹'
      : state.source === 'wrong' ? '错题本'
      : state.source === 'unit' ? unitName(state.unit) : '全部单元';
    startStudy(words, name, () => renderStudySetup(state.source, backTo, state.source === 'unit' ? state.unit : null), groupSize);
  });

  paint();
  show(view);
}

// ---------- 单词列表 ----------
function masterDot(w) {
  const m = masteryOf(w);
  if (m === 0) return '';
  return `<div class="dot-done ${m === STAGE.MASTERED ? 'mastered' : ''}" title="${['未学', '学习中', '熟悉', '已掌握'][m]}"></div>`;
}

function renderWordList(unit) {
  resetCleanups();
  refreshStats();
  setTop(unitName(unit.unit), unit.title, renderSubject);
  const unitKey = String(unit.unit);
  if (wordListUnitKey !== unitKey) {
    wordListFilter = 'all';
    wordListQuery = '';
    wordListUnitKey = unitKey;
  }
  const known = learnedCount(unit.words);
  const mastered = unit.words.filter(w => masteryOf(w) === STAGE.MASTERED).length;
  const pct = unit.words.length ? Math.round((known / unit.words.length) * 100) : 0;
  const view = el(`
    <section class="view has-foot wordlist-view">
      <div class="wordlist-head card">
        <div class="wl-head-top">
          <div class="wl-head-title">已学 ${known}/${unit.words.length} · 已掌握 ${mastered}</div>
          <span class="wl-pct">${pct}%</span>
        </div>
        <div class="bar"><i style="width:${pct}%"></i></div>
        <div class="wl-search">
          <input class="search-input" id="wlSearch" placeholder="搜索本单元单词 / 释义" value="${esc(wordListQuery)}" autocomplete="off" autocapitalize="off" spellcheck="false">
        </div>
        <div class="wl-chips" id="wlChips">
          ${[['all', '全部'], ['new', '未学'], ['learning', '学习中'], ['mastered', '已掌握'], ['fav', '收藏']].map(([k, label]) =>
            `<button class="wl-chip ${wordListFilter === k ? 'on' : ''}" data-f="${k}">${label}<em id="wlCount-${k}"></em></button>`).join('')}
        </div>
      </div>
      <div class="card" id="list" style="margin-top:10px"></div>
      <div class="wordlist-empty tiny" id="wlEmpty" hidden>没有符合条件的单词，换个筛选或关键词试试</div>
    </section>
  `);
  const list = view.querySelector('#list');
  const searchInput = view.querySelector('#wlSearch');
  const emptyEl = view.querySelector('#wlEmpty');
  const foot = el(`<div class="wordlist-foot"><button class="btn ghost" id="b1">背本单元</button><button class="btn primary" id="b2">默写本单元</button></div>`);
  view.appendChild(foot);
  const b1 = foot.querySelector('#b1');
  const b2 = foot.querySelector('#b2');
  let visibleNow = unit.words;

  const matchFilter = w => {
    const m = masteryOf(w);
    if (wordListFilter === 'new') return m < STAGE.LEARNING;
    if (wordListFilter === 'learning') return m >= STAGE.LEARNING && m < STAGE.MASTERED;
    if (wordListFilter === 'mastered') return m === STAGE.MASTERED;
    if (wordListFilter === 'fav') return app.favs.has(w.id);
    return true;
  };
  const paint = () => {
    const counts = { all: unit.words.length, new: 0, learning: 0, mastered: 0, fav: 0 };
    for (const w of unit.words) {
      const m = masteryOf(w);
      if (m < STAGE.LEARNING) counts.new += 1;
      else if (m < STAGE.MASTERED) counts.learning += 1;
      else counts.mastered += 1;
      if (app.favs.has(w.id)) counts.fav += 1;
    }
    for (const k of Object.keys(counts)) {
      const e = view.querySelector(`#wlCount-${k}`);
      if (e) e.textContent = counts[k];
    }
    view.querySelectorAll('.wl-chip').forEach(b => b.classList.toggle('on', b.dataset.f === wordListFilter));
    const q = wordListQuery.trim().toLowerCase();
    const visible = unit.words.filter(w => matchFilter(w) && (!q || w.en.toLowerCase().includes(q) || w.cn.toLowerCase().includes(q)));
    visibleNow = visible;
    list.innerHTML = '';
    visible.forEach(w => {
      const row = el(`
        <div class="word-row">
          <div class="grow">
            <div><span class="en">${esc(w.en)}</span><span class="ph">${esc(w.ph)}</span></div>
            <div class="cn">${esc(w.cn)}</div>
          </div>
          ${masterDot(w)}
          <button class="star ${app.favs.has(w.id) ? 'on' : ''}" aria-label="收藏">${app.favs.has(w.id) ? ICON.starFill : ICON.star}</button>
        </div>
      `);
      row.querySelector('.star').addEventListener('click', e => {
        e.stopPropagation();
        toggleFavorite(w.id);
        app.favs = loadFavorites();
        paint();
      });
      row.querySelector('.grow').addEventListener('click', () => renderWordDetail(w, unit));
      list.appendChild(row);
    });
    emptyEl.hidden = visible.length > 0;
    const isFiltered = visible.length !== unit.words.length;
    b1.textContent = isFiltered ? `背这 ${visible.length} 词` : '背本单元';
    b2.textContent = isFiltered ? `默写这 ${visible.length} 词` : '默写本单元';
    b1.disabled = visible.length === 0;
    b2.disabled = visible.length === 0;
  };
  view.querySelectorAll('.wl-chip').forEach(b => {
    b.addEventListener('click', () => { wordListFilter = b.dataset.f; paint(); });
  });
  let wlTimer = 0;
  searchInput.addEventListener('input', () => {
    clearTimeout(wlTimer);
    wlTimer = setTimeout(() => { wordListQuery = searchInput.value; paint(); }, 100);
  });
  b1.addEventListener('click', () => {
    if (!visibleNow.length) return;
    startStudy(visibleNow, unitName(unit.unit), () => renderWordList(unit));
  });
  b2.addEventListener('click', () => {
    if (!visibleNow.length) return;
    startDictation(visibleNow, unitName(unit.unit), 'en', () => renderWordList(unit));
  });
  paint();
  show(view);
}

// ---------- 单词详情 ----------
function renderWordDetail(w, unit, backTo) {
  resetCleanups();
  refreshStats();
  const back = typeof backTo === 'function' ? backTo : () => renderWordList(unit);
  setTop(subject().id === 'math' ? '知识点详情' : '单词详情', unitName(w.unit), back);
  const p = app.progress[w.id];
  const m = masteryOf(w);
  const inWrong = app.wrong.has(w.id);
  const statusText = [
    '还没学过',
    '学过，还没掌握',
    `熟悉 · 默写对 ${p?.ok || 0} 次 / 错 ${p?.bad || 0} 次`,
    '已掌握',
  ][m];
  const view = el(`
    <section class="view detail-view">
      <div class="detail-card">
        <div class="detail-en-row">
          <span class="detail-en">${esc(w.en)}</span>
          <button class="speak" id="say">${ICON.sound}</button>
        </div>
        <div class="detail-ph">${esc(w.ph)}</div>
        <div class="detail-cn">
          ${cnParts(w).map(q => `<div class="detail-cn-line">${q.pos ? `<span class="pos">${esc(q.pos)}</span>` : ''}${esc(q.text)}</div>`).join('')}
        </div>
        ${w.ex ? `<div class="ex">${esc(w.ex)}<span class="ex-cn">${esc(w.exCn)}</span></div>` : ''}
        <div class="detail-meta">
          <span class="detail-status m${m}">${statusText}</span>
          <button class="star ${app.favs.has(w.id) ? 'on' : ''}" id="fav" aria-label="收藏">${app.favs.has(w.id) ? ICON.starFill : ICON.star}</button>
        </div>
      </div>
      <div style="display:flex;gap:12px;margin-top:18px">
        <button class="btn ghost" id="oneStudy">只看这个词</button>
        <button class="btn primary" id="oneDict">默写这个词</button>
      </div>
      <div class="detail-actions">
        <button class="text-btn" id="pronOne">跟读这个词</button>
        <button class="text-btn" id="sentenceOne">用它造句</button>
        <button class="text-btn" id="toWrong">${inWrong ? '移出错题本' : '加入错题本'}</button>
        ${m < STAGE.MASTERED
          ? '<button class="text-btn" id="toMastered">标记已掌握</button>'
          : '<button class="text-btn" id="toLearning">移回学习中</button>'}
      </div>
    </section>
  `);
  view.querySelector('#say').addEventListener('click', () => speak(w.en));
  view.querySelector('#fav').addEventListener('click', e => {
    const on = toggleFavorite(w.id);
    app.favs = loadFavorites();
    e.currentTarget.classList.toggle('on', on);
    e.currentTarget.innerHTML = on ? ICON.starFill : ICON.star;
  });
  view.querySelector('#pronOne').addEventListener('click', () => startPronTrain([w], '单词跟读', () => renderWordDetail(w, unit, back)));
  view.querySelector('#sentenceOne').addEventListener('click', () => tools.renderSentenceTool({ word: w, backTo: () => renderWordDetail(w, unit, back) }));
  view.querySelector('#oneStudy').addEventListener('click', () => startStudy([w], w.en, () => renderWordDetail(w, unit, back)));
  view.querySelector('#oneDict').addEventListener('click', () => startDictation([w], w.en, 'en', () => renderWordDetail(w, unit, back)));
  view.querySelector('#toWrong').addEventListener('click', () => {
    if (app.wrong.has(w.id)) { removeWrong(w.id); toast('已移出错题本'); }
    else { addWrong(w.id); toast('已加入错题本'); }
    refreshStats();
    renderWordDetail(w, unit, back);
  });
  view.querySelector('#toMastered')?.addEventListener('click', () => {
    const prev = app.progress[w.id] || { stage: 0, streak: 0, ok: 0, bad: 0, dirs: {}, last: 0 };
    saveProgressRecord(w.id, { ...prev, stage: STAGE.MASTERED, streak: Math.max(prev.streak || 0, 2), last: Date.now() });
    removeWrong(w.id);
    refreshStats();
    toast('已标记为掌握');
    renderWordDetail(w, unit, back);
  });
  view.querySelector('#toLearning')?.addEventListener('click', () => {
    const prev = app.progress[w.id] || { stage: 0, streak: 0, ok: 0, bad: 0, dirs: {}, last: 0 };
    saveProgressRecord(w.id, { ...prev, stage: STAGE.LEARNING, streak: 0, last: Date.now() });
    refreshStats();
    toast('已移回学习中');
    renderWordDetail(w, unit, back);
  });
  speakIfAuto(w.en);
  show(view);
}

// ---------- 学习卡片 ----------
function startStudy(words, label, backTo, size) {
  curSubjectId = 'en';
  let ordered = words;
  if (app.settings.studyOrder !== 'random') {
    const rank = w => {
      const m = masteryOf(w);
      if (m === STAGE.NEW) return 0; // 新词优先，不被以前学过的词挡住
      if (app.wrong.has(w.id)) return 1;
      if (app.settings.favFirst && app.favs.has(w.id)) return 2;
      if (m === STAGE.LEARNING) return app.settings.favFirst ? 3 : 2;
      if (m === STAGE.FAMILIAR) return app.settings.favFirst ? 4 : 3;
      return app.settings.favFirst ? 5 : 4;
    };
    const buckets = [[], [], [], [], [], []];
    words.forEach(w => buckets[rank(w)].push(w));
    ordered = buckets.flatMap(b => shuffle(b));
  } else {
    ordered = shuffle(words);
  }
  const list = size && size > 0 ? ordered.slice(0, size) : ordered;
  app.study = {
    queue: list, total: words.length, index: 0, revealed: app.settings.autoReveal !== false, label,
    count: list.length, backTo: backTo || renderSubject, again: 0, solved: 0,
    remembered: 0, skipped: 0, busy: false,
    backLabel: null,
  };
  persistStudy();
  renderStudy();
}

// 把当前学习队列存下来，下次打开可以接着学
function persistStudy() {
  const s = app.study;
  if (!s || s.backLabel === 'nostore') return;
  const ids = s.queue.map(w => w.id);
  saveStudyState({
    ids, index: s.index, solved: s.solved, again: s.again,
    remembered: s.remembered || 0, skipped: s.skipped || 0,
    label: s.label, total: s.total, count: s.count,
    // 回到哪里：只在能从固定入口重建的页面才存
    back: s.backLabel || null,
  });
}

// 从保存的状态恢复（词已经删或对不上就返回 null）
function restoreStudy() {
  const st = loadStudyState();
  if (!st || !Array.isArray(st.ids) || !st.ids.length) return null;
  const enAll = SUBJECTS.en.units.flatMap(u => u.words);
  const idSet = new Set(enAll.map(w => w.id));
  if (st.ids.some(id => !idSet.has(id))) return null;
  const wmap = new Map(enAll.map(w => [w.id, w]));
  const queue = st.ids.map(id => wmap.get(id)).filter(Boolean);
  if (st.index >= queue.length) return null;
  return {
    queue, total: st.total || queue.length, index: st.index,
    revealed: app.settings.autoReveal !== false, label: st.label || '上次学习', count: st.count || queue.length,
    backTo: renderHome, again: st.again || 0, solved: st.solved || 0,
    remembered: st.remembered || 0, skipped: st.skipped || 0, busy: false,
    backLabel: st.back || null,
  };
}

function continueStudy() {
  curSubjectId = 'en';
  const st = restoreStudy();
  if (!st) { toast('没有上次的学习记录'); return; }
  app.study = st;
  renderStudy();
}

// 今日待学：未学过的优先（按单元顺序），其次没掌握的；返回要学的一小组
function pickTodayWords(size) {
  const enAll = SUBJECTS.en.units.flatMap(u => u.words);
  const fresh = enAll.filter(w => masteryOf(w) === STAGE.NEW);
  const weak = enAll.filter(w => masteryOf(w) === STAGE.LEARNING || masteryOf(w) === STAGE.FAMILIAR);
  const pool = fresh.length ? [...fresh, ...weak.filter(w => app.wrong.has(w.id) || masteryOf(w) < STAGE.FAMILIAR)] : weak;
  const uniq = [...new Map(pool.map(w => [w.id, w])).values()];
  return { list: uniq.slice(0, size), hasFresh: fresh.length > 0, freshCount: fresh.length };
}

function renderStudy() {
  curSubjectId = 'en';
  resetCleanups();
  const s = app.study;
  if (!s || s.index >= s.queue.length) {
    renderStudyDone();
    return;
  }
  const w = s.queue[s.index];
  s.busy = false;
  const back = () => s.backTo();
  setTop(s.label, '', back);
  app.pageRemember = false;

  const done = Math.min(s.solved || 0, s.count);
  const pct = Math.round((done / s.count) * 100);
  const m = masteryOf(w);
  const view = el(`
    <section class="view no-scroll">
      <div class="study-wrap">
        <div class="study-meta">
          <span>${s.index + 1} / ${s.queue.length}${m === STAGE.MASTERED ? ' · 已掌握' : ''}</span>
          <span class="study-meta-right">
            ${(s.history && s.history.length) ? `<button class="text-btn" id="undoBtn">撤销上一词</button>` : ''}
            <button class="text-btn" id="studyPron">跟读</button>
            <button class="text-btn" id="studySentence">造句</button>
            <button class="text-btn" id="studyJump">跳过</button>
            <button class="star ${app.favs.has(w.id) ? 'on' : ''}" id="fav" aria-label="收藏">${app.favs.has(w.id) ? ICON.starFill : ICON.star}</button>
          </span>
        </div>
        <div class="bar study-bar"><i style="width:${pct}%"></i></div>
        <div class="card-stage">
          <div class="word-card" id="stage"></div>
        </div>
        <div class="study-actions" id="actions"></div>
      </div>
    </section>
  `);
  const stage = view.querySelector('#stage');
  const actions = view.querySelector('#actions');
  if (!s.history) s.history = [];

  const isMath = subject().id === 'math';
  const paint = () => {
    stage.innerHTML = isMath ? `
      <div class="en-row" id="enRow">
        <span class="en math-term">${esc(w.en)}</span>
      </div>
      ${s.revealed ? `
        <div class="reveal">
          <div class="cn-line math-body">${esc(w.cn)}</div>
        </div>` : `<div class="tap-hint">轻触卡片查看内容</div>`}
    ` : `
      <div class="en-row" id="enRow">
        <span class="en">${esc(w.en)}</span>
        <button class="speak" aria-label="发音">${ICON.sound}</button>
      </div>
      ${(s.revealed || app.settings.showPhonetic !== false) ? `<div class="ph">${esc(w.ph)}</div>` : ''}
      ${s.revealed ? `
        <div class="reveal">
          ${cnParts(w).map(q => `<div class="cn-line">${q.pos ? `<span class="pos">${esc(q.pos)}</span>` : ''}${esc(q.text)}</div>`).join('')}
          ${w.ex ? `<div class="ex">${esc(w.ex)}<span class="ex-cn">${esc(w.exCn)}</span></div>` : ''}
        </div>` : `<div class="tap-hint">轻触卡片查看释义</div>`}
    `;
    actions.innerHTML = '';
    const speakBtn = stage.querySelector('.speak');
    if (speakBtn) speakBtn.addEventListener('click', e => { e.stopPropagation(); speak(w.en); });
    if (!s.revealed) {
      const b = el(`<button class="btn primary" id="reveal">${isMath ? '显示内容' : '显示释义'}</button>`);
      b.addEventListener('click', () => { s.revealed = true; paint(); });
      actions.appendChild(b);
    } else {
      const skip = el(`<button class="btn ghost" id="skip">还不熟</button>`);
      skip.addEventListener('click', () => { buzz(app.settings.haptics ? 10 : 0); next(false, true); });
      const ok = el(`<button class="btn primary" id="ok">记住了</button>`);
      ok.addEventListener('click', () => { buzz(app.settings.haptics ? 18 : 0); next(true); });
      [skip, ok].forEach(b => b.addEventListener('click', () => { b.disabled = true; }));
      actions.appendChild(skip);
      actions.appendChild(ok);
    }
  };

  function next(mastered, again) {
    if (s.busy) return;
    s.busy = true;
    const prevRec = snapshotRecord(w.id);
    const wasWrong = app.wrong.has(w.id);
    if (mastered) { markLearned(w.id, 'en'); s.remembered = (s.remembered || 0) + 1; }
    else if (again) { markWeak(w.id); s.skipped = (s.skipped || 0) + 1; }
    app.progress = loadProgress();
    app.wrong = new Set(loadWrong());
    (s.history || (s.history = [])).push({ id: w.id, wasWrong, prevRec, index: s.index, solved: s.solved });
    if (s.history.length > 30) s.history.shift();
    // 还不熟的词在本组末尾再出现一次（最多重排一轮，避免死循环）
    if (again && s.again < s.count) {
      s.queue.push(w);
      s.again += 1;
    }
    s.index += 1;
    s.solved = (s.solved || 0) + 1;
    s.revealed = app.settings.autoReveal !== false;
    persistStudy();
    renderStudy();
  }

  view.querySelector('#undoBtn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    undoLastStudy();
  });
  view.querySelector('#studyPron')?.addEventListener('click', e => {
    e.stopPropagation();
    startPronTrain([w], '单词跟读', () => renderStudy());
  });
  view.querySelector('#studySentence')?.addEventListener('click', e => {
    e.stopPropagation();
    tools.renderSentenceTool({ word: w, backTo: () => renderStudy() });
  });
  view.querySelector('#studyJump')?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (s.busy) return;
    s.busy = true;
    s.index += 1;
    s.revealed = app.settings.autoReveal !== false;
    persistStudy();
    renderStudy();
  });
  stage.addEventListener('click', () => {
    if (!s.revealed) { s.revealed = true; paint(); }
  });
  // 卡片左右滑动：左滑「还不熟」、右滑「记住了」（可在设置里关闭）
  if (app.settings.swipeGesture === false) { /* 关闭滑动 */ } else {
  let swipeX = 0, swipeY = 0, swipeT = 0;
  stage.addEventListener('touchstart', e => {
    const t = e.touches[0];
    if (!t) return;
    swipeX = t.clientX; swipeY = t.clientY; swipeT = Date.now();
  }, { passive: true });
  stage.addEventListener('touchend', e => {
    if (!s.revealed || s.busy) return;
    const t = e.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - swipeX;
    const dy = t.clientY - swipeY;
    if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.4 || Date.now() - swipeT > 700) return;
    const btn = actions.querySelector(dx < 0 ? '#skip' : '#ok');
    if (btn) btn.click();
  }, { passive: true });
  }
  view.querySelector('#fav').addEventListener('click', e => {
    e.stopPropagation();
    const on = toggleFavorite(w.id);
    app.favs = loadFavorites();
    e.currentTarget.classList.toggle('on', on);
    e.currentTarget.innerHTML = on ? ICON.starFill : ICON.star;
    toast(on ? '已加入收藏夹' : '已移出收藏夹');
  });
  // 键盘：空格/回车翻面，左键/1 还不熟，右键/2 记住了
  const onKey = e => {
    if (e.defaultPrevented || (e.target instanceof Element && e.target.closest('input, textarea, button'))) return;
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (!s.revealed) { s.revealed = true; paint(); }
      else if (e.key === ' ') next(true);
    } else if (s.revealed && (e.key === 'ArrowLeft' || e.key === '1')) {
      e.preventDefault();
      next(false, true);
    } else if (s.revealed && (e.key === 'ArrowRight' || e.key === '2')) {
      e.preventDefault();
      next(true);
    }
  };
  document.addEventListener('keydown', onKey);
  app.cleanups.push(() => document.removeEventListener('keydown', onKey));
  paint();
  speakIfAuto(w.en);
  show(view, { noScroll: true });
}

function undoLastStudy() {
  const s = app.study;
  if (!s || !s.history || !s.history.length) return;
  const last = s.history.pop();
  restoreRecord(last.id, last.prevRec);
  if (!last.wasWrong) undoWrong(last.id);
  undoDailyLearned(last.id);
  app.progress = loadProgress();
  app.wrong = new Set(loadWrong());
  // 如果这个词被 push 回队列末尾（还不熟重排），把它从尾部去掉
  const tail = s.queue[s.queue.length - 1];
  if (last.index !== s.queue.length - 1 && tail && tail.id === last.id) s.queue.pop();
  s.index = last.index;
  s.solved = last.solved;
  s.revealed = app.settings.autoReveal !== false;
  persistStudy();
  renderStudy();
}

function renderStudyDone() {
  resetCleanups();
  clearStudyState();
  const back = app.study ? app.study.backTo : renderSubject;
  setTop('本组完成', app.study ? app.study.label : '', back);
  app.pageRemember = false;
  const sst = app.study;
  const rem = sst ? (sst.remembered || 0) : 0;
  const skp = sst ? (sst.skipped || 0) : 0;
  const view = el(`
    <section class="view">
      <div class="empty" style="padding-top:70px">
        <div class="big">这一组学完了</div>
        <div>记住了 ${rem} 个${skp ? `，还不熟 ${skp} 次` : ''}</div>
        <div class="study-done-line">已学 ${learnedCount(allWords())} / ${allWords().length} 词</div>
      </div>
      <div style="display:flex;flex-direction:column;gap:12px;margin-top:8px">
        <button class="btn primary" id="again">再学一组</button>
        <button class="btn ghost" id="dict">去默写</button>
        <button class="btn quiet" id="back">返回</button>
      </div>
    </section>
  `);
  const raw = app.study ? app.study.queue : allWords();
  const words = [...new Map(raw.map(w => [w.id, w])).values()];
  view.querySelector('#again').addEventListener('click', () => startStudy(words, app.study.label, app.study.backTo));
  view.querySelector('#dict').addEventListener('click', () => startDictation(words, app.study.label, 'en', back));
  view.querySelector('#back').addEventListener('click', () => back());
  show(view);
}

// ---------- 默写：选题与筛选 ----------
function normalize(s) {
  return s.toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').trim();
}

function normalizeCn(s) {
  return s.replace(/[\s，。；、/／,.;（）()]/g, '').toLowerCase().replace(/v\.?/g, '').replace(/adj\.?|adv\.?|n\.?|prep\.?|pron\.?|phr\.?/g, '');
}

// 中文释义可能是「a；b；c」，用户写出其中任意一个义项即算对
function cnAlternatives(cn) {
  return cn.split(/[；;]/).map(x => x.replace(/^(adj|adv|n|v|prep|pron|phr)\.\s*/i, '').trim()).filter(Boolean);
}

function judgeWord(w, mine, mode) {
  if (!mine.trim()) return false;
  if (mode === 'en') return normalize(mine) === normalize(w.en);
  const given = normalizeCn(mine);
  if (!given) return false;
  const alts = cnAlternatives(w.cn).map(normalizeCn);
  return alts.some(a => a && (given === a || (given.length >= 2 && (given.includes(a) || a.includes(given)))));
}

// 科学选词：错题本 > 学习中(1) > 熟悉(2) > 已掌握(3) > 未学(0)，
// 同优先级内随机；已掌握的排在未学前面（保持轮转复习）
function pickDictateBatch(words, size) {
  const rank = w => {
    if (app.wrong.has(w.id)) return 0;
    const stage = masteryOf(w);
    if (stage === STAGE.LEARNING) return 1;
    if (stage === STAGE.FAMILIAR) return 2;
    if (stage === STAGE.MASTERED) return 3;
    return 4;
  };
  const buckets = [[], [], [], [], []];
  words.forEach(w => buckets[rank(w)].push(w));
  const out = [];
  for (const b of buckets) {
    if (out.length >= size) break;
    // 同优先级内随机，避免总从同一个单元开头按顺序出
    out.push(...shuffle(b).slice(0, size - out.length));
  }
  return shuffle(out);
}

// 剩余池：优先已学过的词里还没掌握的（阶段 1/2 + 错题本），
// 全部掌握后循环已掌握的词；没有已学过的词时才退回全部单词
function buildDictationPool(words, size) {
  const learned = words.filter(w => masteryOf(w) >= STAGE.LEARNING);
  const pool = learned.length ? learned : words;
  const weak = pool.filter(w => app.wrong.has(w.id) || masteryOf(w) < STAGE.MASTERED);
  const fresh = weak.length ? weak : pool;
  const batch = pickDictateBatch(fresh, size);
  return { list: batch, pool: fresh, size, learnedOnly: learned.length > 0 };
}

function renderDictateSetup(initialSource, backTo = renderSubject, initialUnit) {
  curSubjectId = 'en';
  resetCleanups();
  refreshStats();
  setTop('默写', '一次一小批，逐题核对', backTo);

  const src = typeof initialSource === 'string' ? initialSource : null;
  const isMath = subject().id === 'math';
  const state = { source: src === 'fav' || src === 'wrong' || src === 'grade' ? src : 'unit', unit: null, mode: isMath ? 'en' : (app.settings.dictateMode || 'mix'), size: app.settings.dictateBatch ?? 10 };
  if (state.source === 'unit') state.unit = initialUnit || 1;

  const view = el(`
    <section class="view">
      <div class="pick-row">
        <button class="pick-btn" id="pickScope">
          <span class="pick-label">范围</span><span class="pick-value" id="scopeValue"></span><span class="pick-chev">${ICON.chev}</span>
        </button>
      </div>
      <div class="pick-row" style="margin-top:8px">
        ${isMath ? '' : `
        <button class="pick-btn" id="pickMode">
          <span class="pick-label">题型</span><span class="pick-value" id="modeValue"></span><span class="pick-chev">${ICON.chev}</span>
        </button>`}
        <button class="pick-btn" id="pickSize">
          <span class="pick-label">每批</span><span class="pick-value" id="sizeValue"></span><span class="pick-chev">${ICON.chev}</span>
        </button>
      </div>

      <div id="summary" class="tiny" style="margin-top:16px"></div>
      <div style="margin-top:10px">
        <button class="btn primary" id="start">开始默写</button>
      </div>
    </section>
  `);

  const summary = view.querySelector('#summary');
  const startBtn = view.querySelector('#start');

  function currentWords() {
    if (state.source === 'fav') return allWords().filter(w => app.favs.has(w.id));
    if (state.source === 'wrong') return allWords().filter(w => app.wrong.has(w.id));
    if (state.source === 'unit' && state.unit) return curUnits().find(u => u.unit === state.unit).words;
    return allWords();
  }

  function paint() {
    const srcLabel = state.source === 'fav' ? '收藏夹'
      : state.source === 'wrong' ? '错题本'
      : state.source === 'grade' ? '全部单元'
      : unitName(state.unit);
    view.querySelector('#scopeValue').textContent = srcLabel;
    if (!isMath) view.querySelector('#modeValue').textContent = state.mode === 'mix' ? '混合' : state.mode === 'en' ? '看中文写英文' : '看英文写中文';
    view.querySelector('#sizeValue').textContent = state.size === 0 ? '全部' : `${state.size} 题`;
    const words = currentWords();
    const n = words.length;
    if (!n) {
      summary.textContent = '当前范围没有单词';
      startBtn.disabled = true;
      return;
    }
    const learned = words.filter(w => masteryOf(w) >= STAGE.LEARNING).length;
    if (state.size === 0) {
      summary.textContent = `本次共 ${n} 个单词（错题和未掌握优先，混合练习）`;
      startBtn.disabled = false;
      return;
    }
    const { list } = buildDictationPool(words, state.size);
    if (!learned) {
      summary.textContent = `范围内 ${n} 词还没背过，默写会直接从全部词里出 ${list.length} 题；建议先去背单词`;
      startBtn.disabled = list.length === 0;
      return;
    }
    const weak = words.length - learned;
    const modeText = isMath ? '' : (state.mode === 'en' ? ' · 看中文写英文' : state.mode === 'cn' ? ' · 看英文写中文' : ' · 混合');
    summary.textContent = `本次出 ${list.length} 题${modeText} · 已学 ${learned} 词${weak ? `（优先出还没掌握的）` : ''}`;
    startBtn.disabled = list.length === 0;
  }

  view.querySelector('#pickScope').addEventListener('click', () => openStudyScopeSheet(state, paint));
  view.querySelector('#pickMode')?.addEventListener('click', () => {
    openPickSheet('选择题型', [
      { label: '混合', desc: '中→英与英→中混合出现', on: state.mode === 'mix', onToggle: () => { state.mode = 'mix'; app.settings = saveSettings({ dictateMode: 'mix' }); } },
      { label: '看中文写英文', desc: '中 → 英', on: state.mode === 'en', onToggle: () => { state.mode = 'en'; app.settings = saveSettings({ dictateMode: 'en' }); } },
      { label: '看英文写中文', desc: '英 → 中', on: state.mode === 'cn', onToggle: () => { state.mode = 'cn'; app.settings = saveSettings({ dictateMode: 'cn' }); } },
    ], { onClose: () => paint() });
  });
  view.querySelector('#pickSize').addEventListener('click', () => {
    openPickSheet('每批题量', [
      { label: '5 题', on: state.size === 5, onToggle: () => { state.size = 5; app.settings = saveSettings({ dictateBatch: 5 }); } },
      { label: '10 题', on: state.size === 10, onToggle: () => { state.size = 10; app.settings = saveSettings({ dictateBatch: 10 }); } },
      { label: '20 题', on: state.size === 20, onToggle: () => { state.size = 20; app.settings = saveSettings({ dictateBatch: 20 }); } },
      { label: '全部', on: state.size === 0, onToggle: () => { state.size = 0; app.settings = saveSettings({ dictateBatch: 0 }); } },
    ], { onClose: () => paint() });
  });

  startBtn.addEventListener('click', () => {
    const words = currentWords();
    if (!words.length) { toast(state.source === 'wrong' ? '错题本是空的' : '先收藏一些单词吧'); return; }
    const name = state.source === 'fav' ? '收藏夹'
      : state.source === 'wrong' ? '错题本'
      : state.source === 'unit' ? unitName(state.unit) : '全部单元';
    const { list } = state.size === 0
      ? { list: pickDictateBatch(words, words.length) }
      : buildDictationPool(words, state.size);
    const size = state.size === 0 ? 0 : state.size;
    const dirs = assignDirs(list, state.mode);
    startDictationBatch(list, words, name, state.mode, () => renderDictateSetup(state.source, backTo, state.source === 'unit' ? state.unit : null), size, state.size === 0, dirs);
  });

  paint();
  show(view);
}

// ---------- 默写：逐题作答 ----------
function startDictationBatch(list, scope, label2, mode, backTo, batchSize, allMode, fixedDirs = null) {
  app.dictation = {
    list, dirs: fixedDirs || assignDirs(list, mode),
    scope, label: label2, mode,
    index: 0, phase: 'ask', // ask | feedback
    mine: '', results: [],
    batchSize: batchSize || 0, allMode: !!allMode,
    backTo: backTo || (() => renderDictateSetup()),
  };
  renderDictation();
}

// 兼容旧入口（单词详情 / 结果页「再练错词」等直接传词列表）；fixedDirs 可保留原题方向
function startDictation(words, label2, mode = 'en', backTo, fixedDirs = null) {
  curSubjectId = 'en';
  startDictationBatch(shuffle(words), words, label2, mode, backTo, 0, true, fixedDirs);
}

// 为一批词分配方向：mode=en/cn 全部同向；mix 时约 60% 中→英、40% 英→中，且两向都出现
function assignDirs(list, mode) {
  if (mode === 'en' || mode === 'cn') return list.map(() => mode);
  const dirs = list.map(() => (Math.random() < 0.6 ? 'en' : 'cn'));
  if (list.length >= 2 && !dirs.includes('en')) dirs[0] = 'en';
  if (list.length >= 2 && !dirs.includes('cn')) dirs[dirs.length - 1] = 'cn';
  return dirs;
}

function renderDictation() {
  curSubjectId = 'en';
  resetCleanups();
  const d = app.dictation;
  if (d.index >= d.list.length) {
    renderResult(d.results, d.label, d.mode, d.backTo, d.scope, d.batchSize, d.allMode);
    return;
  }
  const w = d.list[d.index];
  const toEn = d.dirs[d.index] === 'en';
  const asking = d.phase === 'ask';
  const pct = Math.round(((d.index + 1) / d.list.length) * 100);
  const dictLabel = subject().id === 'math' ? '看点写名' : (toEn ? '中→英' : '英→中');
  setTop(d.label, `${dictLabel} · 第 ${d.index + 1}/${d.list.length} 题`, () => d.backTo());
  app.pageRemember = false;

  const promptHtml = toEn
    ? `<div class="qd-prompt">${w.pos ? `<span class="pos-tag">${esc(w.pos)}</span>` : ''}${esc(w.cn)}</div>`
    : `<div class="qd-prompt en">${esc(w.en)}</div>`;

  const view = el(`
    <section class="view no-scroll ${toEn ? '' : 'qd-cn'}">
      <div class="qd-wrap">
        <div class="bar qd-bar"><i style="width:${pct}%"></i></div>
        <div class="qd-card">
          <div class="qd-meta">
            <span>${d.index + 1} / ${d.list.length}</span>
            <button class="star ${app.favs.has(w.id) ? 'on' : ''}" id="fav" aria-label="收藏">${app.favs.has(w.id) ? ICON.starFill : ICON.star}</button>
          </div>
          <div class="qd-body">
            ${promptHtml}
            ${toEn ? '' : `<button class="speak" id="say" aria-label="发音">${ICON.sound}</button>`}
            <div class="qd-answer-line">
              <input class="qd-input" id="qdInput" placeholder="${subject().id === 'math' ? '写出知识点名' : (toEn ? '写出英文' : '写出中文')}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done">
              <button class="qd-submit" id="qdSubmit">${asking ? '提交' : '下一题'}</button>
            </div>
            <div class="qd-feedback" id="feedback"></div>
          </div>
        </div>
        <div class="qd-foot">
          ${asking ? `<button class="btn quiet" id="jump">跳过</button><button class="btn quiet" id="skip">不会，看答案</button>` : `<span></span>`}
          <button class="btn quiet" id="quit">退出</button>
        </div>
      </div>
    </section>
  `);
  const input = view.querySelector('#qdInput');
  const submitBtn = view.querySelector('#qdSubmit');
  const feedback = view.querySelector('#feedback');

  const finishOrNext = () => {
    if (d.phase === 'ask') {
      // 提交答案
      const mine = input.value;
      const dir = d.dirs[d.index];
      const correct = judgeWord(w, mine, dir);
      d.mine = mine;
      d.results.push({ w, mine, correct, dir });
      markDictation(w.id, correct, dir);
      app.progress = loadProgress();
      app.wrong = new Set(loadWrong());
      d.phase = 'feedback';
      renderDictation();
      return;
    }
    d.phase = 'ask';
    d.mine = '';
    d.index += 1;
    renderDictation();
  };

  submitBtn.addEventListener('click', finishOrNext);
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      finishOrNext();
    }
  });
  view.querySelector('#skip')?.addEventListener('click', () => {
    const mine = input.value;
    d.mine = mine;
    d.results.push({ w, mine, correct: false, skipped: true, dir: d.dirs[d.index] });
    markDictation(w.id, false, d.dirs[d.index]);
    app.progress = loadProgress();
    app.wrong = new Set(loadWrong());
    d.phase = 'feedback';
    renderDictation();
  });
  view.querySelector('#jump')?.addEventListener('click', () => {
    d.phase = 'ask';
    d.mine = '';
    d.index += 1;
    renderDictation();
  });
  view.querySelector('#quit').addEventListener('click', () => {
    if (!window.confirm('退出本次默写？已做的题会保留成绩')) return;
    d.backTo();
  });
  view.querySelector('#say')?.addEventListener('click', () => speak(w.en));
  view.querySelector('#fav').addEventListener('click', e => {
    const on = toggleFavorite(w.id);
    app.favs = loadFavorites();
    e.currentTarget.classList.toggle('on', on);
    e.currentTarget.innerHTML = on ? ICON.starFill : ICON.star;
    toast(on ? '已加入收藏夹' : '已移出收藏夹');
  });

  if (d.phase === 'feedback') {
    const r = d.results[d.results.length - 1];
    const toEnNow = (r.dir || d.dirs[d.index]) === 'en';
    feedback.innerHTML = `
      <div class="fb ${r.correct ? 'ok' : 'bad'}">
        <span class="fb-mark">${r.correct ? '✓ 正确' : (r.skipped ? '看了答案' : '✗ 写错了')}</span>
        ${toEnNow ? '' : `<span class="fb-answer">${esc(w.en)}</span>`}
      </div>
      <div class="fb-answer-line">
        <span class="fb-label">答案</span>
        <span class="fb-answer ${toEnNow ? 'en' : ''}">${toEnNow ? esc(w.en) : esc(w.cn)}</span>
        ${w.ph ? `<span class="fb-ph">${esc(w.ph)}</span>` : ''}
        <button class="speak" id="fbSpeak" aria-label="发音">${ICON.sound}</button>
      </div>
      ${toEnNow && r.mine.trim() ? `<div class="fb-mine">你写的是：${esc(r.mine)}</div>` : ''}
    `;
    feedback.querySelector('#fbSpeak')?.addEventListener('click', () => speak(w.en));
    input.disabled = true;
    input.value = r.mine;
    input.classList.add(r.correct ? 'ok' : 'bad');
    submitBtn.textContent = '下一题';
    submitBtn.classList.add('go');
    // 反馈时按回车/空格也能进下一题
    const onFbKey = e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); finishOrNext(); }
    };
    document.addEventListener('keydown', onFbKey);
    app.cleanups.push(() => document.removeEventListener('keydown', onFbKey));
    submitBtn.focus();
  } else {
    input.value = d.mine || '';
    input.focus();
  }

  show(view, { noScroll: true });
  if (d.phase === 'ask') {
    // 自动聚焦需在 DOM 插入后
    setTimeout(() => input.focus(), 0);
  }
}

// ---------- 默写：结果 ----------
function renderResult(results, name, mode, backTo = renderDictateSetup, scope = null, batchSize = 0, allMode = false) {
  curSubjectId = 'en';
  resetCleanups();
  const total = results.length || 1;
  const ok = results.filter(r => r.correct).length;
  const pct = Math.round((ok / total) * 100);
  const wrong = results.filter(r => !r.correct);
  const dirOf = r => r.dir || (mode === 'cn' ? 'cn' : 'en');

  setTop('本批结果', name, backTo);
  app.pageRemember = false;

  const view = el(`
    <section class="view">
      <div class="score-hero">
        <div class="pct">${pct}<span>%</span></div>
        <div class="sub">答对 ${ok} · 答错 ${results.length - ok} · 共 ${results.length} 题</div>
        <div class="bar"><i style="width:${pct}%"></i></div>
      </div>

      <div class="section-label"><h2>${wrong.length ? '错过的词' : '全部正确'}</h2></div>
      <div class="card" id="wrongList"></div>

      <div style="display:flex;flex-direction:column;gap:12px;margin-top:22px">
        <button class="btn primary" id="nextBatch">${scope && scope.length ? '再来一批' : '再默写一遍'}</button>
        <button class="btn ghost" id="retryWrong">只练错词</button>
        <button class="btn quiet" id="home">返回</button>
      </div>
    </section>
  `);
  const list = view.querySelector('#wrongList');
  if (!wrong.length) {
    list.appendChild(el('<div class="row"><div class="grow"><div class="name">这一批全对了，做得很好。</div><div class="meta">错题本里对应的词也已移出</div></div></div>'));
  }
  wrong.forEach(r => {
    const toEn = dirOf(r) === 'en';
    const row = el(`
      <div class="result-item">
        <div class="grow">
          <div class="ans ok">${toEn ? esc(r.w.en) : esc(r.w.cn)}</div>
          <div class="cn">${toEn ? esc(r.w.cn) : esc(r.w.en)}${r.w.ph ? ` · ${esc(r.w.ph)}` : ''}</div>
        </div>
        <div class="mine">${esc(r.mine || '未填写')}</div>
        <button class="speak" aria-label="发音">${ICON.sound}</button>
      </div>
    `);
    row.querySelector('.speak').addEventListener('click', (e) => { e.stopPropagation(); speak(r.w.en); });
    row.addEventListener('click', () => startDictation([r.w], r.w.en, dirOf(r), () => renderResult(results, name, mode, backTo, scope, batchSize, allMode), [dirOf(r)]));
    list.appendChild(row);
  });

  view.querySelector('#nextBatch').addEventListener('click', () => {
    refreshStats();
    if (scope && scope.length) {
      if (allMode || !batchSize) {
        startDictationBatch(shuffle(scope), scope, name, mode, backTo, 0, true);
      } else {
        const { list: next } = buildDictationPool(scope, batchSize);
        startDictationBatch(next, scope, name, mode, backTo, batchSize, false);
      }
    } else {
      startDictation(results.map(r => r.w), name, mode, backTo);
    }
  });
  const retry = view.querySelector('#retryWrong');
  retry.disabled = !wrong.length;
  retry.addEventListener('click', () => {
    const wrongResults = wrong.map(r => ({ w: r.w, dir: dirOf(r) }));
    startDictationBatch(
      wrongResults.map(r => r.w),
      scope || wrongResults.map(r => r.w),
      '错词', 'mix', backTo, 0, true,
      wrongResults.map(r => r.dir),
    );
  });
  view.querySelector('#home').addEventListener('click', () => backTo());
  show(view);
}

// ---------- 试卷模式 ----------
const DEFAULT_PAPER_CFG = { subject: 'math', mathCount: 10, mathChapters: [], mathLevel: 'all', enCount: 10, enSource: 'grade', enUnits: [], enMode: 'mix' };
let paperCfg = { ...DEFAULT_PAPER_CFG, ...(loadPaperConfig() || {}) };
if (!Array.isArray(paperCfg.mathChapters)) paperCfg.mathChapters = [];
if (!Array.isArray(paperCfg.enUnits)) paperCfg.enUnits = [];

function paperMathPool(cfg) {
  const levelOk = q => cfg.mathLevel === 'all' || (cfg.mathLevel === 'basic' ? (q.level || 1) <= 2 : (q.level || 1) >= 3);
  return mathAllQuestions().filter(q => (!cfg.mathChapters.length || cfg.mathChapters.includes(q.chapter)) && levelOk(q));
}

function paperEnPool(cfg) {
  const all = SUBJECTS.en.units.flatMap(u => u.words);
  if (cfg.enSource === 'fav') return all.filter(w => app.favs.has(w.id));
  if (cfg.enSource === 'wrong') return all.filter(w => app.wrong.has(w.id));
  if (cfg.enSource === 'unit') return cfg.enUnits.length ? all.filter(w => cfg.enUnits.includes(w.unit)) : [];
  return all;
}

function buildMathPaper(cfg) {
  const pool = paperMathPool(cfg);
  const n = Math.min(cfg.mathCount, pool.length);
  if (!n) return [];
  const choices = shuffle(pool.filter(q => (q.type || 'choice') !== 'fill'));
  const fills = shuffle(pool.filter(q => q.type === 'fill'));
  const wantChoice = Math.min(choices.length, Math.round(n * 0.6));
  const wantFill = Math.min(fills.length, n - wantChoice);
  let picked = [...choices.slice(0, wantChoice), ...fills.slice(0, wantFill)];
  if (picked.length < n) {
    const used = new Set(picked.map(q => q.id));
    picked = picked.concat(shuffle(pool.filter(q => !used.has(q.id))).slice(0, n - picked.length));
  }
  // 像真试卷一样：选择题在前、填空在后，大题内部乱序
  const c = shuffle(picked.filter(q => (q.type || 'choice') !== 'fill'));
  const f = shuffle(picked.filter(q => q.type === 'fill'));
  return [...c, ...f];
}

function buildEnPaper(cfg) {
  const pool = paperEnPool(cfg);
  return shuffle(pool).slice(0, Math.min(cfg.enCount, pool.length));
}

function fmtDuration(sec) {
  const s = Math.max(0, Math.round(sec || 0));
  const m = Math.floor(s / 60);
  return m ? `${m} 分 ${s % 60} 秒` : `${s} 秒`;
}

function makePaperFromCfg(cfg) {
  if (cfg.subject === 'en') {
    const list = buildEnPaper(cfg);
    if (!list.length) return null;
    const rawDirs = assignDirs(list, cfg.enMode);
    // 像真试卷一样：英译中在前、中译英在后
    const grouped = list.map((w, i) => ({ w, dir: rawDirs[i] }))
      .sort((a, b) => (a.dir === b.dir ? 0 : a.dir === 'cn' ? -1 : 1));
    return {
      subject: 'en', label: `英语随机卷 · ${list.length} 题`,
      list: grouped.map(x => x.w), dirs: grouped.map(x => x.dir), answers: list.map(() => ''),
      index: 0, startedAt: Date.now(),
      config: { subject: 'en', enCount: cfg.enCount, enSource: cfg.enSource, enUnits: [...cfg.enUnits], enMode: cfg.enMode },
    };
  }
  const list = buildMathPaper(cfg);
  if (!list.length) return null;
  return {
    subject: 'math', label: `数学随机卷 · ${list.length} 题`, list, dirs: [],
    answers: list.map(() => ''), index: 0, startedAt: Date.now(),
    config: { subject: 'math', mathCount: cfg.mathCount, mathChapters: [...cfg.mathChapters], mathLevel: cfg.mathLevel },
  };
}

function startPaper(paper) {
  if (!paper.works) paper.works = paper.list.map(() => '');
  app.paper = paper;
  persistPaperDraft(paper);
  renderPaperQuestion();
}

// 未完成的试卷：保存作答，下次可继续
function persistPaperDraft(p = app.paper) {
  if (!p) return;
  savePaperDraft({
    subject: p.subject,
    label: p.label,
    ids: p.list.map(x => x.id),
    dirs: p.dirs || [],
    answers: p.answers || [],
    works: p.works || [],
    elapsed: Math.max(0, Math.floor((Date.now() - (p.startedAt || Date.now())) / 1000)),
    config: p.config || null,
  });
}

function resumePaperDraft(draft, backTo) {
  const pool = draft.subject === 'en'
    ? SUBJECTS.en.units.flatMap(u => u.words)
    : mathAllQuestions();
  const map = new Map(pool.map(x => [x.id, x]));
  const list = (draft.ids || []).map(id => map.get(id)).filter(Boolean);
  if (!list.length || list.length !== draft.ids.length) {
    clearPaperDraft();
    toast('未完成的试卷已失效');
    renderTab('paper');
    return;
  }
  const answers = Array.isArray(draft.answers) && draft.answers.length === list.length ? draft.answers.slice() : list.map(() => '');
  const works = Array.isArray(draft.works) && draft.works.length === list.length ? draft.works.slice() : list.map(() => '');
  const elapsed = Math.max(0, Number(draft.elapsed) || 0);
  const paper = {
    subject: draft.subject,
    label: draft.label || `${draft.subject === 'math' ? '数学' : '英语'}随机卷 · ${list.length} 题`,
    list,
    dirs: Array.isArray(draft.dirs) ? draft.dirs : [],
    answers,
    works,
    index: 0,
    startedAt: Date.now() - elapsed * 1000,
    config: draft.config || null,
  };
  // 只有明确传了来源页（如从首页恢复）才覆盖；从试卷页恢复保持默认（返回试卷页）
  if (typeof backTo === 'function') paper.backTo = backTo;
  startPaper(paper);
}

function renderPaperSetup() {
  resetCleanups();
  refreshStats();
  const cfg = paperCfg;
  const draft = loadPaperDraft();
  setTop('试卷', '随机组卷 · 最后统一判分');
  const view = el(`
    <section class="view paper-view">
      ${draft ? `
      <div class="card paper-resume" id="paperResumeCard">
        <div class="paper-resume-head">
          <div class="grow">
            <div class="name">继续未完成的试卷</div>
            <div class="meta">${esc(draft.label || (draft.subject === 'math' ? '数学卷' : '英语卷'))} · 已答 ${(draft.answers || []).filter(a => String(a || '').trim()).length}/${draft.ids.length} 题${draft.elapsed ? ` · 已用时 ${fmtDuration(draft.elapsed)}` : ''}</div>
          </div>
        </div>
        <div class="paper-resume-actions">
          <button class="btn ghost" id="dropPaper">放弃</button>
          <button class="btn primary" id="resumePaper">继续作答</button>
        </div>
      </div>` : ''}
      <div class="seg paper-subj" id="paperSubj">
        <button class="${cfg.subject === 'math' ? 'on' : ''}" data-s="math">数学卷</button>
        <button class="${cfg.subject === 'en' ? 'on' : ''}" data-s="en">英语卷</button>
      </div>
      <div id="paperCfg"></div>
      <div class="paper-preview" id="paperPreview"></div>
      <div style="margin-top:12px"><button class="btn primary" id="paperStart">生成试卷</button></div>
      <div class="section-label"><h2>最近试卷</h2><span class="tiny">保留最近 15 份</span></div>
      <div id="paperHistory"></div>
    </section>
  `);
  const cfgBox = view.querySelector('#paperCfg');
  const preview = view.querySelector('#paperPreview');
  const startBtn = view.querySelector('#paperStart');
  // 配置每次变更后立即保存，切 Tab / 重进试卷页都能保留
  const persistCfg = () => {
    const snap = { ...cfg, mathChapters: [...cfg.mathChapters], enUnits: [...cfg.enUnits] };
    paperCfg = { ...snap };
    savePaperConfig(snap);
  };

  view.querySelectorAll('#paperSubj button').forEach(b => {
    b.addEventListener('click', () => {
      view.querySelectorAll('#paperSubj button').forEach(x => x.classList.toggle('on', x === b));
      cfg.subject = b.dataset.s;
      persistCfg();
      paintCfg();
    });
  });

  function updatePreview() {
    let n = 0, extra = '';
    if (cfg.subject === 'math') {
      const list = buildMathPaper(cfg);
      n = list.length;
      if (n) {
        const nc = list.filter(q => (q.type || 'choice') !== 'fill').length;
        const lv = cfg.mathLevel === 'all' ? '全部难度' : cfg.mathLevel === 'basic' ? '基础到常规' : '进阶到挑战';
        extra = `选择 ${nc} · 填空 ${n - nc} · ${lv}`;
      } else {
        extra = '这个范围里没有题，换个章节或难度试试';
      }
    } else {
      const pool = paperEnPool(cfg);
      n = Math.min(cfg.enCount, pool.length);
      if (n) {
        extra = cfg.enMode === 'mix' ? '中英混合' : cfg.enMode === 'en' ? '中 → 英' : '英 → 中';
      } else {
        extra = cfg.enSource === 'unit' ? '先选至少一个单元' : '这个范围里没有单词';
      }
    }
    preview.innerHTML = n
      ? `<span>本次试卷 <b>${n}</b> 题</span><span class="tiny">${extra}</span>`
      : `<span class="tiny">${extra}</span>`;
    startBtn.disabled = n === 0;
    startBtn.textContent = n ? `生成试卷（${n} 题）` : '生成试卷';
  }

  function openPick(title, options, isMulti) {
    closePickSheets();
    openPickSheet(title, options, isMulti ? { multi: true, onChange: updatePreview, onClose: paintCfg } : { onClose: paintCfg });
  }

  function paintCfg() {
    cfgBox.innerHTML = '';
    let box;
    if (cfg.subject === 'math') {
      box = el(`<div class="pick-row paper-pick-row">
        <button class="pick-btn" id="pickChapters"><span class="pick-label">章节</span><span class="pick-value">${cfg.mathChapters.length ? `${cfg.mathChapters.length} 个章` : '全部'}</span><span class="pick-chev">${ICON.chev}</span></button>
        <button class="pick-btn" id="pickCount"><span class="pick-label">题量</span><span class="pick-value">${cfg.mathCount} 题</span><span class="pick-chev">${ICON.chev}</span></button>
        <button class="pick-btn" id="pickLevel"><span class="pick-label">难度</span><span class="pick-value">${cfg.mathLevel === 'all' ? '全部' : cfg.mathLevel === 'basic' ? '基础到常规' : '进阶到挑战'}</span><span class="pick-chev">${ICON.chev}</span></button>
      </div>`);
      box.querySelector('#pickChapters').addEventListener('click', () => {
        openPick('选择章节（多选）', mathQuiz.map(c => ({
          label: `第 ${c.chapter} 章 ${c.title}`, on: cfg.mathChapters.includes(c.chapter),
          onToggle: () => { const i = cfg.mathChapters.indexOf(c.chapter); if (i >= 0) cfg.mathChapters.splice(i, 1); else cfg.mathChapters.push(c.chapter); persistCfg(); updatePreview(); },
        })), true);
      });
      box.querySelector('#pickCount').addEventListener('click', () => {
        openPick('选择题量', [10, 15, 20].map(n => ({
          label: `${n} 题`, on: cfg.mathCount === n,
          onToggle: () => { cfg.mathCount = n; persistCfg(); },
        })), false);
      });
      box.querySelector('#pickLevel').addEventListener('click', () => {
        openPick('选择难度', [['all', '全部'], ['basic', '基础到常规'], ['advanced', '进阶到挑战']].map(([v, name]) => ({
          label: name, on: cfg.mathLevel === v,
          onToggle: () => { cfg.mathLevel = v; persistCfg(); },
        })), false);
      });
    } else {
      const srcName = { grade: '全年级', unit: cfg.enUnits.length ? `按单元（${cfg.enUnits.length} 个）` : '按单元', fav: '收藏夹', wrong: '错题本' }[cfg.enSource];
      box = el(`<div class="pick-row paper-pick-row">
        <button class="pick-btn" id="pickScope"><span class="pick-label">范围</span><span class="pick-value">${srcName}</span><span class="pick-chev">${ICON.chev}</span></button>
        <button class="pick-btn" id="pickEnCount"><span class="pick-label">题量</span><span class="pick-value">${cfg.enCount} 题</span><span class="pick-chev">${ICON.chev}</span></button>
        <button class="pick-btn" id="pickMode"><span class="pick-label">题型</span><span class="pick-value">${cfg.enMode === 'mix' ? '混合' : cfg.enMode === 'en' ? '中 → 英' : '英 → 中'}</span><span class="pick-chev">${ICON.chev}</span></button>
      </div>`);
      box.querySelector('#pickScope').addEventListener('click', () => {
        const opts = [
          { label: '全年级', on: cfg.enSource === 'grade', onToggle: () => { cfg.enSource = 'grade'; persistCfg(); } },
          { label: '按单元（多选）', on: cfg.enSource === 'unit', onToggle: () => { cfg.enSource = 'unit'; persistCfg(); setTimeout(() => document.querySelector('#pickUnits')?.click(), 0); } },
          { label: '收藏夹', on: cfg.enSource === 'fav', onToggle: () => { cfg.enSource = 'fav'; persistCfg(); } },
          { label: '错题本', on: cfg.enSource === 'wrong', onToggle: () => { cfg.enSource = 'wrong'; persistCfg(); } },
        ];
        openPick('选择范围', opts, false);
      });
      if (cfg.enSource === 'unit') {
        const unitRow = el(`<button class="pick-btn pick-unit-btn" id="pickUnits"><span class="pick-label">单元</span><span class="pick-value">${cfg.enUnits.length ? cfg.enUnits.sort((a,b)=>a-b).map(u => `Unit ${u}`).join('、') : '未选择'}</span><span class="pick-chev">${ICON.chev}</span></button>`);
        unitRow.addEventListener('click', () => {
          openPick('选择单元（多选）', SUBJECTS.en.units.map(u => ({
            label: `Unit ${u.unit} ${u.title}`, desc: `${u.words.length} 词`, on: cfg.enUnits.includes(u.unit),
            onToggle: () => { const i = cfg.enUnits.indexOf(u.unit); if (i >= 0) cfg.enUnits.splice(i, 1); else cfg.enUnits.push(u.unit); persistCfg(); },
          })), true);
        });
        box.appendChild(unitRow);
      }
      box.querySelector('#pickEnCount').addEventListener('click', () => {
        openPick('选择题量', [10, 15, 20].map(n => ({
          label: `${n} 题`, on: cfg.enCount === n,
          onToggle: () => { cfg.enCount = n; persistCfg(); },
        })), false);
      });
      box.querySelector('#pickMode').addEventListener('click', () => {
        openPick('选择题型', [['mix', '混合'], ['en', '中 → 英'], ['cn', '英 → 中']].map(([v, name]) => ({
          label: name, on: cfg.enMode === v,
          onToggle: () => { cfg.enMode = v; persistCfg(); },
        })), false);
      });
    }
    cfgBox.appendChild(box);
    updatePreview();
  }

  const histBox = view.querySelector('#paperHistory');
  const papers = loadPapers();
  if (!papers.length) {
    histBox.appendChild(el(`<div class="card"><div class="row"><div class="grow"><div class="meta">还没有做过试卷，选好配置点上面按钮生成第一套。</div></div></div></div>`));
  } else {
    const card = el('<div class="card" id="paperHist"></div>');
    papers.forEach(p => {
      const pct = Math.round((p.correct / (p.total || 1)) * 100);
      const d = new Date(p.at);
      const dateStr = `${d.getMonth() + 1} 月 ${d.getDate()} 日 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      const row = el(`
        <button class="row">
          <div class="unit-badge">${p.subject === 'math' ? '∑' : 'Aa'}</div>
          <div class="grow">
            <div class="name">${esc(p.label)}</div>
            <div class="meta">${dateStr} · 对 ${p.correct}/${p.total} · 用时 ${fmtDuration(p.duration || 0)}</div>
          </div>
          <div class="paper-hist-pct ${pct >= 80 ? 'good' : pct >= 60 ? '' : 'low'}">${pct}%</div>
          <div class="chev">${ICON.chev}</div>
        </button>`);
      row.addEventListener('click', () => renderPaperResult(p, { fresh: false }));
      card.appendChild(row);
    });
    histBox.appendChild(card);
  }

  view.querySelector('#resumePaper')?.addEventListener('click', () => {
    const d = loadPaperDraft();
    if (d) resumePaperDraft(d);
  });
  view.querySelector('#dropPaper')?.addEventListener('click', () => {
    if (!window.confirm('放弃这份未完成的试卷？')) return;
    clearPaperDraft();
    toast('已放弃未完成的试卷');
    renderPaperSetup();
  });
  startBtn.addEventListener('click', () => {
    if (loadPaperDraft()) {
      if (!window.confirm('开始新试卷将放弃未完成的试卷，确定继续？')) return;
      clearPaperDraft();
    }
    const paper = makePaperFromCfg(paperCfg);
    if (!paper) { toast('这个范围内没有可用的题'); return; }
    startPaper(paper);
  });
  paintCfg();
  // 首次进入即使没改任何控件，也把默认配置落盘，切 Tab/reload 后保持一致
  persistCfg();
  show(view);
  showTabbar('paper');
}

const PAPER_CN_NUM = ['一', '二', '三', '四', '五', '六', '七', '八'];

function paperSectionMeta(sec, subject) {
  if (subject === 'math') {
    return sec.key === 'fill'
      ? { name: '填空题', hint: '把答案写在横线上' }
      : { name: '选择题', hint: '把正确选项的字母写在题号后' };
  }
  return sec.key === 'cn'
    ? { name: '英译中', hint: '写出下列单词的中文意思' }
    : { name: '中译英', hint: '写出下列中文对应的英文单词' };
}

function renderPaperQuestion() {
  resetCleanups();
  const p = app.paper;
  if (!p) { renderTab('paper'); return; }
  const isMath = p.subject === 'math';
  const total = p.list.length;
  const subjectName = isMath ? '数学' : '英语';
  const answeredCount = p.answers.filter(a => String(a || '').trim()).length;
  const paperBack = typeof p.backTo === 'function' ? p.backTo : () => renderTab('paper');
  setTop(`${subjectName}考试`, `共 ${total} 题 · 交卷后统一判分`, () => {
    if (window.confirm('退出本场考试？作答已自动保存，稍后可继续。')) { persistPaperDraft(p); app.paper = null; paperBack(); }
  });
  app.pageRemember = false;

  // 像真试卷一样分大题：数学 选择→填空；英语 英译中→中译英（list 生成时已排好序）
  const sections = [];
  p.list.forEach((item, i) => {
    const key = isMath ? (item.type === 'fill' ? 'fill' : 'choice') : p.dirs[i];
    let sec = sections[sections.length - 1];
    if (!sec || sec.key !== key) { sec = { key, items: [] }; sections.push(sec); }
    sec.items.push(i);
  });

  let qNo = 0;
  const sectionsHtml = sections.map((sec, si) => {
    const meta = paperSectionMeta(sec, p.subject);
    const qsHtml = sec.items.map(i => {
      const item = p.list[i];
      const mine = p.answers[i] || '';
      qNo += 1;
      if (isMath) {
        if (sec.key === 'fill') {
          const isWord = item.tag === '应用题';
          return `
            <div class="paper-q" id="pq-${i}">
              <div class="pq-line">
                <span class="pq-num">${qNo}.</span>
                <span class="pq-text">${esc(prettyMath(item.stem))}</span>
                ${item.tag ? `<span class="q-tag">${esc(item.tag)}</span>` : ''}
              </div>
              ${item.fig ? `<div class="q-fig paper-fig">${item.fig}</div>` : ''}
              ${isWord ? `
              <div class="work-block paper-work-block">
                <div class="work-label">解：</div>
                <textarea class="work-input paper-work-input" data-wi="${i}" rows="4" placeholder="写出解题过程：设未知数、列方程、求解……（过程不判分）">${esc((p.works && p.works[i]) || '')}</textarea>
              </div>` : ''}
              <div class="paper-answer-row">
                <span class="paper-answer-label">${isWord ? '答：' : ''}</span>
                <input class="paper-input" data-i="${i}" value="${esc(mine)}" placeholder="${isWord ? '写出最终答案' : '写在横线上'}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done">
              </div>
              <button class="pq-draft" data-i="${i}">${isWord ? '全屏写 / 画图' : '草稿纸'}</button>
            </div>`;
        }
        return `
          <div class="paper-q" id="pq-${i}">
            <div class="pq-line">
              <span class="pq-num">${qNo}.</span>
              <span class="pq-text">${esc(prettyMath(item.stem))}${item.tag ? ` <span class="q-tag">${esc(item.tag)}</span>` : ''}</span>
            </div>
            ${item.fig ? `<div class="q-fig paper-fig">${item.fig}</div>` : ''}
            <div class="paper-options">
              ${item.options.map((o, j) => {
                const L = 'ABCD'[j];
                return `<button class="paper-opt ${mine === L ? 'sel' : ''}" data-i="${i}" data-opt="${L}"><span class="po-letter">${L}</span><span class="po-text">${esc(o)}</span></button>`;
              }).join('')}
            </div>
            <button class="pq-draft" data-i="${i}">草稿纸</button>
          </div>`;
      }
      if (sec.key === 'cn') {
        return `
          <div class="paper-q" id="pq-${i}">
            <div class="pq-line paper-en-line">
              <span class="pq-num">${qNo}.</span>
              <span class="pq-en">${esc(item.en)}${item.ph ? `<span class="ph">${esc(item.ph)}</span>` : ''}</span>
              <button class="speak paper-speak" data-en="${esc(item.en)}" aria-label="发音">${ICON.sound}</button>
            </div>
            <div class="paper-answer-row">
              <span class="paper-answer-label">答：</span>
              <input class="paper-input" data-i="${i}" value="${esc(mine)}" placeholder="写出中文意思" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done">
            </div>
            <button class="pq-speak" data-en="${esc(item.en)}">播放发音</button>
          </div>`;
      }
      return `
        <div class="paper-q" id="pq-${i}">
          <div class="pq-line">
            <span class="pq-num">${qNo}.</span>
            <span class="pq-text">${item.pos ? `<span class="pos-tag">${esc(item.pos)}</span>` : ''}${esc(item.cn)}</span>
          </div>
          <div class="paper-answer-row">
            <span class="paper-answer-label">答：</span>
            <input class="paper-input" data-i="${i}" value="${esc(mine)}" placeholder="写出英文单词" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done">
          </div>
          <button class="pq-speak" data-en="${esc(item.en)}">播放发音</button>
        </div>`;
    }).join('');
    return `
      <section class="paper-section">
        <h3 class="paper-sec-title">${PAPER_CN_NUM[si] || (si + 1)}、${meta.name}<small>（共 ${sec.items.length} 题）· ${meta.hint}</small></h3>
        ${qsHtml}
      </section>`;
  }).join('');

  const view = el(`
    <section class="view paper-exam-view">
      <div class="exam-paper">
        <header class="paper-head-block">
          <div class="paper-school">九年级上册 · 人教版（2024）</div>
          <h2 class="exam-title">${subjectName}随机测试卷</h2>
          <div class="paper-info">共 ${total} 题 · 满分 100 分 · 建议用时 ${Math.max(10, Math.ceil(total * 1.5))} 分钟</div>
          <div class="paper-fields">
            <span>姓名<em></em></span><span>班级<em></em></span><span>得分<em></em></span>
          </div>
        </header>
        ${sectionsHtml}
        <div class="paper-end">— 试卷结束 —</div>
      </div>
      <div class="paper-foot">
        ${isMath ? `<div class="paper-keys" id="paperKeys">
          ${['²', '³', '√', '%', '/', '(', ')', '−', 'x'].map(k => `<button class="fill-key" type="button" data-k="${k}">${k}</button>`).join('')}
        </div>` : ''}
        <div class="paper-bar">
          <span class="paper-timer" id="paperTimer">00:00</span>
          <span class="tiny" id="paperAnswered">已答 ${answeredCount}/${total}</span>
          ${isMath ? `<button class="paper-bar-btn" id="paperDraft">草稿</button>` : ''}
          <button class="paper-bar-btn" id="openSheet">答题卡</button>
          <button class="btn primary paper-submit" id="submitPaper">交卷</button>
        </div>
      </div>
    </section>
  `);

  let lastInput = null;
  const updateAnswered = () => {
    const n = p.answers.filter(a => String(a || '').trim()).length;
    const node = view.querySelector('#paperAnswered');
    if (node) node.textContent = `已答 ${n}/${total}`;
  };
  const autoGrow = (ta) => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 480) + 'px'; };
  view.querySelectorAll('.paper-work-input').forEach(ta => {
    ta.addEventListener('input', () => {
      p.works[Number(ta.dataset.wi)] = ta.value;
      persistPaperDraft(p);
      autoGrow(ta);
    });
  });
  view.querySelectorAll('.paper-input').forEach(inp => {
    inp.addEventListener('input', () => {
      p.answers[Number(inp.dataset.i)] = inp.value;
      persistPaperDraft(p);
      updateAnswered();
    });
    inp.addEventListener('focus', () => {
      lastInput = inp;
      setTimeout(() => document.querySelector(`#pq-${inp.dataset.i}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 120);
    });
    inp.addEventListener('keydown', e => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      const next = view.querySelector(`.paper-input[data-i="${Number(inp.dataset.i) + 1}"]`);
      if (next) next.focus();
      else view.querySelector('#submitPaper')?.click();
    });
  });
  view.querySelectorAll('.paper-opt').forEach(b => {
    b.addEventListener('click', () => {
      const qi = Number(b.dataset.i);
      p.answers[qi] = b.dataset.opt;
      view.querySelectorAll(`.paper-opt[data-i="${qi}"]`).forEach(x => x.classList.toggle('sel', x === b));
      persistPaperDraft(p);
      updateAnswered();
    });
  });
  view.querySelectorAll('.paper-speak, .pq-speak').forEach(b => b.addEventListener('click', () => speak(b.dataset.en)));
  view.querySelectorAll('#paperKeys .fill-key').forEach(b => {
    b.addEventListener('mousedown', e => e.preventDefault());
    b.addEventListener('click', () => {
      const inp = lastInput || view.querySelector('.paper-input');
      if (!inp) return;
      const k = b.dataset.k;
      const start = inp.selectionStart ?? inp.value.length;
      const end = inp.selectionEnd ?? start;
      inp.value = inp.value.slice(0, start) + k + inp.value.slice(end);
      const pos = start + k.length;
      inp.focus();
      try { inp.setSelectionRange(pos, pos); } catch {}
      inp.dispatchEvent(new Event('input', { bubbles: true }));
    });
  });
  const openPaperDraft = (i) => {
    const it = p.list[i];
    const isWord = it.tag === '应用题';
    openDraftPad(it, {
      title: isWord ? '应用题 · 解答区' : `第 ${i + 1} 题 · 草稿纸`,
      stem: it.stem || it.en || it.cn,
      fig: it.fig,
      startTab: isWord ? 'text' : 'draw',
      hint: isWord ? '写解题过程；最终答案填在试卷的「答：」里' : '画图、列式都可以，草稿不判分',
      getText: isWord ? () => (p.works[i] || '') : null,
      setText: isWord ? (v) => {
        p.works[i] = v;
        persistPaperDraft(p);
        const ta = view.querySelector(`.paper-work-input[data-wi="${i}"]`);
        if (ta) { ta.value = v; autoGrow(ta); }
      } : null,
    });
  };
  view.querySelectorAll('.pq-draft').forEach(b => {
    b.addEventListener('click', () => openPaperDraft(Number(b.dataset.i)));
  });
  view.querySelector('#paperDraft')?.addEventListener('click', () => {
    const qNodes = [...view.querySelectorAll('.paper-q')];
    if (!qNodes.length) return;
    const mid = view.getBoundingClientRect().top + view.clientHeight / 2;
    let best = qNodes[0], bestD = Infinity;
    qNodes.forEach(node => {
      const r = node.getBoundingClientRect();
      const d = Math.abs((r.top + r.bottom) / 2 - mid);
      if (d < bestD) { bestD = d; best = node; }
    });
    openPaperDraft(Number(best.id.slice(3)));
  });
  view.querySelector('#submitPaper')?.addEventListener('click', submitPaper);
  view.querySelector('#openSheet')?.addEventListener('click', openPaperSheet);

  const tick = () => {
    const s = Math.floor((Date.now() - p.startedAt) / 1000);
    const node = view.querySelector('#paperTimer');
    if (node) node.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    if (s > 0 && s % 10 === 0) persistPaperDraft(p);
  };
  tick();
  const iv = setInterval(tick, 1000);
  app.cleanups.push(() => clearInterval(iv));
  show(view);
  view.querySelectorAll('.paper-work-input').forEach(autoGrow);
}

function openPaperSheet() {
  const p = app.paper;
  if (!p) return;
  document.querySelector('.paper-sheet')?.remove();
  const filled = p.answers.filter(a => String(a || '').trim()).length;
  const sheet = el(`
    <div class="goal-sheet paper-sheet">
      <div class="goal-sheet-inner">
        <div class="goal-sheet-title">答题卡 · 已答 ${filled}/${p.list.length}</div>
        <div class="paper-sheet-grid">
          ${p.list.map((_, i) => `<button class="paper-no ${String(p.answers[i] || '').trim() ? 'done' : ''}" data-i="${i}">${i + 1}</button>`).join('')}
        </div>
        <div class="paper-sheet-actions">
          <button class="btn ghost" id="sheetClose">继续答题</button>
          <button class="btn primary" id="sheetSubmit">交卷</button>
        </div>
      </div>
    </div>
  `);
  document.body.appendChild(sheet);
  sheet.addEventListener('click', e => { if (e.target === sheet) sheet.remove(); });
  sheet.querySelectorAll('.paper-no').forEach(b => {
    b.addEventListener('click', () => {
      const i = Number(b.dataset.i);
      sheet.remove();
      document.querySelector(`#pq-${i}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
  sheet.querySelector('#sheetClose').addEventListener('click', () => sheet.remove());
  sheet.querySelector('#sheetSubmit').addEventListener('click', () => { sheet.remove(); submitPaper(); });
}

function submitPaper() {
  const p = app.paper;
  if (!p) return;
  const unanswered = p.answers.filter(a => !String(a || '').trim()).length;
  if (unanswered && !window.confirm(`还有 ${unanswered} 题没答，确定交卷？`)) return;
  const duration = Math.round((Date.now() - p.startedAt) / 1000);
  const results = [];
  let correctCount = 0;
  p.list.forEach((item, i) => {
    const mine = String(p.answers[i] || '').trim();
    if (p.subject === 'math') {
      const isFill = item.type === 'fill';
      const isRight = mine ? (isFill ? judgeMathFill(item, mine) : mine.toUpperCase() === item.answer) : false;
      applyMathOutcome(item, isRight);
      if (isRight) correctCount += 1;
      results.push({
        id: item.id, correct: isRight, mine,
        answer: isFill ? (item.answers || [])[0] : item.answer,
        stem: item.stem, explain: item.explain || '', tag: item.tag || '', fig: item.fig || '',
      });
    } else {
      const dir = p.dirs[i];
      const isRight = mine ? judgeWord(item, mine, dir) : false;
      markDictation(item.id, isRight, dir);
      if (isRight) correctCount += 1;
      results.push({
        id: item.id, correct: isRight, mine, dir,
        answer: dir === 'en' ? item.en : item.cn,
        en: item.en, cn: item.cn, ph: item.ph || '',
      });
    }
  });
  app.progress = loadProgress();
  app.wrong = new Set(loadWrong());
  const record = {
    id: 'p' + Date.now(), at: Date.now(), subject: p.subject, label: p.label,
    total: p.list.length, correct: correctCount, duration,
    wrongs: results.filter(r => !r.correct), config: p.config || null,
  };
  addPaper(record);
  clearPaperDraft();
  const backTo = p.backTo;
  app.paper = null;
  renderPaperResult(record, { fresh: true, backTo });
}

function paperWrongHtml(subject, wrongs) {
  if (!wrongs.length) return `<div class="card"><div class="row"><div class="grow"><div class="name">全部答对，做得好。</div></div></div></div>`;
  if (subject === 'math') {
    return `<div class="card">${wrongs.map(w => `
      <div class="result-item">
        <div class="grow">
          <div class="wb-stem">${esc(prettyMath(w.stem || ''))}</div>
          ${w.fig ? `<div class="q-fig wb-fig">${w.fig}</div>` : ''}
          <div class="wb-ans">${w.tag ? `<span class="q-tag">${esc(w.tag)}</span> ` : ''}你的答案：<b class="paper-mine">${esc(w.mine || '未答')}</b> · 正确答案：${esc(w.answer || '')}</div>
          ${w.explain ? `<div class="wb-explain">${esc(prettyMath(w.explain))}</div>` : ''}
        </div>
      </div>`).join('')}</div>`;
  }
  return `<div class="card">${wrongs.map(w => `
    <div class="result-item">
      <div class="grow">
        <div class="wb-stem">${w.dir === 'en' ? esc(w.cn) : esc(w.en)}</div>
        <div class="wb-ans">你的答案：<b class="paper-mine">${esc(w.mine || '未答')}</b> · 正确答案：${esc(w.answer || '')}</div>
        <div class="wb-explain">${esc(w.en)}${w.ph ? ` <span class="ph">${esc(w.ph)}</span>` : ''}${w.dir === 'en' ? '' : ` · ${esc(w.cn)}`}</div>
      </div>
    </div>`).join('')}</div>`;
}

function renderPaperResult(record, opt = {}) {
  resetCleanups();
  const back = typeof opt.backTo === 'function' ? opt.backTo : () => renderTab('paper');
  setTop(opt.fresh ? '试卷批改' : '试卷回看', record.label, back);
  app.pageRemember = false;
  const total = record.total || 1;
  const pct = Math.round((record.correct / total) * 100);
  const wrongs = record.wrongs || [];
  const unanswered = wrongs.filter(w => !String(w.mine || '').trim()).length;
  const wrongAnswered = total - (record.correct || 0) - unanswered;
  const view = el(`
    <section class="view">
      <div class="score-hero">
        <div class="pct">${pct}<span>%</span></div>
        <div class="sub">答对 ${record.correct} · 答错 ${wrongAnswered}${unanswered ? ` · 未答 ${unanswered}` : ''} · 共 ${total} 题</div>
        <div class="tiny" style="margin-top:6px">用时 ${fmtDuration(record.duration || 0)}</div>
        <div class="bar"><i style="width:${pct}%"></i></div>
      </div>
      <div class="section-label"><h2>${wrongs.length ? '错题与解析' : '全部正确'}</h2><span class="tiny">${wrongs.length} 题</span></div>
      ${paperWrongHtml(record.subject, wrongs)}
      <div style="display:flex;flex-direction:column;gap:12px;margin-top:22px">
        ${opt.fresh && wrongs.length ? `<button class="btn primary" id="paperRetryWrong">只重做错题</button>` : ''}
        ${opt.fresh ? `<button class="btn ghost" id="paperAgain">再来一套</button>` : ''}
        <button class="btn ${opt.fresh ? 'quiet' : 'primary'}" id="paperDone">${opt.backTo ? '返回' : '返回试卷页'}</button>
      </div>
    </section>
  `);
  view.querySelector('#paperDone').addEventListener('click', back);
  view.querySelector('#paperAgain')?.addEventListener('click', () => {
    const paper = makePaperFromCfg(record.config || paperCfg);
    if (!paper) { toast('这个范围内没有可用的题'); return; }
    if (typeof opt.backTo === 'function') paper.backTo = opt.backTo;
    startPaper(paper);
  });
  view.querySelector('#paperRetryWrong')?.addEventListener('click', () => {
    const ids = wrongs.map(w => w.id);
    if (record.subject === 'math') {
      const list = mathAllQuestions().filter(q => ids.includes(q.id));
      if (!list.length) { toast('错题找不到了'); return; }
      startPaper({ subject: 'math', label: `错题重做 · ${list.length} 题`, list, dirs: [], answers: list.map(() => ''), index: 0, startedAt: Date.now(), config: record.config, backTo: opt.backTo });
    } else {
      const wmap = new Map(SUBJECTS.en.units.flatMap(u => u.words).map(w => [w.id, w]));
      const entries = wrongs.map(w => ({ w: wmap.get(w.id), dir: w.dir })).filter(x => x.w);
      if (!entries.length) { toast('错词找不到了'); return; }
      startPaper({ subject: 'en', label: `错题重做 · ${entries.length} 题`, list: entries.map(x => x.w), dirs: entries.map(x => x.dir), answers: entries.map(() => ''), index: 0, startedAt: Date.now(), config: record.config, backTo: opt.backTo });
    }
  });
  show(view);
}

// ---------- 手写草稿纸 / 全屏解答区 ----------
function openDraftPad(item, opts = {}) {
  document.querySelector('.draft-overlay')?.remove();
  const draftId = opts.id || item.id;
  // 草稿与题目的 q.work 分开：草稿存 { strokes, text }，按题 id 存 localStorage
  const savedDraft = loadDrafts()[draftId];
  const st = savedDraft && typeof savedDraft === 'object'
    ? { strokes: Array.isArray(savedDraft.strokes) ? savedDraft.strokes : [], text: savedDraft.text || '' }
    : { strokes: [], text: '' };
  if (opts.getText) st.text = opts.getText() || '';
  else if (item && item.__draft) {
    const mem = item.__draft;
    if (!st.strokes.length && Array.isArray(mem.strokes) && mem.strokes.length) st.strokes = mem.strokes;
    if (!st.text && mem.text) st.text = mem.text;
  }
  const persist = () => {
    if (item) item.__draft = st;
    saveDraft(draftId, { strokes: st.strokes, text: st.text });
  };
  const stem = opts.stem || (item && item.stem) || '';
  const refHtml = stem ? `
      <details class="draft-ref" id="draftRef" open>
        <summary>题目</summary>
        <div class="draft-ref-body">
          <div class="draft-ref-stem">${esc(prettyMath(stem))}</div>
        </div>
      </details>` : '';
  const overlay = el(`
    <div class="draft-overlay">
      <div class="draft-head">
        <button class="draft-close" id="draftClose">‹ 返回</button>
        <span class="draft-title">${esc(opts.title || '草稿纸')}</span>
        <button class="draft-fig-toggle ${opts.fig ? 'on' : ''}" id="draftFigToggle" aria-pressed="${opts.fig ? 'true' : 'false'}" ${opts.fig ? '' : 'hidden'}>配图</button>
        <div class="draft-tabs" id="draftTabs">
          <button data-tab="draw">手写</button>
          <button data-tab="text">文字</button>
        </div>
      </div>
      ${refHtml}
      <div class="draft-body" id="draftBody">
        <div class="draft-stage" id="draftStage">
          <div class="draft-bg ${opts.fig ? '' : 'hidden'}" id="draftBg" aria-hidden="true">${opts.fig || ''}</div>
          <canvas class="draft-canvas" id="draftCanvas"></canvas>
        </div>
        <div class="draft-zoom-bar" id="draftZoomBar">
          <button type="button" id="draftZoomOut" aria-label="缩小">−</button>
          <span class="draft-zoom-val" id="draftZoomVal">100%</span>
          <button type="button" id="draftZoomIn" aria-label="放大">＋</button>
          <button type="button" id="draftZoomReset" aria-label="还原">还原</button>
        </div>
        <textarea class="draft-text" id="draftText" hidden placeholder="在这里写过程、草稿……"></textarea>
      </div>
      <div class="draft-foot" id="draftFootDraw">
        <button class="draft-tool on" data-tool="pen">画笔</button>
        <button class="draft-tool" data-tool="eraser">橡皮</button>
        <button class="draft-tool" id="draftSize">粗细·中</button>
        <button class="draft-tool" id="draftUndo" disabled>撤销</button>
        <button class="draft-tool" id="draftRedo" disabled>重做</button>
        <button class="draft-tool" id="draftClear">清空</button>
      </div>
      <div class="draft-foot" id="draftFootText" hidden>
        <button class="draft-tool" id="draftTextClear">清空</button>
      </div>
    </div>
  `);
  document.body.appendChild(overlay);
  const canvas = overlay.querySelector('#draftCanvas');
  const ctx = canvas.getContext('2d');
  const draftBody = overlay.querySelector('#draftBody');
  const draftStage = overlay.querySelector('#draftStage');
  const zoomBar = overlay.querySelector('#draftZoomBar');
  const zoomVal = overlay.querySelector('#draftZoomVal');
  const textarea = overlay.querySelector('#draftText');
  const footDraw = overlay.querySelector('#draftFootDraw');
  const footText = overlay.querySelector('#draftFootText');
  let tool = 'pen';
  let rect = null;
  const PEN_COLOR = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#191D1A';
  const SIZES = [
    { name: '细', pen: 1.9, eraser: 14 },
    { name: '中', pen: 2.8, eraser: 18 },
    { name: '粗', pen: 4.2, eraser: 26 },
  ];
  let sizeIdx = 1;
  const undoStack = [];
  const redoStack = [];
  let rafPending = false;

  function fitCanvas() {
    const w = Math.max(1, canvas.clientWidth || draftBody.clientWidth || 1);
    const h = Math.max(1, canvas.clientHeight || draftBody.clientHeight || 1);
    rect = { width: w, height: h };
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    redraw();
  }

  // 缩放 / 平移（只作用于画布和题目底图一起）
  let zoom = 1, panX = 0, panY = 0;
  const clampPan = () => {
    const w = draftBody.clientWidth || 1, h = draftBody.clientHeight || 1;
    if (zoom <= 1.001) { panX = 0; panY = 0; return; }
    panX = Math.max(w - w * zoom, Math.min(0, panX));
    panY = Math.max(h - h * zoom, Math.min(0, panY));
  };
  const applyView = () => {
    clampPan();
    draftStage.style.transform = `translate(${panX}px, ${panY}px) scale(${zoom})`;
    if (zoomVal) zoomVal.textContent = `${Math.round(zoom * 100)}%`;
  };
  const setZoom = (z, ax, ay) => {
    const w = draftBody.clientWidth || 1, h = draftBody.clientHeight || 1;
    const px = ax == null ? w / 2 : ax;
    const py = ay == null ? h / 2 : ay;
    const old = zoom;
    const next = Math.max(1, Math.min(4, z));
    if (Math.abs(next - old) < 0.001) return;
    const bx = (px - panX) / old, by = (py - panY) / old;
    zoom = next;
    panX = px - zoom * bx;
    panY = py - zoom * by;
    applyView();
  };

  function drawStroke(s) {
    if (!s.pts.length || !rect) return;
    ctx.globalCompositeOperation = s.erase ? 'destination-out' : 'source-over';
    ctx.strokeStyle = PEN_COLOR;
    ctx.fillStyle = PEN_COLOR;
    ctx.lineWidth = s.w;
    if (s.pts.length === 1) {
      const p = s.pts[0];
      ctx.beginPath();
      ctx.arc(p[0] * rect.width, p[1] * rect.height, s.w / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // 经过相邻点中点的二次曲线，手写更顺滑
      const pts = s.pts.map(p => [p[0] * rect.width, p[1] * rect.height]);
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i][0] + pts[i + 1][0]) / 2;
        const my = (pts[i][1] + pts[i + 1][1]) / 2;
        ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last[0], last[1]);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  function scheduleRedraw() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => { rafPending = false; redraw(); });
  }

  function snapshotStrokes() {
    return st.strokes.map(s => ({ erase: s.erase, w: s.w, pts: s.pts.map(p => [p[0], p[1]]) }));
  }
  function updateHistoryUi() {
    const undoBtn = overlay.querySelector('#draftUndo');
    const redoBtn = overlay.querySelector('#draftRedo');
    if (undoBtn) undoBtn.disabled = !undoStack.length;
    if (redoBtn) redoBtn.disabled = !redoStack.length;
  }
  function pushUndo() {
    undoStack.push(snapshotStrokes());
    if (undoStack.length > 30) undoStack.shift();
    redoStack.length = 0;
    updateHistoryUi();
  }

  function redraw() {
    if (!rect) return;
    ctx.clearRect(0, 0, rect.width, rect.height);
    st.strokes.forEach(drawStroke);
  }

  let cur = null;
  const pointers = new Map();
  let pinch = null;
  let suppressTapUntil = 0;
  // 把客户端坐标换算成草稿区内部布局坐标（兼容全局字号 zoom）
  const toLocal = (clientX, clientY) => {
    const br = draftBody.getBoundingClientRect();
    const sx = br.width / Math.max(1, draftBody.offsetWidth || 1);
    const sy = br.height / Math.max(1, draftBody.offsetHeight || 1);
    return { x: (clientX - br.left) / (sx || 1), y: (clientY - br.top) / (sy || 1) };
  };
  const getPt = (e) => {
    const p = toLocal(e.clientX, e.clientY);
    const w = rect ? rect.width : (draftBody.offsetWidth || 1);
    const h = rect ? rect.height : (draftBody.offsetHeight || 1);
    return [((p.x - panX) / zoom) / w, ((p.y - panY) / zoom) / h];
  };
  const pDist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) || 1;
  const pMid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (!rect) fitCanvas();
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      pushUndo();
      const cfg = SIZES[sizeIdx];
      cur = { erase: tool === 'eraser', w: tool === 'eraser' ? cfg.eraser : cfg.pen, pts: [getPt(e)] };
      st.strokes.push(cur);
      scheduleRedraw();
    } else if (pointers.size === 2) {
      // 双指：取消刚起笔的那一笔，进入缩放/平移
      suppressTapUntil = Date.now() + 500;
      if (cur) {
        const idx = st.strokes.indexOf(cur);
        if (idx >= 0) st.strokes.splice(idx, 1);
        cur = null;
        if (undoStack.length) undoStack.pop();
        updateHistoryUi();
        redraw();
      }
      const ps = [...pointers.values()].map(pt => toLocal(pt.x, pt.y));
      pinch = { d0: pDist(ps[0], ps[1]), zoom0: zoom, pan0: { x: panX, y: panY }, mid0: pMid(ps[0], ps[1]) };
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size >= 2 && pinch) {
      e.preventDefault();
      const ps = [...pointers.values()].map(pt => toLocal(pt.x, pt.y));
      const scale = Math.max(1, Math.min(4, pinch.zoom0 * (pDist(ps[0], ps[1]) / pinch.d0)));
      const m = pMid(ps[0], ps[1]);
      const bx = (pinch.mid0.x - pinch.pan0.x) / pinch.zoom0;
      const by = (pinch.mid0.y - pinch.pan0.y) / pinch.zoom0;
      zoom = scale;
      panX = m.x - zoom * bx;
      panY = m.y - zoom * by;
      applyView();
      return;
    }
    if (!cur || !rect) return;
    e.preventDefault();
    const evts = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : null;
    if (evts && evts.length) evts.forEach(ev => cur.pts.push(getPt(ev)));
    else cur.pts.push(getPt(e));
    scheduleRedraw();
  });
  const endPointer = (e) => {
    if (pointers.has(e.pointerId)) pointers.delete(e.pointerId);
    if (pointers.size < 2) pinch = null;
    if (pointers.size === 0 && cur) {
      cur = null;
      persist();
      redraw();
    }
  };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  // 双击画布：在 1x 与 2x 之间切换（双指缩放后不触发）
  let lastTap = 0;
  canvas.addEventListener('pointerup', (e) => {
    if (e.pointerType === 'mouse') return;
    if (pointers.size > 0 || Date.now() < suppressTapUntil) { lastTap = 0; return; }
    const now = Date.now();
    if (now - lastTap < 300) {
      const p = toLocal(e.clientX, e.clientY);
      setZoom(zoom > 1.05 ? 1 : 2, p.x, p.y);
      applyView();
      lastTap = 0;
    } else lastTap = now;
  });
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const p = toLocal(e.clientX, e.clientY);
    setZoom(zoom * (e.deltaY < 0 ? 1.12 : 0.89), p.x, p.y);
  }, { passive: false });

  overlay.querySelectorAll('.draft-tool[data-tool]').forEach(b => {
    b.addEventListener('click', () => {
      tool = b.dataset.tool;
      overlay.querySelectorAll('.draft-tool[data-tool]').forEach(x => x.classList.toggle('on', x === b));
    });
  });
  const sizeBtn = overlay.querySelector('#draftSize');
  sizeBtn.addEventListener('click', () => {
    sizeIdx = (sizeIdx + 1) % SIZES.length;
    sizeBtn.textContent = `粗细·${SIZES[sizeIdx].name}`;
  });
  overlay.querySelector('#draftUndo').addEventListener('click', () => {
    if (!undoStack.length) return;
    redoStack.push(snapshotStrokes());
    st.strokes = undoStack.pop();
    persist();
    redraw();
    updateHistoryUi();
  });
  overlay.querySelector('#draftRedo').addEventListener('click', () => {
    if (!redoStack.length) return;
    undoStack.push(snapshotStrokes());
    st.strokes = redoStack.pop();
    persist();
    redraw();
    updateHistoryUi();
  });
  overlay.querySelector('#draftClear').addEventListener('click', () => {
    if (!st.strokes.length) return;
    pushUndo();
    st.strokes = [];
    persist();
    redraw();
    updateHistoryUi();
  });
  updateHistoryUi();

  textarea.value = opts.getText ? (opts.getText() || '') : (st.text || '');
  textarea.addEventListener('input', () => {
    st.text = textarea.value;
    if (opts.setText) opts.setText(textarea.value);
    persist();
  });
  overlay.querySelector('#draftTextClear').addEventListener('click', () => {
    textarea.value = '';
    st.text = '';
    if (opts.setText) opts.setText('');
    persist();
  });

  let activeTab = opts.startTab || 'draw';
  const bgEl = overlay.querySelector('#draftBg');
  const figToggle = overlay.querySelector('#draftFigToggle');
  let bgOn = !!opts.fig;
  const syncBg = () => {
    if (bgEl) bgEl.classList.toggle('hidden', !bgOn || activeTab !== 'draw');
  };
  figToggle?.addEventListener('click', () => {
    bgOn = !bgOn;
    figToggle.classList.toggle('on', bgOn);
    figToggle.setAttribute('aria-pressed', String(bgOn));
    syncBg();
  });
  function setTab(tab) {
    activeTab = tab;
    overlay.querySelectorAll('#draftTabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    canvas.hidden = tab !== 'draw';
    draftStage.hidden = tab !== 'draw';
    zoomBar.hidden = tab !== 'draw';
    textarea.hidden = tab !== 'text';
    footDraw.hidden = tab !== 'draw';
    footText.hidden = tab !== 'text';
    syncBg();
    if (tab === 'draw') { setTimeout(() => { fitCanvas(); applyView(); }, 0); }
    else setTimeout(() => textarea.focus(), 60);
  }
  overlay.querySelectorAll('#draftTabs button').forEach(b => {
    b.addEventListener('click', () => setTab(b.dataset.tab));
  });

  const onResize = () => { if (activeTab === 'draw') { fitCanvas(); applyView(); } };
  window.addEventListener('resize', onResize);
  // 折叠/展开题目、软键盘弹出等导致画布尺寸变化时重新适配，保证落笔位置准确
  const refBox = overlay.querySelector('#draftRef');
  const onRefToggle = () => setTimeout(onResize, 0);
  if (refBox) refBox.addEventListener('toggle', onRefToggle);
  let ro = null;
  if (typeof ResizeObserver === 'function') {
    ro = new ResizeObserver(() => { if (activeTab === 'draw') { fitCanvas(); applyView(); } });
    ro.observe(draftBody);
  }
  overlay.querySelector('#draftZoomIn').addEventListener('click', () => setZoom(zoom * 1.25));
  overlay.querySelector('#draftZoomOut').addEventListener('click', () => setZoom(zoom / 1.25));
  overlay.querySelector('#draftZoomReset').addEventListener('click', () => { zoom = 1; panX = 0; panY = 0; applyView(); });
  const closeDraft = () => {
    persist();
    overlay.remove();
    window.removeEventListener('resize', onResize);
    document.removeEventListener('keydown', onDraftKey);
    if (refBox) refBox.removeEventListener('toggle', onRefToggle);
    if (ro) { ro.disconnect(); ro = null; }
  };
  const onDraftKey = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); closeDraft(); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && activeTab === 'draw') {
      e.preventDefault();
      if (e.shiftKey) overlay.querySelector('#draftRedo')?.click();
      else overlay.querySelector('#draftUndo')?.click();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y' && activeTab === 'draw') {
      e.preventDefault();
      overlay.querySelector('#draftRedo')?.click();
    }
  };
  document.addEventListener('keydown', onDraftKey);
  overlay.querySelector('#draftClose').addEventListener('click', closeDraft);
  requestAnimationFrame(() => setTab(activeTab));
}

// ---------- 版本 / 检查更新 ----------
function nativeBridge() {
  return typeof window !== 'undefined' && window.AndroidTTS ? window.AndroidTTS : null;
}

function currentAppVersion() {
  const fallback = { name: APP_VERSION_NAME, code: APP_VERSION_CODE };
  const b = nativeBridge();
  if (!b) return fallback;
  try {
    const name = typeof b.versionName === 'function' ? String(b.versionName() || '') : '';
    const code = typeof b.versionCode === 'function' ? Number(b.versionCode() || 0) : 0;
    if (name || code) return { name: name || fallback.name, code: code || fallback.code };
  } catch {}
  return fallback;
}

function openExternalUrl(url) {
  if (!url) return false;
  const b = nativeBridge();
  if (b && typeof b.openUrl === 'function') {
    try { b.openUrl(url); return true; } catch {}
  }
  try { window.open(url, '_blank', 'noopener'); return true; } catch { return false; }
}

function compareVersionNumbers(remote, cur) {
  const rc = Number(remote.versionCode) || 0;
  const cc = Number(cur.code) || 0;
  if (rc && cc) return rc - cc;
  const parse = v => String(v || '').replace(/^v/i, '').split(/[^0-9]+/).filter(Boolean).map(n => parseInt(n, 10) || 0);
  const a = parse(remote.versionName);
  const b = parse(cur.name);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] || 0) - (b[i] || 0);
    if (d) return d;
  }
  return 0;
}

async function fetchUpdateManifest() {
  let lastErr = '';
  for (const url of UPDATE_MANIFEST_URLS) {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 8000) : null;
    try {
      const sep = url.includes('?') ? '&' : '?';
      const res = await fetch(`${url}${sep}t=${Date.now()}`, { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined });
      if (!res.ok) { lastErr = `HTTP ${res.status}`; continue; }
      const data = await res.json();
      if (!data || (!data.versionName && !data.versionCode)) { lastErr = '版本信息格式不对'; continue; }
      return data;
    } catch (e) {
      lastErr = e && e.name === 'AbortError' ? '请求超时' : (e && e.message) || '网络错误';
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  throw new Error(lastErr || '检查失败');
}

function renderUpdatePage(settingsBack = renderMe) {
  resetCleanups();
  setTop('检查更新', '', () => renderSettings(settingsBack));
  const cur = currentAppVersion();
  const view = el(`
    <section class="view update-view">
      <div class="card update-current">
        <div class="update-ver">墨知 <b>v${esc(cur.name)}</b><span class="tiny">版本号 ${cur.code || '-'}</span></div>
        <div class="tiny">检查更新会联网读取 GitHub 上的版本信息。</div>
      </div>
      <div id="updateBody"></div>
      <div class="update-foot"><button class="btn ghost" id="updateRecheck">重新检查</button></div>
    </section>
  `);
  const body = view.querySelector('#updateBody');
  let state = { status: 'checking', remote: null, error: '' };

  const paint = () => {
    if (!body.isConnected) return;
    if (state.status === 'checking') {
      body.innerHTML = '<div class="card update-status"><div class="update-status-main">正在检查更新…</div><div class="tiny">请稍候</div></div>';
      view.querySelector('#updateRecheck').hidden = true;
      return;
    }
    view.querySelector('#updateRecheck').hidden = false;
    if (state.status === 'error') {
      body.innerHTML = `<div class="card update-status"><div class="update-status-main">检查更新失败</div><div class="tiny">${esc(state.error || '网络错误')}，请检查网络后重试</div></div>`;
      return;
    }
    const r = state.remote || {};
    const notes = Array.isArray(r.notes) ? r.notes : (r.notes ? [String(r.notes)] : []);
    const notesHtml = notes.length ? `<ul class="update-notes">${notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : '';
    if (state.status === 'available') {
      const hasLink = !!(r.apkUrl || r.pageUrl);
      body.innerHTML = `
        <div class="card update-status">
          <div class="update-status-main">发现新版本 <b>v${esc(r.versionName || r.versionCode || '')}</b></div>
          <div class="tiny">当前 v${esc(cur.name)}，下载覆盖安装即可，学习记录不会丢失。</div>
          ${notesHtml}
          <div style="margin-top:14px">
            <button class="btn primary" id="downloadUpdate" ${hasLink ? '' : 'disabled'}>${hasLink ? '下载新版本' : '暂无下载链接'}</button>
          </div>
          ${r.pageUrl ? `<button class="text-btn update-page-link" id="openUpdatePage">如果下载失败，打开备用链接</button>` : ''}
        </div>`;
      body.querySelector('#downloadUpdate')?.addEventListener('click', () => {
        const url = r.apkUrl || r.pageUrl;
        if (!openExternalUrl(url)) toast('无法打开下载链接，请手动复制地址');
        else toast('已打开下载链接，请在浏览器中下载安装');
      });
      body.querySelector('#openUpdatePage')?.addEventListener('click', () => {
        if (!openExternalUrl(r.pageUrl)) toast('无法打开链接');
      });
    } else {
      body.innerHTML = `
        <div class="card update-status">
          <div class="update-status-main">已是最新版本</div>
          <div class="tiny">当前 v${esc(cur.name)}${r.versionName ? `，线上版本 v${esc(r.versionName)}` : ''}</div>
          ${notesHtml}
        </div>`;
    }
  };

  const check = async () => {
    state = { status: 'checking', remote: null, error: '' };
    paint();
    try {
      const data = await fetchUpdateManifest();
      state = { status: compareVersionNumbers(data, cur) > 0 ? 'available' : 'latest', remote: data, error: '' };
    } catch (e) {
      state = { status: 'error', remote: null, error: String((e && e.message) || '网络错误') };
    }
    paint();
  };

  view.querySelector('#updateRecheck').addEventListener('click', check);
  show(view);
  check();
}

// ---------- 软件介绍 ----------
function renderAbout(settingsBack = renderMe) {
  resetCleanups();
  setTop('关于墨知', '', () => renderSettings(settingsBack));
  const cur = currentAppVersion();
  const enWords = SUBJECTS.en.units.flatMap(u => u.words);
  const mathQs = mathAllQuestions();
  const grammarQs = grammarTopics.reduce((a, t) => a + t.quiz.length, 0);
  const genCount = getGenerators('math').length;
  const figCount = mathQs.filter(q => q.fig).length;
  const view = el(`
    <section class="view about-view">
      <div class="about-hero">
        <div class="about-mark">${ICON.book}</div>
        <div class="about-title">墨知 <small>MoZhi</small></div>
        <div class="about-slogan">把学习，收进口袋。</div>
        <div class="about-tags"><span>无需登录</span><span>无广告</span><span>数据仅存本机</span></div>
        <div class="about-ver">版本 v${esc(cur.name)}</div>
      </div>

      <div class="section-label"><h2>这是什么</h2></div>
      <div class="card about-text">
        <p>墨知是一款为本机使用设计的学习工具，覆盖九年级上册英语与数学：背单词、逐题默写、数学刷题、自动出题、真试卷模式、错题本、学习报告和一小组实用工具。所有记录只保存在你的设备上，不上传服务器，离线也能继续使用。</p>
      </div>

      <div class="section-label"><h2>内容规模</h2><span class="tiny">随版本更新</span></div>
      <div class="about-stats">
        <div><b>${enWords.length}</b><span>英语单词</span></div>
        <div><b>${SUBJECTS.en.units.length}</b><span>英语单元</span></div>
        <div><b>${mathQs.length}</b><span>数学题</span></div>
        <div><b>${grammarQs}</b><span>语法题</span></div>
      </div>

      <div class="section-label"><h2>功能一览</h2></div>
      <div class="card about-features">
        <div class="about-feat"><b>英语</b><span>背单词、逐题默写、收藏夹、错题本、${grammarTopics.length} 个语法点 / ${grammarQs} 题</span></div>
        <div class="about-feat"><b>数学</b><span>章节刷题、难度与题型筛选、随机出题、草稿纸、错题复盘</span></div>
        <div class="about-feat"><b>试卷</b><span>数学卷 / 英语卷，真试卷排版、计时、答题卡、历史回看、未完成自动保存</span></div>
        <div class="about-feat"><b>工具</b><span>随机题目、函数绘图、英语造句（本地规则检查与参考修改）</span></div>
        <div class="about-feat"><b>报告</b><span>今日目标、近 7 天明细、单元 / 章节掌握进度</span></div>
        <div class="about-feat"><b>设置</b><span>提醒、口音、每日目标、字体缩放、主题色、背景、导出导入、更新检查</span></div>
      </div>

      <div class="section-label"><h2>内部系统</h2><span class="tiny">它是怎么运转的</span></div>
      <div class="card about-systems">
        <div class="about-sys">
          <div class="name">科目与题库</div>
          <div class="meta">英语 ${SUBJECTS.en.units.length} 个单元 ${enWords.length} 词（8 个课本单元 + 基础词汇）；数学 ${mathQuiz.length} 章 ${mathQs.length} 题，其中 ${figCount} 题带程序生成的 SVG 配图。</div>
        </div>
        <div class="about-sys">
          <div class="name">通用题目生成器</div>
          <div class="meta">按学科注册模板，内置 ${genCount} 个数学模板；现场生成选择题 / 填空题与解析，函数图、圆、旋转坐标等配图由配图模块自动绘制。生成题只计入今日数学，不写入错题和进度。</div>
        </div>
        <div class="about-sys">
          <div class="name">学习与判分</div>
          <div class="meta">背词分未学 → 学习中 → 熟悉 → 已掌握四阶段；默写支持中→英 / 英→中 / 混合；数学填空宽容判分（分数、百分数、正负号、多种写法）；错题可自动移出或手动归档。</div>
        </div>
        <div class="about-sys">
          <div class="name">数据与备份</div>
          <div class="meta">全部记录保存在本机 localStorage，不上传服务器；设置里可导出 / 导入 JSON 备份（背景图不进入备份）；覆盖安装 APK 不会丢学习记录。</div>
        </div>
        <div class="about-sys">
          <div class="name">界面系统</div>
          <div class="meta">多选项统一为「按钮 → 底部选择层」；支持四档字体缩放、四种主题色、自定义背景；悬浮底部导航、卡片软阴影与过渡动效。</div>
        </div>
        <div class="about-sys">
          <div class="name">更新检查</div>
          <div class="meta">设置 → 检查更新会读取仓库 main 分支的 version.json，与当前安装包版本比较；有新版本时打开下载链接，覆盖安装即可。</div>
        </div>
      </div>

      <div class="section-label"><h2>使用小提示</h2></div>
      <div class="card about-tips">
        <ul>
          <li>刷题时点右上角「草稿纸」，可以边看题目边手写或打字，写错可撤销。</li>
          <li>首页的「继续上次」「继续未完成的试卷」可以接着上次进度。</li>
          <li>错题本里的题答对会自动移出，也可以手动标记「已掌握」。</li>
          <li>返回键会回到进入之前的页面；草稿纸可按 Esc 关闭。</li>
        </ul>
      </div>
      <div class="tiny about-foot">墨知 MoZhi · 本地学习工具 · 仅供个人学习使用</div>
    </section>
  `);
  show(view);
}

// ---------- 更多 ----------
function renderChangelog(backTo = renderMe) {
  resetCleanups();
  setTop('更新日志', '', backTo);
  const view = el(`
    <section class="view changelog-view">
      ${CHANGELOG.map((r, i) => `
        <div class="card changelog-card">
          <div class="changelog-head">
            <span class="changelog-ver">${esc(r.version)}</span>
            <span class="changelog-date">${esc(r.date)}</span>
            ${i === 0 ? '<span class="changelog-now">当前</span>' : ''}
          </div>
          <div class="changelog-title">${esc(r.title)}</div>
          <ul class="changelog-list">
            ${r.items.map(t => `<li>${esc(t)}</li>`).join('')}
          </ul>
        </div>`).join('')}
      <div class="tiny" style="margin-top:18px;line-height:1.7">更新内容会记录在这里。</div>
    </section>
  `);
  show(view);
}

function renderSettings(backTo = renderMe) {
  resetCleanups();
  refreshStats();
  setTop('设置', '', backTo);
  const curVer = currentAppVersion();
  const modeName = m => (m === 'dark' ? '深色' : m === 'auto' ? '跟随系统' : '浅色');
  const view = el(`
    <section class="view">
      <div class="section-label"><h2>学习</h2></div>
      <div class="card">
        <div class="row">
          <div class="grow"><div class="name">自动朗读</div><div class="meta">进入背词卡片时自动发音</div></div>
          <button class="switch ${app.settings.autoSpeak ? 'on' : ''}" id="autoSpeak" role="switch" aria-checked="${app.settings.autoSpeak}"><i></i></button>
        </div>
        <div class="row">
          <div class="grow"><div class="name">每日提醒</div><div class="meta">到时间且今天还没学习时提醒一次</div></div>
          <button class="switch ${app.settings.remindEnabled ? 'on' : ''}" id="remindSwitch" role="switch" aria-checked="${app.settings.remindEnabled ? 'true' : 'false'}"><i></i></button>
        </div>
        <button class="row remind-time-row" id="remindTimeRow" ${app.settings.remindEnabled ? '' : 'hidden'}>
          <div class="grow"><div class="name">提醒时间</div><div class="meta">点开选择每天提醒的时间</div></div>
          <span class="row-value">${esc(app.settings.remindTime || '20:00')}</span>
          <div class="chev">${ICON.chev}</div>
        </button>
        <button class="row" id="accentRow">
          <div class="grow"><div class="name">英语发音</div><div class="meta">在线发音的口音</div></div>
          <span class="row-value">${app.settings.accent === 'uk' ? '英式' : '美式'}</span>
          <div class="chev">${ICON.chev}</div>
        </button>
        <button class="row" id="goalRow">
          <div class="grow"><div class="name">每日目标</div><div class="meta">每天计划完成的项目数</div></div>
          <span class="row-value">${loadDailyGoal()} 项</span>
          <div class="chev">${ICON.chev}</div>
        </button>
        <div class="row">
          <div class="grow"><div class="name">背词自动显示释义</div><div class="meta">关闭后先看到单词，点一下才显示释义</div></div>
          <button class="switch ${app.settings.autoReveal !== false ? 'on' : ''}" id="autoReveal" role="switch" aria-checked="${app.settings.autoReveal !== false ? 'true' : 'false'}"><i></i></button>
        </div>
      </div>

      <div class="section-label"><h2>界面</h2></div>
      <div class="card">
        <button class="row" id="fontRow">
          <div class="grow"><div class="name">字体大小</div><div class="meta">整体界面文字缩放</div></div>
          <span class="row-value">${({ 0.9: '小', 1: '标准', 1.15: '大', 1.3: '特大' })[Number(app.settings.fontScale) || 1] || '标准'}</span>
          <div class="chev">${ICON.chev}</div>
        </button>
        <button class="row" id="themeRow">
          <div class="grow"><div class="name">主题色</div><div class="meta">主色调（按钮、选中态）</div></div>
          <span class="row-value">${themeName(app.settings.theme)}</span>
          <div class="chev">${ICON.chev}</div>
        </button>
        <button class="row" id="modeRow">
          <div class="grow"><div class="name">外观模式</div><div class="meta">浅色 / 深色 / 跟随系统</div></div>
          <span class="row-value">${modeName(app.settings.colorMode)}</span>
          <div class="chev">${ICON.chev}</div>
        </button>
        <button class="row" id="bgRow">
          <div class="grow"><div class="name">自定义背景</div><div class="meta">选一张图片做界面背景，可调透明度</div></div>
          <span class="row-value">${app.settings.bgImage ? '已设置' : '未设置'}</span>
          <div class="chev">${ICON.chev}</div>
        </button>
        <button class="row" id="cardStyleRow">
          <div class="grow"><div class="name">卡片质感</div><div class="meta">柔和阴影 / 极简平面</div></div>
          <span class="row-value">${app.settings.cardStyle === 'flat' ? '极简' : '柔和'}</span>
          <div class="chev">${ICON.chev}</div>
        </button>
      </div>

      <div class="section-label"><h2>学习偏好</h2></div>
      <div class="card">
        <div class="row">
          <div class="grow"><div class="name">背词卡片显示音标</div><div class="meta">关闭后卡片只显示单词，音标随释义一起出现</div></div>
          <button class="switch ${app.settings.showPhonetic !== false ? 'on' : ''}" id="showPhonetic" role="switch" aria-checked="${app.settings.showPhonetic !== false}"><i></i></button>
        </div>
        <div class="row">
          <div class="grow"><div class="name">收藏/错题优先</div><div class="meta">背词时把收藏的词排到前面</div></div>
          <button class="switch ${app.settings.favFirst ? 'on' : ''}" id="favFirst" role="switch" aria-checked="${!!app.settings.favFirst}"><i></i></button>
        </div>
        <div class="row">
          <div class="grow"><div class="name">左右滑动切词</div><div class="meta">背词时左滑还不熟、右滑记住了</div></div>
          <button class="switch ${app.settings.swipeGesture !== false ? 'on' : ''}" id="swipeGesture" role="switch" aria-checked="${app.settings.swipeGesture !== false}"><i></i></button>
        </div>
        <div class="row">
          <div class="grow"><div class="name">震动反馈</div><div class="meta">答对、完成一组时轻震一下（需设备支持）</div></div>
          <button class="switch ${app.settings.haptics ? 'on' : ''}" id="haptics" role="switch" aria-checked="${!!app.settings.haptics}"><i></i></button>
        </div>
        <div class="row">
          <div class="grow"><div class="name">简答题先写答案</div><div class="meta">化学等简答题默认展开作答框</div></div>
          <button class="switch ${app.settings.cardInput !== false ? 'on' : ''}" id="cardInputSwitch" role="switch" aria-checked="${app.settings.cardInput !== false}"><i></i></button>
        </div>
      </div>

      <div class="section-label"><h2>数据</h2></div>
      <div class="card">
        <button class="row" id="resetUnitRow">
          <div class="grow"><div class="name">重置单元进度</div><div class="meta">只清某个单元/章节的学习记录</div></div>
          <div class="chev">${ICON.chev}</div>
        </button>
        <button class="row" id="exportBtn">
          <div class="grow"><div class="name">导出学习记录</div><div class="meta">生成 JSON 文本，可复制保存</div></div>
          <div class="chev">${ICON.chev}</div>
        </button>
        <button class="row" id="importBtn">
          <div class="grow"><div class="name">导入学习记录</div><div class="meta">粘贴之前导出的 JSON</div></div>
          <div class="chev">${ICON.chev}</div>
        </button>
        <button class="row" id="clearBtn">
          <div class="grow"><div class="name" style="color:var(--err)">清除所有学习记录</div><div class="meta">进度、收藏、错题、今日统计</div></div>
          <div class="chev">${ICON.chev}</div>
        </button>
      </div>

      <div class="section-label"><h2>关于</h2></div>
      <div class="card">
        <div class="row">
          <div class="grow"><div class="name">当前版本</div><div class="meta">墨知 MoZhi</div></div>
          <span class="row-value" id="appVer">v${esc(curVer.name)}</span>
        </div>
        <button class="row" id="aboutRow">
          <div class="grow"><div class="name">软件介绍</div><div class="meta">了解墨知的功能、内部系统与数据存储</div></div>
          <div class="chev">${ICON.chev}</div>
        </button>
        <button class="row" id="updateRow">
          <div class="grow"><div class="name">检查更新</div><div class="meta">联网获取最新版本信息</div></div>
          <div class="chev">${ICON.chev}</div>
        </button>
        <button class="row" id="logRow">
          <div class="grow"><div class="name">更新日志</div><div class="meta">查看每个版本的新功能与修复</div></div>
          <div class="chev">${ICON.chev}</div>
        </button>
      </div>

      <div class="tiny" style="margin-top:18px;line-height:1.7">学习记录保存在本机浏览器中，不会上传。后续会加入更多科目与年级。</div>
    </section>
  `);
  view.querySelector('#autoSpeak').addEventListener('click', e => {
    const on = !app.settings.autoSpeak;
    app.settings = saveSettings({ autoSpeak: on });
    e.currentTarget.classList.toggle('on', on);
    e.currentTarget.setAttribute('aria-checked', String(on));
    toast(on ? '背词时会自动朗读' : '已关闭自动朗读');
  });
  view.querySelector('#remindSwitch').addEventListener('click', e => {
    const on = !app.settings.remindEnabled;
    app.settings = saveSettings({ remindEnabled: on });
    e.currentTarget.classList.toggle('on', on);
    e.currentTarget.setAttribute('aria-checked', String(on));
    view.querySelector('.remind-time-row').hidden = !on;
    if (on && 'Notification' in window && Notification.permission === 'default') {
      try { Notification.requestPermission(); } catch {}
    }
    scheduleRemindCheck();
    toast(on ? '将在每天设定时间提醒学习' : '已关闭每日提醒');
  });
  const refreshSettings = () => keepScroll(() => renderSettings(backTo));
  view.querySelector('#remindTimeRow').addEventListener('click', () => {
    const cur = app.settings.remindTime || '20:00';
    const times = [];
    for (let h = 6; h <= 23; h++) {
      for (const m of [0, 30]) times.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
    }
    times.push('00:00');
    if (!times.includes(cur)) times.unshift(cur);
    openPickSheet('每日提醒时间', times.map(t => ({
      label: t,
      desc: t === cur ? '当前时间' : '',
      on: t === cur,
      onToggle: () => { app.settings = saveSettings({ remindTime: t }); scheduleRemindCheck(); },
    })), { onClose: refreshSettings });
  });
  view.querySelector('#accentRow').addEventListener('click', () => {
    openPickSheet('英语发音口音', [
      { label: '美式发音', desc: '通用美式（默认）', on: app.settings.accent !== 'uk', onToggle: () => { app.settings = saveSettings({ accent: 'us' }); } },
      { label: '英式发音', desc: '英式英语', on: app.settings.accent === 'uk', onToggle: () => { app.settings = saveSettings({ accent: 'uk' }); } },
    ], { onClose: refreshSettings });
  });
  view.querySelector('#goalRow').addEventListener('click', () => {
    openPickSheet('每日目标', [10, 15, 20, 30, 50].map(n => ({
      label: `${n} 项`, desc: n === loadDailyGoal() ? '当前' : '', on: n === loadDailyGoal(),
      onToggle: () => { app.settings = saveSettings({ dailyGoal: n }); },
    })), { onClose: refreshSettings });
  });
  view.querySelector('#autoReveal').addEventListener('click', e => {
    const on = app.settings.autoReveal === false;
    app.settings = saveSettings({ autoReveal: on });
    e.currentTarget.classList.toggle('on', on);
    e.currentTarget.setAttribute('aria-checked', String(on));
    toast(on ? '背词时直接显示释义' : '背词时先隐藏释义');
  });
  view.querySelector('#fontRow').addEventListener('click', () => {
    const cur = Number(app.settings.fontScale) || 1;
    openPickSheet('字体大小', [
      { label: '小', desc: '界面更紧凑', val: 0.9 },
      { label: '标准', desc: '默认大小', val: 1 },
      { label: '大', desc: '更易阅读', val: 1.15 },
      { label: '特大', desc: '老人机/大字模式', val: 1.3 },
    ].map(o => ({ label: o.label, desc: o.desc, on: cur === o.val, onToggle: () => { app.settings = saveSettings({ fontScale: o.val }); applyAppearance(); } })), { onClose: refreshSettings });
  });
  view.querySelector('#themeRow').addEventListener('click', () => {
    const cur = app.settings.theme || 'green';
    openPickSheet('主题色', [
      { label: '墨绿', desc: '默认清爽绿', val: 'green' },
      { label: '藏蓝', desc: '沉静蓝', val: 'blue' },
      { label: '赭金', desc: '暖色金', val: 'amber' },
      { label: '绯红', desc: '醒目红', val: 'red' },
      { label: '自定义', desc: '从取色器里选一个喜欢的颜色', val: 'custom' },
    ].map(o => ({ label: o.label, desc: o.desc, on: cur === o.val, onToggle: () => {
      app.settings = saveSettings({ theme: o.val });
      applyAppearance();
      if (o.val === 'custom') setTimeout(() => renderCustomColor(backTo), 0);
    } })), { onClose: refreshSettings });
  });
  view.querySelector('#modeRow').addEventListener('click', () => {
    const curMode = app.settings.colorMode || 'light';
    openPickSheet('外观模式', [
      { label: '浅色', desc: '明亮白底（默认）', val: 'light' },
      { label: '深色', desc: '夜间护眼', val: 'dark' },
      { label: '跟随系统', desc: '随手机深色模式切换', val: 'auto' },
    ].map(o => ({ label: o.label, desc: o.desc, on: curMode === o.val, onToggle: () => { app.settings = saveSettings({ colorMode: o.val }); applyAppearance(); } })), { onClose: refreshSettings });
  });
  view.querySelector('#cardStyleRow').addEventListener('click', () => {
    const cur = app.settings.cardStyle === 'flat' ? 'flat' : 'soft';
    openPickSheet('卡片质感', [
      { label: '柔和', desc: '卡片带轻微阴影，更有层次', on: cur === 'soft', onToggle: () => { app.settings = saveSettings({ cardStyle: 'soft' }); applyAppearance(); } },
      { label: '极简', desc: '去阴影纯平面，更干净', on: cur === 'flat', onToggle: () => { app.settings = saveSettings({ cardStyle: 'flat' }); applyAppearance(); } },
    ], { onClose: refreshSettings });
  });
  const bindSwitch = (id, key, onMsg, offMsg) => {
    view.querySelector(id).addEventListener('click', e => {
      const on = !e.currentTarget.classList.contains('on');
      app.settings = saveSettings({ [key]: on });
      e.currentTarget.classList.toggle('on', on);
      e.currentTarget.setAttribute('aria-checked', String(on));
      applyAppearance();
      toast(on ? onMsg : offMsg);
    });
  };
  bindSwitch('#showPhonetic', 'showPhonetic', '背词卡片会显示音标', '音标改为随释义一起出现');
  bindSwitch('#favFirst', 'favFirst', '收藏的词会排在前面', '已关闭收藏优先');
  bindSwitch('#swipeGesture', 'swipeGesture', '可以左右滑动切词', '已关闭左右滑动切词');
  bindSwitch('#haptics', 'haptics', '操作时会震动反馈', '已关闭震动反馈');
  bindSwitch('#cardInputSwitch', 'cardInput', '简答题会显示作答框', '已关闭作答框');
  view.querySelector('#resetUnitRow').addEventListener('click', () => renderResetUnitProgress(backTo));
  view.querySelector('#bgRow').addEventListener('click', () => renderBackgroundPicker(backTo));
  view.querySelector('#aboutRow').addEventListener('click', () => renderAbout(backTo));
  view.querySelector('#updateRow').addEventListener('click', () => renderUpdatePage(backTo));
  view.querySelector('#logRow').addEventListener('click', () => renderChangelog(() => renderSettings(backTo)));
  view.querySelector('#exportBtn').addEventListener('click', () => renderExport(backTo));
  view.querySelector('#importBtn').addEventListener('click', () => renderImport(backTo));
  view.querySelector('#clearBtn').addEventListener('click', () => {
    if (!window.confirm('确定清除所有学习记录吗？此操作不可恢复')) return;
    clearSaved();
    refreshStats();
    toast('已清除学习记录');
    renderSettings(backTo);
  });
  show(view);
}

function renderResetUnitProgress(backTo = renderSettings) {
  resetCleanups();
  refreshStats();
  setTop('重置单元进度', '只清所选单元的学习记录', () => renderSettings(backTo));
  const enRows = SUBJECTS.en.units.map(u => {
    const ids = u.words.map(w => w.id);
    const done = ids.filter(id => app.progress[id]).length;
    return `
      <div class="row">
        <div class="unit-badge">${u.unit}</div>
        <div class="grow"><div class="name">Unit ${u.unit} <span class="unit-title-sub">${esc(u.title)}</span></div><div class="meta">${u.words.length} 词 · 有记录 ${done}</div></div>
        <button class="wrong-restore-btn" data-reset="${esc(ids.join(','))}" data-label="Unit ${u.unit}">重置</button>
      </div>`;
  }).join('');
  const mathRows = mathQuiz.map(c => {
    const ids = c.questions.map((_, i) => `m${c.chapter}-q${i}`);
    const done = ids.filter(id => app.progress[id]).length;
    return `
      <div class="row">
        <div class="unit-badge">${c.chapter}</div>
        <div class="grow"><div class="name">第 ${c.chapter} 章 <span class="unit-title-sub">${esc(c.title)}</span></div><div class="meta">${ids.length} 题 · 有记录 ${done}</div></div>
        <button class="wrong-restore-btn" data-reset="${esc(ids.join(','))}" data-label="第 ${c.chapter} 章">重置</button>
      </div>`;
  }).join('');
  const view = el(`
    <section class="view">
      <div class="tiny" style="margin:12px 0 8px;line-height:1.7">只清除所选单元的学习进度、错题与已掌握记录，收藏保留。</div>
      <div class="section-label"><h2>英语单元</h2></div>
      <div class="card">${enRows}</div>
      <div class="section-label"><h2>数学章节</h2></div>
      <div class="card">${mathRows}</div>
    </section>
  `);
  view.querySelectorAll('[data-reset]').forEach(b => {
    b.addEventListener('click', () => {
      const label = b.dataset.label;
      if (!window.confirm(`重置「${label}」的学习记录？进度和错题会清空，收藏保留`)) return;
      resetRecords(b.dataset.reset.split(','));
      refreshStats();
      toast(`已重置 ${label}`);
      keepScroll(() => renderResetUnitProgress(backTo));
    });
  });
  show(view);
}

function renderExport(settingsBack = renderMe) {
  resetCleanups();
  setTop('导出学习记录', '', () => renderSettings(settingsBack));
  const text = exportData();
  const view = el(`
    <section class="view">
      <div class="tiny" style="margin:12px 0 8px;line-height:1.7">可分享/保存为文件或复制文本，下次在「导入学习记录」里粘贴恢复。</div>
      <textarea class="data-box" id="dataBox" readonly>${esc(text)}</textarea>
      <div style="display:flex;flex-direction:column;gap:12px;margin-top:16px">
        <button class="btn primary" id="share">分享 / 保存备份</button>
        <button class="btn ghost" id="copy">复制文本</button>
        <button class="btn quiet" id="back2">返回</button>
      </div>
    </section>
  `);
  view.querySelector('#share').addEventListener('click', () => {
    const d = new Date();
    const name = `mozhi-backup-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.json`;
    if (window.AndroidTTS && typeof window.AndroidTTS.shareText === 'function') {
      try { window.AndroidTTS.shareText('墨知学习记录备份', text); return; } catch {}
    }
    try {
      const blob = new Blob([text], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast('已生成备份文件');
    } catch { toast('当前环境不支持保存文件，请用复制文本'); }
  });
  view.querySelector('#copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(text);
      toast('已复制');
    } catch {
      const box = view.querySelector('#dataBox');
      box.select();
      const ok = document.execCommand('copy');
      toast(ok ? '已复制' : '请长按文本手动复制');
    }
  });
  view.querySelector('#back2').addEventListener('click', () => renderSettings(settingsBack));
  show(view);
}

function renderImport(settingsBack = renderMe) {
  resetCleanups();
  setTop('导入学习记录', '', () => renderSettings(settingsBack));
  const view = el(`
    <section class="view">
      <div class="tiny" style="margin:12px 0 8px;line-height:1.7">粘贴之前导出的 JSON，导入会覆盖当前的进度、收藏、错题与统计。</div>
      <textarea class="data-box" id="dataBox" placeholder="在这里粘贴 JSON"></textarea>
      <div style="display:flex;gap:12px;margin-top:16px">
        <button class="btn ghost" id="back2">取消</button>
        <button class="btn primary" id="doImport">导入</button>
      </div>
    </section>
  `);
  view.querySelector('#back2').addEventListener('click', () => renderSettings(settingsBack));
  view.querySelector('#doImport').addEventListener('click', () => {
    const text = view.querySelector('#dataBox').value;
    if (!importData(text)) { toast('内容不是有效的学习记录'); return; }
    refreshStats();
    app.settings = loadSettings();
    applyAppearance();
    scheduleRemindCheck();
    toast('已导入学习记录');
    renderSettings(settingsBack);
  });
  show(view);
}

const tools = mountTools({
  el, esc, setTop, show, toast, app,
  chev: ICON.chev,
  backToTab: () => renderTab(app.tab === 'home' ? 'home' : 'learn'),
  words: () => SUBJECTS.en.units.flatMap(u => u.words),
  openPickSheet,
  startRandomMath: () => {
    const all = mathAllQuestions();
    if (!all.length) { toast('题库还是空的'); return; }
    const q = all[Math.floor(Math.random() * all.length)];
    startMathQuiz([q], '随机题目 · 数学', { backTo: () => tools.renderRandomTool() });
  },
  startRandomMathGenerated: () => {
    const qs = generateMathQuestions({ count: 5 });
    if (!qs.length) { toast('暂时无法生成题目'); return; }
    startMathQuiz(qs, '随机题目 · 自动出题', { backTo: () => tools.renderRandomTool(), generated: true });
  },
  startRandomChem: () => {
    const pool = chemAllQuestions();
    if (!pool.length) { toast('化学题库还是空的'); return; }
    const q = pool[Math.floor(Math.random() * pool.length)];
    startChemQuiz([q], `随机化学 · ${q.kind || '化学'}`, () => tools.renderRandomTool());
  },
  startRandomChemCard: () => {
    const pool = chemAllQuestions().filter(q => q.type === 'card');
    if (!pool.length) { toast('暂时没有化学简答题'); return; }
    const q = pool[Math.floor(Math.random() * pool.length)];
    startChemQuiz([q], `化学简答 · ${q.kind || '简答'}`, () => tools.renderRandomTool());
  },
});

// 全局外观设置：字号 + 主题色 + 自定义背景
function themeName(t) {
  if (t === 'custom') return '自定义';
  return { green: '墨绿', blue: '藏蓝', amber: '赭金', red: '绯红' }[t || 'green'] || '墨绿';
}

// 自定义主题色：按传入的颜色计算浅色/深色变体（兼容旧 WebView，不用 color-mix）
function hexToRgb(hex) {
  const h = String(hex || '').replace('#', '');
  const v = h.length === 3 ? h.split('').map(c => c + c).join('') : h;
  if (!/^[0-9a-fA-F]{6}$/.test(v)) return null;
  return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
}
function mixRgb(a, b, t) {
  return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)];
}
const rgbStr = (c, a) => (a == null ? `rgb(${c[0]}, ${c[1]}, ${c[2]})` : `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`);
function applyCustomTheme() {
  const hex = app.settings.customColor;
  const c = hexToRgb(hex);
  const root = document.documentElement;
  if (!c || (app.settings.theme || 'green') !== 'custom') {
    ['--accent', '--accent-lt', '--accent-dk', '--accent-soft', '--ok'].forEach(k => root.style.removeProperty(k));
    return;
  }
  const dark = root.dataset.mode === 'dark';
  const base = mixRgb(c, dark ? [255, 255, 255] : [0, 0, 0], dark ? 0.22 : 0);
  root.style.setProperty('--accent', rgbStr(base));
  root.style.setProperty('--accent-lt', rgbStr(mixRgb(base, [255, 255, 255], 0.12)));
  root.style.setProperty('--accent-dk', rgbStr(mixRgb(base, [0, 0, 0], 0.14)));
  root.style.setProperty('--accent-soft', rgbStr(dark ? mixRgb(c, [18, 21, 19], 0.78) : mixRgb(c, [255, 255, 255], 0.88)));
  root.style.setProperty('--ok', rgbStr(base));
}

function renderCustomColor(backTo = renderSettings) {
  resetCleanups();
  setTop('自定义主题色', '选一个喜欢的颜色', () => renderSettings(backTo));
  const presets = ['#1E6B52', '#2F5D8A', '#9A6B1E', '#9E3B34', '#6A4C93', '#0F7C8A', '#B04A7A', '#3F6B2E', '#5A5F66'];
  const cur = /^#[0-9a-fA-F]{6}$/.test(app.settings.customColor || '') ? app.settings.customColor : '#1E6B52';
  const view = el(`
    <section class="view">
      <div class="card color-card">
        <div class="color-preview" id="colorPreview" style="background:${esc(cur)}"></div>
        <div class="color-val" id="colorVal">${esc(cur.toUpperCase())}</div>
        <input type="color" class="color-input" id="colorInput" value="${esc(cur)}" aria-label="选择颜色">
        <div class="tiny" style="text-align:center;margin-top:6px">点上方色块也可以直接输入 #RRGGBB</div>
      </div>
      <div class="section-label"><h2>推荐颜色</h2></div>
      <div class="color-presets">
        ${presets.map(c => `<button class="color-dot ${c.toLowerCase() === cur.toLowerCase() ? 'on' : ''}" data-c="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}
      </div>
      <div class="tiny" style="margin-top:12px;line-height:1.7">自定义主题色会用于按钮、选中态和进度条；深浅色模式会自动调整亮度。</div>
    </section>
  `);
  const preview = view.querySelector('#colorPreview');
  const valEl = view.querySelector('#colorVal');
  const input = view.querySelector('#colorInput');
  const apply = c => {
    if (!hexToRgb(c)) return;
    app.settings = saveSettings({ theme: 'custom', customColor: c });
    preview.style.background = c;
    valEl.textContent = c.toUpperCase();
    view.querySelectorAll('.color-dot').forEach(b => b.classList.toggle('on', b.dataset.c.toLowerCase() === c.toLowerCase()));
    applyAppearance();
  };
  input.addEventListener('input', () => apply(input.value));
  input.addEventListener('change', () => toast('已应用自定义主题色'));
  view.querySelectorAll('.color-dot').forEach(b => b.addEventListener('click', () => { input.value = b.dataset.c; apply(b.dataset.c); }));
  show(view);
}

function applyAppearance() {
  const scale = Number(app.settings.fontScale) || 1;
  // 界面字号全部用 px 固定，只改 root font-size 无效；用整页 zoom 真正缩放
  document.documentElement.style.zoom = String(scale);
  document.documentElement.dataset.theme = app.settings.theme || 'green';
  const mode = app.settings.colorMode || 'light';
  const prefersDark = !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.mode = (mode === 'dark' || (mode === 'auto' && prefersDark)) ? 'dark' : 'light';
  applyCustomTheme();
  applyBackground();
  // 卡片质感：soft（柔和阴影）/ flat（极简无阴影）
  document.documentElement.dataset.cardStyle = app.settings.cardStyle === 'flat' ? 'flat' : 'soft';
  // 关闭横向滑动切词
  document.documentElement.classList.toggle('no-swipe', app.settings.swipeGesture === false);
}

// 跟随系统模式：系统深浅色变化时刷新外观
try {
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  mq.addEventListener?.('change', () => {
    if ((app.settings.colorMode || 'light') === 'auto') applyAppearance();
  });
} catch {}

// 自定义背景：图片铺在底层，卡片/导航半透明透出；bgOpacity 控制背景图不透明度
function applyBackground() {
  let layer = document.getElementById('bgLayer');
  const img = app.settings.bgImage || '';
  const op = Number(app.settings.bgOpacity);
  const a = Number.isFinite(op) ? op : 1;
  if (!layer) {
    layer = document.createElement('div');
    layer.id = 'bgLayer';
    layer.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(layer, document.body.firstChild);
  }
  layer.style.backgroundImage = img ? `url(${JSON.stringify(img)})` : 'none';
  layer.style.opacity = String(a);
  document.documentElement.classList.toggle('has-bg', !!img);
}

function renderBackgroundPicker(settingsBack = renderMe) {
  resetCleanups();
  setTop('自定义背景', '选图 + 调透明度', () => renderSettings(settingsBack));
  const cur = app.settings.bgImage || '';
  const stops = ['#EFE9DC', '#E8F0EA', '#E6EBF3', '#F3E6E1', '#ECE6F2', '#F5EEDF'];
  const presets = stops.map(c => {
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='40' height='40'><rect width='40' height='40' fill='${c}'/><circle cx='30' cy='10' r='12' fill='rgba(255,255,255,.28)'/><path d='M0 40 L14 20 L26 31 L40 18 L40 40 Z' fill='rgba(0,0,0,.05)'/></svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  });
  const view = el(`
    <section class="view bg-picker-view">
      <div class="bg-preview" id="bgPreview"><span>背景预览（透明度实时显示）</span></div>
      <div class="filter-block">
        <div class="eyebrow">选择预设</div>
        <button class="pick-btn" id="bgPresetPick" style="margin-top:8px;width:100%">
          <span class="pick-label">背景</span><span class="pick-value" id="bgPresetValue"></span><span class="pick-chev">${ICON.chev}</span>
        </button>
      </div>
      <div class="filter-block">
        <div class="eyebrow">从相册选图</div>
        <input type="file" accept="image/*" id="bgFile" class="search-input" style="margin-top:8px">
      </div>
      <div class="filter-block">
        <div class="eyebrow">背景透明度 <span class="tiny" id="bgOpVal"></span></div>
        <input type="range" id="bgOpacity" class="bg-range" min="0.1" max="1" step="0.05">
      </div>
      <button class="btn primary" id="bgSave" style="margin-top:14px">保存</button>
    </section>
  `);
  const opacityInput = view.querySelector('#bgOpacity');
  const opVal = view.querySelector('#bgOpVal');
  const preview = view.querySelector('#bgPreview');
  let pending = cur;
  opacityInput.value = String(Number.isFinite(Number(app.settings.bgOpacity)) ? Number(app.settings.bgOpacity) : 1);
  const paintPresetLabel = () => {
    const idx = presets.indexOf(pending);
    const node = view.querySelector('#bgPresetValue');
    if (node) node.textContent = !pending ? '无背景' : idx >= 0 ? `预设 ${idx + 1}` : '相册图片';
  };
  const paintOp = () => {
    opVal.textContent = `${Math.round(Number(opacityInput.value) * 100)}%`;
    preview.style.backgroundImage = pending ? `url(${JSON.stringify(pending)})` : 'none';
    preview.style.opacity = pending ? String(Number(opacityInput.value)) : '0.3';
    preview.classList.toggle('empty', !pending);
    opacityInput.disabled = !pending;
    if (!pending) opVal.textContent = '';
    paintPresetLabel();
  };
  paintOp();
  view.querySelector('#bgPresetPick').addEventListener('click', () => {
    openPickSheet('选择预设背景', [
      { label: '无背景', desc: '不使用背景图', on: !pending, onToggle: () => { pending = ''; } },
      ...presets.map((p, i) => ({ label: `预设 ${i + 1}`, desc: `颜色方案 ${i + 1}`, on: pending === p, onToggle: () => { pending = p; } })),
    ], { onClose: () => paintOp() });
  });
  const fileInput = view.querySelector('#bgFile');
  fileInput.addEventListener('change', () => {
    const f = fileInput.files && fileInput.files[0];
    if (!f) return;
    if (!/^image\//.test(f.type)) { toast('请选择图片文件'); return; }
    if (f.size > 6 * 1024 * 1024) { toast('图片太大了，建议小于 6MB'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      pending = String(reader.result || '');
      toast('已选用这张图片');
      paintOp();
    };
    reader.readAsDataURL(f);
  });
  opacityInput.addEventListener('input', paintOp);
  view.querySelector('#bgSave').addEventListener('click', () => {
    app.settings = saveSettings({ bgImage: pending, bgOpacity: Number(opacityInput.value) });
    applyAppearance();
    toast(pending ? '背景已保存' : '背景已清除');
    renderSettings(settingsBack);
  });
  show(view);
}

applyAppearance();
scheduleRemindCheck();
renderHome();
