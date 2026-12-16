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
const { generateMathQuestions, getGenerators } = await import('../js/question-gen.js');
const figures = await import('../js/figures.js');
const { analyzeSentence, autoFixSentence, posTip } = await import('../js/sentence-check.js');
const pron = await import('../js/pron-check.js');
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

test('通用题目生成器：14 个数学模板，多 seed 生成合法且不重复', () => {
  assert.equal(getGenerators('math').length, 14);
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
