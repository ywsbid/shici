// 无头浏览器端到端回归：node tests/e2e.mjs
// 自动启动本地静态服务，使用系统 Chrome + playwright-core 跑关键用户流程。
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const BASE = 'http://localhost:5180/';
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

const logs = [];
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
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', '--hide-scrollbars'],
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
  });

  await step('设置 → 软件介绍 → 返回链路', async () => {
    await page.click('.icon-btn[aria-label="设置"]');
    await waitTitle('设置');
    await page.click('#aboutRow');
    await waitTitle('关于墨知');
    const stats = await page.locator('.about-stats').innerText();
    assert.ok(stats.includes('777') && stats.includes('196') && stats.includes('56'), stats);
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
    assert.ok(score.includes('34'), score);
    const labels = await page.locator('.sc-label').allInnerTexts();
    assert.match(labels[0], /反身代词 herself 不能单独作主语/);
    assert.match(labels[1], /is people 单复数不一致/);
    assert.equal((await page.locator('.sf-text').innerText()).trim(), 'She is a person.');
  });

  await step('数学随机出题：生成/答题/隔离/再出一组', async () => {
    await gotoHome();
    await tab('learn');
    await page.locator('.subj-card, .subject').filter({ hasText: '数学' }).first().click();
    await waitTitle('数学');
    await page.click('#mathGen');
    await pick('5 题');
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
    assert.ok((await title()).includes('随机出题'));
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

  await step('全程无控制台/页面错误', async () => {
    assert.deepEqual(errors, []);
  });
} finally {
  await browser.close().catch(() => {});
  if (serverChild) serverChild.kill();
}
console.log(`\nE2E PASSED: ${passed} steps`);
