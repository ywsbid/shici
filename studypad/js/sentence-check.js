// 英语造句本地分析引擎：按规则优先级输出问题（语义/语法优先，格式其次），并提供可确定的自动修改。
const BE_VERBS = new Set(['am', 'is', 'are', 'was', 'were', 'be', 'been', 'being']);
const MODALS = new Set(['can', 'could', 'will', 'would', 'shall', 'should', 'may', 'might', 'must', 'do', 'does', 'did', 'have', 'has', 'had']);
const COMMON_VERBS = new Set(('study go come like want need play watch work live speak read write eat drink get make take see look listen help learn teach know think say tell ask answer run walk swim sing dance buy sell give put find keep begin start stop finish use try call feel become leave bring wear drive ride fly jump sit stand sleep wake wash clean cook open close wait meet join visit travel enjoy love hate hope wish remember forget understand change turn move show share protect improve develop grow happen arrive return reach pass fail win lose choose decide plan prepare spend save waste pollute recycle reduce reuse produce provide offer allow suggest advise invite encourage support praise blame thank apologize agree discuss prefer practice repeat copy bring build carry climb count cover cross describe draw drop fall fill follow grow hear hold hope hurry introduce invite jump keep knock laugh learn lend let lie lift listen look lose make manage marry mean meet mend mind miss move need notice offer open order own pass pay pick plan point practice prefer prepare promise pull push put raise reach realize receive recognize refuse relax remember remind repair repeat reply report rest return ride ring rise roll save say see seem sell send serve set shake share shine shoot shout show shut sing sink sit sleep slide smell smile speak spell spend stand start stay steal stick stop study succeed suggest swim take talk taste teach tear tell thank think throw touch travel treat try turn understand use visit wait wake walk want warn wash waste watch wear win wipe wish wonder work worry write').split(/\s+/));
const COMMON_NOUNS = new Set('hand finger book apple pen desk chair teacher student school bag cat dog car bus bike boy girl man woman child children person people friend family brother sister mother father parent head eye ear nose mouth arm leg foot heart room door table window computer phone class classroom lesson homework bed kitchen garden city town village country world place home house street road park shop store restaurant hospital bank station airport water milk bread rice egg meat fish chicken fruit vegetable potato tomato breakfast lunch dinner cake time day week month year morning afternoon evening night weather rain snow wind sun moon sky tree flower grass river lake sea mountain animal panda tiger lion elephant tiger bird horse music movie film game sport sports football basketball photo picture story song question answer problem idea plan way reason example number name age birthday holiday festival gift letter message email news paper card map key clock watch box bottle cup glass plate knife fork spoon bowl toy doll ball kite bicycle train plane ship boat ticket money price shop market'.split(/\s+/));
const UNCOUNTABLE = new Set('water milk bread rice time music homework information news weather work money advice furniture air food tea coffee juice meat chicken fish fruit sugar salt paper'.split(/\s+/));
const DETS = new Set(['a', 'an', 'the', 'my', 'your', 'his', 'her', 'its', 'our', 'their', 'this', 'that', 'these', 'those', 'some', 'any', 'no', 'every', 'each', 'either', 'neither', 'another', 'other', 'all', 'both', 'many', 'much', 'few', 'several']);
const PREPOSITIONS = new Set(['with', 'to', 'for', 'from', 'of', 'by', 'about', 'at', 'in', 'on', 'without', 'after', 'before', 'between', 'among', 'near', 'around', 'behind', 'under', 'over', 'into', 'onto', 'through', 'during', 'against']);
const REFLEXIVE = { myself: 'I', yourself: 'you', himself: 'he', herself: 'she', itself: 'it', ourselves: 'we', yourselves: 'you', themselves: 'they' };
const OBJECT_TO_SUBJECT = { me: 'I', him: 'he', her: 'she', us: 'we', them: 'they' };
const SUBJECT_TO_OBJECT = { i: 'me', he: 'him', she: 'her', we: 'us', they: 'them' };
const IRREGULAR_PLURAL = { child: 'children', man: 'men', woman: 'women', person: 'people', foot: 'feet', tooth: 'teeth', mouse: 'mice', goose: 'geese', sheep: 'sheep', fish: 'fish' };
const IRREGULAR_PLURAL_SINGULAR = { people: 'a person', children: 'a child', men: 'a man', women: 'a woman', feet: 'a foot', teeth: 'a tooth', mice: 'a mouse', geese: 'a goose' };
const SINGULAR_S_WORDS = new Set(['news', 'maths', 'physics', 'politics', 'ethics', 'means', 'series', 'species', 'class', 'glass', 'dress', 'bus', 'yes', 'this', 'that', 'is', 'was', 'has', 'does', 'us', 'his', 'its', 'ours', 'theirs', 'yours']);
const CAT_LABEL = { grammar: '语法', semantic: '语义', structure: '结构', wording: '搭配', mechanics: '格式' };
const COMMON_ADJS = new Set(('good bad nice big small happy sad new old fast slow beautiful important different easy hard difficult interesting boring useful helpful kind friendly careful careless busy free tired hungry thirsty hot cold warm cool young tall short long high low great fine right wrong same sure ready sorry afraid glad lucky healthy safe dangerous quiet loud clean dirty bright dark strong weak rich poor cheap expensive early late simple popular famous modern real true full empty open close best better worse').split(/\s+/));
const LINK_VERBS = new Set(['be', 'am', 'is', 'are', 'was', 'were', 'been', 'being', 'feel', 'look', 'seem', 'become', 'get', 'grow', 'turn', 'sound', 'smell', 'taste', 'stay', 'remain', 'keep', 'appear']);
const CAUSATIVE = new Set(['let', 'make', 'help', 'have', 'see', 'hear', 'watch', 'feel']);
const INTERJECTIONS = new Set(['yes', 'ok', 'okay', 'hi', 'hello', 'thanks', 'sorry', 'oh', 'ah', 'wow']);
const SUBORDINATORS = new Set(['and', 'but', 'or', 'so', 'because', 'if', 'when', 'while', 'although', 'though', 'that', 'which', 'who', 'whom', 'whose', 'where', 'since', 'unless', 'until', 'after', 'before', 'as']);
const IRREGULAR_VERBS = {
  said: 'say', went: 'go', saw: 'see', did: 'do', had: 'have', made: 'make', took: 'take', came: 'come',
  gave: 'give', wrote: 'write', written: 'write', ate: 'eat', eaten: 'eat', ran: 'run', sat: 'sit', stood: 'stand',
  slept: 'sleep', spoke: 'speak', spoken: 'speak', bought: 'buy', brought: 'bring', thought: 'think',
  taught: 'teach', caught: 'catch', found: 'find', felt: 'feel', kept: 'keep', left: 'leave', lost: 'lose',
  met: 'meet', paid: 'pay', put: 'put', read: 'read', sent: 'send', spent: 'spend', told: 'tell', won: 'win',
  knew: 'know', known: 'know', grew: 'grow', grown: 'grow', drew: 'draw', drawn: 'draw', flew: 'fly',
  flown: 'fly', drank: 'drink', drunk: 'drink', sang: 'sing', sung: 'sing', swam: 'swim', swum: 'swim',
  began: 'begin', begun: 'begin', broke: 'break', broken: 'break', chose: 'choose', chosen: 'choose',
  drove: 'drive', driven: 'drive', fell: 'fall', fallen: 'fall', forgot: 'forget', forgotten: 'forget',
  got: 'get', gotten: 'get', heard: 'hear', held: 'hold', hid: 'hide', hidden: 'hide', rode: 'ride',
  ridden: 'ride', rose: 'rise', risen: 'rise', sold: 'sell', shook: 'shake', shown: 'show', wore: 'wear',
  worn: 'wear', threw: 'throw', thrown: 'throw', understood: 'understand', woke: 'wake',
};
const BARE_VERB_AFTER_BE = new Set(['agree', 'disagree', 'know', 'understand', 'believe', 'want', 'need', 'like', 'love', 'hope', 'wish', 'think', 'feel']);

