// 内容构建：node scripts/build-content.mjs（npm run content:build）
// 校验 content/*.json -> 生成 js/data-*-extra.js 与 content/manifest.json。
// --check 只校验并检查是否同步，不写文件（npm run content:check / 单测使用）。
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, loadContent, loadBase, validateContent, generateOutputs } from './content-lib.mjs';

const args = process.argv.slice(2);
const checkOnly = args.includes('--check');
const root = ROOT;

function fail(errors) {
  console.error(`\n发现 ${errors.length} 处问题，未修改任何文件：`);
  for (const e of errors) console.error('  - ' + e);
  process.exitCode = 1;
}

const content = loadContent(root);
const base = await loadBase(root);
const { errors, normalized } = validateContent(content, base);
if (errors.length) {
  fail(errors);
} else {
  const { files, manifest } = generateOutputs(normalized, base);
  const manifestText = JSON.stringify(manifest, null, 2) + '\n';
  const targets = { ...files, 'content/manifest.json': manifestText };

  if (checkOnly) {
    const stale = [];
    for (const [rel, text] of Object.entries(targets)) {
      const file = path.join(root, rel);
      let cur = '';
      try { cur = fs.readFileSync(file, 'utf8'); } catch {}
      if (cur !== text) stale.push(rel);
    }
    if (stale.length) {
      fail(stale.map(f => `${f} 与 content/*.json 不同步，请运行 npm run content:build`));
    } else {
      console.log(`内容校验通过：数学 ${manifest.math.questions} 题 / 语法 ${manifest.grammar.questions} 题 / 英语 ${manifest.english.words} 词（含新增）`);
    }
  } else {
    for (const [rel, text] of Object.entries(targets)) {
      const file = path.join(root, rel);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, text, 'utf8');
    }
    const addedMath = normalized.math.length;
    const addedGrammar = normalized.grammar.newTopics.reduce((a, t) => a + t.quiz.length, 0) + normalized.grammar.topicQuestions.length;
    const addedWords = normalized.words.length;
    console.log(`已写入新增内容：数学 +${addedMath} 题 / 语法 +${addedGrammar} 题 / 单词 +${addedWords} 词`);
    console.log(`当前总数：数学 ${manifest.math.chapters} 章 ${manifest.math.questions} 题（带图 ${manifest.math.figures}）· 语法 ${manifest.grammar.topics} 点 ${manifest.grammar.questions} 题 · 英语 ${manifest.english.units} 单元 ${manifest.english.words} 词（基础词 ${manifest.english.basicWords}）· 压轴例题 ${manifest.examples.total} 道`);
    console.log('已生成 js/data-*-extra.js（数学/语法/单词/例题）和 content/manifest.json。');
  }
}
