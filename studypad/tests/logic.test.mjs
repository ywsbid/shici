// 逻辑与数据完整性测试：node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const WORKSPACE = path.resolve(ROOT, '..');

const { units } = await import('../js/data-part4.js');
const { mathQuiz } = await import('../js/data-math.js');
const { grammarTopics } = await import('../js/data-grammar.js');
const { generateMathQuestions, getGenerators, createRng } = await import('../js/question-gen.js');
const figures = await import('../js/figures.js');
const { analyzeSentence, autoFixSentence, posTip } = await import('../js/sentence-check.js');
const pron = await import('../js/pron-check.js');
const wp = await import('../js/word-problem.js');
const cc = await import('../js/chem-check.js');
const { chemUnits } = await import('../js/data-chemistry.js');
const contentLib = await import('../scripts/content-lib.mjs');
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/manifest.json'), 'utf8'));

const allWords = units.flatMap(u => u.words);
const allMath = mathQuiz.flatMap(c => c.questions);

test('版本号在 main.js / build.gradle / version.json / CHANGELOG 保持一致', () => {
  const main = fs.readFileSync(path.join(ROOT, 'js/main.js'), 'utf8');
  const name = main.match(/const APP_VERSION_NAME = '([^']+)'/)?.[1];
  const code = Number(main.match(/const APP_VERSION_CODE = (\d+)/)?.[1]);
  const changelogTop = main.match(/const CHANGELOG = \[\s*\{\s*version: 'v([^']+)'/)?.[1];
  const build = fs.readFileSync(path.join(WORKSPACE, 'studypad-app/android/app/build.gradle'), 'utf8');
  const bName = build.match(/versionName "([^"]+)"/)?.[1];
  const bCode = Number(build.match(/versionCode (\d+)/)?.[1]);
  const vj = JSON.parse(fs.readFileSync(path.join(WORKSPACE, 'version.json'), 'utf8'));
  assert.equal(name, bName, 'main.js 与 build.gradle versionName');
  assert.equal(code, bCode, 'main.js 与 build.gradle versionCode');
  assert.equal(changelogTop, name, 'CHANGELOG 首条版本号');
  assert.equal(vj.versionName, name, 'version.json versionName');
  assert.equal(Number(vj.versionCode), code, 'version.json versionCode');
  assert.ok(Array.isArray(vj.notes) && vj.notes.length > 0, 'version.json notes');
});

test('英语词库：单元/词数与 manifest 一致，id / 英文唯一，字段完整', () => {
  assert.equal(units.length, manifest.english.units);
  assert.equal(allWords.length, manifest.english.words);
  assert.equal(new Set(allWords.map(w => w.id)).size, allWords.length, 'id 唯一');
  assert.equal(new Set(allWords.map(w => w.en.toLowerCase())).size, allWords.length, '英文唯一');
  const basic = units.find(u => u.unit === 9);
  assert.equal(basic.title, 'Basic Words');
  assert.equal(basic.words.length, manifest.english.basicWords);
  for (const w of allWords) {
    assert.ok(w.id && w.en && w.cn, `字段缺失: ${w.id}`);
    assert.ok(w.level === undefined);
  }
  for (const w of basic.words) assert.ok(w.ex && w.exCn && w.ph && w.pos, `基础词字段不全: ${w.en}`);
});

test('数学题库：章节/题数与 manifest 一致，选项/答案/解析/配图合法', () => {
  assert.equal(mathQuiz.length, manifest.math.chapters);
  assert.equal(allMath.length, manifest.math.questions);
  assert.deepEqual(
    Object.fromEntries(mathQuiz.map(c => [String(c.chapter), c.questions.length])),
    Object.fromEntries(Object.entries(manifest.math.perChapter).map(([k, v]) => [String(k), v]))
  );
  for (const c of mathQuiz) {
    c.questions.forEach((q, i) => {
      const id = `m${c.chapter}-q${i}`;
      assert.ok(q.stem && q.explain, `题干/解析缺失 ${id}`);
      if (q.type === 'choice') {
        assert.equal(q.options.length, 4, `选项数 ${id}`);
        assert.equal(new Set(q.options).size, 4, `选项重复 ${id}`);
        assert.match(q.answer, /^[A-D]$/, `答案 ${id}`);
      } else if (q.type === 'fill') {
        assert.ok(Array.isArray(q.answers) && q.answers.length > 0, `填空答案 ${id}`);
      } else {
        assert.fail(`未知题型 ${id}`);
      }
      if (q.fig) assert.ok(q.fig.startsWith('<svg') && q.fig.endsWith('</svg>'), `配图非法 ${id}`);
    });
  }
  assert.equal(allMath.filter(q => q.fig).length, manifest.math.figures, '带图题数量');
});

test('语法题库：数量与 manifest 一致，选项/答案合法且题干不重复', () => {
  assert.equal(grammarTopics.length, manifest.grammar.topics);
  const qs = grammarTopics.flatMap(t => t.quiz);
  assert.equal(qs.length, manifest.grammar.questions);
  assert.equal(new Set(qs.map(q => q.stem)).size, qs.length, '题干重复');
  for (const t of grammarTopics) {
    assert.equal(t.quiz.length, manifest.grammar.perTopic[t.id], `${t.id} 题数`);
    for (const q of t.quiz) {
      assert.equal(q.options.length, 4);
      assert.match(q.answer, /^[A-D]$/);
      assert.ok(q.explain);
    }
  }
});

