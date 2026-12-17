// 无头浏览器端到端回归：node tests/e2e.mjs
// 自动启动本地静态服务，使用系统 Chrome + playwright-core 跑关键用户流程。
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const BASE = 'http://localhost:5180/';
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/manifest.json'), 'utf8'));
const CHROME = process.env.CHROME_PATH || '/opt/chrome/chrome-linux-arm64/chrome';

let serverChild = null;
async function ensureServer() {
  try {
    const r = await fetch(BASE);
    if (r.ok) return;
  } catch {}
  serverChild = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, stdio: 'ignore' });
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch(BASE);
      if (r.ok) return;
    } catch {}
    await sleep(150);
  }
  throw new Error('本地服务启动失败');
}

const errors = [];
let passed = 0;
async function step(name, fn) {
  const t0 = Date.now();
  try {
    await fn();
    passed++;
    console.log(`ok ${passed} - ${name} (${Date.now() - t0}ms)`);
  } catch (e) {
    console.error(`FAIL - ${name}\n  ${e.message}`);
    throw e;
  }
}

await ensureServer();
const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--hide-scrollbars', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
});
const context = await browser.newContext({ viewport: { width: 420, height: 900 }, deviceScaleFactor: 2 });
const page = await context.newPage();
page.setDefaultTimeout(6000);
page.on('dialog', d => d.accept().catch(() => {}));
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => {
  if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 200));
});

const title = () => page.locator('.topbar .title').innerText();
const waitTitle = async sub => {
  await page.waitForFunction(s => (document.querySelector('.topbar .title')?.textContent || '').includes(s), sub);
};
const tab = async id => {
  await page.click(`.tab[data-tab="${id}"]`);
  await sleep(150);
};
const gotoHome = async () => {
  await page.goto(BASE);
  await page.waitForSelector('#tabbar .tab');
  await sleep(100);
};
const setInput = async (sel, value, evt = 'input') => {
  await page.$eval(sel, (el, [v, e]) => {
    el.value = v;
    el.dispatchEvent(new Event(e, { bubbles: true }));
  }, [value, evt]);
};
const pick = async name => {
  await page.waitForSelector('.pick-option');
  const ok = await page.evaluate(n => {
    const o = [...document.querySelectorAll('.pick-option')].find(x => {
      const t = x.querySelector('.po-name')?.textContent.trim() || '';
      return t === n || t.includes(n);
    });
    if (!o) return false;
    o.click();
    return true;
  }, name);
  assert.ok(ok, `找不到选项: ${name}`);
  await page.waitForTimeout(150);
};
const clearStorage = async () => {
  await page.goto(BASE);
  await page.waitForSelector('#tabbar .tab');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector('#tabbar .tab');
  await sleep(150);
};