function buildIndex(words) {
  const m = new Map();
  (words || []).forEach(w => {
    const k = String(w.en || '').toLowerCase();
    if (k && !m.has(k)) m.set(k, w);
  });
  return m;
}

function hasNounPos(tok, idx) {
  const w = idx.get(tok) || idx.get(tok.replace(/s$/, ''));
  return !!(w && /n\./i.test(w.pos || ''));
}

function isNoun(tok, idx) {
  const t = String(tok || '').toLowerCase();
  if (!t || UNCOUNTABLE.has(t)) return false;
  if (COMMON_NOUNS.has(t) || IRREGULAR_PLURAL_SINGULAR[t]) return true;
  if (hasNounPos(t, idx)) return true;
  return COMMON_NOUNS.has(t.replace(/s$/, '')) || hasNounPos(t.replace(/s$/, ''), idx);
}

function isPluralNoun(tok, idx) {
  const t = String(tok || '').toLowerCase();
  if (!t) return false;
  if (IRREGULAR_PLURAL_SINGULAR[t]) return true;
  if (!/s$/.test(t) || t.length < 3) return false;
  if (SINGULAR_S_WORDS.has(t) || UNCOUNTABLE.has(t)) return false;
  const bases = [];
  if (/ies$/.test(t)) bases.push(t.slice(0, -3) + 'y');
  if (/es$/.test(t)) bases.push(t.slice(0, -2));
  bases.push(t.slice(0, -1));
  for (const b of bases) {
    if (b !== t && (COMMON_NOUNS.has(b) || hasNounPos(b, idx))) return true;
  }
  return false;
}

function isPluralSubject(tok, idx) {
  const t = String(tok || '').toLowerCase();
  return ['they', 'we', 'you', 'people', 'police', 'cattle'].includes(t) || isPluralNoun(t, idx);
}

function isVerb(tok, idx) {
  const t = String(tok || '').toLowerCase();
  const w = idx.get(t);
  return !!(w && /v\./i.test(w.pos || '')) || COMMON_VERBS.has(t);
}

// 把动词变形（三单 / 过去式 / ing）还原成原形，找不到返回 ''
function verbBase(tok, idx) {
  const t = String(tok || '').toLowerCase();
  if (!t || isVerb(t, idx)) return isVerb(t, idx) ? t : '';
  if (IRREGULAR_VERBS[t]) return IRREGULAR_VERBS[t];
  const cands = [];
  if (/ies$/.test(t)) cands.push(t.slice(0, -3) + 'y');
  if (/(ses|xes|zes|ches|shes|oes)$/.test(t)) cands.push(t.slice(0, -2));
  if (/s$/.test(t)) cands.push(t.slice(0, -1));
  if (/ied$/.test(t)) cands.push(t.slice(0, -3) + 'y');
  if (/ed$/.test(t)) { cands.push(t.slice(0, -2)); cands.push(t.slice(0, -1)); }
  if (/ing$/.test(t)) {
    const stem = t.slice(0, -3);
    cands.push(stem, stem + 'e');
    if (stem.length > 2 && stem[stem.length - 1] === stem[stem.length - 2]) cands.push(stem.slice(0, -1));
  }
  for (const c of cands) {
    if (c && c !== t && isVerb(c, idx)) return c;
  }
  return '';
}

const AUX_NO_BASE = new Set([
  'can', 'could', 'will', 'would', 'shall', 'should', 'may', 'might', 'must',
  'do', 'does', 'did', "don't", "doesn't", "didn't", "won't", "can't", "couldn't",
  "shouldn't", "wouldn't", "mustn't",
]);

function isVerbForm(tok, idx) {
  const t = String(tok || '').toLowerCase();
  if (!t) return false;
  if (BE_VERBS.has(t) || MODALS.has(t)) return true;
  if (isVerb(t, idx)) return true;
  return !!verbBase(t, idx);
}