test('content/*.json 合法，且 extra 数据与 manifest 同步', async () => {
  const content = contentLib.loadContent();
  const base = await contentLib.loadBase();
  const { errors, normalized } = contentLib.validateContent(content, base);
  assert.deepEqual(errors, [], 'content/*.json 有校验错误');
  const { files, manifest: expected } = contentLib.generateOutputs(normalized, base);
  for (const [rel, text] of Object.entries(files)) {
    const actual = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.equal(actual, text, `${rel} 与 content/*.json 不同步（运行 npm run content:build）`);
  }
  const diskManifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/manifest.json'), 'utf8'));
  assert.deepEqual(diskManifest, expected, 'content/manifest.json 与 content/*.json 不同步（运行 npm run content:build）');
  assert.deepEqual(manifest, expected, 'content/manifest.json 与当前内容不一致');
});

test('化学题库：7 单元 40 题，知识点与选择题合法', async () => {
  const { chemUnits } = await import('../js/data-chemistry.js');
  assert.equal(chemUnits.length, 7);
  const qs = chemUnits.flatMap(u => u.questions);
  assert.equal(qs.length, 40);
  assert.equal(new Set(qs.map(q => q.id)).size, qs.length, 'id 唯一');
  const choices = qs.filter(q => q.type === 'choice');
  assert.equal(choices.length, 24);
  const cards = qs.filter(q => q.type === 'card');
  assert.equal(cards.length, 16);
  for (const u of chemUnits) {
    assert.ok(u.title && u.points.length >= 8, `知识点 ${u.unit}`);
    for (const q of u.questions) {
      assert.ok(q.id && q.stem && (q.answer || q.explain), `字段缺失 ${q.id}`);
      assert.ok(['基础', '中档', '拔高'].includes(q.levelName), `难度 ${q.id}`);
      if (q.type === 'choice') {
        assert.equal(q.options.length, 4);
        assert.equal(new Set(q.options).size, 4);
        assert.match(q.answer, /^[A-D]$/);
        assert.ok(q.explain);
      }
    }
  }
});

test('压轴例题：数量与 manifest 一致，字段与配图完整', async () => {
  const { mathExamples } = await import('../js/data-math-examples-extra.js');
  assert.equal(mathExamples.length, manifest.examples.total);
  assert.equal(new Set(mathExamples.map(e => e.id)).size, mathExamples.length, '例题 id 唯一');
  for (const e of mathExamples) {
    assert.ok(e.id && e.chapter && e.level && e.stem && e.answer, `例题字段缺失: ${e.id}`);
    if (e.fig) assert.ok(e.fig.startsWith('<svg') && e.fig.endsWith('</svg>'), `例题配图非法: ${e.id}`);
  }
  const a = figures.figParabolaRich({ a: 1, b: -2, c: -3, points: [{ x: 3, y: 0, label: 'A' }], lines: [{ k: 1, m: -3 }] });
  assert.ok(a.startsWith('<svg') && a.includes('A') && a.includes('顶点'));
  const b = figures.figHyperbolaRich({ k: 6, lines: [{ k: 1, m: 5 }] });
  assert.ok(b.startsWith('<svg') && b.includes('<path'));
  const c = figures.figCustom({ elements: [{ t: 'line', x1: 10, y1: 10, x2: 90, y2: 80 }, { t: 'angle', cx: 50, cy: 50, ax: 90, ay: 50, bx: 50, by: 90, label: '60°' }] });
  assert.ok(c.includes('60°'));
});

test('通用题目生成器：模板生成合法且不重复（含进阶几何）', () => {
  assert.equal(getGenerators('math').length, 51);
  for (const tag of ['一元二次方程', '二次函数', '反比例函数', '概率初步', '圆', '坐标与旋转', '代数基础']) {
    assert.ok(getGenerators('math').some(g => g.tag === tag), `缺少知识点模板：${tag}`);
  }
  const geo4 = getGenerators('math').filter(g => g.level === 4 && ['几何', '旋转'].includes(g.tag));
  assert.ok(geo4.length >= 7, `挑战几何模板数 ${geo4.length}`);
  for (const g of geo4) {
    for (const seed of [3, 11, 29]) {
      const q = g.build(createRng(seed));
      assert.ok(q && q.stem && q.explain, `${g.id} 生成失败`);
      assert.ok(q.fig && q.fig.startsWith('<svg') && q.fig.endsWith('</svg>'), `${g.id} 缺配图`);
      if (q.type === 'choice') { assert.equal(q.options.length, 4); assert.equal(new Set(q.options).size, 4); assert.match(q.answer, /^[A-D]$/); }
      else assert.ok(q.answers.length > 0);
    }
  }
  const all = [];
  for (const seed of [1, 2, 3, 42, 2026]) {
    const qs = generateMathQuestions({ count: 14, seed });
    assert.equal(qs.length, 14, `seed ${seed} 数量`);
    assert.equal(new Set(qs.map(q => q.id)).size, 14, `seed ${seed} id 唯一`);
    assert.equal(new Set(qs.map(q => q.stem)).size, 14, `seed ${seed} 题干唯一`);
    for (const q of qs) {
      assert.ok(q.generated === true && q.id.startsWith('gen-math-'));
      assert.ok(q.explain);
      if (q.type === 'choice') {
        assert.equal(q.options.length, 4);
        assert.equal(new Set(q.options).size, 4, `选项重复: ${q.stem}`);
        assert.match(q.answer, /^[A-D]$/);
      } else {
        assert.ok(q.answers.length > 0);
      }
      if (q.fig) assert.ok(q.fig.startsWith('<svg') && q.fig.endsWith('</svg>'));
    }
    all.push(...qs);
  }
  assert.ok(all.some(q => q.fig), '生成题应带配图');
  assert.ok(all.some(q => q.type === 'choice') && all.some(q => q.type === 'fill'), '应同时包含选择与填空');
});

