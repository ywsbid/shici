// 工具模块：函数绘图等小工具。由 main.js 注入依赖（el/esc/setTop/show/toast/app/renderHome）
import { grammarTopics } from './data-grammar.js';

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
  function posTip(word) {
    const pos = (word && word.pos ? word.pos : '').toLowerCase();
    if (pos.includes('v.')) return '动词：注意人称和时态（第三人称单数加 -s，过去式加 -ed 或不规则变化），介词/情态动词后接动词原形。';
    if (pos.includes('n.')) return '名词：可数名词单数前要加 a/an/the，复数加 -s/-es；不可数名词不加 a/an。';
    if (pos.includes('adj.')) return '形容词：放在名词前作定语，或放在 be 动词后作表语。';
    if (pos.includes('adv.')) return '副词：修饰动词、形容词或整个句子，位置常在动词后。';
    if (pos.includes('prep.')) return '介词：后面接名词、代词或动名词，组成介词短语。';
    if (pos.includes('conj.')) return '连词：用来连接单词、短语或句子，注意前后结构对称。';
    if (pos.includes('pron.')) return '代词：注意主格 / 宾格和单复数，后面动词要与它保持一致。';
    return '根据词性把它放到合适的位置。';
  }
  function patternFor(word) {
    const pos = (word && word.pos ? word.pos : '').toLowerCase();
    const en = word && word.en ? word.en : 'word';
    if (pos.includes('v.')) return `I often ${en} with my friends after school.`;
    if (pos.includes('adj.')) return `It is very ${en} to learn English well.`;
    if (pos.includes('adv.')) return `He speaks English ${en}.`;
    if (pos.includes('n.')) return `The ${en} is very important in our daily life.`;
    if (pos.includes('prep.')) return `The bag is ${en} the desk.`;
    return `${en} is an important word to learn.`;
  }
  function wordIndex() {
    const m = new Map();
    getWords().forEach(w => { const k = String(w.en || '').toLowerCase(); if (k && !m.has(k)) m.set(k, w); });
    return m;
  }
  const BE_VERBS = new Set(['am', 'is', 'are', 'was', 'were', 'be', 'been', 'being']);
  const MODALS = new Set(['can', 'could', 'will', 'would', 'shall', 'should', 'may', 'might', 'must', 'do', 'does', 'did', 'have', 'has', 'had']);
  // 常用动词兜底（词库只有九年级词汇，谓语动词可能查不到）
  const COMMON_VERBS = new Set(('study go come like want need play watch work live speak read write eat drink get make take see look listen help learn teach know think say tell ask answer run walk swim sing dance buy sell give put find keep begin start stop finish use try call feel become leave bring wear drive ride fly jump sit stand sleep wake wash clean cook open close wait meet join visit travel enjoy love hate hope wish remember forget understand change turn move show share protect improve develop grow happen arrive return reach pass fail win lose choose decide plan prepare spend save waste pollute recycle reduce reuse produce provide offer allow suggest advise invite encourage support praise blame thank apologize study studies studied studying').split(' '));
  function isVerb(tok, idx) {
    const w = idx.get(tok);
    return !!(w && /v\./i.test(w.pos || '')) || COMMON_VERBS.has(tok);
  }
  const COMMON_NOUNS = new Set('hand finger book apple pen desk chair teacher student school bag cat dog car bus bike boy girl man woman child friend family brother sister mother father head eye ear nose mouth arm leg foot heart room door table window computer phone'.split(' '));
  const UNCOUNTABLE = new Set('water milk bread rice time music homework information news weather work money advice furniture air food tea coffee'.split(' '));
  const DETS = new Set(['a', 'an', 'the', 'my', 'your', 'his', 'her', 'its', 'our', 'their', 'this', 'that', 'these', 'those', 'some', 'any', 'no']);
  function isNoun(tok, idx) {
    const t = String(tok || '').toLowerCase();
    if (!t || UNCOUNTABLE.has(t)) return false;
    const w = idx.get(t) || idx.get(t.replace(/s$/, ''));
    if (w && /n\./i.test(w.pos || '')) return true;
    return COMMON_NOUNS.has(t) || COMMON_NOUNS.has(t.replace(/s$/, ''));
  }
  function pluralOf(w) {
    if (/y$/.test(w) && !/[aeiou]y$/.test(w)) return w.slice(0, -1) + 'ies';
    if (/(s|sh|ch|x|o)$/.test(w)) return w + 'es';
    return w + 's';
  }
  function analyzeSentence(sentence, word) {
    const s = String(sentence || '').trim();
    const idx = wordIndex();
    const target = word && word.en ? word.en.toLowerCase() : '';
    const wordList = s.split(/\s+/).filter(Boolean);
    const tokens = (s.match(/[A-Za-z]+(?:'[a-z]+)?/g) || []).map(t => t.toLowerCase());
    const forms = [];
    if (target) {
      forms.push(target);
      if (target.endsWith('e')) forms.push(target.slice(0, -1));
      if (target.endsWith('y')) forms.push(target.slice(0, -1) + 'i');
      forms.push(target + 's', target + 'es', target + 'ed', target + 'ing');
    }
    const hasTarget = !target || tokens.some(t => forms.some(f => t === f || t === f + "'s"));
    const issues = [];
    const add = (level, title, detail) => {
      if (!issues.some(x => x.title === title && x.detail === detail)) issues.push({ level, title, detail });
    };

    if (!hasTarget) add('error', '没有用上目标词', `句子里没有出现「${word && word.en ? word.en : ''}」，可以用它的变形（+s / +ed / +ing 等）。`);
    if (wordList.length < 4) add('error', '句子太短', `只有 ${wordList.length} 个词，至少写 4 个词，把意思表达完整。`);
    if (!/^[A-Z"']/.test(s)) add('error', '句首没有大写', '英文句子第一个单词的首字母要大写。');
    if (!/[.!?]$/.test(s)) add('error', '句末缺少标点', '根据语气在句末加上 .（陈述句）、?（疑问句）或 !（感叹句）。');
    if (/[\u4e00-\u9fa5]/.test(s)) add('warn', '句子里有中文字符', '英文造句请全部用英文写。');
    if (/[，。；：？！]/.test(s)) add('warn', '用了中文标点', '英文句子要使用半角标点 , . ; : ? !。');
    if (/\s{2,}/.test(s)) add('warn', '有多余空格', '单词之间只保留一个空格。');
    if (/\s+[,.;!?]/.test(s)) add('warn', '标点前有空格', '标点要紧跟在前一个单词后面，不加空格。');
    if (/(^|\s)(\w+)\s+\2(\s|$)/i.test(s)) add('warn', '有重复的单词', '相邻两个词一样，检查是不是写重了。');

    // a / an 冠词
    const hv = new Set(['hour', 'hours', 'honest', 'honor', 'honour', 'heir']);
    const uc = new Set(['university', 'useful', 'united', 'european', 'one', 'once', 'uniform']);
    let m;
    const aRe = /\ba\s+([A-Za-z]+)\b/g;
    while ((m = aRe.exec(s))) {
      const w = m[1].toLowerCase();
      if (/^[aeiou]/.test(w) && !hv.has(w)) add('warn', `冠词：a ${m[1]}`, `「${m[1]}」以元音音素开头，前面应该用 an：an ${m[1]}。`);
    }
    const anRe = /\ban\s+([A-Za-z]+)\b/g;
    while ((m = anRe.exec(s))) {
      const w = m[1].toLowerCase();
      if (/^[b-df-hj-np-tv-z]/.test(w) && !uc.has(w)) add('warn', `冠词：an ${m[1]}`, `「${m[1]}」以辅音音素开头，前面应该用 a：a ${m[1]}。`);
    }

    // 主谓一致：he/she/it + (are/were) 或动词原形
    const svRe = /\b(he|she|it)\s+(are|were)\b/gi;
    while ((m = svRe.exec(s))) {
      add('warn', `主谓一致：${m[1]} ${m[2]}`, `第三人称单数 ${m[1]} 后面要用 ${m[2] === 'are' ? 'is' : 'was'}。`);
    }
    const svRe2 = /\b(he|she|it)\s+([a-z]+)\b/gi;
    while ((m = svRe2.exec(s))) {
      const v = m[2].toLowerCase();
      if (BE_VERBS.has(v) || MODALS.has(v)) continue;
      if (isVerb(v, idx) && !/s$/.test(v) && !/ing$/.test(v) && !/ed$/.test(v)) {
        const yForm = /y$/.test(v) ? v.slice(0, -1) + 'ies' : (/(s|sh|ch|x|o)$/.test(v) ? v + 'es' : v + 's');
        add('warn', `主谓一致：${m[1]} ${m[2]}`, `主语是第三人称单数 ${m[1]}，动词要用三单形式，如 ${yForm}。`);
      }
    }
    // be + 动词原形
    const beRe = /\b(is|are|am|was|were)\s+([a-z]+)\b/gi;
    while ((m = beRe.exec(s))) {
      const v = m[2].toLowerCase();
      if (BE_VERBS.has(v) || MODALS.has(v)) continue;
      if (isVerb(v, idx) && !/ing$/.test(v) && !/ed$/.test(v)) {
        add('warn', `be 动词用法：${m[1]} ${m[2]}`, `be 动词后不能直接接动词原形，应用进行时（${v}ing）或被动语态（过去分词）。`);
      }
    }
    if (/\bvery\s+like\b/i.test(s)) add('warn', 'very like 不是地道表达', '「非常喜欢」可以说 like ... very much 或 really like ...。');
    if (/\blearn\s+knowledge\b/i.test(s)) add('warn', '“learn knowledge” 是中式表达', '英语里不说 learn knowledge，可以说 gain / acquire knowledge，或直接用 learn a lot。');
    if (/\b(open|close)\s+the\s+(light|lights|tv|computer)\b/i.test(s)) add('warn', '开/关电器用 turn on / turn off', '开关灯、电视等要用 turn on / turn off，不用 open / close。');
    // 人称代词 I 要大写
    if (/(^|[^A-Za-z])i([^A-Za-z]|$)/.test(s)) add('warn', '人称代词 I 要大写', '句子中间的第一人称代词要写成大写的 I。');
    // one of + 复数
    const oneOf = s.match(/\bone of\s+(my|the|our|his|her|their|these|those)?\s*([a-z]+)/i);
    if (oneOf) {
      const n = oneOf[2].toLowerCase();
      if (!/s$/.test(n) && isNoun(n, idx)) add('warn', `one of + 复数：one of ... ${oneOf[2]}`, `「one of ...」后面要用复数名词：${pluralOf(n)}。`);
    }
    // 数字 + 单数可数名词
    const numRe = /\b(two|three|four|five|six|seven|eight|nine|ten|many|several|few)\s+([a-z]+)\b/gi;
    while ((m = numRe.exec(s))) {
      const n = m[2].toLowerCase();
      if (!/s$/.test(n) && isNoun(n, idx) && !UNCOUNTABLE.has(n)) {
        add('warn', `复数：${m[1]} ${m[2]}`, `「${m[1]}」后面的可数名词要用复数：${pluralOf(n)}。`);
      }
    }
    // be + 可数名词单数缺限定词 / A is B 语义检查
    const beRe2 = /\b(is|are|am|was|were)\s+(?:(a|an|the|my|your|his|her|its|our|their)\s+)?([a-z]+)\b/gi;
    while ((m = beRe2.exec(s))) {
      const art = (m[2] || '').toLowerCase();
      const v = m[3].toLowerCase();
      if (!isNoun(v, idx)) continue;
      const after = s.slice(m.index + m[0].length).trim().split(/\s+/)[0] || '';
      if (after.toLowerCase() === 'of') continue;
      const isPlural = /s$/.test(v);
      if (!isPlural && !art) {
        add('warn', `表语名词缺限定词：${m[1]} ${m[3]}`, `be 动词后接可数名词单数时，前面要加 a/an/the，或改用复数 ${pluralOf(v)}。`);
      }
      if (isPlural) continue;
      // 表语前有限定词（a teacher / my friend）是合理的 A is a B 表达，不做“语义不成立”误判
      if (art) continue;
      const prev = s.slice(0, m.index).trim().split(/\s+/);
      let subjIdx = prev.length - 1;
      let subj = (prev[subjIdx] || '').toLowerCase().replace(/[^a-z]/g, '');
      if (DETS.has(subj) || subj === 'i') { subjIdx -= 1; subj = (prev[subjIdx] || '').toLowerCase().replace(/[^a-z]/g, ''); }
      if (subj && subj !== v && isNoun(subj, idx)) {
        const detWord = (prev[subjIdx - 1] || '').toLowerCase();
        const subjBase = subj.replace(/s$/, '');
        const compBase = v.replace(/s$/, '');
        const suggest = detWord === 'my' ? `My ${subjBase} is part of my ${compBase}.`
          : detWord === 'our' ? `Our ${subjBase} is part of our ${compBase}.`
          : `A ${subjBase} is part of a ${compBase}.`;
        add('error', `语义：${subj} is ${v} 不成立`, `「${subj}」和「${v}」不是同一种事物，不能直接说 ${subj} is ${v}。想表达所属关系可以写：${suggest}`);
      }
    }

    // 是否有谓语动词
    const hasPredicate = tokens.some(t => BE_VERBS.has(t) || MODALS.has(t) || isVerb(t, idx) || /ed$/.test(t) || /ing$/.test(t));
    if (!hasPredicate) add('warn', '句子缺少谓语动词', '完整的英语句子需要有谓语动词，如 is / are / like / study 等。');

    let score = 100;
    issues.forEach(it => { score -= it.level === 'error' ? 18 : 8; });
    score = Math.max(0, score);

    // 逐词词性（用词库粗略标注）
    const posTokens = tokens.map(t => {
      const w = idx.get(t) || idx.get(t.replace(/s$/, '')) || idx.get(t.replace(/ed$/, '')) || idx.get(t.replace(/ing$/, ''));
      return { text: t, pos: w ? (w.pos || '') : '' };
    });

    // 句型与常用时态
    const hasSub = /\b(because|if|when|while|although|though|since|that|which|who|whom|whose|where)\b/i.test(s);
    const hasCoord = /\b(and|but|or|so|yet)\b/i.test(s);
    const type = hasSub ? '含从句（复合句）' : hasCoord ? '并列句' : '简单句';
    let tense = '一般现在时';
    if (/\b(will|shall)\b|\bgoing to\b/i.test(s)) tense = '一般将来时';
    else if (/\b(have|has|had)\s+[a-z]+(ed|en)\b/i.test(s) || /\b(have|has|had)\s+been\b/i.test(s)) tense = '现在完成时 / 过去完成时';
    else if (/\b(am|is|are)\s+[a-z]+ing\b/i.test(s)) tense = '现在进行时';
    else if (/\b(was|were)\b/i.test(s) || /\b[a-z]+ed\b/i.test(s)) tense = '一般过去时';

    return { score, wordCount: wordList.length, issues, posTokens, structure: { type, tense }, hasTarget };
  }

  function autoFixSentence(sentence, word) {
    const idx = wordIndex();
    let t = String(sentence || '').trim().replace(/\s+/g, ' ').replace(/\s+([,.;!?])/g, '$1');
    if (!t) return '';
    t = t.replace(/\bi\b/g, 'I');
    const hv = /^(hour|honest|honor|honour|heir)/i;
    const uc = /^(university|useful|united|european|one|once|uniform)/i;
    t = t.replace(/\ba\s+([aeiou][a-z]*)\b/gi, (m, n) => (hv.test(n) ? m : `an ${n}`));
    t = t.replace(/\ban\s+([b-df-hj-np-tv-z][a-z]*)\b/gi, (m, n) => (uc.test(n) ? m : `a ${n}`));
    t = t.replace(/\b(he|she|it)\s+(are|were)\b/gi, (m, p, b) => `${p} ${b === 'are' ? 'is' : 'was'}`);
    t = t.replace(/\b(he|she|it)\s+([a-z]+)\b/gi, (m, p, v) => {
      const lv = v.toLowerCase();
      if (BE_VERBS.has(lv) || MODALS.has(lv)) return m;
      if (isVerb(lv, idx) && !/s$/.test(lv) && !/ing$/.test(lv) && !/ed$/.test(lv)) {
        return `${p} ${lv.endsWith('y') && !/[aeiou]y$/.test(lv) ? lv.slice(0, -1) + 'ies' : (/[^aeiou][aeiou][bdgmnpt]$/.test(lv) ? lv + lv.slice(-1) + 's' : lv + (/(s|sh|ch|x|o)$/.test(lv) ? 'es' : 's'))}`;
      }
      return m;
    });
    t = t.replace(/\b(is|are|am|was|were)\s+([a-z]+)\b/gi, (m, b, v) => {
      const lv = v.toLowerCase();
      if (BE_VERBS.has(lv) || MODALS.has(lv)) return m;
      if (isVerb(lv, idx) && !/ing$/.test(lv) && !/ed$/.test(lv)) {
        const ing = lv.endsWith('e') && !/ee$/.test(lv) ? lv.slice(0, -1) + 'ing' : (/[^aeiou][aeiou][bdgmnpt]$/.test(lv) ? lv + lv.slice(-1) + 'ing' : lv + 'ing');
        return `${b} ${ing}`;
      }
      return m;
    });
    t = t.replace(/\b(is|are|am|was|were)\s+([a-z]+)\b/gi, (m, b, n, off, str) => {
      const ln = n.toLowerCase();
      if (!isNoun(ln, idx) || /s$/.test(ln)) return m;
      if (/^\s+of\b/i.test(str.slice(off + m.length))) return m;
      if (/^(hour|honest|honor|honour|heir)/i.test(ln)) return `${b} an ${n}`;
      if (/^(university|useful|united|european|one|once|uniform)/i.test(ln)) return `${b} a ${n}`;
      return `${b} ${/^[aeiou]/.test(ln) ? 'an' : 'a'} ${n}`;
    });
    t = t.replace(/\bvery\s+like\s+([a-z]+)/gi, (m, w2) => `like ${w2} very much`);
    t = t.replace(/\b(open|close)\s+the\s+(light|lights|tv|computer)\b/gi, (m, v, o) => `${v.toLowerCase() === 'open' ? 'turn on' : 'turn off'} the ${o}`);
    t = t.replace(/\blearn\s+knowledge\b/gi, (m) => 'gain knowledge');
    t = t.replace(/\b(one of\s+(?:my|the|our|his|her|their|these|those)?\s*)([a-z]+)\b/gi, (m, pre, n) => {
      if (/s$/.test(n) || !isNoun(n, idx)) return m;
      return pre + pluralOf(n);
    });
    t = t.replace(/\b(two|three|four|five|six|seven|eight|nine|ten|many|several|few)\s+([a-z]+)\b/gi, (m, num, n) => {
      if (/s$/.test(n) || !isNoun(n, idx) || UNCOUNTABLE.has(n.toLowerCase())) return m;
      return `${num} ${pluralOf(n)}`;
    });
    t = t.charAt(0).toUpperCase() + t.slice(1);
    if (!/[.!?]$/.test(t)) t += '.';
    return t;
  }

  function renderSentenceTool(opts = {}) {
    setTop('英语造句', '写一个句子，检查并解析', opts && opts.fromRandom ? () => renderRandomTool() : () => renderToolsHome());
    const all = getWords();
    let currentWord = all.length ? all[Math.floor(Math.random() * all.length)] : { en: 'environment', ph: '', pos: 'n.', cn: '环境', ex: '', exCn: '' };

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
          <input class="search-input" id="swInput" style="margin-top:8px" placeholder="也可以手动输入单词（回车确认）" autocomplete="off" autocapitalize="off" spellcheck="false">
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
      swInput.value = currentWord.en;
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
      result.innerHTML = '';
    });
    swInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); setWordByText(swInput.value); swInput.blur(); }
    });
    swInput.addEventListener('change', () => setWordByText(swInput.value));

    view.querySelector('#sentenceCheck').addEventListener('click', () => {
      const sentence = sentenceInput.value.trim();
      if (!sentence) { toast('先写一个英文句子吧'); return; }
      const res = analyzeSentence(sentence, currentWord);
      const tint = res.score >= 80 ? 'good' : res.score >= 50 ? 'mid' : 'low';
      const errors = res.issues.filter(i => i.level === 'error');
      const warns = res.issues.filter(i => i.level === 'warn');
      const issueHtml = res.issues.length
        ? res.issues.map(it => `
          <div class="sentence-check ${it.level === 'error' ? 'bad' : 'warn'}">
            <span class="sc-mark">${it.level === 'error' ? '✗' : '!'}</span>
            <div class="grow"><div class="sc-label">${esc(it.title)}</div><div class="sc-hint">${esc(it.detail)}</div></div>
          </div>`).join('')
        : `<div class="sentence-check ok">
            <span class="sc-mark">✓</span>
            <div class="grow"><div class="sc-label">没有发现明显错误</div><div class="sc-hint ok-hint">结构完整、拼写和标点规范，继续保持。</div></div>
          </div>`;
      const fixed = autoFixSentence(sentence, currentWord);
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
          <div class="sf-hint">已自动修正大小写、标点、冠词、主谓一致等机械错误；语义问题仍需自己调整。</div>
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

  const TOOLS = [
    { id: 'random', name: '随机题目', desc: '各科随机抽题，每次都不一样', mark: '?', render: renderRandomTool },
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

  return { renderToolsHome, renderGraphTool, renderSentenceTool, renderRandomTool, compileExpr, items: TOOLS };
}
