// 工具模块：函数绘图等小工具。由 main.js 注入依赖（el/esc/setTop/show/toast/app/renderHome）
import { grammarTopics } from './data-grammar.js';
import { analyzeSentence, autoFixSentence, posTip, patternFor } from './sentence-check.js';
import { chemUnits } from './data-chemistry.js';
import { ATOMIC_MASS, formulaInfo, balanceEquation, suggestReactions, searchKnowledge, normalizeChemCase } from './chem-reactor.js';
import { addFocusRecord, loadFocusDays, saveSentenceAttempt } from './store.js';

export function mountTools(api) {
  const { el, esc, setTop, show, toast, app } = api;
  const COLORS = ['#1E6B52', '#B4762A', '#B0463C', '#2F5D8A', '#7A4B9A'];

  function compileExpr(raw) {
    let s = String(raw || '').trim();
    if (!s) return null;
    s = s
      .replace(/^y\s*=\s*/i, '')
      .replace(/×/g, '*').replace(/÷/g, '/').replace(/[−–—]/g, '-')
      .replace(/π/g, 'PI').replace(/√/g, 'sqrt')
      .replace(/\^/g, '**')
      .replace(/\bsin\b/gi, 'Math.sin').replace(/\bcos\b/gi, 'Math.cos')
      .replace(/\btan\b/gi, 'Math.tan').replace(/\babs\b/gi, 'Math.abs')
      .replace(/\bsqrt\b/gi, 'Math.sqrt').replace(/\bln\b/gi, 'Math.log')
      .replace(/\blog\b/gi, 'Math.log10').replace(/\bPI\b/g, 'Math.PI')
      .replace(/\bexp\b/gi, 'Math.exp')
      .replace(/\be\b(?![a-zA-Z])/g, 'Math.E');
    if (/[a-zA-Z]/.test(s.replace(/Math\.\w+|x/g, '').replace(/E/g, ''))) return null;
    try {
      const fn = new Function('x', 'with (Math) { return (' + s + '); }');
      const t = fn(1);
      if (typeof t !== 'number') return null;
      return fn;
    } catch {
      return null;
    }
  }

  function drawGraph(canvas, st) {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const rect = canvas.getBoundingClientRect();
    const W = Math.max(1, rect.width), H = Math.max(1, rect.height);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const scale = st.scale;
    const ox = st.ox, oy = st.oy;
    const toSX = x => ox + x * scale;
    const toSY = y => oy - y * scale;
    const xMin = -ox / scale, xMax = (W - ox) / scale;
    const yMin = (oy - H) / scale, yMax = oy / scale;

    const step = scale >= 28 ? 1 : scale >= 12 ? 2 : 5;
    ctx.strokeStyle = '#E2DED4';
    ctx.lineWidth = 1;
    for (let x = Math.ceil(xMin / step) * step; x <= xMax; x += step) {
      const sx = toSX(x);
      ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, H); ctx.stroke();
    }
    for (let y = Math.ceil(yMin / step) * step; y <= yMax; y += step) {
      const sy = toSY(y);
      ctx.beginPath(); ctx.moveTo(0, sy); ctx.lineTo(W, sy); ctx.stroke();
    }
    ctx.strokeStyle = '#9AA09A';
    ctx.lineWidth = 1.2;
    if (oy >= 0 && oy <= H) { ctx.beginPath(); ctx.moveTo(0, oy); ctx.lineTo(W, oy); ctx.stroke(); }
    if (ox >= 0 && ox <= W) { ctx.beginPath(); ctx.moveTo(ox, 0); ctx.lineTo(ox, H); ctx.stroke(); }
    ctx.fillStyle = '#9AA09A';
    ctx.font = '10px -apple-system, sans-serif';
    for (let x = Math.ceil(xMin / step) * step; x <= xMax; x += step) {
      if (x === 0) continue;
      const sx = toSX(x);
      if (sx > 12 && sx < W - 12) ctx.fillText(String(x), sx + 2, Math.min(H - 2, Math.max(10, oy + 11)));
    }
    for (let y = Math.ceil(yMin / step) * step; y <= yMax; y += step) {
      if (y === 0) continue;
      const sy = toSY(y);
      if (sy > 10 && sy < H - 4) ctx.fillText(String(y), Math.min(W - 22, Math.max(3, ox + 4)), sy - 2);
    }
    if (ox >= -10 && ox <= W && oy >= 0 && oy <= H) ctx.fillText('0', Math.min(W - 10, Math.max(3, ox + 4)), Math.min(H - 2, Math.max(10, oy + 11)));

    st.list.forEach((item, idx) => {
      if (!item.fn) return;
      ctx.strokeStyle = item.color || COLORS[idx % COLORS.length];
      ctx.lineWidth = 2;
      ctx.beginPath();
      let started = false;
      for (let px = 0; px <= W; px += 1) {
        const x = (px - ox) / scale;
        let y;
        try { y = item.fn(x); } catch { y = NaN; }
        if (typeof y !== 'number' || !Number.isFinite(y)) { started = false; continue; }
        const sy = toSY(y);
        if (sy < -H * 2 || sy > H * 3) { started = false; continue; }
        if (!started) { ctx.moveTo(px, sy); started = true; }
        else ctx.lineTo(px, sy);
      }
      ctx.stroke();
    });
  }

  function renderGraphTool() {
    setTop('函数绘图', '输入表达式，图表实时显示', () => renderToolsHome());
    const view = el(`
      <section class="view graph-view">
        <div class="graph-inputs" id="graphInputs"></div>
        <div class="graph-keys" id="graphKeys">
          ${['x', '^2', '^3', '√', 'π', 'sin(', 'cos(', 'tan(', 'abs(', '+', '−', '×', '÷', '(', ')'].map(k => `<button class="fill-key" type="button" data-k="${k}">${k}</button>`).join('')}
          <button class="fill-key graph-key-del" type="button" data-k="back" aria-label="删除">⌫</button>
        </div>
        <div class="graph-actions">
          <button class="btn ghost" id="graphReset">重置视图</button>
          <button class="btn ghost" id="graphHint">怎么输入？</button>
        </div>
        <div class="graph-stage">
          <canvas class="graph-canvas" id="graphCanvas"></canvas>
          <div class="graph-empty" id="graphEmpty">输入一个函数，例如 y = x^2</div>
        </div>
        <div class="tiny" id="graphStatus"></div>
      </section>
    `);
    const inputs = view.querySelector('#graphInputs');
    const canvas = view.querySelector('#graphCanvas');
    const empty = view.querySelector('#graphEmpty');
    const status = view.querySelector('#graphStatus');
    let lastInput = null;

    const st = { ox: 0, oy: 0, scale: 40, _inited: false, list: [{ expr: '', fn: null }] };

    function ensureInit() {
      const rect = canvas.getBoundingClientRect();
      if (!st._inited) { st.ox = rect.width / 2; st.oy = rect.height / 2; st._inited = true; }
    }
    function repaint() {
      ensureInit();
      drawGraph(canvas, st);
      const valid = st.list.filter(it => it.fn).length;
      empty.hidden = valid > 0;
      status.textContent = valid ? `已绘制 ${valid} 个函数 · 拖动移动 · 双指/滚轮缩放` : '';
    }
    function paintInputs() {
      inputs.innerHTML = '';
      st.list.forEach((item, idx) => {
        const row = el(`
          <div class="graph-row">
            <span class="graph-dot" style="background:${COLORS[idx % COLORS.length]}"></span>
            <span class="graph-y">y =</span>
            <input class="graph-input" value="${esc(item.expr)}" placeholder="例如 x^2 - 2x - 3" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">
            ${st.list.length > 1 ? `<button class="graph-del" aria-label="删除">×</button>` : ''}
          </div>
        `);
        const inp = row.querySelector('.graph-input');
        inp.addEventListener('input', () => {
          item.expr = inp.value;
          item.fn = compileExpr(inp.value);
          repaint();
        });
        inp.addEventListener('focus', () => { lastInput = inp; });
        row.querySelector('.graph-del')?.addEventListener('click', () => {
          st.list.splice(idx, 1);
          paintInputs();
          repaint();
        });
        inputs.appendChild(row);
      });
      const add = el(`<button class="graph-add" id="graphAdd">+ 添加函数</button>`);
      add.addEventListener('click', () => {
        if (st.list.length >= 5) { toast('最多同时画 5 个函数'); return; }
        st.list.push({ expr: '', fn: null });
        paintInputs();
        repaint();
      });
      inputs.appendChild(add);
    }

    // 快捷符号键：插入到最后聚焦的输入框光标处
    view.querySelectorAll('#graphKeys .fill-key').forEach(b => {
      b.addEventListener('mousedown', e => e.preventDefault());
      b.addEventListener('click', () => {
        const inp = lastInput || inputs.querySelector('.graph-input');
        if (!inp) return;
        if (b.dataset.k === 'back') {
          const start = inp.selectionStart ?? inp.value.length;
          const end = inp.selectionEnd ?? start;
          if (start === end && start > 0) inp.value = inp.value.slice(0, start - 1) + inp.value.slice(start);
          else inp.value = inp.value.slice(0, start) + inp.value.slice(end);
          const pos = Math.max(0, start === end ? start - 1 : start);
          inp.focus();
          try { inp.setSelectionRange(pos, pos); } catch {}
        } else {
          const k = b.dataset.k;
          const start = inp.selectionStart ?? inp.value.length;
          const end = inp.selectionEnd ?? start;
          inp.value = inp.value.slice(0, start) + k + inp.value.slice(end);
          const pos = start + k.length;
          inp.focus();
          try { inp.setSelectionRange(pos, pos); } catch {}
        }
        inp.dispatchEvent(new Event('input', { bubbles: true }));
      });
    });

    view.querySelector('#graphReset').addEventListener('click', () => {
      const rect = canvas.getBoundingClientRect();
      st.ox = rect.width / 2; st.oy = rect.height / 2; st.scale = 40;
      repaint();
    });
    view.querySelector('#graphHint').addEventListener('click', () => {
      toast('支持 sin cos tan sqrt ^ 和 π，乘号用 *，x 是变量');
    });

    let dragging = false, lastX = 0, lastY = 0;
    canvas.addEventListener('pointerdown', e => {
      dragging = true; lastX = e.clientX; lastY = e.clientY;
      try { canvas.setPointerCapture(e.pointerId); } catch {}
    });
    canvas.addEventListener('pointermove', e => {
      if (!dragging) return;
      st.ox += e.clientX - lastX;
      st.oy += e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      repaint();
    });
    const endDrag = () => { dragging = false; };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    function zoomAt(cx, cy, factor) {
      const newScale = Math.min(240, Math.max(6, st.scale * factor));
      const k = newScale / st.scale;
      st.ox = cx + (st.ox - cx) * k;
      st.oy = cy + (st.oy - cy) * k;
      st.scale = newScale;
      repaint();
    }
    canvas.addEventListener('wheel', e => {
      e.preventDefault();
      zoomAt(e.offsetX, e.offsetY, e.deltaY < 0 ? 1.12 : 0.89);
    }, { passive: false });

    let pinchDist = 0;
    canvas.addEventListener('touchstart', e => {
      if (e.touches.length === 2) {
        const [a, b] = e.touches;
        pinchDist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      }
    }, { passive: true });
    canvas.addEventListener('touchmove', e => {
      if (e.touches.length === 2 && pinchDist) {
        e.preventDefault();
        const [a, b] = e.touches;
        const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
        const rect = canvas.getBoundingClientRect();
        zoomAt((a.clientX + b.clientX) / 2 - rect.left, (a.clientY + b.clientY) / 2 - rect.top, d / pinchDist);
        pinchDist = d;
      }
    }, { passive: false });
    canvas.addEventListener('touchend', () => { pinchDist = 0; }, { passive: true });

    const onResize = () => { st._inited = false; repaint(); };
    window.addEventListener('resize', onResize);
    app.cleanups.push(() => window.removeEventListener('resize', onResize));

    paintInputs();
    show(view);
    requestAnimationFrame(repaint);
    setTimeout(() => { const f = inputs.querySelector('.graph-input'); if (f) { lastInput = f; f.focus(); } }, 50);
  }

  // ---------- 英语造句 ----------
  function getWords() {
    return (api.words && api.words()) || [];
  }
  function findWord(text) {
    const q = String(text || '').trim().toLowerCase();
    if (!q) return null;
    const list = getWords();
    return list.find(w => w.en.toLowerCase() === q)
      || list.find(w => w.en.toLowerCase().startsWith(q) && q.length >= 3)
      || null;
  }

  function renderSentenceTool(opts = {}) {
    const back = opts && typeof opts.backTo === 'function'
      ? opts.backTo
      : (opts && opts.fromRandom ? () => renderRandomTool() : () => renderToolsHome());
    setTop('英语造句', '写一个句子，检查并解析', back);
    const all = getWords();
    let currentWord = (opts && opts.word && opts.word.en)
      ? opts.word
      : (all.length ? all[Math.floor(Math.random() * all.length)] : { en: 'environment', ph: '', pos: 'n.', cn: '环境', ex: '', exCn: '' });

    const view = el(`
      <section class="view sentence-view">
        <div class="filter-block" style="margin-top:4px">
          <div class="eyebrow">目标单词</div>
          <div class="sentence-word-card">
            <div class="grow">
              <div class="sw-en" id="swEn"></div>
              <div class="sw-cn" id="swCn"></div>
            </div>
            <button class="text-btn" id="swRandom">换一个</button>
          </div>
          <input class="search-input" id="swInput" style="margin-top:8px" placeholder="换成别的单词（输入后回车）" autocomplete="off" autocapitalize="off" spellcheck="false">
        </div>
        <div class="filter-block">
          <div class="eyebrow">你的句子</div>
          <textarea class="sentence-input" id="sentenceInput" rows="3" placeholder="用上面的单词写一个完整的英文句子……"></textarea>
        </div>
        <button class="btn primary" id="sentenceCheck">检查句子</button>
        <div id="sentenceResult" class="sentence-result"></div>
      </section>
    `);
    const swEn = view.querySelector('#swEn');
    const swCn = view.querySelector('#swCn');
    const swInput = view.querySelector('#swInput');
    const sentenceInput = view.querySelector('#sentenceInput');
    const result = view.querySelector('#sentenceResult');

    function paintWord() {
      swEn.textContent = currentWord.en + (currentWord.ph ? ` ${currentWord.ph}` : '');
      swCn.textContent = [currentWord.pos, currentWord.cn].filter(Boolean).join(' ');
    }
    paintWord();

    function setWordByText(text) {
      const found = findWord(text);
      if (found) { currentWord = found; paintWord(); return true; }
      const t = String(text || '').trim();
      if (t) {
        currentWord = { en: t, ph: '', pos: '', cn: '（词库中没有这个词）', ex: '', exCn: '' };
        paintWord();
        return true;
      }
      return false;
    }

    view.querySelector('#swRandom').addEventListener('click', () => {
      if (!all.length) return;
      let next = currentWord;
      for (let i = 0; i < 5 && next === currentWord; i++) next = all[Math.floor(Math.random() * all.length)];
      currentWord = next;
      paintWord();
      swInput.value = '';
      result.innerHTML = '';
    });
    swInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); if (setWordByText(swInput.value)) swInput.value = ''; swInput.blur(); }
    });
    swInput.addEventListener('change', () => { if (setWordByText(swInput.value)) swInput.value = ''; });

    view.querySelector('#sentenceCheck').addEventListener('click', () => {
      const sentence = sentenceInput.value.trim();
      if (!sentence) { toast('先写一个英文句子吧'); return; }
      const res = analyzeSentence(sentence, currentWord, getWords());
      try { saveSentenceAttempt(currentWord && currentWord.id ? currentWord.id : ('w:' + String(currentWord && currentWord.en || '').toLowerCase()), res.score, (res.issues || []).map(it => it.title)); } catch {}
      const tint = res.score >= 80 ? 'good' : res.score >= 50 ? 'mid' : 'low';
      const issueHtml = res.issues.length
        ? res.issues.map(it => `
          <div class="sentence-check ${it.level === 'error' ? 'bad' : 'warn'}">
            <span class="sc-mark">${it.level === 'error' ? '✗' : '!'}</span>
            <div class="grow"><div class="sc-label">${it.categoryLabel ? `<span class="sc-cat ${esc(it.category || '')}">${esc(it.categoryLabel)}</span>` : ''}${esc(it.title)}</div><div class="sc-hint">${esc(it.detail)}</div></div>
          </div>`).join('')
        : `<div class="sentence-check ok">
            <span class="sc-mark">✓</span>
            <div class="grow"><div class="sc-label">没有发现明显错误</div><div class="sc-hint ok-hint">结构完整、拼写和标点规范，继续保持。</div></div>
          </div>`;
      const fixed = autoFixSentence(sentence, currentWord, getWords());
      const showFixed = fixed && fixed !== sentence;
      result.innerHTML = `
        <div class="sentence-score ${tint}">
          <b>${res.score}<span>分</span></b>
          <span>共 ${res.wordCount} 个词 · ${esc(res.structure.type)} · ${esc(res.structure.tense)}</span>
        </div>
        <div class="card sentence-checks">
          ${issueHtml}
        </div>
        ${showFixed ? `<div class="card sentence-fix">
          <div class="eyebrow">参考修改</div>
          <div class="sf-text">${esc(fixed)}</div>
          <div class="sf-hint">已自动修正可确定的问题（大小写、标点、代词、主谓一致等）；句意仍需自己确认。</div>
        </div>` : ''}
        <div class="card sentence-parse">
          <div class="eyebrow">句子分析</div>
          <div class="sp-structure">
            <span>句型：<b>${esc(res.structure.type)}</b></span>
            <span>时态：<b>${esc(res.structure.tense)}</b></span>
          </div>
          <div class="sp-tokens">
            ${res.posTokens.map(t => `<span class="sp-token">${esc(t.text)}${t.pos ? `<i>${esc(t.pos)}</i>` : ''}</span>`).join('')}
          </div>
          <div class="sp-tokens-hint tiny">带词性的是词库里能查到的词，其余为常见功能词或变形。</div>
        </div>
        <div class="card sentence-parse">
          <div class="eyebrow">目标词解析</div>
          <div class="sp-word">${esc(currentWord.en || '')}${currentWord.ph ? ` <span class="ph">${esc(currentWord.ph)}</span>` : ''}</div>
          <div class="sp-cn">${esc([currentWord.pos, currentWord.cn].filter(Boolean).join(' '))}</div>
          <div class="sp-tip">${esc(posTip(currentWord))}</div>
          <div class="sp-tip">参考句型：${esc(patternFor(currentWord))}</div>
          ${currentWord.ex ? `<div class="sp-ex">参考例句：${esc(currentWord.ex)}<span class="ex-cn">${esc(currentWord.exCn || '')}</span></div>` : '<div class="sp-ex muted">词库暂时没有这个词的例句，可以参考上面的词性和用法自己写。</div>'}
        </div>
      `;
    });

    show(view);
  }

  // ---------- 随机题目（各学科统一入口） ----------
  const RANDOM_TASKS = [
    { id: 'sentence', subject: 'en', subjectName: '英语', name: '英语造句', desc: '随机抽一个单词，写句子并检查语法', mark: 'Aa', open: () => renderSentenceTool({ fromRandom: true }) },
    { id: 'grammar', subject: 'en', subjectName: '英语', name: '语法单选', desc: '从语法题库里随机抽一题', mark: 'G', open: () => renderRandomGrammarQuestion() },
    { id: 'math', subject: 'math', subjectName: '数学', name: '题库随机', desc: '从数学题库里随机抽一题', mark: '∑', open: () => { if (api.startRandomMath) api.startRandomMath(); else toast('即将支持'); } },
    { id: 'mathgen', subject: 'math', subjectName: '数学', name: '自动出题', desc: '按模板生成选择/填空题，带配图', mark: 'ƒ', open: () => { if (api.startRandomMathGenerated) api.startRandomMathGenerated(); else toast('即将支持'); } },
    { id: 'chem', subject: 'chem', subjectName: '化学', name: '化学随机题', desc: '从化学题库里随机抽一题（选择/简答）', mark: '化', open: () => { if (api.startRandomChem) api.startRandomChem(); else toast('即将支持'); } },
    { id: 'chemcard', subject: 'chem', subjectName: '化学', name: '化学简答', desc: '随机抽一道化学简答/计算题，自动判断要点', mark: '⚗', open: () => { if (api.startRandomChemCard) api.startRandomChemCard(); else toast('即将支持'); } },
  ];
  let randomSubject = 'all';
  let randomTaskFilter = '';
  let randomGrammarState = null;

  function randomTaskPool() {
    return RANDOM_TASKS.filter(t => randomSubject === 'all' || t.subject === randomSubject);
  }

  function pickRandomTask() {
    const pool = randomTaskPool().filter(t => !randomTaskFilter || t.id === randomTaskFilter);
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function renderRandomGrammarQuestion() {
    if (!randomGrammarState) {
      const pool = [];
      grammarTopics.forEach(t => t.quiz.forEach(q => pool.push({ topic: t, q })));
      const pick = pool[Math.floor(Math.random() * pool.length)];
      randomGrammarState = { topic: pick.topic, q: pick.q, chosen: null };
    }
    const { topic, q, chosen } = randomGrammarState;
    const answered = chosen !== null;
    setTop('语法单选', `随机 · ${topic.title}`, () => { randomGrammarState = null; renderRandomTool(); });
    const view = el(`
      <section class="view grammar-view">
        <div class="bar qd-bar"><i style="width:${answered ? 100 : 0}%"></i></div>
        <div class="tiny" style="margin-top:6px">${esc(topic.unit)} · ${esc(topic.title)}</div>
        <div class="grammar-stem">${esc(q.stem)}</div>
        <div class="quiz-options" id="rgOpts">
          ${q.options.map((o, i) => {
            const L = 'ABCD'[i];
            let cls = '';
            if (answered && L === q.answer) cls = 'right';
            else if (answered && chosen === L) cls = 'wrong';
            return `<button class="quiz-opt ${cls}" data-opt="${L}" ${answered ? 'disabled' : ''}>
              <span class="opt-letter">${L}</span><span class="opt-text">${esc(o)}</span>
            </button>`;
          }).join('')}
        </div>
        ${answered ? `
          <div class="quiz-feedback ${chosen === q.answer ? 'ok' : 'bad'}">
            <div class="qf-mark">${chosen === q.answer ? '✓ 答对了' : '✗ 答错了'} <span class="qf-answer">正确答案 ${q.answer}</span></div>
            <div class="qf-explain">${esc(q.explain)}</div>
          </div>
          <div style="display:flex;gap:12px;margin-top:16px">
            <button class="btn ghost" id="rgBack">返回随机题目</button>
            <button class="btn primary" id="rgNext">再来一题</button>
          </div>
        ` : ''}
      </section>
    `);
    view.querySelectorAll('.quiz-opt').forEach(b => {
      b.addEventListener('click', () => {
        if (randomGrammarState.chosen !== null) return;
        randomGrammarState.chosen = b.dataset.opt;
        renderRandomGrammarQuestion();
      });
    });
    view.querySelector('#rgNext')?.addEventListener('click', () => { randomGrammarState = null; renderRandomGrammarQuestion(); });
    view.querySelector('#rgBack')?.addEventListener('click', () => { randomGrammarState = null; renderRandomTool(); });
    show(view);
  }

  function renderRandomTool() {
    setTop('随机题目', '各科随机小练习', () => renderToolsHome());
    const subjects = [
      { id: 'all', name: '全部学科' },
      { id: 'en', name: '英语' },
      { id: 'math', name: '数学' },
      { id: 'chem', name: '化学' },
    ];
    const subjectName = subjects.find(s => s.id === randomSubject)?.name || '全部学科';
    const tasks = randomTaskPool();
    if (randomTaskFilter && !tasks.some(t => t.id === randomTaskFilter)) randomTaskFilter = '';
    const taskName = randomTaskFilter ? (RANDOM_TASKS.find(t => t.id === randomTaskFilter)?.name || '随机题型') : '随机题型';
    const view = el(`
      <section class="view random-view">
        <div class="card random-intro">
          <div class="name">不知学什么？随机来一题</div>
          <div class="meta">从各学科题型里随机抽一个，每次都不一样。</div>
        </div>
        <div class="pick-row" style="margin-top:12px">
          <button class="pick-btn" id="randomSubjectPick">
            <span class="pick-label">学科</span><span class="pick-value">${esc(subjectName)}</span><span class="pick-chev">${api.chev || '›'}</span>
          </button>
          <button class="pick-btn" id="randomTypePick">
            <span class="pick-label">题型</span><span class="pick-value">${esc(taskName)}</span><span class="pick-chev">${api.chev || '›'}</span>
          </button>
        </div>
        <div style="margin-top:14px"><button class="btn primary" id="randomStart">随机出一题</button></div>
        <div class="tiny" style="margin-top:10px;text-align:center">当前可选 ${tasks.filter(t => !randomTaskFilter || t.id === randomTaskFilter).length} 个题型</div>
        <div class="placeholder-subject" style="margin-top:16px">更多学科题型陆续加入</div>
      </section>
    `);
    view.querySelector('#randomSubjectPick').addEventListener('click', () => {
      api.openPickSheet('选择学科', subjects.map(s => ({
        label: s.name,
        desc: s.id === 'all' ? `共 ${RANDOM_TASKS.length} 个题型` : `${RANDOM_TASKS.filter(t => t.subject === s.id).length} 个题型`,
        on: randomSubject === s.id,
        onToggle: () => { randomSubject = s.id; },
      })), { onClose: () => renderRandomTool() });
    });
    view.querySelector('#randomTypePick').addEventListener('click', () => {
      api.openPickSheet('选择题型', [
        { label: '随机题型', desc: '从当前学科里随机抽', on: !randomTaskFilter, onToggle: () => { randomTaskFilter = ''; } },
        ...tasks.map(t => ({
          label: t.name, desc: `${t.subjectName} · ${t.desc}`, on: randomTaskFilter === t.id,
          onToggle: () => { randomTaskFilter = t.id; },
        })),
      ], { onClose: () => renderRandomTool() });
    });
    view.querySelector('#randomStart').addEventListener('click', () => {
      const t = pickRandomTask();
      if (t) t.open();
    });
    show(view);
  }

  const chemPretty = f => esc(f).replace(/(\d+)/g, '<sub>$1</sub>');
  const chemLineHtml = raw => {
    const s = String(raw || '');
    return s.split(/([+=＝→]|\s+)/).map(part => {
      if (/^[+=＝→]$/.test(part) || /^\s+$/.test(part)) return esc(part);
      const m = part.match(/^(\d+)?([A-Za-z][A-Za-z0-9()]*)([↑↓]?)$/);
      if (m) return `${m[1] ? `<span class="cr-coeff">${m[1]}</span>` : ''}${chemPretty(m[2])}${m[3] ? esc(m[3]) : ''}`;
      return esc(part);
    }).join('');
  };
  const chemEqStringHtml = str => String(str || '').split(/\s*=\s*/).map(side =>
    side.split(/\s*\+\s*/).map(term => {
      const m = term.trim().match(/^(\d+)?([A-Za-z][A-Za-z0-9()]*)$/);
      return m ? `${m[1] ? `<span class="cr-coeff">${m[1]}</span>` : ''}${chemPretty(m[2])}` : esc(term);
    }).join(' + ')
  ).join(' <b>=</b> ');
  const chemEqPretty = r => {
    const fmt = list => list.map(t => `${t.coeff > 1 ? t.coeff : ''}${chemPretty(t.formula)}`).join(' + ');
    return `${fmt(r.terms.filter(t => t.side === 'left'))} <b>=</b> ${fmt(r.terms.filter(t => t.side === 'right'))}`;
  };

  function renderChemReactor(opts = {}) {
    const preset = typeof opts === 'string' ? opts : (opts && typeof opts.preset === 'string' ? opts.preset : '');
    const backTo = (opts && typeof opts.backTo === 'function') ? opts.backTo : () => renderToolsHome();
    setTop('化学反应器', '化学式 / 方程式', backTo);
    const examples = [
      { label: 'H2O', val: 'H2O' }, { label: 'CO2', val: 'CO2' }, { label: 'Ca(OH)2', val: 'Ca(OH)2' },
      { label: 'CuSO4', val: 'CuSO4' }, { label: 'Fe2(SO4)3', val: 'Fe2(SO4)3' }, { label: 'NH4NO3', val: 'NH4NO3' },
      { label: 'H2 + O2', val: 'H2 + O2 = H2O' }, { label: 'Fe + O2', val: 'Fe + O2 = Fe3O4' },
      { label: 'H2O2 制氧气', val: 'H2O2 —MnO2→ H2O + O2' }, { label: 'KMnO4 分解', val: 'KMnO4 = K2MnO4 + MnO2 + O2' },
      { label: 'CH4 燃烧', val: 'CH4 + O2 = CO2 + H2O' }, { label: 'CaCO3 + HCl', val: 'CaCO3 + HCl = CaCl2 + H2O + CO2' },
    ];
    const chemKeys = ['H', 'C', 'O', 'N', 'S', 'Cl', 'Na', 'K', 'Ca', 'Fe', 'Cu', 'Mg', 'Al', '+', '=', '→', '(', ')', '2', '3', '4', '5', '↑', '↓'];
    const massKeys = ['H', 'C', 'N', 'O', 'Na', 'Mg', 'Al', 'Si', 'P', 'S', 'Cl', 'K', 'Ca', 'Mn', 'Fe', 'Cu', 'Zn', 'Ag', 'I', 'Ba', 'Hg', 'Pb'];
    const view = el(`
      <section class="view chem-reactor-view">
        <div class="card cr-input-card">
          <div class="eyebrow">输入化学式或化学方程式</div>
          <input class="search-input cr-input" id="crInput" placeholder="输入自动大写：h2o → H2O，例 H2 + O2 = H2O" autocomplete="off" autocapitalize="off" spellcheck="false">
          <div class="cr-preview" id="crPreview" aria-hidden="true"></div>
          <div class="cr-keys" id="crKeys">
            ${chemKeys.map(k => `<button type="button" class="fill-key cr-key" data-ins="${esc(k)}">${esc(k)}</button>`).join('')}
            <button type="button" class="fill-key cr-key cr-key-del" id="crBackspace">退格</button>
            <button type="button" class="fill-key cr-key cr-key-del" id="crClear">清空</button>
          </div>
          <div class="cr-btn-row">
            <button class="btn primary" id="crRun">解析 / 配平</button>
            <button class="btn ghost" id="crAuto">自动生成结果</button>
          </div>
          <div class="cr-examples">
            ${examples.map(e => `<button class="chip cr-ex" data-val="${esc(e.val)}">${chemPretty(e.label)}</button>`).join('')}
          </div>
        </div>
        <div id="crResult"></div>
        <div id="crKb"></div>
        <details class="card cr-mass-card">
          <summary>常用相对原子质量</summary>
          <div class="cr-mass-grid">
            ${massKeys.map(k => `<span><b>${k}</b> ${ATOMIC_MASS[k]}</span>`).join('')}
          </div>
        </details>
      </section>
    `);
    const input = view.querySelector('#crInput');
    const resultBox = view.querySelector('#crResult');
    const kbBox = view.querySelector('#crKb');
    const preview = view.querySelector('#crPreview');
    const syncPreview = () => {
      const v = input.value.trim();
      preview.innerHTML = v ? chemLineHtml(v) : '';
      preview.classList.toggle('empty', !v);
    };
    // 输入时自动规范化学式大小写（h2o → H2O，caco3 → CaCO3）
    const autoCase = () => {
      const v = input.value;
      const next = normalizeChemCase(v);
      if (next !== v) {
        const pos = input.selectionStart == null ? next.length : Math.min(next.length, input.selectionStart);
        input.value = next;
        try { input.setSelectionRange(pos, pos); } catch {}
      }
      syncPreview();
    };
    const insertText = txt => {
      const start = input.selectionStart == null ? input.value.length : input.selectionStart;
      const end = input.selectionEnd == null ? start : input.selectionEnd;
      input.value = input.value.slice(0, start) + txt + input.value.slice(end);
      const pos = start + txt.length;
      input.focus();
      try { input.setSelectionRange(pos, pos); } catch {}
      syncPreview();
    };
    const renderKb = terms => {
      const kb = searchKnowledge(chemUnits, terms);
      if (!kb.points.length && !kb.questions.length) {
        kbBox.innerHTML = `<div class="section-label"><h2>知识库关联</h2><span class="tiny">0 条</span></div>
          <div class="card"><div class="row"><div class="grow"><div class="meta">题库里暂时没有找到包含 ${esc(terms.join('、'))} 的知识点或题目。</div></div></div></div>`;
        return;
      }
      kbBox.innerHTML = `
        <div class="section-label"><h2>知识库关联</h2><span class="tiny">${kb.points.length} 知识点 · ${kb.questions.length} 题</span></div>
        ${kb.points.length ? `<div class="card cr-kb-points">
          ${kb.points.slice(0, 8).map(p => `<div class="cr-kb-point"><span class="q-tag">第 ${p.unit} 单元</span><div>${esc(p.text)}</div></div>`).join('')}
          ${kb.points.length > 8 ? `<div class="row"><div class="grow"><div class="meta">还有 ${kb.points.length - 8} 条相关知识，可到「化学」科目查看全部知识点。</div></div></div>` : ''}
        </div>` : ''}
        ${kb.questions.length ? `<div class="card cr-kb-qs">
          ${kb.questions.slice(0, 6).map(q => `<details class="cr-kb-q"><summary><span class="q-tag">${esc(q.kind)}</span> ${esc(q.stem)}</summary><div class="cr-kb-ans">${esc(q.answer)}</div></details>`).join('')}
        </div>` : ''}
      `;
    };
    const run = () => {
      const normVal = normalizeChemCase(input.value);
      if (normVal !== input.value) { input.value = normVal; syncPreview(); }
      const raw = input.value.trim();
      if (!raw) { toast('先输入化学式或方程式'); return; }
      const isEq = /[=＝→]|->/.test(raw) || /—[^—]*→/.test(raw);
      if (isEq) {
        const r = balanceEquation(raw);
        if (!r.ok) {
          resultBox.innerHTML = `<div class="card cr-err">${esc(r.error)}</div>`;
          kbBox.innerHTML = '';
          return;
        }
        const terms = [...new Set(r.terms.filter(t => t.side === 'right').map(t => t.formula))];
        resultBox.innerHTML = `
          <div class="section-label"><h2>配平结果</h2><span class="tiny">${r.already ? '已是最简整数比' : '已自动配平'}</span></div>
          <div class="card cr-eq-card">
            <div class="cr-eq-line">${chemEqPretty(r)}</div>
            ${r.condition ? `<div class="cr-eq-meta">条件：${esc(r.condition)}</div>` : ''}
            <div class="cr-eq-meta">${r.type ? `反应类型（按形式判断）：${esc(r.type)} · ` : ''}反应前后各元素原子个数守恒</div>
            <div class="cr-eq-masses">
              ${r.terms.map(t => `<span class="cr-mass-item"><b>${t.coeff > 1 ? t.coeff : ''}${chemPretty(t.formula)}</b><small>${t.mr}${t.coeff > 1 ? ' × ' + t.coeff + ' = ' + t.totalMass : ''}</small></span>`).join('')}
            </div>
            <div class="cr-eq-meta">质量比：${esc(r.massRatio)}</div>
            ${r.already ? '' : `<div class="cr-eq-orig">原式：${chemLineHtml(raw)}</div>`}
          </div>`;
        renderKb(terms);
      } else {
        let info;
        try { info = formulaInfo(raw); } catch (e) {
          resultBox.innerHTML = `<div class="card cr-err">${esc((e && e.message) || '化学式解析失败')}</div>`;
          kbBox.innerHTML = '';
          return;
        }
        resultBox.innerHTML = `
          <div class="section-label"><h2>化学式解析</h2><span class="tiny">相对分子质量 ${info.mr}</span></div>
          <div class="card cr-formula-card">
            <div class="cr-formula-head">
              <span class="cr-formula">${chemPretty(info.formula)}</span>
              <span class="cr-mr">Mr = ${info.mr}</span>
            </div>
            <div class="cr-el-table">
              ${info.elements.map(e => `<div class="cr-el-row"><span class="cr-el-sym">${e.el}</span><span>原子个数 <b>${e.count}</b></span><span>质量 <b>${e.mass}</b></span><span>质量分数 <b>${e.percent}%</b></span></div>`).join('')}
            </div>
            <div class="cr-eq-meta">元素质量比 ${esc(info.ratioElements.join(' : '))} = ${esc(info.ratio)}</div>
          </div>`;
        renderKb([info.formula]);
      }
    };
    const runAuto = () => {
      const normVal = normalizeChemCase(input.value);
      if (normVal !== input.value) { input.value = normVal; syncPreview(); }
      const raw = input.value.trim();
      if (!raw) { toast('先输入化学式或反应物'); return; }
      const r = suggestReactions(raw);
      if (!r.ok) {
        resultBox.innerHTML = `<div class="section-label"><h2>自动生成结果</h2><span class="tiny">未匹配</span></div><div class="card cr-err">${esc(r.error)}</div>`;
        kbBox.innerHTML = '';
        return;
      }
      if (r.mode === 'complete') { run(); return; }
      const title = r.mode === 'formula' ? '包含该物质的常见反应' : '匹配到的反应';
      resultBox.innerHTML = `
        <div class="section-label"><h2>自动生成结果</h2><span class="tiny">${title} · ${r.candidates.length} 个</span></div>
        <div class="card cr-auto-list">
          ${r.candidates.map((c, i) => `
            <div class="cr-auto-item">
              <div class="cr-eq-line">${chemEqStringHtml(c.balanced)}</div>
              <div class="cr-eq-meta">${[c.condition ? `条件：${esc(c.condition)}` : '', c.type ? esc(c.type) : ''].filter(Boolean).join(' · ') || '常见反应'}</div>
              <button class="text-btn cr-use" data-i="${i}">填入并查看详情</button>
            </div>`).join('')}
        </div>`;
      resultBox.querySelectorAll('.cr-use').forEach(b => {
        b.addEventListener('click', () => {
          const c = r.candidates[Number(b.dataset.i)];
          input.value = c.balanced;
          syncPreview();
          run();
        });
      });
      kbBox.innerHTML = '';
    };
    view.querySelector('#crRun').addEventListener('click', run);
    view.querySelector('#crAuto').addEventListener('click', runAuto);
    input.addEventListener('input', autoCase);
    input.addEventListener('blur', autoCase);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); run(); } });
    view.querySelectorAll('.cr-key[data-ins]').forEach(b => b.addEventListener('click', () => insertText(b.dataset.ins)));
    view.querySelector('#crBackspace').addEventListener('click', () => {
      const start = input.selectionStart == null ? input.value.length : input.selectionStart;
      const end = input.selectionEnd == null ? start : input.selectionEnd;
      if (start === end && start > 0) {
        input.value = input.value.slice(0, start - 1) + input.value.slice(end);
        const pos = start - 1;
        input.focus();
        try { input.setSelectionRange(pos, pos); } catch {}
      } else {
        input.value = input.value.slice(0, start) + input.value.slice(end);
        const pos = start;
        input.focus();
        try { input.setSelectionRange(pos, pos); } catch {}
      }
      syncPreview();
    });
    view.querySelector('#crClear').addEventListener('click', () => { input.value = ''; syncPreview(); resultBox.innerHTML = ''; kbBox.innerHTML = ''; input.focus(); });
    view.querySelectorAll('.cr-ex').forEach(b => b.addEventListener('click', () => { input.value = b.dataset.val; syncPreview(); run(); }));
    syncPreview();
    if (preset) {
      input.value = normalizeChemCase(preset);
      syncPreview();
      run();
    }
    show(view);
  }

  function fmtFocus(sec) {
    const s = Math.max(0, Math.round(sec || 0));
    if (s >= 60) return `${Math.round(s / 60)} 分钟`;
    return `${s} 秒`;
  }

  function renderFocusTool() {
    let finalized = false;
    let preset = 25;
    let elapsed = 0;      // 本次专注已累计秒数
    let segStart = 0;     // 当前运行段开始时间戳
    let running = false;
    let timer = null;
    const total = () => preset * 60;
    const saveAndStop = completed => {
      if (timer) { clearInterval(timer); timer = null; }
      if (running) { elapsed += (Date.now() - segStart) / 1000; segStart = 0; running = false; }
      const sec = Math.floor(elapsed);
      if (sec >= 1) addFocusRecord(sec, completed);
      finalized = true;
      return sec;
    };
    const leave = () => {
      if (finalized) return;
      const sec = Math.floor(elapsed + (running ? (Date.now() - segStart) / 1000 : 0));
      if (timer) { clearInterval(timer); timer = null; }
      if (running) { running = false; }
      if (sec >= 60) addFocusRecord(sec, false);
      finalized = true;
    };
    setTop('专注计时', '番茄钟 · 记录每天专注时长', () => { leave(); renderToolsHome(); });
    app.pageRemember = false;
    const view = el(`
      <section class="view focus-view">
        <div class="card focus-card">
          <div class="eyebrow">专注时长</div>
          <div class="focus-time" id="focusTime">25:00</div>
          <div class="focus-state" id="focusState">选一个时长，开始专注</div>
          <div class="bar focus-bar"><i id="focusBar" style="width:0%"></i></div>
          <div class="focus-presets" id="focusPresets">
            ${[15, 25, 45].map(m => `<button class="focus-preset ${m === preset ? 'on' : ''}" data-min="${m}">${m} 分钟</button>`).join('')}
          </div>
          <div class="focus-actions">
            <button class="btn primary" id="focusToggle">开始专注</button>
            <button class="btn ghost" id="focusEnd" hidden>结束并记录</button>
          </div>
          <div class="tiny" id="focusHint" style="margin-top:8px;text-align:center">专注期间尽量不看手机，结束后会自动记录时长</div>
        </div>
        <div class="section-label"><h2>今日专注</h2><span class="tiny" id="focusTodayLabel"></span></div>
        <div class="card focus-today" id="focusToday"></div>
        <div class="section-label"><h2>近 7 天</h2><span class="tiny">每日专注分钟数</span></div>
        <div class="card focus-week" id="focusWeek"></div>
      </section>
    `);
    const timeEl = view.querySelector('#focusTime');
    const stateEl = view.querySelector('#focusState');
    const barEl = view.querySelector('#focusBar');
    const toggleBtn = view.querySelector('#focusToggle');
    const endBtn = view.querySelector('#focusEnd');
    const hintEl = view.querySelector('#focusHint');

    const paintTime = () => {
      const remain = Math.max(0, Math.ceil(total() - elapsed));
      const mm = String(Math.floor(remain / 60)).padStart(2, '0');
      const ss = String(remain % 60).padStart(2, '0');
      timeEl.textContent = `${mm}:${ss}`;
      barEl.style.width = `${Math.min(100, (elapsed / total()) * 100)}%`;
    };
    const paintStats = () => {
      const days = loadFocusDays(7);
      const today = days[days.length - 1];
      view.querySelector('#focusTodayLabel').textContent = today.seconds ? fmtFocus(today.seconds) : '还没有记录';
      view.querySelector('#focusToday').innerHTML = `
        <div class="focus-stat-row">
          <div class="focus-stat"><b>${fmtFocus(today.seconds)}</b><span>今日专注</span></div>
          <div class="focus-stat"><b>${today.sessions}</b><span>完成番茄</span></div>
          <div class="focus-stat"><b>${fmtFocus(days.reduce((a, d) => a + d.seconds, 0))}</b><span>近 7 天</span></div>
        </div>`;
      const max = Math.max(1, ...days.map(d => d.seconds));
      view.querySelector('#focusWeek').innerHTML = `<div class="focus-week-bars">
        ${days.map(d => `<div class="focus-day">
          <div class="focus-day-num">${d.seconds ? Math.round(d.seconds / 60) : ''}</div>
          <div class="focus-day-track"><i style="height:${d.seconds ? Math.max(4, Math.round((d.seconds / max) * 100)) : 0}%"></i></div>
          <div class="focus-day-label">${d.label}</div>
        </div>`).join('')}
      </div>`;
    };
    const syncButtons = () => {
      const active = running || elapsed > 0;
      view.querySelectorAll('.focus-preset').forEach(b => { b.disabled = active; b.classList.toggle('on', Number(b.dataset.min) === preset); });
      toggleBtn.textContent = running ? '暂停' : (elapsed > 0 ? '继续专注' : '开始专注');
      endBtn.hidden = !active;
      hintEl.textContent = running ? '正在专注中…' : (elapsed > 0 ? '已暂停，点“继续专注”接着计时' : '专注期间尽量不看手机，结束后会自动记录时长');
    };
    const tick = () => {
      elapsed += (Date.now() - segStart) / 1000;
      segStart = Date.now();
      if (elapsed >= total()) {
        elapsed = total();
        paintTime();
        const sec = saveAndStop(true);
        paintStats();
        elapsed = 0;
        stateEl.textContent = `完成一个 ${Math.round(sec / 60)} 分钟番茄`;
        try { navigator.vibrate && navigator.vibrate(200); } catch {}
        toast(`完成 ${Math.round(sec / 60)} 分钟专注，已记录`);
        paintTime();
        syncButtons();
        return;
      }
      paintTime();
    };
    toggleBtn.addEventListener('click', () => {
      if (!running) {
        if (!elapsed) { finalized = false; elapsed = 0; }
        segStart = Date.now();
        running = true;
        stateEl.textContent = elapsed > 0 ? '继续专注' : '专注中';
        if (!timer) timer = setInterval(tick, 250);
      } else {
        elapsed += (Date.now() - segStart) / 1000;
        segStart = 0;
        running = false;
        stateEl.textContent = '已暂停';
      }
      syncButtons();
    });
    endBtn.addEventListener('click', () => {
      const sec = saveAndStop(false);
      elapsed = 0;
      stateEl.textContent = sec >= 1 ? `本次记录 ${fmtFocus(sec)}` : '还没有开始计时';
      toast(sec >= 1 ? `已记录 ${fmtFocus(sec)}专注` : '还没有开始计时');
      paintStats();
      paintTime();
      syncButtons();
    });
    view.querySelectorAll('.focus-preset').forEach(b => {
      b.addEventListener('click', () => {
        if (running || elapsed > 0) return;
        preset = Number(b.dataset.min);
        stateEl.textContent = '选一个时长，开始专注';
        paintTime();
        syncButtons();
      });
    });
    app.cleanups.push(() => leave());
    paintTime();
    paintStats();
    syncButtons();
    show(view);
  }

  const TOOLS = [
    { id: 'random', name: '随机题目', desc: '各科随机抽题，每次都不一样', mark: '?', render: renderRandomTool },
    { id: 'focus', name: '专注计时', desc: '番茄钟：25 分钟专注，记录每天时长', mark: '专', render: renderFocusTool },
    { id: 'chem', name: '化学反应器', desc: '化学式解析、方程式配平、关联知识点', mark: 'Rx', render: renderChemReactor },
    { id: 'graph', name: '函数绘图', desc: '自定义函数，实时绘制图像', mark: 'ƒ', render: renderGraphTool },
    { id: 'sentence', name: '英语造句', desc: '写句子，检查语法并解析', mark: 'Aa', render: renderSentenceTool },
  ];

  function renderToolsHome() {
    setTop('工具', '小工具集合', api.backToTab);
    const view = el(`
      <section class="view tools-view">
        <div class="card tools-list">
          ${TOOLS.map(t => `
            <button class="row tool-row" data-tool="${t.id}">
              <div class="unit-badge tool-mark">${t.mark}</div>
              <div class="grow"><div class="name">${esc(t.name)}</div><div class="meta">${esc(t.desc)}</div></div>
              <div class="chev">${api.chev || '›'}</div>
            </button>`).join('')}
        </div>
        <div class="placeholder-subject" style="margin-top:16px">更多工具正在准备</div>
      </section>
    `);
    view.querySelectorAll('.tool-row').forEach(b => {
      b.addEventListener('click', () => {
        const tool = TOOLS.find(t => t.id === b.dataset.tool);
        if (tool) tool.render();
      });
    });
    show(view);
  }

  return { renderToolsHome, renderGraphTool, renderSentenceTool, renderRandomTool, renderChemReactor, renderFocusTool, compileExpr, items: TOOLS };
}