test('配图模块：坐标刻度与已知条件标注', () => {
  const p = figures.figParabola({ a: 1, b: -2, c: -3 });
  assert.ok(p.includes('font-size="9"'), '抛物线应有刻度数字');
  assert.ok(p.includes('−2') && p.includes('>4<'), '抛物线 x 轴刻度');
  const h = figures.figHyperbola(6, { point: { x: 2, y: 3 } });
  assert.ok(h.includes('(2, 3)'));
  const chord = figures.figCircleChord({ r: 5, chord: 8 });
  assert.ok(chord.includes('OA=5') && chord.includes('AB=8'));
  const ins = figures.figInscribedAngle({ inscribed: 40 });
  assert.ok(ins.includes('40°'));
  const tan = figures.figTangent({ leg: 8, r: 15 });
  assert.ok(tan.includes('PA=8') && tan.includes('OA=15'));
  const lc = figures.figLineCircle({ relation: 'intersect', r: 5, d: 3 });
  assert.ok(lc.includes('r=5') && lc.includes('d=3'));
  const rot = figures.figPointRotation({ x: 4, y: 1, rx: 1, ry: -4 });
  assert.ok(rot.includes('A(4, 1)'), '标出已知点 A 坐标');
  for (const fn of Object.values(figures)) {
    assert.equal(typeof fn, 'function');
  }
});

test('造句分析：关键语法/语义问题优先，参考修改正确', () => {
  const w = (en, pos = '') => ({ en, pos, cn: '' });
  const r1 = analyzeSentence('herself is people', w('herself', 'pron.'), allWords);
  assert.equal(r1.score, 38);
  assert.match(r1.issues[0].title, /反身代词 herself 不能单独作主语/);
  assert.match(r1.issues[1].title, /is people 单复数不一致/);
  assert.ok(r1.issues[0].weight > r1.issues[r1.issues.length - 1].weight);
  assert.equal(r1.issues[0].categoryLabel, '语法');
  assert.equal(autoFixSentence('herself is people', w('herself'), allWords), 'She is a person.');
  assert.match(posTip(w('herself', 'pron.')), /反身代词/);

  const good = analyzeSentence('My mother is a teacher.', w('mother', 'n.'), allWords);
  assert.equal(good.score, 100);
  assert.equal(good.issues.length, 0);
  assert.equal(autoFixSentence('My mother is a teacher.', w('mother'), allWords), 'My mother is a teacher.');

  const pairs = [
    ['People is friendly.', 'People are friendly.'],
    ['They is students.', 'They are students.'],
    ['He are happy.', 'He is happy.'],
    ['She go to school every day.', 'She goes to school every day.'],
    ['Me and my friend like music.', 'My friend and I like music.'],
    ['You can play with she.', 'You can play with her.'],
    ['I am agree with you.', 'I agree with you.'],
    ['There have a book on the desk.', 'There is a book on the desk.'],
    ['a people is coming.', 'A person is coming.'],
    ['She is students.', 'She is a student.'],
  ];
  for (const [input, expected] of pairs) {
    assert.equal(autoFixSentence(input, w('word'), allWords), expected, input);
  }
  // 不再判断语义（A is B 不成立），只按语法检查
  const sem = analyzeSentence('My finger is hand.', w('finger'), allWords);
  assert.ok(!sem.issues.some(i => i.category === 'semantic'), '不应再报语义问题');
  assert.ok(sem.issues.some(i => /表语名词缺限定词/.test(i.title)));
  assert.equal(autoFixSentence('My finger is hand.', w('finger'), allWords), 'My finger is a hand.');
  // 词语堆砌（结构不成立）要扣到低分
  const junk = analyzeSentence('Happily, banana pople apple is a to flower know yes ok good.', w('flower', 'n.'), allWords);
  assert.ok(junk.score < 45, `junk score ${junk.score}`);
  const jt = junk.issues.map(i => i.title).join(' | ');
  assert.match(jt, /多个谓语动词/);
  assert.match(jt, /冠词后面不能接 to/);
  assert.match(jt, /连续名词堆叠/);
  assert.match(jt, /口语词 yes/);
  // 合法句子不误伤
  for (const okSent of ['I like to play football.', 'She wants to go.', 'Let me help you.', 'I think he is right.', 'He said yes.', 'I went to school by bike.']) {
    const r = analyzeSentence(okSent, w('word'), allWords);
    assert.ok(!r.issues.some(i => i.weight > 0 && i.title !== '没有用上目标词'), `${okSent} 被误判: ${r.issues.map(i => i.title).join(' | ')}`);
  }
  const there = analyzeSentence('There have a book on the desk.', w('book'), allWords);
  assert.ok(there.issues.some(i => /There have/.test(i.title)));

  // 不认识的词也按单数主语处理；只检查语法
  const haap = analyzeSentence('haap is know', w('brave', 'adj.'), allWords);
  assert.ok(haap.issues.some(i => /be 动词多余/.test(i.title)));
  assert.equal(autoFixSentence('haap is know', w('brave'), allWords), 'Haap knows.');
  assert.equal(autoFixSentence('haap know', w('brave'), allWords), 'Haap knows.');
  const shortOk = analyzeSentence('Haap knows.', w('haap'), allWords);
  assert.equal(shortOk.score, 100, '语法正确的短句不再扣分');
  assert.ok(!analyzeSentence('Haap knows.', w('haap'), allWords).issues.some(i => i.weight > 0));

  // 加强后的语法规则
  assert.equal(autoFixSentence('He can plays football.', w('word'), allWords), 'He can play football.');
  assert.equal(autoFixSentence('There is many books.', w('word'), allWords), 'There are many books.');
  assert.equal(autoFixSentence('He very happy.', w('word'), allWords), 'He is very happy.');
  assert.equal(autoFixSentence("She don't like it.", w('word'), allWords), "She doesn't like it.");
  assert.equal(autoFixSentence('I want a water.', w('word'), allWords), 'I want water.');
  assert.equal(autoFixSentence('Because it rained, so I stayed home.', w('word'), allWords), 'Because it rained, I stayed home.');
  assert.ok(analyzeSentence('The boy play football.', w('word'), allWords).issues.some(i => /主谓一致/.test(i.title)));
  assert.ok(analyzeSentence('Because he was ill, so he stayed home.', w('word'), allWords).issues.some(i => /because 和 so/.test(i.title)));
});