try {
  await step('首页与四个 Tab 正常切换', async () => {
    await clearStorage();
    assert.match(await title(), /墨知/);
    const checks = [['learn', '学习'], ['paper', '试卷'], ['me', '我的'], ['home', '墨知']];
    for (const [id, txt] of checks) {
      await tab(id);
      assert.ok((await title()).includes(txt), `tab ${id} 标题: ${await title()}`);
    }
    // 首页快捷面板：左侧把手打开、点背景关闭
    await page.click('#sideHandle');
    await page.waitForSelector('.side-drawer.open');
    assert.ok((await page.locator('.side-drawer').innerText()).includes('快捷面板'));
    await page.locator('.side-backdrop').click({ position: { x: 340, y: 400 } });
    await page.waitForTimeout(260);
    assert.equal(await page.locator('.side-drawer.open').count(), 0);
  });

  await step('设置 → 软件介绍 → 返回链路', async () => {
    await gotoHome();
    await page.click('#sideHandle');
    await page.waitForSelector('.side-drawer.open');
    await page.locator('.side-item').filter({ hasText: '设置' }).click();
    await waitTitle('设置');
    await page.click('#aboutRow');
    await waitTitle('关于墨知');
    const stats = await page.locator('.about-stats').innerText();
    assert.ok(stats.includes(String(manifest.english.words)) && stats.includes(String(manifest.math.questions)) && stats.includes(String(manifest.grammar.questions)), stats);
    assert.ok((await page.locator('.about-sys').count()) >= 6);
    await page.click('.icon-btn.back');
    await waitTitle('设置');
    await page.click('.icon-btn.back');
    await waitTitle('墨知');
  });

  await step('英语造句：herself is people 关键问题与参考修改', async () => {
    await gotoHome();
    await page.click('.home-tool-row[data-tool="sentence"]');
    await page.waitForSelector('#sentenceCheck');
    await setInput('#swInput', 'herself', 'change');
    await page.fill('#sentenceInput', 'herself is people');
    await page.click('#sentenceCheck');
    await page.waitForSelector('.sentence-score');
    const score = await page.locator('.sentence-score').innerText();
    assert.ok(score.includes('38'), score);
    const labels = await page.locator('.sc-label').allInnerTexts();
    assert.match(labels[0], /反身代词 herself 不能单独作主语/);
    assert.match(labels[1], /is people 单复数不一致/);
    assert.equal((await page.locator('.sf-text').innerText()).trim(), 'She is a person.');
    // 不认识的词按单数主语处理，只查语法不管语义
    await setInput('#swInput', 'brave', 'change');
    await page.fill('#sentenceInput', 'haap is know');
    await page.click('#sentenceCheck');
    await page.waitForTimeout(150);
    assert.equal((await page.locator('.sf-text').innerText()).trim(), 'Haap knows.');
    const labels2 = await page.locator('.sc-label').allInnerTexts();
    assert.ok(labels2.some(t => /be 动词多余/.test(t)));
    assert.ok(!labels2.some(t => /语义/.test(t)));
  });

  await step('数学随机出题：生成/答题/隔离/再出一组', async () => {
    await gotoHome();
    await tab('learn');
    await page.locator('.subj-card, .subject').filter({ hasText: '数学' }).first().click();
    await waitTitle('数学');
    await page.click('#mathGen');
    await pick('快速热身');
    await page.waitForSelector('.quiz-wrap');
    const before = await page.evaluate(() => ({
      wrong: JSON.parse(localStorage.getItem('studypad.wrong.v1') || '[]').length,
      progress: Object.keys(JSON.parse(localStorage.getItem('studypad.progress.v2') || '{}')).length,
    }));
    for (let i = 0; i < 80; i++) {
      if (await page.locator('#quizBack').count()) break;
      if (await page.locator('#quizNext').count()) { await page.click('#quizNext'); continue; }
      if (await page.locator('.quiz-opt').count()) { await page.locator('.quiz-opt').first().click(); continue; }
      if (await page.locator('#fillInput').count()) {
        await page.fill('#fillInput', '1');
        await page.click('#fillSubmit');
        continue;
      }
      await sleep(60);
    }
    assert.ok((await title()).includes('结果'), await title());
    assert.equal((await page.locator('#quizAgain').innerText()).trim(), '再出一组新题');
    const after = await page.evaluate(() => {
      const d = new Date();
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      return {
        wrong: JSON.parse(localStorage.getItem('studypad.wrong.v1') || '[]').length,
        progress: Object.keys(JSON.parse(localStorage.getItem('studypad.progress.v2') || '{}')).length,
        math: JSON.parse(localStorage.getItem('studypad.daily.v2') || '{}')[k]?.math || 0,
      };
    });
    assert.equal(after.wrong, before.wrong, '生成题不应写入错题');
    assert.equal(after.progress, before.progress, '生成题不应写入进度');
    assert.ok(after.math >= 1, '应计入今日数学');
    await page.click('#quizAgain');
    await page.waitForSelector('.quiz-wrap');
    assert.ok((await title()).includes('基础热身'));
  });

  await step('草稿纸：题目参考、手写撤销、防误触、Esc 关闭', async () => {
    await gotoHome();
    await tab('learn');
    await page.locator('.subj-card, .subject').filter({ hasText: '数学' }).first().click();
    await waitTitle('数学');
    await page.click('#mathChapterPick');
    await pick('第 25 章');
    await page.waitForSelector('.quiz-wrap');
    await page.click('#openDraft');
    await page.waitForSelector('.draft-overlay');
    assert.ok((await page.locator('.draft-ref-stem').innerText()).length > 5);
    if (await page.locator('#draftCanvas').isHidden()) await page.click('#draftTabs button[data-tab="draw"]');
    await page.waitForTimeout(120);
    const box = await page.locator('#draftCanvas').boundingBox();
    assert.ok(box && box.width > 50 && box.height > 50);
    await page.mouse.move(box.x + 40, box.y + 80);
    await page.mouse.down();
    await page.mouse.move(box.x + 120, box.y + 140, { steps: 4 });
    await page.mouse.up();
    await page.waitForTimeout(100);
    assert.ok(await page.locator('#draftUndo').isEnabled(), '手写后撤销按钮应可用');
    await page.keyboard.press('a'); // 草稿打开时不能误答后面的题
    assert.ok(await page.locator('.draft-overlay').count());
    assert.equal(await page.locator('.quiz-feedback').count(), 0);
    await page.click('#draftUndo');
    assert.ok(await page.locator('#draftUndo').isDisabled(), '撤销后无笔迹应禁用');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);
    assert.equal(await page.locator('.draft-overlay').count(), 0);
  });

  await step('错题本：筛选、已掌握不刷新 bug 与统计', async () => {
    await page.evaluate(() => {
      localStorage.setItem('studypad.libid', JSON.stringify('renjiao-9a-2024-v1'));
      localStorage.setItem('studypad.wrong.v1', JSON.stringify(['u1-0', 'm25-q0']));
      localStorage.setItem('studypad.wrong-done.v1', JSON.stringify(['u1-1', 'm29-q3']));
    });
    await page.reload();
    await page.waitForSelector('#tabbar .tab');
    await tab('me');
    await page.locator('.row').filter({ hasText: '错题本' }).click();
    await waitTitle('错题本');
    assert.match(await page.locator('.wrong-summary').innerText(), /待攻克\s*2[\s\S]*已掌握\s*2/);
    await page.click('#wbPickFilter');
    await pick('只看英语');
    await page.waitForTimeout(150);
    assert.equal(await page.locator('#wbMathList').count(), 0, '只看英语不应出现数学列表');
    assert.equal(await page.locator('#wbDoneList .wrong-restore-btn').count(), 1, '已掌握应只剩英语');
    assert.match(await page.locator('.wrong-summary').innerText(), /待攻克\s*1[\s\S]*已掌握\s*1/);
    await page.click('#wbEnList .wrong-review-btn');
    await page.waitForTimeout(150);
    assert.match(await page.locator('.wrong-summary').innerText(), /待攻克\s*0[\s\S]*已掌握\s*2/);
  });

  await step('试卷：生成 → 退出自动保存 → 继续作答 → 交卷', async () => {
    await gotoHome();
    await tab('paper');
    await waitTitle('试卷');
    await page.click('#paperStart');
    await page.waitForSelector('.paper-q');
    await page.click('.icon-btn.back');
    await page.waitForSelector('#paperResumeCard');
    await page.click('#resumePaper');
    await page.waitForSelector('.paper-q');
    await page.click('#submitPaper');
    await waitTitle('试卷批改');
    assert.equal(await page.locator('#paperDone').innerText(), '返回试卷页');
  });

  await step('语法错题计入错题本，选择器原位展开', async () => {
    await gotoHome();
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForSelector('#tabbar .tab');
    await tab('learn');
    await page.locator('.subj-card, .subject').filter({ hasText: '英语' }).first().click();
    await waitTitle('英语');
    await page.click('#grammarEntry');
    await page.waitForSelector('.grammar-card');
    await page.locator('.grammar-card').first().click();
    await page.waitForSelector('#grammarStart');
    await page.click('#grammarStart');
    let gotWrong = false;
    for (let i = 0; i < 7 && !gotWrong; i++) {
      const letters = await page.$$eval('.quiz-opt', els => els.map(e => e.dataset.opt));
      for (const l of letters) {
        await page.locator(`.quiz-opt[data-opt="${l}"]`).click();
        await page.waitForTimeout(80);
        if (await page.locator('.quiz-feedback.bad').count()) { gotWrong = true; break; }
        if (await page.locator('#grammarNext').count()) { await page.click('#grammarNext'); await page.waitForTimeout(80); }
      }
    }
    assert.ok(gotWrong, '应能答错一题');
    const wrongIds = await page.evaluate(() => JSON.parse(localStorage.getItem('studypad.wrong.v1') || '[]'));
    assert.ok(wrongIds.some(id => /^g\d+-q\d+$/.test(id)), '语法错题应写入错题本');
    const daily = await page.evaluate(() => { const d = JSON.parse(localStorage.getItem('studypad.daily.v2') || '{}'); return Object.values(d).pop(); });
    assert.ok(daily.grammar >= 1, '语法答题应计入每日统计');
    await gotoHome();
    await tab('me');
    await page.locator('.row').filter({ hasText: '错题本' }).click();
    await waitTitle('错题本');
    assert.ok(await page.locator('#wbGrammarList').count() === 1, '错题本应有语法错题区');
    await gotoHome();
    await tab('learn');
    await page.locator('.subj-card, .subject').filter({ hasText: '数学' }).first().click();
    await waitTitle('数学');
    await page.click('#pickLevel');
    await page.waitForSelector('.pick-inline');
    assert.equal(await page.locator('.pick-sheet').count(), 0, '不出现底部选择层');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(100);
    assert.equal(await page.locator('.pick-inline').count(), 0, 'Esc 收起原位面板');
  });

  await step('听音选义、深色模式、知识点速查、重置单元', async () => {
    await gotoHome();
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForSelector('#tabbar .tab');
    await tab('learn');
    await page.locator('.subj-card, .subject').filter({ hasText: '英语' }).first().click();
    await waitTitle('英语');
    await page.click('#listenQuiz');
    await page.waitForSelector('.listen-card');
    assert.equal(await page.locator('.quiz-opt').count(), 4);
    await page.locator('.quiz-opt').first().click();
    await page.waitForSelector('.quiz-feedback');
    await gotoHome();
    await tab('me');
    await page.locator('.row').filter({ hasText: '设置' }).first().click();
    await waitTitle('设置');
    await page.click('#modeRow');
    await page.waitForSelector('.pick-inline');
    await page.locator('.pick-inline .pick-option').filter({ has: page.locator('.po-name', { hasText: /^深色$/ }) }).click();
    await page.waitForFunction(() => document.documentElement.dataset.mode === 'dark');
    await page.click('#modeRow');
    await page.locator('.pick-inline .pick-option').filter({ has: page.locator('.po-name', { hasText: /^浅色$/ }) }).click();
    await page.waitForFunction(() => document.documentElement.dataset.mode === 'light');
    await page.locator('#resetUnitRow').scrollIntoViewIfNeeded();
    await page.click('#resetUnitRow');
    await page.waitForSelector('[data-reset]');
    assert.equal(await page.locator('[data-reset]').count(), 15);
    await gotoHome();
    await tab('learn');
    await page.locator('.subj-card, .subject').filter({ hasText: '数学' }).first().click();
    await waitTitle('数学');
    await page.click('#mathTerms');
    await page.waitForSelector('.term-row');
    assert.ok(await page.locator('.term-row').count() > 10, '知识点条目');
  });

  await step('发音跟读：录音分析与指标展示', async () => {
    await gotoHome();
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForSelector('#tabbar .tab');
    await tab('learn');
    await page.locator('.subj-card, .subject').filter({ hasText: '英语' }).first().click();
    await waitTitle('英语');
    await page.click('#pronEntry');
    await page.waitForSelector('.pron-card');
    assert.match(await title(), /第 1\/\d+ 题/);
    // 注入标准发音参考音频（测试用合成信号，走音素对比分支）
    await page.evaluate(() => {
      window.__pronRefFetcher = async () => {
        const sr = 16000, n = 8000, a = new Float32Array(n);
        for (let i = 0; i < n; i++) a[i] = 0.2 * Math.sin(2 * Math.PI * 220 * i / sr) * (0.6 + 0.4 * Math.sin(2 * Math.PI * 3 * i / sr));
        return { samples: a, sampleRate: sr };
      };
    });
    // 开始录音（E2E 用假麦克风）
    await page.click('#pronMic');
    await page.waitForSelector('.pron-live');
    await page.waitForTimeout(700);
    assert.ok(await page.locator('#pronDoneTalk').count() === 1, '录音中显示说完了');
    await page.click('#pronDoneTalk');
    await page.waitForSelector('.pron-wave', { timeout: 12000 });
    const score = Number((await page.locator('.pron-score').innerText()).trim());
    assert.ok(Number.isFinite(score) && score >= 0 && score <= 100, '分析分数');
    assert.ok(await page.locator('.pron-metric').count() >= 4, '显示分析指标');
    const fbText = await page.locator('.pron-feedback').innerText();
    assert.ok(fbText.includes('时长') && fbText.includes('音量') && fbText.includes('音节') && fbText.includes('重音'), '指标含时长/音量/音节/重音');
    assert.ok(fbText.includes('音标相似度'), '显示与标准发音的音标相似度指标');
    assert.ok(await page.locator('#pronRetry').count() === 1, '可再录一次');
    assert.ok(await page.locator('#pronPlayMine').count() === 1, '我的录音可回放');
    await page.evaluate(() => { window.__pronRefFetcher = null; });
    await page.click('#pronHint');
    await page.waitForSelector('.pron-hint');
    assert.ok((await page.locator('.pron-hint').innerText()).includes('发音提示'));
    await page.click('#pronNext');
    for (let i = 0; i < 12; i++) {
      if (await page.locator('#pronAgain').count()) break;
      if (await page.locator('#pronSkip').count()) await page.click('#pronSkip');
      else await page.waitForTimeout(80);
    }
    await waitTitle('发音跟读结果');
    const pronStore = await page.evaluate(() => JSON.parse(localStorage.getItem('studypad.pron.v1') || '{}'));
    assert.ok(Object.keys(pronStore).length >= 1, '跟读记录已保存');
  });

  await step('化学科目与化学反应器', async () => {
    await gotoHome();
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForSelector('#tabbar .tab');
    assert.equal(await page.locator('.subj-card[data-subject="chem"]').count(), 1, '首页有化学科目');
    await page.locator('.subj-card[data-subject="chem"]').click();
    await waitTitle('化学');
    assert.ok(await page.locator('.chem-unit-chip').count() === 7, '7 个单元快捷切换');
    assert.equal(await page.locator('#chemPickList').count(), 1, '化学按题号挑题入口');
    assert.ok(await page.locator('.chem-q-row').count() === 0, '科目主页不再堆题目列表');
    await page.waitForSelector('#chemPointsList .chem-point');
    assert.ok(await page.locator('#chemPointsList .chem-point').count() >= 8, '化学知识点');
    const firstPoint = page.locator('#chemPointsList .chem-point').first();
    await firstPoint.locator('summary').click();
    assert.ok(await firstPoint.evaluate(el => el.open), '知识点可展开');
    await page.fill('#chemPointSearch', '质量守恒');
    await page.waitForTimeout(220);
    assert.ok(await page.locator('#chemPointsList .chem-point').count() < 8, '知识点搜索过滤');
    assert.ok((await page.locator('#chemPointsList').innerText()).includes('质量守恒'), '搜索结果含关键词');
    assert.ok((await page.locator('#chemPointCount').innerText()).includes('全部单元'), '跨单元搜索提示');
    await page.fill('#chemPointSearch', '');
    await page.waitForTimeout(220);
    await page.click('#chemPickList');
    await waitTitle('第 1 单元 · 题目');
    assert.ok(await page.locator('.chem-q-row').count() >= 4, '题目列表在独立页显示');
    await page.click('#chemListStart');
    await page.waitForSelector('.quiz-opt');
    await page.locator('.quiz-opt').first().click();
    await page.waitForSelector('.quiz-feedback');
    const prog = await page.evaluate(() => JSON.parse(localStorage.getItem('studypad.progress.v2') || '{}'));
    assert.ok(Object.keys(prog).some(k => k.startsWith('c1-')), '化学进度已记录');
    await page.click('.icon-btn.back');
    await waitTitle('第 1 单元 · 题目');
    await page.click('.icon-btn.back');
    await waitTitle('化学');
    await page.click('.chem-unit-chip[data-unit="2"]');
    await page.waitForTimeout(250);
    assert.ok((await page.locator('.chem-unit-title').innerText()).includes('第 2 单元'), '单元切换');
    assert.equal(await page.locator('.chem-action-card').count(), 4, '化学四宫格快捷入口');
    await page.click('#chemTabs [data-tab="equations"]');
    await page.waitForSelector('#chemEqList .chem-eq-card');
    assert.ok(await page.locator('#chemEqList .chem-eq-card').count() >= 5, '本单元方程式列表');
    assert.ok((await page.locator('#chemEqList').innerText()).includes('点燃'), '方程式显示条件');
    await page.click('.chem-eq-card');
    await waitTitle('化学反应器');
    assert.ok((await page.inputValue('#crInput')).includes('P'), '方程式带入反应器');
    assert.ok((await page.locator('#crResult').innerText()).includes('配平结果'), '带入后自动解析');
    await page.click('.icon-btn.back');
    await waitTitle('化学');
    await page.click('#chemPickList');
    await waitTitle('第 2 单元 · 题目');
    await page.waitForTimeout(150);
    await page.locator('.chem-q-row').nth(1).click();
    await page.waitForSelector('#chemReveal');
    assert.equal(await page.locator('#chemCardInput').count(), 1, '简答题可先写答案');
    await page.fill('#chemCardInput', '我的作答');
    await page.click('#chemReveal');
    assert.ok((await page.locator('.chem-my-answer').innerText()).includes('我的作答'), '展开后保留我的答案');
    await page.waitForSelector('.chem-answer');
    await page.click('#chemGotIt');
    await waitTitle('化学练习结果');
    await gotoHome();
    await page.locator('.home-tool-row').filter({ hasText: '化学反应器' }).click();
    await waitTitle('化学反应器');
    await setInput('#crInput', 'H2 + O2 = H2O');
    await page.click('#crRun');
    await page.waitForTimeout(150);
    assert.ok((await page.locator('#crResult').innerText()).includes('2H2 + O2 = 2H2O'));
    assert.ok((await page.locator('#crKb').innerText()).includes('知识库关联'));
    await setInput('#crInput', 'Ca(OH)2');
    await page.click('#crRun');
    await page.waitForTimeout(150);
    assert.ok((await page.locator('#crResult').innerText()).includes('Mr = 74'));
    await setInput('#crInput', 'h2 + o2 = h2o');
    await page.waitForTimeout(120);
    assert.equal(await page.inputValue('#crInput'), 'H2 + O2 = H2O', '化学式自动大写');
  });

  await step('全程无控制台/页面错误', async () => {
    assert.deepEqual(errors, []);
  });
} finally {
  await browser.close().catch(() => {});
  if (serverChild) serverChild.kill();
}
console.log(`\nE2E PASSED: ${passed} steps`);