// 判断是否单数主语（含不认识但看起来像主语的词，按单数处理）
function isSingularSubject(tok, idx) {
  const t = String(tok || '').toLowerCase();
  if (!t || t.length < 2) return false;
  if (['i', 'you', 'we', 'they', 'people', 'police', 'cattle', 'me', 'him', 'her', 'us', 'them'].includes(t)) return false;
  if (MODALS.has(t) || BE_VERBS.has(t) || DETS.has(t) || PREPOSITIONS.has(t)) return false;
  if (/n't$/.test(t)) return false;
  if (isPluralSubject(t, idx)) return false;
  if (['he', 'she', 'it', 'this', 'that'].includes(t)) return true;
  if (isNoun(t, idx)) return true;
  if (isVerb(t, idx)) return false;
  if (/^[a-z][a-z'\-]*$/.test(t)) return true;
  return false;
}

function isAdjective(tok, idx) {
  const t = String(tok || '').toLowerCase();
  if (!t) return false;
  if (COMMON_ADJS.has(t)) return true;
  const w = idx.get(t);
  return !!(w && /adj\./i.test(w.pos || ''));
}

// 未知词（词典里查不到、也不在常见小词里）当作名词/内容词候选
function isNounLike(tok, idx) {
  const t = String(tok || '').toLowerCase();
  if (!t) return false;
  if (isNoun(t, idx)) return true;
  if (idx.get(t) || COMMON_VERBS.has(t) || DETS.has(t) || PREPOSITIONS.has(t) || MODALS.has(t) ||
      BE_VERBS.has(t) || COMMON_ADJS.has(t) || LINK_VERBS.has(t) || SUBORDINATORS.has(t) || INTERJECTIONS.has(t)) return false;
  if (/ly$/.test(t)) return false;
  return /^[a-z][a-z'\-]{1,}$/.test(t);
}

// 是否是分句里的谓语动词（排除原形不定式、情态动词后、进行/过去分词）
function isFiniteVerb(tok, idx, prev) {
  const t = String(tok || '').toLowerCase();
  if (!t) return null;
  if (['is', 'am', 'are', 'was', 'were'].includes(t)) return t;
  if (MODALS.has(t) || BE_VERBS.has(t)) return null;
  if (prev && (PREPOSITIONS.has(prev) && prev === 'to' || MODALS.has(prev) || BE_VERBS.has(prev) || /n't$/.test(prev))) return null;
  if (/(ing|ed)$/.test(t)) return null;
  if (IRREGULAR_VERBS[t]) return t;
  if (isVerb(t, idx)) return t;
  // 三单动词：knows / plays / studies
  if (/(s|es)$/.test(t)) {
    const base = verbBase(t, idx);
    if (base && isVerb(base, idx)) return t;
  }
  return null;
}

function pluralOf(w) {
  const t = String(w || '').toLowerCase();
  if (IRREGULAR_PLURAL[t]) return IRREGULAR_PLURAL[t];
  if (/y$/.test(t) && !/[aeiou]y$/.test(t)) return t.slice(0, -1) + 'ies';
  if (/(s|sh|ch|x|z|o)$/.test(t)) return t + 'es';
  return t + 's';
}

function singularForm(tok) {
  const t = String(tok || '').toLowerCase();
  if (IRREGULAR_PLURAL_SINGULAR[t]) return IRREGULAR_PLURAL_SINGULAR[t].replace(/^(a|an)\s+/, '');
  if (/ies$/.test(t)) return t.slice(0, -3) + 'y';
  if (/(ses|xes|zes|ches|shes)$/.test(t)) return t.slice(0, -2);
  if (/s$/.test(t)) return t.slice(0, -1);
  return t;
}

function thirdPerson(v) {
  if (/y$/.test(v) && !/[aeiou]y$/.test(v)) return v.slice(0, -1) + 'ies';
  if (/(s|sh|ch|x|z|o)$/.test(v)) return v + 'es';
  return v + 's';
}

function ingOf(v) {
  if (v.endsWith('e') && !/ee$/.test(v)) return v.slice(0, -1) + 'ing';
  if (/[^aeiou][aeiou][bdgmnpt]$/.test(v)) return v + v.slice(-1) + 'ing';
  return v + 'ing';
}

function capFirst(w) {
  if (!w) return w;
  return w === 'i' ? 'I' : w[0].toUpperCase() + w.slice(1);
}

export function posTip(word) {
  const pos = (word && word.pos ? word.pos : '').toLowerCase();
  const en = word && word.en ? String(word.en).toLowerCase() : '';
  if (/(self|selves)$/.test(en)) {
    return '反身代词：不能单独作主语，主语要用 I / he / she / they 等主格；可以作宾语（enjoy herself）或同位语（She herself ...）。';
  }
  if (pos.includes('v.')) return '动词：注意人称和时态（第三人称单数加 -s，过去式加 -ed 或不规则变化），介词/情态动词后接动词原形。';
  if (pos.includes('n.')) return '名词：可数名词单数前要加 a/an/the，复数加 -s/-es；不可数名词不加 a/an。';
  if (pos.includes('adj.')) return '形容词：放在名词前作定语，或放在 be 动词后作表语。';
  if (pos.includes('adv.')) return '副词：修饰动词、形容词或整个句子，位置常在动词后。';
  if (pos.includes('prep.')) return '介词：后面接名词、代词宾格或动名词，组成介词短语。';
  if (pos.includes('conj.')) return '连词：用来连接单词、短语或句子，注意前后结构对称。';
  if (pos.includes('pron.')) return '代词：注意主格 / 宾格和单复数，后面动词要与它保持一致。';
  return '根据词性把它放到合适的位置。';
}

export function patternFor(word) {
  const pos = (word && word.pos ? word.pos : '').toLowerCase();
  const en = word && word.en ? word.en : 'word';
  const low = String(en).toLowerCase();
  if (/(self|selves)$/.test(low)) return `She enjoyed ${en} at the party.`;
  if (pos.includes('v.')) return `I often ${low} with my friends after school.`;
  if (pos.includes('adj.')) return `It is very ${low} to learn English well.`;
  if (pos.includes('adv.')) return `He speaks English ${low}.`;
  if (pos.includes('n.')) return `The ${low} is very important in our daily life.`;
  if (pos.includes('prep.')) return `The bag is ${low} the desk.`;
  return `${en} is an important word to learn.`;
}

function tokenize(s) {
  const ts = [];
  const re = /[A-Za-z]+(?:['’][A-Za-z]+)?/g;
  let m;
  while ((m = re.exec(s))) ts.push({ raw: m[0], low: m[0].toLowerCase().replace('’', "'"), index: m.index });
  return ts;
}

export function analyzeSentence(sentence, word, words = []) {
  const s = String(sentence || '').trim();
  const idx = buildIndex(words);
  const target = word && word.en ? String(word.en).toLowerCase() : '';
  const tokens = tokenize(s).map(t => t.low);
  const ts = tokenize(s);
  const wordCount = tokens.length;
  const issues = [];
  let missingBeFound = false;
  const add = (level, category, title, detail, weight) => {
    if (issues.some(x => x.title === title && x.detail === detail)) return;
    const w = weight === undefined ? (level === 'error' ? 18 : 6) : weight;
    issues.push({ level, category, categoryLabel: CAT_LABEL[category] || '', title, detail, weight: w });
  };

  const forms = [];
  if (target) {
    forms.push(target);
    if (target.endsWith('e')) forms.push(target.slice(0, -1));
    if (target.endsWith('y')) forms.push(target.slice(0, -1) + 'i');
    forms.push(target + 's', target + 'es', target + 'ed', target + 'ing');
    if (/self$/.test(target)) forms.push(target.replace(/self$/, 'selves'));
  }
  const hasTarget = !target || tokens.some(t => forms.some(f => t === f || t === f + "'s"));
  if (!hasTarget) add('error', 'structure', '没有用上目标词', `句子里没有出现「${word && word.en ? word.en : ''}」，可以用它的变形（+s / +ed / +ing 等）。`, 20);

  // 1. 反身代词不能单独作主语
  ts.forEach((t, i) => {
    if (!REFLEXIVE[t.low]) return;
    const prev = ts[i - 1];
    const next = ts[i + 1];
    if (!next) return;
    const between = prev ? s.slice(prev.index + prev.raw.length, t.index) : '';
    const clauseStart = !prev || /[.!?;:]/.test(between) || ['and', 'but', 'or', 'so', 'because', 'if', 'when'].includes(prev.low);
    if (!clauseStart) return;
    const looksVerb = BE_VERBS.has(next.low) || MODALS.has(next.low) || isVerb(next.low, idx) || /(s|ed|ing)$/.test(next.low);
    if (!looksVerb) return;
    const subj = REFLEXIVE[t.low];
    add('error', 'grammar', `反身代词 ${t.raw} 不能单独作主语`, `「${t.raw}」是反身代词，不能作主语。主语要用主格 ${subj}，例如：${capFirst(subj)} is ...；想强调“她自己/他自己”可以说 ${capFirst(subj)} ${t.raw} ...。`, 28);
  });

  // 2. 句首宾格代词作主语
  ts.forEach((t, i) => {
    if (!OBJECT_TO_SUBJECT[t.low]) return;
    const prev = ts[i - 1];
    const next = ts[i + 1];
    if (!next) return;
    const between = prev ? s.slice(prev.index + prev.raw.length, t.index) : '';
    const clauseStart = !prev || /[.!?;:]/.test(between);
    if (!clauseStart) return;
    const looksVerb = BE_VERBS.has(next.low) || MODALS.has(next.low) || isVerb(next.low, idx) || /(s|ed|ing)$/.test(next.low);
    if (!looksVerb && next.low !== 'and') return;
    const subj = OBJECT_TO_SUBJECT[t.low];
    const extra = t.low === 'me' && next.low === 'and'
      ? `注意：并列主语中英语习惯把自己放在后面，如 My friend and I ...。`
      : `应改为主格 ${subj}。`;
    add('error', 'grammar', `主语要用主格：${t.raw}`, `「${t.raw}」是宾格，不能作主语。${extra}`, 22);
  });

  // 3. 反身代词作为目标词时的用法提示（如 herself 作宾语是正确用法，不报错）

  // 4. 主谓一致（be 动词 + 三单；不认识的词按单数主语处理）
  ts.forEach((t, i) => {
    const next = ts[i + 1];
    if (!next) return;
    const low = t.low, nx = next.low;
    if (MODALS.has(low) || BE_VERBS.has(low) || PREPOSITIONS.has(low) || DETS.has(low) || /n't$/.test(low)) return;
    if (['is', 'are', 'am', 'was', 'were'].includes(nx)) {
      if (low === 'i') {
        const right = nx === 'was' ? 'was' : 'am';
        if (nx !== right) add('error', 'grammar', `主谓一致：I ${next.raw}`, `主语 I 后面的 be 动词用 ${right}，不用 ${next.raw}。`, 20);
      } else if (isPluralSubject(low, idx)) {
        const right = (nx === 'was' || nx === 'were') ? 'were' : 'are';
        if (nx !== right) add('error', 'grammar', `主谓一致：${t.raw} ${next.raw}`, `主语 ${t.raw} 是复数，be 动词要用 ${right}，不用 ${next.raw}。`, 22);
      } else if (isSingularSubject(low, idx)) {
        const right = (nx === 'was' || nx === 'were') ? 'was' : 'is';
        if (nx !== right) add('error', 'grammar', `主谓一致：${t.raw} ${next.raw}`, `主语 ${t.raw} 是第三人称单数，be 动词要用 ${right}，不用 ${next.raw}。`, 20);
      }
    } else if (nx === "don't" && isSingularSubject(low, idx) && !(ts[i - 1] && PREPOSITIONS.has(ts[i - 1].low))) {
      add('error', 'grammar', `主谓一致：${t.raw} ${next.raw}`, `主语 ${t.raw} 是第三人称单数，否定要用 doesn't，不用 don't。`, 20);
    } else if (!BE_VERBS.has(nx) && !MODALS.has(nx) && isVerb(nx, idx) && !/(s|ed|ing)$/.test(nx) && isSingularSubject(low, idx) && !(ts[i - 1] && PREPOSITIONS.has(ts[i - 1].low))) {
      add('error', 'grammar', `主谓一致：${t.raw} ${next.raw}`, `主语 ${t.raw} 是第三人称单数，动词要用三单形式 ${thirdPerson(nx)}，不用 ${next.raw}。`, 20);
    }
  });

  // 5. be + 复数名词（people/children 等）：单复数不一致
  ts.forEach((t, i) => {
    if (!['is', 'was', 'am'].includes(t.low)) return;
    const next = ts[i + 1];
    if (!next || !IRREGULAR_PLURAL_SINGULAR[next.low]) return;
    const prev = ts[i - 1];
    if (prev && isPluralSubject(prev.low, idx)) return; // 已由主谓一致处理
    const rightBe = t.low === 'was' ? 'were' : 'are';
    add('error', 'grammar', `${t.raw} ${next.raw} 单复数不一致`, `「${next.raw}」是复数名词，不能和单数 be 动词 ${t.raw} 直接搭配。表示“一个……”用 ${IRREGULAR_PLURAL_SINGULAR[next.low]}；用 ${next.raw} 作主语时 be 动词用 ${rightBe}。`, 22);
  });

  // 6. 主语是单数代词，表语是复数名词
  ts.forEach((t, i) => {
    if (!['is', 'was', 'am'].includes(t.low)) return;
    const next = ts[i + 1];
    const prev = ts[i - 1];
    if (!next || !prev) return;
    if (!['he', 'she', 'it', 'i', 'this', 'that'].includes(prev.low)) return;
    if (IRREGULAR_PLURAL_SINGULAR[next.low]) return; // 上面已处理
    if (!isPluralNoun(next.low, idx)) return;
    add('error', 'grammar', `${prev.raw} ${t.raw} ${next.raw} 单复数不一致`, `表语 ${next.raw} 是复数名词，和单数主语 ${prev.raw} / ${t.raw} 不搭配。表示“一个”可用 ${singularForm(next.low)}，或把主语和 be 动词改成复数。`, 18);
  });

  // 7. 介词后用宾格
  ts.forEach((t, i) => {
    if (!PREPOSITIONS.has(t.low)) return;
    const next = ts[i + 1];
    if (!next || !SUBJECT_TO_OBJECT[next.low]) return;
    add('error', 'grammar', `介词 ${t.raw} 后面要用宾格 ${SUBJECT_TO_OBJECT[next.low]}`, `介词 ${t.raw} 后面不能接主格 ${next.raw}，应改为宾格 ${SUBJECT_TO_OBJECT[next.low]}，例如：${t.raw} ${SUBJECT_TO_OBJECT[next.low]}。`, 18);
  });

  // 8. a/an + 复数名词
  ts.forEach((t, i) => {
    if (!['a', 'an'].includes(t.low)) return;
    const next = ts[i + 1];
    if (!next || (!isPluralNoun(next.low, idx) && !IRREGULAR_PLURAL_SINGULAR[next.low])) return;
    add('error', 'grammar', `冠词与复数：${t.raw} ${next.raw}`, `「${next.raw}」是复数名词，前面不能用 ${t.raw}。表示“一个”要用 ${singularForm(next.low)}。`, 16);
  });

  // 9. be 动词后直接接动词原形
  ts.forEach((t, i) => {
    if (!['is', 'are', 'am', 'was', 'were'].includes(t.low)) return;
    const next = ts[i + 1];
    if (!next) return;
    const v = next.low;
    if (BE_VERBS.has(v) || MODALS.has(v)) return;
    if (BARE_VERB_AFTER_BE.has(v)) {
      const subj = ts[i - 1];
      const needS = subj && isSingularSubject(subj.low, idx) && !isPluralSubject(subj.low, idx);
      const verbTip = needS ? `主语 ${subj.raw} 是第三人称单数，直接用 ${thirdPerson(v)}。` : `直接用 ${next.raw}（主语是第三人称单数时用三单形式）。`;
      add('error', 'grammar', `be 动词多余：${t.raw} ${next.raw}`, `「${next.raw}」本身是实义动词，前面不需要 be 动词，${verbTip}`, 16);
      return;
    }
    if ((isVerb(v, idx) || verbBase(v, idx)) && !/(ing|ed)$/.test(v)) {
      add('error', 'grammar', `be 动词用法：${t.raw} ${next.raw}`, `be 动词后不能直接接动词 ${next.raw}，应用进行时（${ingOf(verbBase(v, idx) || v)}）或被动语态，或去掉 be 动词。`, 16);
    }
  });

  // 10. 冠词 a/an
  const hv = new Set(['hour', 'hours', 'honest', 'honor', 'honour', 'heir']);
  const uc = new Set(['university', 'useful', 'united', 'european', 'one', 'once', 'uniform']);
  let m;
  const aRe = /\ba\s+([A-Za-z]+)\b/g;
  while ((m = aRe.exec(s))) {
    const w = m[1].toLowerCase();
    if (/^[aeiou]/.test(w) && !hv.has(w)) add('warn', 'grammar', `冠词：a ${m[1]}`, `「${m[1]}」以元音音素开头，前面应该用 an：an ${m[1]}。`, 6);
  }
  const anRe = /\ban\s+([A-Za-z]+)\b/g;
  while ((m = anRe.exec(s))) {
    const w = m[1].toLowerCase();
    if (/^[b-df-hj-np-tv-z]/.test(w) && !uc.has(w)) add('warn', 'grammar', `冠词：an ${m[1]}`, `「${m[1]}」以辅音音素开头，前面应该用 a：a ${m[1]}。`, 6);
  }

  // 11. There have
  if (/\bthere\s+(have|has)\b/i.test(s)) {
    add('error', 'grammar', 'There have 句型错误', '表示“某地有某物”要用 There is / There are，不能用 There have / There has。', 18);
  }

  // 12. 中式表达 / 常见搭配
  if (/\bvery\s+(like|likes|love|loves)\b/i.test(s)) {
    add('warn', 'wording', '“very like” 不是地道表达', '「非常喜欢」可以说 like ... very much 或 really like ...。', 10);
  }
  if (/\blearn\s+knowledge\b/i.test(s)) add('warn', 'wording', '“learn knowledge” 是中式表达', '英语里不说 learn knowledge，可以说 gain / acquire knowledge，或直接用 learn a lot。', 10);
  if (/\b(open|close)\s+the\s+(light|lights|tv|computer)\b/i.test(s)) add('warn', 'wording', '开/关电器用 turn on / turn off', '开关灯、电视等要用 turn on / turn off，不用 open / close。', 10);
  if (/\bby\s+foot\b/i.test(s)) add('warn', 'wording', '“by foot” 应为 on foot', '表示步行用 on foot，例如：I go to school on foot.', 10);
  if (/\bdiscuss\s+about\b/i.test(s)) add('warn', 'wording', 'discuss 后面不加 about', 'discuss 是及物动词，直接接宾语：discuss the problem。', 10);
  // 人称代词 I 要大写
  if (/(^|[^A-Za-z])i([^A-Za-z]|$)/.test(s)) add('warn', 'mechanics', '人称代词 I 要大写', '句子中间的第一人称代词要写成大写的 I。', 4);

  // 13. be + 可数名词单数缺限定词 / A is B 语义检查
  ts.forEach((t, i) => {
    if (!['is', 'are', 'am', 'was', 'were'].includes(t.low)) return;
    let j = i + 1;
    let art = '';
    if (ts[j] && DETS.has(ts[j].low) && ts[j].low !== 'these' && ts[j].low !== 'those') { art = ts[j].low; j++; }
    const pred = ts[j];
    if (!pred) return;
    const v = pred.low;
    if (!isNoun(v, idx)) return;
    if (ts[j + 1] && ts[j + 1].low === 'of') return;
    const plural = isPluralNoun(v, idx) || !!IRREGULAR_PLURAL_SINGULAR[v];
    if (!plural && !art && !UNCOUNTABLE.has(v)) {
      add('warn', 'grammar', `表语名词缺限定词：${t.raw} ${pred.raw}`, `be 动词后接可数名词单数时，前面要加 a/an/the，或改用复数 ${pluralOf(v)}。`, 10);
    }
  });

  // 13b. a/an + 不可数名词
  const uncRe = /\b(a|an)\s+([A-Za-z]+)\b/g;
  while ((m = uncRe.exec(s))) {
    if (UNCOUNTABLE.has(m[2].toLowerCase())) {
      add('warn', 'grammar', `不可数名词前不用 ${m[1]}：${m[1]} ${m[2]}`, `「${m[2]}」是不可数名词，前面不加 a/an，直接用 ${m[2]}。`, 8);
    }
  }

  // 13c. 情态动词 / 助动词 + 动词必须用原形
  ts.forEach((t, i) => {
    if (!AUX_NO_BASE.has(t.low)) return;
    const next = ts[i + 1];
    if (!next) return;
    if (BE_VERBS.has(next.low) || MODALS.has(next.low)) return;
    const base = verbBase(next.low, idx);
    if (base && base !== next.low) {
      add('error', 'grammar', `动词原形：${t.raw} ${next.raw}`, `「${t.raw}」后面要接动词原形 ${base}，不用 ${next.raw}。`, 16);
    }
  });

  // 13d. There is/are 与后面的名词单复数一致
  ts.forEach((t, i) => {
    if (t.low !== 'there') return;
    const be = ts[i + 1];
    if (!be || !['is', 'are', 'was', 'were'].includes(be.low)) return;
    let j = i + 2;
    if (ts[j] && (DETS.has(ts[j].low) || ts[j].low === 'many' || ts[j].low === 'some' || /^(two|three|four|five|six|seven|eight|nine|ten|several|few)$/.test(ts[j].low))) j++;
    const noun = ts[j];
    if (!noun) return;
    const plural = isPluralNoun(noun.low, idx) || !!IRREGULAR_PLURAL_SINGULAR[noun.low];
    const singular = !plural && isNoun(noun.low, idx) && !UNCOUNTABLE.has(noun.low);
    if (plural && (be.low === 'is' || be.low === 'was')) {
      add('error', 'grammar', `There ${be.raw} ${noun.raw} 单复数不一致`, `后面是复数名词 ${noun.raw}，要用 There ${be.low === 'was' ? 'were' : 'are'} ${noun.raw}。`, 14);
    } else if (singular && (be.low === 'are' || be.low === 'were')) {
      add('error', 'grammar', `There ${be.raw} ${noun.raw} 单复数不一致`, `后面是单数名词 ${noun.raw}，要用 There ${be.low === 'were' ? 'was' : 'is'} ${noun.raw}。`, 14);
    }
  });

  // 13e. 人称代词 + very + 形容词：缺 be 动词（He very happy）
  ts.forEach((t, i) => {
    if (!['he', 'she', 'it', 'i', 'we', 'they', 'you'].includes(t.low)) return;
    const v2 = ts[i + 1];
    if (!v2 || v2.low !== 'very') return;
    const adj = ts[i + 2];
    if (!adj || ['much', 'well'].includes(adj.low)) return;
    if (isVerbForm(adj.low, idx)) return;
    if (BE_VERBS.has(v2.low) || MODALS.has(v2.low)) return;
    const be = t.low === 'i' ? 'am' : ['he', 'she', 'it'].includes(t.low) ? 'is' : 'are';
    missingBeFound = true;
    add('error', 'grammar', `缺少 be 动词：${t.raw} very ${adj.raw}`, `「${adj.raw}」不是动词，中间需要 be 动词：${t.raw} ${be} very ${adj.raw}。`, 14);
  });

  // 13f. because 与 so / although 与 but 不能同时用
  if (/\bbecause\b[^.!?]*\bso\b/i.test(s)) {
    add('error', 'grammar', 'because 和 so 不能同时用', '中文“因为……所以……”在英语里只用一个：保留 because 就去掉 so，或保留 so 就去掉 because。', 12);
  }
  if (/\b(although|though)\b[^.!?]*\bbut\b/i.test(s)) {
    add('error', 'grammar', 'although 和 but 不能同时用', '中文“虽然……但是……”在英语里只用一个连词。', 12);
  }

  // 14. one of + 复数
  const oneOf = s.match(/\bone of\s+(my|the|our|his|her|their|these|those)?\s*([a-z]+)/i);
  if (oneOf) {
    const n = oneOf[2].toLowerCase();
    if (!isPluralNoun(n, idx) && !/s$/.test(n) && isNoun(n, idx)) {
      add('warn', 'grammar', `one of + 复数：one of ... ${oneOf[2]}`, `「one of ...」后面要用复数名词：${pluralOf(n)}。`, 8);
    }
  }
  // 15. 数字 + 单数可数名词
  const numRe = /\b(two|three|four|five|six|seven|eight|nine|ten|many|several|few)\s+([a-z]+)\b/gi;
  while ((m = numRe.exec(s))) {
    const n = m[2].toLowerCase();
    if (!isPluralNoun(n, idx) && !/s$/.test(n) && isNoun(n, idx) && !UNCOUNTABLE.has(n)) {
      add('warn', 'grammar', `复数：${m[1]} ${m[2]}`, `「${m[1]}」后面的可数名词要用复数：${pluralOf(n)}。`, 8);
    }
  }

  // 16. 句子长度与格式
  if (wordCount < 3) add('warn', 'structure', '句子太短', `只有 ${wordCount} 个词，句子偏短；语法没问题的话不影响得分。`, 0);
  else if (wordCount === 3) add('warn', 'structure', '内容偏短', `只有 3 个词，可以补充时间、地点、原因等信息，让句子更完整（不扣分）。`, 0);
  if (!/^[A-Z"']/.test(s)) add('warn', 'mechanics', '句首没有大写', '英文句子第一个单词的首字母要大写。', 6);
  if (!/[.!?]$/.test(s)) add('warn', 'mechanics', '句末缺少标点', '根据语气在句末加上 .（陈述句）、?（疑问句）或 !（感叹句）。', 6);
  if (/[\u4e00-\u9fa5]/.test(s)) add('warn', 'mechanics', '句子里有中文字符', '英文造句请全部用英文写。', 4);
  if (/[，。；：？！]/.test(s)) add('warn', 'mechanics', '用了中文标点', '英文句子要使用半角标点 , . ; : ? !。', 4);
  if (/\s{2,}/.test(s)) add('warn', 'mechanics', '有多余空格', '单词之间只保留一个空格。', 3);
  if (/\s+[,.;!?]/.test(s)) add('warn', 'mechanics', '标点前有空格', '标点要紧跟在前一个单词后面，不加空格。', 3);
  if (/(^|\s)(\w+)\s+\2(\s|$)/i.test(s)) add('warn', 'mechanics', '有重复的单词', '相邻两个词一样，检查是不是写重了。', 3);

  // 16b. 冠词 a/an 后面必须接名词（形容词可以），不能直接接介词/动词/连词
  ts.forEach((t, i) => {
    if (t.low !== 'a' && t.low !== 'an') return;
    const next = ts[i + 1];
    if (!next) return;
    const bad = PREPOSITIONS.has(next.low) || MODALS.has(next.low) || BE_VERBS.has(next.low) ||
      isVerb(next.low, idx) || SUBORDINATORS.has(next.low) || INTERJECTIONS.has(next.low);
    if (bad) {
      add('error', 'grammar', `冠词后面不能接 ${next.raw}：${t.raw} ${next.raw}`, `「${t.raw}」后面要接名词（或形容词+名词），不能直接接 ${next.raw}。`, 14);
    }
  });

  // 16c. 中间插进来的口语词（yes / ok / hello 等）
  ts.forEach((t, i) => {
    if (!INTERJECTIONS.has(t.low)) return;
    if (i === 0) return;
    const prev = ts[i - 1];
    const next = ts[i + 1];
    const before = s.slice(prev.index + prev.raw.length, t.index);
    const after = next ? s.slice(t.index + t.raw.length, next.index) : '';
    const atClauseBreak = /[.!?;:]/.test(before) || /^\s*[,.!?;:]/.test(after);
    if (atClauseBreak) return;
    if (!next) return;
    add('warn', 'grammar', `口语词 ${t.raw} 不能直接插在句子中间`, `「${t.raw}」是口语应答词，不适合直接放在句子里；删掉它，或单独成句（如 Yes, ...）。`, 8);
  });

  // 16d. 实义动词后面直接跟形容词（缺 be 或应改副词）
  ts.forEach((t, i) => {
    const next = ts[i + 1];
    if (!next) return;
    if (!isAdjective(next.low, idx)) return;
    if (LINK_VERBS.has(t.low)) return;
    const prev = ts[i - 1];
    const prevLow = prev ? prev.low : '';
    const isFin = isFiniteVerb(t.low, idx, prevLow);
    if (!isFin) return;
    add('error', 'grammar', `动词 ${t.raw} 后面不能直接跟形容词 ${next.raw}`, `「${next.raw}」是形容词，不能直接跟在动词 ${t.raw} 后面；需要加 be 动词，或把形容词改成副词。`, 12);
  });

  // 16e. 连续堆多个名词（中间没有介词/连词/动词）
  let runStart = -1;
  const flushRun = end => {
    if (runStart >= 0 && end - runStart >= 3) {
      const words = ts.slice(runStart, end).map(x => x.raw).join(' ');
      add('warn', 'structure', `连续名词堆叠：${words}`, `几个名词直接堆在一起，缺少介词、连词或动词把它们连起来。`, 12);
    }
    runStart = -1;
  };
  ts.forEach((t, i) => {
    if (isNounLike(t.low, idx)) {
      if (runStart < 0) runStart = i;
    } else {
      flushRun(i);
    }
  });
  flushRun(ts.length);

  // 16f. 一个分句里出现多个谓语动词（缺连词 / to）
  const finite = [];
  ts.forEach((t, i) => {
    const prev = ts[i - 1];
    const f = isFiniteVerb(t.low, idx, prev ? prev.low : '');
    if (f) finite.push({ i, t, f });
  });
  for (let k = 1; k < finite.length; k++) {
    const a = finite[k - 1], b = finite[k];
    if (b.i === a.i) continue;
    // 中间有连词 / 从属连词 / 主语代词（宾语从句）/ 标点，视为合法
    let hasLink = false;
    for (let j = a.i + 1; j < b.i; j++) {
      const low = ts[j].low;
      if (SUBORDINATORS.has(low) || ['i', 'you', 'he', 'she', 'it', 'we', 'they'].includes(low)) { hasLink = true; break; }
      const gap = s.slice(ts[j - 1].index + ts[j - 1].raw.length, ts[j].index);
      if (/[.!?;:,]/.test(gap)) { hasLink = true; break; }
    }
    if (hasLink) continue;
    if (CAUSATIVE.has(a.f)) continue;
    // "is know" 这类 be+动词原形已由规则 9 处理，不重复报
    if (['is', 'am', 'are', 'was', 'were'].includes(a.f) && b.i === a.i + 1) continue;
    add('error', 'grammar', `一个分句里出现多个谓语动词：${a.t.raw} / ${b.t.raw}`, `「${a.t.raw}」和「${b.t.raw}」都是谓语动词，中间缺少连词（and / but）或 to 等连接，不能直接连在一起。`, 18);
    break;
  }

  // 17. 缺少谓语动词
  const hasPredicate = tokens.some(t => BE_VERBS.has(t) || MODALS.has(t) || isVerbForm(t, idx) || /ed$/.test(t) || /ing$/.test(t));
  if (!hasPredicate && !missingBeFound) add('error', 'structure', '句子缺少谓语动词', '完整的英语句子需要有谓语动词，如 is / are / like / study 等。', 18);

  issues.sort((a, b) => b.weight - a.weight);
  let score = 100;
  issues.forEach(it => { score -= it.weight; });
  score = Math.max(0, Math.min(100, score));

  const posTokens = tokens.map(t => {
    const w = idx.get(t) || idx.get(t.replace(/s$/, '')) || idx.get(t.replace(/ed$/, '')) || idx.get(t.replace(/ing$/, ''));
    return { text: t, pos: w ? (w.pos || '') : '' };
  });

  const hasSub = /\b(because|if|when|while|although|though|since|that|which|who|whom|whose|where)\b/i.test(s);
  const hasCoord = /\b(and|but|or|so|yet)\b/i.test(s);
  const type = hasSub ? '含从句（复合句）' : hasCoord ? '并列句' : '简单句';
  let tense = '一般现在时';
  if (/\b(will|shall)\b|\bgoing to\b/i.test(s)) tense = '一般将来时';
  else if (/\b(have|has|had)\s+[a-z]+(ed|en)\b/i.test(s) || /\b(have|has|had)\s+been\b/i.test(s)) tense = '现在完成时 / 过去完成时';
  else if (/\b(am|is|are)\s+[a-z]+ing\b/i.test(s)) tense = '现在进行时';
  else if (/\b(was|were)\b/i.test(s) || /\b[a-z]+ed\b/i.test(s)) tense = '一般过去时';

  return { score, wordCount, issues, posTokens, structure: { type, tense }, hasTarget };
}

// 找出单数主语 + 动词原形 / don't 的相邻词并修正（含不认识的词当主语）
function fixSubjectVerb(t, idx) {
  const re = /[A-Za-z]+(?:['’][A-Za-z]+)?/g;
  const toks = [];
  let m;
  while ((m = re.exec(t))) toks.push({ raw: m[0], low: m[0].toLowerCase().replace('’', "'"), index: m.index });
  const edits = [];
  for (let i = 0; i < toks.length - 1; i++) {
    const cur = toks[i], nxt = toks[i + 1];
    const between = t.slice(cur.index + cur.raw.length, nxt.index);
    if (!/^\s+$/.test(between)) continue;
    if (MODALS.has(cur.low) || BE_VERBS.has(cur.low) || DETS.has(cur.low) || PREPOSITIONS.has(cur.low) || /n't$/.test(cur.low)) continue;
    const prev = toks[i - 1];
    if (prev) {
      const prevBetween = t.slice(prev.index + prev.raw.length, cur.index);
      if (/^\s+$/.test(prevBetween)) {
        const pl = prev.low;
        if (MODALS.has(pl) || BE_VERBS.has(pl) || PREPOSITIONS.has(pl) || /n't$/.test(pl)) continue;
      }
    }
    if (!isSingularSubject(cur.low, idx)) continue;
    let newNext = null;
    if (nxt.low === "don't") newNext = "doesn't";
    else if (isVerb(nxt.low, idx) && !/(s|ed|ing)$/.test(nxt.low) && !BE_VERBS.has(nxt.low) && !MODALS.has(nxt.low)) {
      newNext = thirdPerson(nxt.low);
    }
    if (newNext) edits.push([cur.index, nxt.index + nxt.raw.length, `${cur.raw} ${newNext}`]);
  }
  for (let k = edits.length - 1; k >= 0; k--) {
    const [a, b, repl] = edits[k];
    t = t.slice(0, a) + repl + t.slice(b);
  }
  return t;
}

export function autoFixSentence(sentence, word, words = []) {
  const idx = buildIndex(words);
  let t = String(sentence || '').trim().replace(/\s+/g, ' ').replace(/\s+([,.;!?])/g, '$1');
  if (!t) return '';
  // 人称代词 I 大写
  t = t.replace(/\bi\b/g, 'I');
  // 句首反身代词 → 主格
  t = t.replace(/(^|[.!?]\s+)(myself|himself|herself|itself|yourself|yourselves|ourselves|themselves)\b/gi, (m, pre, w) => {
    const subj = REFLEXIVE[w.toLowerCase()];
    return pre + (pre ? subj : capFirst(subj));
  });
  // 介词后主格 → 宾格
  t = t.replace(/\b(with|to|for|from|of|by|about|at|in|on|without|after|before|between|among|near|around|behind|under|over|into|onto|through|during|against)\s+(I|he|she|we|they)\b/gi, (m, p, pr) => `${p} ${SUBJECT_TO_OBJECT[pr.toLowerCase()]}`);
  // 并列主语 Me and my friend → My friend and I
  t = t.replace(/(^|[.!?]\s+)(me|him|her|us|them)\s+and\s+((?:my|our|his|her|their|the)\s+[a-z]+)\b/gi, (m, pre, pron, rest) => {
    const subj = OBJECT_TO_SUBJECT[pron.toLowerCase()];
    const subjectWord = subj === 'i' ? 'I' : subj;
    return pre + capFirst(rest) + ' and ' + subjectWord;
  });
  // 句首宾格 → 主格
  t = t.replace(/(^|[.!?]\s+)(me|him|her|us|them)\b(?=\s+(?:is|are|am|was|were|like|likes|have|has|had|can|could|will|would|should|must|do|does|did|go|goes|want|wants|need|needs|love|loves|play|plays|study|studies|and)\b)/gi, (m, pre, w) => {
    const subj = OBJECT_TO_SUBJECT[w.toLowerCase()];
    return pre + (pre ? subj : capFirst(subj));
  });
  // 主谓一致：he/she/it + are/were
  t = t.replace(/\b(he|she|it)\s+(are|were)\b/gi, (m, p, b) => `${p} ${b.toLowerCase() === 'are' ? 'is' : 'was'}`);
  // 主谓一致：I is/are → am
  t = t.replace(/\bI\s+(is|are)\b/g, 'I am');
  // a/an + 复数名词 → 单数（先于主谓一致，避免 a people is → a person are）
  t = t.replace(/\b(a|an)\s+([A-Za-z]+)\b/gi, (m, art, noun) => {
    const nl = noun.toLowerCase();
    if (isPluralNoun(nl, idx) || IRREGULAR_PLURAL_SINGULAR[nl]) return `${art} ${singularForm(nl)}`;
    return m;
  });
  // 单数主语 + be + 复数表语 → 单数表语
  t = t.replace(/\b(he|she|it|I|this|that)\s+(is|was|am)\s+([A-Za-z]+)\b/gi, (m, subj, be, pred) => {
    const pl = pred.toLowerCase();
    if (isPluralNoun(pl, idx) || IRREGULAR_PLURAL_SINGULAR[pl]) {
      const sg = singularForm(pl);
      return `${subj} ${be} ${/^[aeiou]/.test(sg) ? 'an' : 'a'} ${sg}`;
    }
    return m;
  });
  // 主谓一致：复数主语 + is/was/am
  t = t.replace(/\b([A-Za-z]+)\s+(is|was|am)\b/gi, (m, subj, be) => {
    const sl = subj.toLowerCase();
    if (sl === 'i') return `${subj} ${be.toLowerCase() === 'was' ? 'was' : 'am'}`;
    if (isPluralSubject(sl, idx)) return `${subj} ${be.toLowerCase() === 'was' ? 'were' : 'are'}`;
    return m;
  });
  // is/was + people/children 等 → a person / a child
  t = t.replace(/\b(is|was)\s+(people|children|men|women|feet|teeth|mice|geese)\b/gi, (m, be, noun) => `${be} ${IRREGULAR_PLURAL_SINGULAR[noun.toLowerCase()]}`);
  // be + agree/know 等多余 be 动词
  t = t.replace(/\b(am|is|are|was|were)\s+(agree|disagree|know|understand|believe|want|need|like|love|hope|wish|think|feel)\b/gi, (m, be, v) => v);
  // be + 三单形式动词 → 去掉 be（is plays → plays）
  t = t.replace(/\b(am|is|are|was|were)\s+([A-Za-z]+)\b/gi, (m, be, v) => {
    const lv = v.toLowerCase();
    if (/(ing|ed)$/.test(lv)) return m;
    const base = verbBase(lv, idx);
    return base && base !== lv ? v : m;
  });
  // 情态动词 / 助动词后面的动词用原形
  t = t.replace(/\b(can|could|will|would|shall|should|may|might|must|do|does|did|don't|doesn't|didn't|won't|can't|couldn't|shouldn't|wouldn't|mustn't)\s+([A-Za-z]+)\b/gi, (m, aux, v) => {
    const lv = v.toLowerCase();
    const base = verbBase(lv, idx);
    return base && base !== lv ? `${aux} ${base}` : m;
  });
  // There is/are 与后面名词一致
  t = t.replace(/\bthere\s+(is|are|was|were)\s+(many|some|two|three|four|five|six|seven|eight|nine|ten|several|few)\b/gi, (m, be, q) => `there ${/was|were/i.test(be) ? 'were' : 'are'} ${q}`);
  t = t.replace(/\bthere\s+(is|are|was|were)\s+([A-Za-z]+)\b/gi, (m, be, noun) => {
    const nl = noun.toLowerCase();
    const past = /was|were/i.test(be);
    if (isPluralNoun(nl, idx) || IRREGULAR_PLURAL_SINGULAR[nl]) return `there ${past ? 'were' : 'are'} ${noun}`;
    if (isNoun(nl, idx) && !UNCOUNTABLE.has(nl) && !isPluralNoun(nl, idx)) return `there ${past ? 'was' : 'is'} ${noun}`;
    return m;
  });
  // 人称代词 + very + 形容词：补 be 动词
  t = t.replace(/\b(he|she|it|i|we|they|you)\s+very\b(?!\s+(?:much|well)\b)/gi, (m, p) => {
    const pl = p.toLowerCase();
    const be = pl === 'i' ? 'am' : ['he', 'she', 'it'].includes(pl) ? 'is' : 'are';
    return `${p} ${be} very`;
  });
  // because ... so / although ... but 只保留一个连词
  t = t.replace(/\b(because)\b([^.!?]*?)\bso\b\s*/gi, '$1$2');
  t = t.replace(/\b(although|though)\b([^.!?]*?)\bbut\b\s*/gi, '$1$2');
  // There have/has → There is/are
  t = t.replace(/\bthere\s+(have|has)\s+(a|an|one|the|my|his|her|its|our|their)\b/gi, 'there is $2');
  t = t.replace(/\bthere\s+(have|has)\b/gi, 'there are');
  // 主谓一致：he/she/it + 动词原形 → 三单
  t = t.replace(/\b(he|she|it)\s+([a-z]+)\b/gi, (m, p, v) => {
    const lv = v.toLowerCase();
    if (BE_VERBS.has(lv) || MODALS.has(lv)) return m;
    if (isVerb(lv, idx) && !/(s|ed|ing)$/.test(lv)) return `${p} ${thirdPerson(lv)}`;
    return m;
  });
  // be + 动词原形 → 进行时
  t = t.replace(/\b(is|are|am|was|were)\s+([a-z]+)\b/gi, (m, b, v) => {
    const lv = v.toLowerCase();
    if (BE_VERBS.has(lv) || MODALS.has(lv)) return m;
    if (isVerb(lv, idx) && !/(ing|ed)$/.test(lv)) return `${b} ${ingOf(lv)}`;
    return m;
  });
  // a/an 冠词
  const hv = /^(hour|honest|honor|honour|heir)/i;
  const uc = /^(university|useful|united|european|one|once|uniform)/i;
  t = t.replace(/\ba\s+([aeiou][a-z]*)\b/gi, (m, n) => (hv.test(n) ? m : `an ${n}`));
  t = t.replace(/\ban\s+([b-df-hj-np-tv-z][a-z]*)\b/gi, (m, n) => (uc.test(n) ? m : `a ${n}`));
  // 不可数名词前去掉 a/an
  t = t.replace(/\b(a|an)\s+([A-Za-z]+)\b/gi, (m, art, n) => (UNCOUNTABLE.has(n.toLowerCase()) ? n : m));
  // 常见搭配
  t = t.replace(/\bvery\s+(like|likes|love|loves)\s+([a-z]+)/gi, (m, v, obj) => `${thirdPerson ? v : v} ${obj} very much`);
  t = t.replace(/\b(open|close)\s+the\s+(light|lights|tv|computer)\b/gi, (m, v, o) => `${v.toLowerCase() === 'open' ? 'turn on' : 'turn off'} the ${o}`);
  t = t.replace(/\blearn\s+knowledge\b/gi, 'gain knowledge');
  t = t.replace(/\bby\s+foot\b/gi, 'on foot');
  t = t.replace(/\bdiscuss\s+about\b/gi, 'discuss');
  // one of + 复数
  t = t.replace(/\b(one of\s+(?:my|the|our|his|her|their|these|those)?\s*)([a-z]+)\b/gi, (m, pre, n) => {
    if (/s$/.test(n) || isPluralNoun(n, idx) || !isNoun(n, idx)) return m;
    return pre + pluralOf(n);
  });
  // 数字 + 单数可数名词
  t = t.replace(/\b(two|three|four|five|six|seven|eight|nine|ten|many|several|few)\s+([a-z]+)\b/gi, (m, num, n) => {
    if (/s$/.test(n) || isPluralNoun(n, idx) || !isNoun(n, idx) || UNCOUNTABLE.has(n.toLowerCase())) return m;
    return `${num} ${pluralOf(n)}`;
  });
  // be + 可数名词单数补冠词（finger is hand → finger is a hand）
  t = t.replace(/\b(is|are|am|was|were)\s+([A-Za-z]+)\b/gi, (m, be, noun) => {
    const nl = noun.toLowerCase();
    if (BE_VERBS.has(nl) || MODALS.has(nl) || DETS.has(nl)) return m;
    if (isNoun(nl, idx) && !isPluralNoun(nl, idx) && !IRREGULAR_PLURAL_SINGULAR[nl] && !UNCOUNTABLE.has(nl)) {
      return `${be} ${/^[aeiou]/.test(nl) ? 'an' : 'a'} ${noun}`;
    }
    return m;
  });
  // 通用主谓一致：单数主语 + 动词原形 → 三单；单数主语 + don't → doesn't
  t = fixSubjectVerb(t, idx);
  t = t.replace(/\s{2,}/g, ' ').replace(/\s+([,.;!?])/g, '$1').trim();
  t = t.charAt(0).toUpperCase() + t.slice(1);
  if (!/[.!?]$/.test(t)) t += '.';
  return t;
}