test('发音跟读：评分、漏读字母、音节与提示', () => {
  assert.equal(pron.normalizePron('  Apple! '), 'apple');
  assert.deepEqual(pron.scorePron('apple', ['apple']), { score: 100, matched: true, heard: 'apple', best: 'apple', level: 'great' });
  const near = pron.scorePron('apple', ['apples']);
  assert.equal(near.level, 'good');
  assert.ok(near.score >= 70 && near.score < 100);
  assert.equal(pron.scorePron('apple', ['an apple please']).score, 95);
  assert.equal(pron.scorePron('apple', ['banana']).level, 'try');
  assert.equal(pron.scorePron('apple', []).score, 0);
  assert.equal(pron.diffLetters('apple', 'aple').missing, 'p');
  assert.equal(pron.diffLetters('apple', 'apple').missing, '');
  const sy = pron.syllableHint('/ˌkɑːntrɪˈbjuːʃ(ə)n/');
  assert.equal(sy.parts.length, 2);
  assert.match(sy.stress, /第 2 个音节重读/);
  assert.ok(pron.pronTips('three').some(t => t.includes('th')));
  assert.ok(pron.pronTips('phone').some(t => t.includes('ph')));
  assert.ok(pron.scoreLevelLabel('great').includes('很棒'));
});

test('化学反应器：化学式解析、方程式配平与知识库检索', async () => {
  const cr = await import('../js/chem-reactor.js');
  const { chemUnits } = await import('../js/data-chemistry.js');
  const w = cr.formulaInfo('H2O');
  assert.equal(w.mr, 18);
  assert.deepEqual(w.counts, { H: 2, O: 1 });
  assert.equal(cr.formulaInfo('Ca(OH)2').mr, 74);
  assert.equal(cr.formulaInfo('Fe2(SO4)3').mr, 400);
  assert.throws(() => cr.parseFormula('Xx2'));
  assert.throws(() => cr.parseFormula('H2O)'));
  assert.throws(() => cr.parseFormula('h2o'));
  const cases = [
    ['H2 + O2 = H2O', '2H2 + O2 = 2H2O', true],
    ['Fe + O2 = Fe3O4', '3Fe + 2O2 = Fe3O4', true],
    ['KMnO4 = K2MnO4 + MnO2 + O2', '2KMnO4 = K2MnO4 + MnO2 + O2', true],
    ['CH4 + O2 = CO2 + H2O', 'CH4 + 2O2 = CO2 + 2H2O', true],
    ['NaOH + HCl = NaCl + H2O', 'NaOH + HCl = NaCl + H2O', false],
    ['CaCO3 + HCl = CaCl2 + H2O + CO2', 'CaCO3 + 2HCl = CaCl2 + H2O + CO2', true],
    ['C2H5OH + O2 = CO2 + H2O', 'C2H5OH + 3O2 = 2CO2 + 3H2O', true],
  ];
  for (const [input, expected, changed] of cases) {
    const r = cr.balanceEquation(input);
    assert.ok(r.ok, `${input} 配平失败: ${r.error}`);
    assert.equal(r.balanced, expected, input);
    assert.equal(!r.already, changed, input);
  }
  const r2 = cr.balanceEquation('H2O2 —MnO2→ H2O + O2');
  assert.ok(r2.ok);
  assert.equal(r2.balanced, '2H2O2 = 2H2O + O2');
  assert.equal(r2.condition, 'MnO2');
  assert.equal(cr.balanceEquation('H2 + H2 = O2').ok, false);
  assert.equal(cr.balanceEquation('H2O = H2O').ok, true);
  const kb = cr.searchKnowledge(chemUnits, ['H2O']);
  assert.ok(kb.points.length > 0, 'H2O 应匹配到知识点');
  const kb2 = cr.searchKnowledge(chemUnits, ['CO2']);
  assert.ok(kb2.questions.length > 0, 'CO2 应匹配到题目');
  const sr = cr.suggestReactions('H2 + O2');
  assert.ok(sr.ok && sr.candidates.some(c => c.balanced === '2H2 + O2 = 2H2O'), '反应物补全');
  const sr1 = cr.suggestReactions('H2 + O2 =');
  assert.ok(sr1.ok && sr1.mode === 'reactants' && sr1.candidates.length === 1);
  const sr2 = cr.suggestReactions('H2O2');
  assert.ok(sr2.ok && sr2.candidates.some(c => c.balanced === '2H2O2 = 2H2O + O2'));
  assert.equal(cr.suggestReactions('Xx').ok, false);
  // 自动大写
  assert.equal(cr.normalizeChemCase('h2o'), 'H2O');
  assert.equal(cr.normalizeChemCase('caco3'), 'CaCO3');
  assert.equal(cr.normalizeChemCase('ca(oh)2'), 'Ca(OH)2');
  assert.equal(cr.normalizeChemCase('fe2(so4)3'), 'Fe2(SO4)3');
  assert.equal(cr.normalizeChemCase('2naoh + cucl2 = cu(oh)2↓ + 2nacl'), '2NaOH + CuCl2 = Cu(OH)2↓ + 2NaCl');
  assert.equal(cr.normalizeChemCase('ch4 + 2o2 = co2 + 2h2o'), 'CH4 + 2O2 = CO2 + 2H2O');
  assert.equal(cr.normalizeChemCase('h2o2 —mno2→ h2o + o2'), 'H2O2 —MnO2→ H2O + O2');
  assert.equal(cr.normalizeChemCase('ch3cooh'), 'CH3COOH');
});

test('发音音频分析：音节估计、节奏/音量/音高评分', async () => {
  const pa = await import('../js/pron-audio.js');
  assert.equal(pa.estimateSyllables('apple', '/ˈæpl/'), 2);
  assert.equal(pa.estimateSyllables('make', '/meɪk/'), 1);
  assert.equal(pa.estimateSyllables('teacher', '/ˈtiːtʃər/'), 2);
  const sr = 16000;
  const tone = (dur, f0, sweep, amp) => {
    const n = Math.floor(sr * dur), a = new Float32Array(n);
    for (let i = 0; i < n; i++) { const t = i / sr; a[i] = amp * Math.sin(2 * Math.PI * (f0 + sweep * t) * t); }
    return a;
  };
  const concat = (...arrs) => {
    const n = arrs.reduce((a, b) => a + b.length, 0), out = new Float32Array(n);
    let o = 0; for (const a of arrs) { out.set(a, o); o += a.length; } return out;
  };
  const silence = dur => new Float32Array(Math.floor(sr * dur));
  const good = pa.analyzeSpeech(concat(tone(0.22, 180, 120, 0.25), silence(0.09), tone(0.22, 240, -100, 0.25)), sr, { word: 'apple', ph: '/ˈæpl/' });
  assert.equal(good.metrics.syllables, 2);
  assert.equal(good.metrics.expectedSyllables, 2);
  assert.ok(good.score >= 85, `good score ${good.score}`);
  assert.ok(good.metrics.volumeDb > -30 && good.metrics.volumeDb < 0);
  assert.ok(good.metrics.pitchMean > 80 && good.metrics.pitchMean < 500);
  assert.ok(good.tips.length >= 2);
  const one = pa.analyzeSpeech(tone(0.5, 200, 20, 0.25), sr, { word: 'apple', ph: '/ˈæpl/' });
  assert.equal(one.metrics.syllables, 1);
  assert.ok(one.tips.some(t => /音节/.test(t)));
  const quiet = pa.analyzeSpeech(tone(0.4, 200, 0, 0.008), sr, { word: 'apple', ph: '/ˈæpl/' });
  assert.ok(quiet.score < good.score);
  assert.equal(pa.analyzeSpeech(silence(0.5), sr, { word: 'apple', ph: '/ˈæpl/' }).score, 0);
  assert.equal(pa.analyzeSpeech(new Float32Array(0), sr, { word: 'apple' }).score, 0);
  // 重音位置识别
  assert.equal(pa.stressIndexFromPh('/ˈæpl/'), 0);
  assert.equal(pa.stressIndexFromPh('/təˈdeɪ/'), 1);
  const stressed = pa.analyzeSpeech(concat(tone(0.24, 180, 80, 0.35), silence(0.12), tone(0.22, 230, -60, 0.16)), sr, { word: 'apple', ph: '/ˈæpl/' });
  assert.equal(stressed.metrics.expectedStress, 0);
  assert.equal(stressed.metrics.detectedStress, 0);
  assert.equal(stressed.metrics.stressOk, true);
  assert.ok(stressed.metrics.snrDb >= 0);
  const reversed = pa.analyzeSpeech(concat(tone(0.24, 180, 80, 0.14), silence(0.12), tone(0.22, 230, -60, 0.35)), sr, { word: 'apple', ph: '/ˈæpl/' });
  assert.equal(reversed.metrics.stressOk, false);
  assert.ok(reversed.score < stressed.score);
  // WAV 回放编码
  const wav = pa.encodeWav(stressed.envelope.length ? concat(tone(0.1, 200, 0, 0.2)) : new Float32Array(0), sr);
  assert.equal(new TextDecoder().decode(new Uint8Array(wav, 0, 4)), 'RIFF');
  // 与标准发音的音素序列对比
  const wordSeq = (seq, f0 = 120, scale = 1) => {
    const total = seq.reduce((a, s) => a + s[2], 0);
    const n = Math.floor(sr * total), out = new Float32Array(n);
    let pos = 0;
    for (const [F1, F2, dur] of seq) {
      const m = Math.floor(sr * dur);
      for (let i = 0; i < m && pos + i < n; i++) {
        const t = i / sr, env = Math.sin(Math.PI * i / m) ** 0.7;
        let smp = 0;
        for (let k = 1; k <= 24; k++) {
          const f = f0 * k;
          const w = Math.exp(-Math.pow((f - F1 * scale) / 160, 2)) + 0.7 * Math.exp(-Math.pow((f - F2 * scale) / 240, 2));
          smp += w * Math.sin(2 * Math.PI * f * t) / Math.sqrt(k);
        }
        out[pos + i] = smp * env * 0.12;
      }
      pos += m;
    }
    return out;
  };
  const banana = wordSeq([[700, 1200, 0.16], [400, 2200, 0.15], [700, 1200, 0.18]], 130);
  const bananaOtherVoice = wordSeq([[700, 1200, 0.16], [400, 2200, 0.15], [700, 1200, 0.18]], 160, 1.1);
  const arrive = wordSeq([[500, 1800, 0.18], [700, 1200, 0.25]], 130);
  const selfCmp = pa.comparePronAudio(banana, sr, banana, sr);
  assert.equal(selfCmp.similarity, 100);
  const sameWord = pa.comparePronAudio(bananaOtherVoice, sr, banana, sr);
  const wrongWord = pa.comparePronAudio(arrive, sr, banana, sr);
  assert.ok(sameWord.similarity >= 65, `同词不同嗓音 ${sameWord.similarity}`);
  assert.ok(wrongWord.similarity < sameWord.similarity - 20, `不同词应明显更低 ${wrongWord.similarity} vs ${sameWord.similarity}`);
  assert.ok(wrongWord.similarity < 60, `不同词相似度 ${wrongWord.similarity}`);
  // 连续说话的包络峰补充音节数
  const n2 = Math.floor(sr * 0.6), bumps = new Float32Array(n2);
  for (let i = 0; i < n2; i++) {
    const t = i / sr;
    const bump = k => { const c = 0.6 * (k + 0.5) / 3; const d = Math.abs(t - c) / (0.1); return Math.max(0, Math.cos(d * Math.PI / 2)); };
    bumps[i] = 0.25 * Math.sin(2 * Math.PI * 200 * t) * (bump(0) * 0.8 + bump(1) * 1.0 + bump(2) * 0.8);
  }
  const bananaSpeech = pa.analyzeSpeech(bumps, sr, { word: 'banana', ph: '/bəˈnɑːnə/' });
  assert.equal(bananaSpeech.metrics.syllables, 3);
  assert.equal(bananaSpeech.metrics.expectedSyllables, 3);
});

test('应用题解析：答：前缀、x=、分数/小数/百分数/中文数字与单位', () => {
  const p1 = wp.parseWordAnswer('答：2.5米');
  assert.equal(p1.ok, true);
  assert.equal(p1.num, 2.5);
  assert.equal(p1.unit, '米');
  assert.equal(p1.percent, false);

  const p2 = wp.parseWordAnswer('x=12');
  assert.equal(p2.ok, true);
  assert.equal(p2.num, 12);
  assert.equal(p2.unit, '');

  const p3 = wp.parseWordAnswer('答: 0.25');
  assert.equal(p3.ok, true);
  assert.equal(p3.num, 0.25);

  assert.equal(wp.parseWordAnswer('3/4').num, 0.75);
  assert.equal(wp.parseWordAnswer('-2.5').num, -2.5);
  assert.equal(wp.parseWordAnswer('负3').num, -3);

  const pct = wp.parseWordAnswer('25%');
  assert.equal(pct.ok, true);
  assert.equal(pct.num, 25);
  assert.equal(pct.unit, '%');
  assert.equal(pct.percent, true);

  assert.equal(wp.parseWordAnswer('二十五').num, 25);
  assert.equal(wp.parseWordAnswer('一百').num, 100);

  const money = wp.parseWordAnswer('1,200元');
  assert.equal(money.ok, true);
  assert.equal(money.num, 1200);
  assert.equal(money.unit, '元');

  const cm = wp.parseWordAnswer('200厘米');
  assert.equal(cm.ok, true);
  assert.equal(cm.num, 200);
  assert.equal(cm.unit, '厘米');

  const empty = wp.parseWordAnswer('');
  assert.equal(empty.ok, false);
  assert.equal(empty.reason, 'empty');
  assert.equal(wp.parseWordAnswer('  答：').reason, 'empty');
  const bad = wp.parseWordAnswer('abc');
  assert.equal(bad.ok, false);
  assert.equal(bad.reason, 'not-number');
  assert.equal(wp.parseWordAnswer('十分之一').reason, 'not-number');
});

test('chineseToNumber：中文数字与非法输入', () => {
  assert.equal(wp.chineseToNumber('零'), 0);
  assert.equal(wp.chineseToNumber('一'), 1);
  assert.equal(wp.chineseToNumber('两'), 2);
  assert.equal(wp.chineseToNumber('十'), 10);
  assert.equal(wp.chineseToNumber('二十五'), 25);
  assert.equal(wp.chineseToNumber('三十二'), 32);
  assert.equal(wp.chineseToNumber('一百'), 100);
  assert.equal(wp.chineseToNumber('两百'), 200);
  assert.equal(wp.chineseToNumber('5'), 5);
  assert.equal(wp.chineseToNumber('3.5'), 3.5);
  assert.equal(wp.chineseToNumber('abc'), null);
  assert.equal(wp.chineseToNumber(''), null);
  assert.equal(wp.chineseToNumber(null), null);
});

test('应用题判断：单位换算、百分数、缺单位/错单位与合理值约束', () => {
  // 正确：单位一致 / 厘米换算 / 百分数互通 / 不带单位但未要求
  assert.equal(wp.judgeWordProblem('5米', { value: 5, unit: '米' }).correct, true);
  assert.equal(wp.judgeWordProblem('200厘米', { value: 2, unit: '米' }).correct, true);
  assert.equal(wp.judgeWordProblem('25%', { value: 25, unit: '%' }).correct, true);
  assert.equal(wp.judgeWordProblem('0.25', { value: 25, unit: '%' }).correct, true);
  assert.equal(wp.judgeWordProblem('25%', { value: 0.25 }).correct, true);
  assert.equal(wp.judgeWordProblem('10元', { value: 10, unit: '元' }).correct, true);
  assert.equal(wp.judgeWordProblem('12人', { value: 12, unit: '人' }).correct, true);
  assert.equal(wp.judgeWordProblem('2', { value: 2, integer: true }).correct, true);

  // 错误单位：同时报 wrong-unit 与 wrong-value
  const wrongUnit = wp.judgeWordProblem('5元', { value: 5, unit: '米' });
  assert.equal(wrongUnit.correct, false);
  assert.equal(wrongUnit.unitOk, false);
  assert.ok(wrongUnit.issues.some(i => i.code === 'wrong-unit'));
  assert.ok(wrongUnit.issues.some(i => i.code === 'wrong-value'));

  // 要求单位但没写：数值对，仍判错，报 missing-unit
  const missingUnit = wp.judgeWordProblem('5', { value: 5, unit: '米', requireUnit: true });
  assert.equal(missingUnit.correct, false);
  assert.equal(missingUnit.valueOk, true);
  assert.deepEqual(missingUnit.issues.map(i => i.code), ['missing-unit']);

  // 整数约束：小数错误会同时报 wrong-value 与 not-integer
  const notInt = wp.judgeWordProblem('2.5', { value: 2, integer: true });
  assert.equal(notInt.correct, false);
  assert.equal(notInt.valueOk, false);
  assert.ok(notInt.issues.some(i => i.code === 'wrong-value'));
  assert.ok(notInt.issues.some(i => i.code === 'not-integer'));
  // 数值正确但小数，只报 not-integer
  const intOnly = wp.judgeWordProblem('2.5', { value: 2.5, integer: true });
  assert.equal(intOnly.correct, false);
  assert.deepEqual(intOnly.issues.map(i => i.code), ['not-integer']);

  // 正数 / 非负 / 范围约束
  const neg = wp.judgeWordProblem('-3', { value: 3, positive: true });
  assert.equal(neg.correct, false);
  assert.ok(neg.issues.some(i => i.code === 'wrong-value'));
  assert.ok(neg.issues.some(i => i.code === 'not-positive'));
  const zero = wp.judgeWordProblem('0', { value: 0, positive: true });
  assert.equal(zero.correct, false);
  assert.deepEqual(zero.issues.map(i => i.code), ['not-positive']);
  const nonNeg = wp.judgeWordProblem('-1', { value: -1, nonNegative: true });
  assert.equal(nonNeg.correct, false);
  assert.deepEqual(nonNeg.issues.map(i => i.code), ['negative']);
  const tooBig = wp.judgeWordProblem('15', { value: 15, max: 10 });
  assert.equal(tooBig.correct, false);
  assert.deepEqual(tooBig.issues.map(i => i.code), ['too-large']);
  const tooSmall = wp.judgeWordProblem('3', { value: 3, min: 5 });
  assert.equal(tooSmall.correct, false);
  assert.deepEqual(tooSmall.issues.map(i => i.code), ['too-small']);
});

test('应用题判断：空答案/非数字/无效 spec 与多小问', () => {
  const empty = wp.judgeWordProblem('', { value: 5 });
  assert.equal(empty.correct, false);
  assert.deepEqual(empty.issues.map(i => i.code), ['empty']);

  const notNum = wp.judgeWordProblem('不会写', { value: 5 });
  assert.equal(notNum.correct, false);
  assert.deepEqual(notNum.issues.map(i => i.code), ['not-number']);

  const badSpec = wp.judgeWordProblem('5', {});
  assert.equal(badSpec.correct, false);
  assert.equal(badSpec.parsed, null);
  assert.deepEqual(badSpec.issues.map(i => i.code), ['bad-spec']);

  const allOk = wp.judgeWordParts(['3', '4'], [{ value: 3 }, { value: 4 }]);
  assert.equal(allOk.correct, true);
  assert.equal(allOk.results.length, 2);
  assert.ok(allOk.results.every(r => r.correct));

  const oneWrong = wp.judgeWordParts(['3', '5'], [{ value: 3 }, { value: 4 }]);
  assert.equal(oneWrong.correct, false);
  assert.equal(oneWrong.results[0].correct, true);
  assert.equal(oneWrong.results[1].correct, false);
  assert.ok(oneWrong.results[1].issues.some(i => i.code === 'wrong-value'));

  const none = wp.judgeWordParts([], []);
  assert.equal(none.correct, false);
  assert.deepEqual(none.results, []);
});

test('四则运算求值：括号、优先级、除零与非法表达式', () => {
  assert.equal(wp.evaluateArithmetic('1+2*3'), 7);
  assert.equal(wp.evaluateArithmetic('(1+2)*3'), 9);
  assert.equal(wp.evaluateArithmetic('10/4'), 2.5);
  assert.equal(wp.evaluateArithmetic('2×(3+4)'), 14);
  assert.equal(wp.evaluateArithmetic('（1+2）×3'), 9);
  assert.equal(wp.evaluateArithmetic('8÷2+1'), 5);
  assert.equal(wp.evaluateArithmetic(' -3 + 5 '), 2);
  assert.equal(wp.evaluateArithmetic('1/0'), null);
  assert.equal(wp.evaluateArithmetic('abc'), null);
  assert.equal(wp.evaluateArithmetic(''), null);
  assert.equal(wp.evaluateArithmetic('1+'), null);
  assert.equal(wp.evaluateArithmetic('(1+2'), null);
});

test('化学卡片判断：c2-q1 完整/部分/空答案', () => {
  const q = chemUnits.flatMap(u => u.questions).find(x => x.id === 'c2-q1');
  assert.ok(q, '缺少 c2-q1');
  const full = cc.judgeChemCard(q.answer, q);
  assert.equal(full.verdict, 'correct');
  assert.equal(full.ok, true);
  assert.equal(full.manual, false);
  assert.equal(full.matched, full.total);
  assert.deepEqual(full.missing, []);

  const partial = cc.judgeChemCard('B 排水法 催化剂 火星四射 黑色固体', q);
  assert.equal(partial.ok, false);
  assert.ok(['partial', 'wrong'].includes(partial.verdict), `verdict ${partial.verdict}`);
  assert.ok(partial.missing.length > 0, '应有缺失要点');
  assert.equal(partial.matched + partial.missing.length, partial.total);
  assert.ok(partial.hit.some(t => t.includes('催化')));

  const empty = cc.judgeChemCard('', q);
  assert.equal(empty.verdict, 'empty');
  assert.equal(empty.ok, false);
  assert.equal(empty.matched, 0);
  assert.equal(empty.missing.length, empty.total);
});

test('化学卡片判断：c5-q2 计算题要点', () => {
  const q = chemUnits.flatMap(u => u.questions).find(x => x.id === 'c5-q2');
  const r = cc.judgeChemCard('38/8=x/12t，x=57t，产物是水无污染', q);
  assert.equal(r.verdict, 'correct');
  assert.equal(r.ok, true);
  assert.equal(r.matched, 3);
  assert.equal(r.total, 3);
  assert.deepEqual(r.missing, []);

  const missingNum = cc.judgeChemCard('产物是水，无污染', q);
  assert.equal(missingNum.ok, false);
  assert.ok(missingNum.missing.length > 0);
});

test('化学卡片判断：c5-q3 部分命中与缺失要点', () => {
  const q = chemUnits.flatMap(u => u.questions).find(x => x.id === 'c5-q3');
  const r = cc.judgeChemCard('C:O=1:4，NaOH 4g，Na2CO3 5.3g，5.1%', q);
  assert.equal(r.verdict, 'partial');
  assert.equal(r.ok, false);
  assert.equal(r.matched, 4);
  assert.equal(r.total, 6);
  assert.equal(r.ratio, 0.67);
  const missingText = r.missing.join(' | ');
  assert.match(missingText, /0\.8g/);
  assert.match(missingText, /3\.2g/);
  assert.match(missingText, /104g/);
});

test('化学卡片判断：无要点走 manual，数值提取与文本归一化', () => {
  const unknown = cc.judgeChemCard('随便写', { id: 'zzz-q9' });
  assert.equal(unknown.manual, true);
  assert.equal(unknown.verdict, 'manual');
  assert.equal(unknown.ok, null);
  assert.equal(unknown.total, 0);

  // 未知 id + 空答案仍走 manual
  assert.equal(cc.judgeChemCard('', { id: 'zzz-q9' }).manual, true);

  // question.keyPoints 优先于内置要点
  const pts = [{ text: '写出 氧气两个字', keywords: [['氧气']] }];
  assert.equal(cc.judgeChemCard('氧气', { id: 'c2-q1', keyPoints: pts }).verdict, 'correct');
  assert.equal(cc.judgeChemCard('排水法', { id: 'c2-q1', keyPoints: pts }).verdict, 'wrong');

  const nums = cc.extractChemNumbers('57t 5.1% 4g');
  assert.equal(nums.length, 3);
  assert.deepEqual(nums.map(n => [n.value, n.unit]), [[57, 't'], [5.1, '%'], [4, 'g']]);
  assert.deepEqual(cc.extractChemNumbers('无数字'), []);

  assert.equal(cc.normalizeChemText('２Ｈ₂Ｏ₂  溶液，ＡＢＣ'), '2h2o2溶液abc');
  assert.equal(cc.normalizeChemText('  H2O2 溶液。 '), 'h2o2溶液');
  assert.equal(cc.normalizeChemText('Fe3O4、CO₂'), 'fe3o4co2');
  assert.equal(cc.normalizeChemText(null), '');
});

test('化学判断结论文案 chemCheckSummary', () => {
  const q = chemUnits.flatMap(u => u.questions).find(x => x.id === 'c2-q1');
  assert.equal(cc.chemCheckSummary(null), '');
  assert.match(cc.chemCheckSummary({ manual: true }), /自评/);
  assert.match(cc.chemCheckSummary({ verdict: 'empty' }), /还没有填写/);
  assert.match(cc.chemCheckSummary({ verdict: 'correct', matched: 5, total: 5 }), /5\/5/);
  assert.match(cc.chemCheckSummary({ verdict: 'partial', matched: 4, total: 6 }), /4\/6/);
  assert.match(cc.chemCheckSummary({ verdict: 'wrong', matched: 1, total: 5 }), /1\/5/);
  assert.match(cc.chemCheckSummary(cc.judgeChemCard(q.answer, q)), /5\/5/);
});

test('模块引用与静态文件完整', () => {
  const jsDir = path.join(ROOT, 'js');
  for (const file of fs.readdirSync(jsDir).filter(f => f.endsWith('.js'))) {
    const src = fs.readFileSync(path.join(jsDir, file), 'utf8');
    for (const m of src.matchAll(/from\s+['"]\.\/([^'"]+)['"]/g)) {
      assert.ok(fs.existsSync(path.join(jsDir, m[1])), `${file} 引用的 ${m[1]} 不存在`);
    }
  }
  assert.ok(fs.existsSync(path.join(ROOT, 'css/style.css')));
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.ok(html.includes('js/main.js') && html.includes('css/style.css'));
});
