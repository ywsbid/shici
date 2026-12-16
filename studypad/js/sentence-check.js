// 英语造句本地分析引擎：按规则优先级输出问题（语义/语法优先，格式其次），并提供可确定的自动修改。
const BE_VERBS = new Set(['am', 'is', 'are', 'was', 'were', 'be', 'been', 'being']);
const MODALS = new Set(['can', 'could', 'will', 'would', 'shall', 'should', 'may', 'might', 'must', 'do', 'does', 'did', 'have', 'has', 'had']);
const COMMON_VERBS = new Set(('study go come like cry reply die lie tie hurry worry marry want need play watch work live speak read write eat drink get make take see look listen help learn teach know think say tell ask answer run walk swim sing dance buy sell give put find keep begin start stop finish use try call feel become leave bring wear drive ride fly jump sit stand sleep wake wash clean cook open close wait meet join visit travel enjoy love hate hope wish remember forget understand change turn move show share protect improve develop grow happen arrive return reach pass fail win lose choose decide plan prepare spend save waste pollute recycle reduce reuse produce provide offer allow suggest advise invite encourage support praise blame thank apologize agree discuss prefer practice repeat copy bring build carry climb count cover cross describe draw drop fall fill follow grow hear hold hope hurry introduce invite jump keep knock laugh learn lend let lie lift listen look lose make manage marry mean meet mend mind miss move need notice offer open order own pass pay pick plan point practice prefer prepare promise pull push put raise reach realize receive recognize refuse relax remember remind repair repeat reply report rest return ride ring rise roll save say see seem sell send serve set shake share shine shoot shout show shut sing sink sit sleep slide smell smile speak spell spend stand start stay steal stick stop study succeed suggest swim take talk taste teach tear tell thank think throw touch travel treat try turn understand use visit wait wake walk want warn wash waste watch wear win wipe wish wonder work worry write').split(/\s+/));
const COMMON_NOUNS = new Set('hand finger book apple pen desk chair teacher student school bag cat dog car bus bike boy girl man woman child children person people friend family brother sister mother father parent head eye ear nose mouth arm leg foot heart room door table window computer phone class classroom lesson homework bed kitchen garden city town village country world place home house street road park shop store restaurant hospital bank station airport water milk bread rice egg meat fish chicken fruit vegetable potato tomato breakfast lunch dinner cake time day week month year morning afternoon evening night weather rain snow wind sun moon sky tree flower grass river lake sea mountain animal panda tiger lion elephant tiger bird horse music movie film game sport sports football basketball photo picture story song question answer problem idea plan way reason example number name age birthday holiday festival gift letter message email news paper card lie map key clock watch box bottle cup glass plate knife fork spoon bowl toy doll ball kite bicycle train plane ship boat ticket money price shop market banana orange pear grape watermelon strawberry hamburger sandwich noodle noodles soup salad candy chocolate cookie biscuit cheese butter juice tea coffee bottle cup bowl plate knife fork spoon toy doll robot balloon gift present umbrella clothes shirt skirt dress coat hat shoe shoes sock socks trousers jeans window wall roof floor lamp light mirror sofa bed blanket pillow towel soap brush toothbrush comb camera radio television TV video diary notebook ruler eraser pencil pen bag backpack box basket key wallet purse ring necklace watch clock calendar photo newspaper magazine dictionary map ticket coin stamp card letter email message website computer laptop tablet phone screen mouse keyboard printer paper notebook'.split(/\s+/));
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
const WRONG_PP_MAP = { went: 'gone', came: 'come', saw: 'seen', did: 'done', ate: 'eaten', took: 'taken', gave: 'given', wrote: 'written', spoke: 'spoken', broke: 'broken', chose: 'chosen', drove: 'driven', fell: 'fallen', forgot: 'forgotten', got: 'gotten', knew: 'known', ran: 'run', sang: 'sung', swam: 'swum', wore: 'worn', threw: 'thrown', grew: 'grown', drew: 'drawn', flew: 'flown', drank: 'drunk', began: 'begun', rang: 'rung', rode: 'ridden', rose: 'risen', shook: 'shaken', stole: 'stolen' };
const SHORT_ADJ_BASES = new Set('fast tall short long big small old young new strong weak high low easy hard early late cheap rich poor clean safe quiet loud bright dark warm cool hot cold nice heavy light thin thick wide narrow deep close slow strong weak happy pretty simple'.split(/\s+/));
const UNCOUNTABLE_PLURAL_WRONG = { advices: 'advice', informations: 'information', homeworks: 'homework', newses: 'news', furnitures: 'furniture', equipments: 'equipment', knowledges: 'knowledge', musics: 'music', weathers: 'weather', breads: 'bread', milks: 'milk' };
const CONFUSE_ADJ = { interesting: 'interested', boring: 'bored', exciting: 'excited', surprising: 'surprised', relaxing: 'relaxed', tiring: 'tired', amazing: 'amazed', embarrassing: 'embarrassed' };
const PURE_MODALS = new Set(['can', 'could', 'will', 'would', 'shall', 'should', 'may', 'might', 'must']);
const BARE_VERB_AFTER_BE = new Set(['agree', 'disagree', 'know', 'understand', 'believe', 'want', 'need', 'like', 'love', 'hope', 'wish', 'think', 'feel']);
const PRONOUNS = new Set('i you he she it we they me him her us them my your his its our their mine yours hers ours theirs myself yourself himself herself itself ourselves yourselves themselves this that these those who whom whose which what someone somebody anyone anybody everyone everybody nobody nothing anything something everything'.split(/\s+/));
const COMMON_ADVERBS = new Set('very really quite too also only just still already yet ever never always usually often sometimes seldom rarely soon now then here there today tomorrow yesterday again together almost even still maybe perhaps well fast hard late early'.split(/\s+/));
const NON_SUBJECT_WORDS = new Set(['please', 'let', 'there', 'here', 'and', 'but', 'or', 'so', 'because', 'if', 'when', 'while', 'although', 'though', 'that']);
const CONTRACTION_VERBS = /^(?:it's|he's|she's|that's|there's|what's|who's|i'm|we're|they're|you're|i've|we've|they've|you've|i'll|we'll|they'll|you'll|he'll|she'll|i'd|we'd|they'd|you'd|he'd|she'd|don't|doesn't|didn't|isn't|aren't|wasn't|weren't|can't|couldn't|won't|wouldn't|shouldn't|mustn't|haven't|hasn't|hadn't)$/;
const COMPARATIVE_WORDS = new Set('better worse taller shorter longer bigger smaller happier older younger faster slower higher lower stronger weaker easier harder earlier later cheaper richer poorer cleaner dirtier safer quieter louder brighter darker warmer cooler hotter colder nicer prettier heavier lighter thinner thicker wider narrower deeper closer'.split(/\s+/));
const OBJECT_VERBS = new Set('like likes love loves hate hates eat eats buy buys have has want wants need needs see sees drink drinks make makes find finds wear wears give gives take takes read reads write writes'.split(/\s+/));
const BARE_OK_NOUNS = new Set('football basketball volleyball baseball tennis badminton chess music breakfast lunch dinner English Chinese math maths science history art PE sport sports'.split(/\s+/));

function buildIndex(words) {
  const m = new Map();
  (words || []).forEach(w => {
    const k = String(w.en || '').toLowerCase();
    if (k && !m.has(k)) m.set(k, w);
  });
  return m;
}

function posHas(pos, tag) {
  return new RegExp('(^|[^a-z])' + tag + '\\.', 'i').test(String(pos || ''));
}
function hasNounPos(tok, idx) {
  const w = idx.get(tok) || idx.get(tok.replace(/s$/, ''));
  return !!(w && posHas(w.pos, 'n'));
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
  return !!(w && posHas(w.pos, 'v')) || COMMON_VERBS.has(t);
}

// 把动词变形（三单 / 过去式 / ing）还原成原形，找不到返回 ''
function verbBase(tok, idx) {
  const t = String(tok || '').toLowerCase();
  if (!t) return '';
  if (IRREGULAR_VERBS[t]) return IRREGULAR_VERBS[t];
  if (isVerb(t, idx)) return t;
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
  if (/n't$/.test(t) || /'/.test(t)) return false;
  if (NON_SUBJECT_WORDS.has(t) || COMMON_ADVERBS.has(t) || /ly$/.test(t)) return false;
  if (isPluralSubject(t, idx)) return false;
  if (['he', 'she', 'it', 'this', 'that'].includes(t)) return true;
  if (PRONOUNS.has(t)) return false;
  if (isNoun(t, idx)) return true;
  if (isVerb(t, idx) || verbBase(t, idx)) return false;
  if (isAdjective(t, idx)) return false;
  if (/^[a-z][a-z'\-]*$/.test(t)) return true;
  return false;
}

function isAdjective(tok, idx) {
  const t = String(tok || '').toLowerCase();
  if (!t) return false;
  if (COMMON_ADJS.has(t)) return true;
  const w = idx.get(t);
  return !!(w && posHas(w.pos, 'adj'));
}

// 确认是名词（用于“连续名词堆叠”，避免把代词/副词/不认识的词误当名词）
function isNounLike(tok, idx) {
  const t = String(tok || '').toLowerCase();
  if (!t || t.length < 2) return false;
  if (PRONOUNS.has(t) || DETS.has(t) || PREPOSITIONS.has(t) || MODALS.has(t) || BE_VERBS.has(t) ||
      COMMON_ADVERBS.has(t) || SUBORDINATORS.has(t) || INTERJECTIONS.has(t) || /'/.test(t)) return false;
  if (/ly$/.test(t)) return false;
  if (isVerb(t, idx) || verbBase(t, idx)) return false;
  if (IRREGULAR_PLURAL_SINGULAR[t] || COMMON_NOUNS.has(t) || UNCOUNTABLE.has(t) || hasNounPos(t, idx)) return true;
  const base = singularForm(t);
  return base !== t && (COMMON_NOUNS.has(base) || UNCOUNTABLE.has(base) || hasNounPos(base, idx));
}

// 是否是分句里的谓语动词（排除原形不定式、情态动词后、进行/过去分词）
function isFiniteVerb(tok, idx, prev) {
  const t = String(tok || '').toLowerCase();
  if (!t) return null;
  if (['is', 'am', 'are', 'was', 'were'].includes(t)) return t;
  if (MODALS.has(t) || BE_VERBS.has(t)) return null;
  if (prev && (PREPOSITIONS.has(prev) || DETS.has(prev) || MODALS.has(prev) || BE_VERBS.has(prev) || /n't$/.test(prev))) return null;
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
  if (v.endsWith('ie')) return v.slice(0, -2) + 'ying';
  if (v.endsWith('e') && !/ee$/.test(v)) return v.slice(0, -1) + 'ing';
  const NO_DOUBLE = new Set(['listen', 'open', 'happen', 'visit', 'enter', 'offer', 'answer', 'remember', 'cover', 'wonder', 'develop', 'consider', 'fasten', 'harden', 'widen', 'strengthen', 'awaken']);
  if (/[^aeiou][aeiou][bdgmnpt]$/.test(v) && !NO_DOUBLE.has(v)) return v + v.slice(-1) + 'ing';
  return v + 'ing';
}

function pastOf(v) {
  const b = String(v || '').toLowerCase();
  if (!b) return b;
  if (IRREGULAR_VERBS[b] && IRREGULAR_VERBS[b] === b) return b;
  for (const [form, base] of Object.entries(IRREGULAR_VERBS)) {
    if (base === b && form !== b && !/ing$/.test(form) && !/_/.test(form)) {
      // 优先取过去式（如 go→went / tell→told），跳过形容词/分词歧义由调用方决定
      if (WRONG_PP_MAP[form]) return form;
    }
  }
  for (const [form, base] of Object.entries(IRREGULAR_VERBS)) {
    if (base === b && form !== b && !WRONG_PP_MAP[form]) return form;
  }
  if (/e$/.test(b) && !/ee$/.test(b)) return b + 'd';
  if (/[^aeiou]y$/.test(b)) return b.slice(0, -1) + 'ied';
  const NO_DOUBLE = new Set(['listen', 'open', 'happen', 'visit', 'enter', 'offer', 'answer', 'remember', 'cover', 'wonder', 'develop', 'consider', 'travel']);
  if (/[^aeiou][aeiou][bdgmnpt]$/.test(b) && !NO_DOUBLE.has(b)) return b + b.slice(-1) + 'ed';
  return b + 'ed';
}

function comparativeOf(w) {
  const t = String(w || '').toLowerCase();
  if (!t) return t;
  const irr = { good: 'better', bad: 'worse', many: 'more', much: 'more', little: 'less', far: 'farther' };
  if (irr[t]) return irr[t];
  if (/e$/.test(t)) return t + 'r';
  if (/[^aeiou]y$/.test(t)) return t.slice(0, -1) + 'ier';
  const NO_DOUBLE = new Set(['slow', 'new', 'few', 'true']);
  if (/[^aeiou][aeiou][bdgmnpt]$/.test(t) && !NO_DOUBLE.has(t)) return t + t.slice(-1) + 'er';
  return t + 'er';
}

// 生成目标词在句子里可能出现的变形（三单 / 过去式 / 过去分词 / ing / 复数 / 比较级最高级）
function wordForms(target) {
  const t = String(target || '').toLowerCase();
  const set = new Set();
  if (!t) return set;
  const add = x => { if (x) set.add(String(x).toLowerCase()); };
  add(t);
  const EXTRA = { be: ['am', 'is', 'are', 'was', 'were', 'been', 'being'], have: ['has', 'had', 'having'], do: ['does', 'did', 'done', 'doing'] };
  (EXTRA[t] || []).forEach(add);
  add(thirdPerson(t)); add(pluralOf(t));
  add(ingOf(t));
  if (t.endsWith('e')) add(t.slice(0, -1) + 'ing');
  add(pastOf(t));
  for (const [form, base] of Object.entries(IRREGULAR_VERBS)) {
    if (base === t && form !== t) add(form);
  }
  for (const [k, v] of Object.entries(WRONG_PP_MAP)) {
    if (IRREGULAR_VERBS[k] === t) add(k), add(v);
  }
  const cmp = comparativeOf(t);
  add(cmp);
  if (cmp.endsWith('er')) add(cmp.slice(0, -2) + 'est');
  return set;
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

  const formSet = wordForms(target);
  if (target) {
    if (target.endsWith('y')) formSet.add(target.slice(0, -1) + 'i');
    if (/self$/.test(target)) formSet.add(target.replace(/self$/, 'selves'));
  }
  const forms = [...formSet];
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
    if (ts[i - 1] && (CAUSATIVE.has(ts[i - 1].low) || MODALS.has(ts[i - 1].low) || BE_VERBS.has(ts[i - 1].low) || ts[i - 1].low === 'to')) return;
    // 并列主语（... and ...）整体按复数处理，不要对其中单个词报三单
    if (ts.slice(Math.max(0, i - 4), i).some(x => x.low === 'and')) return;
    if (['is', 'are', 'am', 'was', 'were'].includes(nx)) {
      if (low === 'i') {
        const prevLow = ts[i - 1] ? ts[i - 1].low : '';
        if (nx === 'were' && ['if', 'wish', 'wishes', 'as'].includes(prevLow)) return;
        const right = nx === 'was' ? 'was' : 'am';
        if (nx !== right) add('error', 'grammar', `主谓一致：I ${next.raw}`, `主语 I 后面的 be 动词用 ${right}，不用 ${next.raw}。`, 20);
      } else if (isPluralSubject(low, idx)) {
        if (ts[i - 1] && /ing$/.test(ts[i - 1].low) && (nx === 'is' || nx === 'was')) return; // 动名词主语
        const right = (nx === 'was' || nx === 'were') ? 'were' : 'are';
        if (nx !== right) add('error', 'grammar', `主谓一致：${t.raw} ${next.raw}`, `主语 ${t.raw} 是复数，be 动词要用 ${right}，不用 ${next.raw}。`, 22);
      } else if (isSingularSubject(low, idx)) {
        const right = (nx === 'was' || nx === 'were') ? 'was' : 'is';
        if (nx !== right) add('error', 'grammar', `主谓一致：${t.raw} ${next.raw}`, `主语 ${t.raw} 是第三人称单数，be 动词要用 ${right}，不用 ${next.raw}。`, 20);
      }
    } else if (nx === "don't" && isSingularSubject(low, idx) && !(ts[i - 1] && PREPOSITIONS.has(ts[i - 1].low))) {
      add('error', 'grammar', `主谓一致：${t.raw} ${next.raw}`, `主语 ${t.raw} 是第三人称单数，否定要用 doesn't，不用 don't。`, 20);
    } else if (isPluralSubject(low, idx) && /(s|es)$/.test(nx) && !SINGULAR_S_WORDS.has(nx) && !BE_VERBS.has(nx) && !MODALS.has(nx)) {
      const base = verbBase(nx, idx);
      if (base && base !== nx && isVerb(base, idx)) {
        add('error', 'grammar', `主谓一致：${t.raw} ${next.raw}`, `主语 ${t.raw} 是复数，动词用原形 ${base}，不用三单形式 ${next.raw}。`, 20);
      }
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
    if (hv.has(w)) add('warn', 'grammar', `冠词：a ${m[1]}`, `「${m[1]}」开头 h 不发音，前面应该用 an：an ${m[1]}。`, 6);
    else if (/^[aeiou]/.test(w) && !uc.has(w)) add('warn', 'grammar', `冠词：a ${m[1]}`, `「${m[1]}」以元音音素开头，前面应该用 an：an ${m[1]}。`, 6);
  }
  const anRe = /\ban\s+([A-Za-z]+)\b/g;
  while ((m = anRe.exec(s))) {
    const w = m[1].toLowerCase();
    if (uc.has(w)) add('warn', 'grammar', `冠词：an ${m[1]}`, `「${m[1]}」以辅音音素开头，前面应该用 a：a ${m[1]}。`, 6);
    else if (/^[b-df-hj-np-tv-z]/.test(w) && !hv.has(w)) add('warn', 'grammar', `冠词：an ${m[1]}`, `「${m[1]}」以辅音音素开头，前面应该用 a：a ${m[1]}。`, 6);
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

  // 13b. a/an + 不可数名词（fruit / chicken / fish / tea 等可作可数名词的除外）
  const UNC_AMBIG = new Set(['fruit', 'chicken', 'fish', 'food', 'tea', 'coffee', 'paper', 'time', 'work', 'juice', 'meat']);
  const uncRe = /\b(a|an)\s+([A-Za-z]+)\b/g;
  while ((m = uncRe.exec(s))) {
    const uw = m[2].toLowerCase();
    if (UNCOUNTABLE.has(uw) && !UNC_AMBIG.has(uw)) {
      add('warn', 'grammar', `不可数名词前不用 ${m[1]}：${m[1]} ${m[2]}`, `「${m[2]}」是不可数名词，前面不加 a/an，直接用 ${m[2]}。`, 8);
    }
  }

  // 13b1. 不可数名词：a + 形容词 + 不可数；以及 advices / informations 等错误复数
  ts.forEach((t, i) => {
    if (t.low !== 'a' && t.low !== 'an') return;
    let j = i + 1;
    if (ts[j] && isAdjective(ts[j].low, idx)) j++;
    const noun = ts[j];
    if (!noun) return;
    if (UNCOUNTABLE.has(noun.low) && !UNC_AMBIG.has(noun.low) && !['a', 'an'].includes(noun.low)) {
      add('warn', 'grammar', `不可数名词前不用 ${t.raw}：${t.raw}${j > i + 1 ? ' ' + ts[i + 1].raw : ''} ${noun.raw}`, `「${noun.raw}」是不可数名词，前面不加 a/an，直接用 ${noun.raw}。`, 8);
    }
  });
  ts.forEach(t => {
    const fixed = UNCOUNTABLE_PLURAL_WRONG[t.low];
    if (fixed) add('warn', 'grammar', `不可数名词没有复数：${t.raw}`, `「${t.raw}」是错误复数，${fixed} 是不可数名词，不能加 -s，直接用 ${fixed}。`, 8);
  });

  // 13b2. suggest sb to do 搭配错误
  if (/\b(suggest|suggests|suggested)\s+(me|you|him|her|us|them|my|sb)\s+to\s+[a-z]+/i.test(s)) {
    add('warn', 'wording', 'suggest 后面不接 sb to do', 'suggest 不用于 suggest sb to do；常用 suggest doing sth 或 suggest that sb (should) do sth。', 10);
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
    if (ts[j] && (DETS.has(ts[j].low) || ts[j].low === 'many' || ts[j].low === 'much' || ts[j].low === 'some' || /^(two|three|four|five|six|seven|eight|nine|ten|several|few)$/.test(ts[j].low))) j++;
    const noun = ts[j];
    if (!noun) return;
    const plural = isPluralNoun(noun.low, idx) || !!IRREGULAR_PLURAL_SINGULAR[noun.low];
    const singular = !plural && isNoun(noun.low, idx) && !UNCOUNTABLE.has(noun.low);
    if (plural && (be.low === 'is' || be.low === 'was')) {
      add('error', 'grammar', `There ${be.raw} ${noun.raw} 单复数不一致`, `后面是复数名词 ${noun.raw}，要用 There ${be.low === 'was' ? 'were' : 'are'} ${noun.raw}。`, 14);
    } else if (singular && (be.low === 'are' || be.low === 'were')) {
      add('error', 'grammar', `There ${be.raw} ${noun.raw} 单复数不一致`, `后面是单数名词 ${noun.raw}，要用 There ${be.low === 'were' ? 'was' : 'is'} ${noun.raw}。`, 14);
    } else if (UNCOUNTABLE.has(noun.low) && (be.low === 'are' || be.low === 'were')) {
      add('error', 'grammar', `There ${be.raw} ${noun.raw} 单复数不一致`, `「${noun.raw}」是不可数名词，be 动词用单数：There ${be.low === 'were' ? 'was' : 'is'} ${noun.raw}。`, 14);
    }
  });

  // 13d2. There is/are + a lot of + 不可数/复数
  ts.forEach((t, i) => {
    if (t.low !== 'there') return;
    const be = ts[i + 1];
    if (!be || !['is', 'are', 'was', 'were'].includes(be.low)) return;
    if (!(ts[i + 2] && ts[i + 2].low === 'a' && ts[i + 3] && ts[i + 3].low === 'lot' && ts[i + 4] && ts[i + 4].low === 'of')) return;
    const noun = ts[i + 5];
    if (!noun) return;
    const plural = isPluralNoun(noun.low, idx) || !!IRREGULAR_PLURAL_SINGULAR[noun.low];
    if (plural && (be.low === 'is' || be.low === 'was')) {
      add('error', 'grammar', `There ${be.raw} a lot of ${noun.raw} 单复数不一致`, `「a lot of ${noun.raw}」中心词是复数名词，be 动词用 ${be.low === 'was' ? 'were' : 'are'}。`, 14);
    } else if (!plural && (UNCOUNTABLE.has(noun.low) || isNoun(noun.low, idx)) && (be.low === 'are' || be.low === 'were')) {
      add('error', 'grammar', `There ${be.raw} a lot of ${noun.raw} 单复数不一致`, `「a lot of ${noun.raw}」中心词是不可数名词 ${noun.raw}，be 动词用 ${be.low === 'were' ? 'was' : 'is'}。`, 14);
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

  // 15b. 双比较级 / 最高级
  const moreRe = /\b(more|most)\s+([a-z]+)\b/gi;
  while ((m = moreRe.exec(s))) {
    const adj = m[2].toLowerCase();
    if (COMPARATIVE_WORDS.has(adj) || (m[1].toLowerCase() === 'more' && SHORT_ADJ_BASES.has(adj)) || (m[1].toLowerCase() === 'most' && /est$/.test(adj) && adj.length > 4 && !['best','worst','east','west','fast','last','past','test','rest','nest','guest','honest','forest'].includes(adj))) {
      add('error', 'grammar', `双比较级：${m[1]} ${m[2]}`, `形容词比较级/最高级不能和 ${m[1]} 连用：直接用 ${adj}，或用 ${m[1]} + 形容词原级（如 ${m[1]} beautiful）。`, 12);
    }
  }

  // 15c. 现在完成时和明确过去时间连用
  if (/\b(have|has)\s+(?:\w+ed|been|done|gone|seen|eaten|taken|given|known|written|spoken|broken|chosen|driven|fallen|forgotten|got|gotten|heard|held|left|lost|made|met|paid|read|said|sent|spent|sold|told|thought|won)\b[^.!?]*\b(?:yesterday|last\s+(?:week|month|year|night|weekend|summer|winter)|\d+\s+years?\s+ago|in\s+(?:19|20)\d{2})\b/i.test(s)) {
    add('warn', 'grammar', '现在完成时不能和明确过去时间连用', 'have/has done 表示到现在为止的经历或结果，不能和 yesterday / last year / ... ago / in 2020 等明确过去时间连用，改用一般过去时。', 12);
  }

  if (/\b(have|has)\s+(?:(?:never|ever|already|just|not)\s+)?(?:been|done|gone|seen|eaten|taken|given|known|written|spoken|broken|chosen|driven|fallen|forgotten|got|gotten|heard|held|left|lost|made|met|paid|read|said|sent|spent|sold|told|thought|won|[a-z]+ed)\b[^.!?]*\bago\b/i.test(s)) {
    add('warn', 'grammar', '现在完成时不能和 ago 连用', 'have/has done 不能和 ago（……以前）连用；用一般过去时 + ago，或去掉 ago。', 12);
  }

  // 15d. if 条件从句里用 will
  if (/\bif\s+(?:[a-z']+\s+){0,3}will\s+[a-z]+/i.test(s)) {
    add('warn', 'grammar', 'if 条件从句不用 will', 'if 引导的条件状语从句用一般现在时表示将来：If I am free, I will go.（不要写 If I will be free）。', 12);
  }

  // 15e. 并列主语 + 单数谓语
  ts.forEach((t, i) => {
    if (t.low !== 'and') return;
    const a = ts[i - 1], b = ts[i + 1];
    if (!a || !b) return;
    if (UNCOUNTABLE.has(a.low) || UNCOUNTABLE.has(b.low)) return;
    let found = null;
    for (let j = i + 1; j < Math.min(ts.length, i + 4); j++) {
      if (['is', 'was', 'has', 'does'].includes(ts[j].low)) { found = ts[j]; break; }
      if (['are', 'were', 'have', 'do'].includes(ts[j].low)) break;
    }
    if (found) {
      const fix = found.low === 'is' ? 'are' : found.low === 'was' ? 'were' : found.low === 'has' ? 'have' : 'do';
      add('error', 'grammar', `并列主语：${a.raw} and ${b.raw} ${found.raw}`, `「${a.raw} and ${b.raw}」是两个人/物，谓语要用复数形式 ${fix}，不用 ${found.raw}。`, 14);
    }
  });

  // 15f. 可数名词单数裸用（like apple / eat banana）
  ts.forEach((t, i) => {
    const prev = ts[i - 1];
    let afterVerb = prev && OBJECT_VERBS.has(prev.low);
    // 并列宾语：I like apple and banana 里的 banana
    if (!afterVerb && prev && ['and', 'or'].includes(prev.low)) {
      const n1 = ts[i - 2], v = ts[i - 3];
      if (n1 && v && OBJECT_VERBS.has(v.low) && isNoun(n1.low, idx)) afterVerb = true;
    }
    if (!afterVerb) return;
    const low = t.low;
    if (UNCOUNTABLE.has(low) || BARE_OK_NOUNS.has(low) || isPluralNoun(low, idx) || IRREGULAR_PLURAL_SINGULAR[low]) return;
    if (!isNoun(low, idx) || /s$/.test(low)) return;
    const art = /^[aeiou]/.test(low) && !/^(hour|honest|honor|honour|heir)/.test(low) ? 'an' : 'a';
    add('warn', 'grammar', `可数名词单数裸用：${t.raw}`, `可数名词单数 ${t.raw} 不能单独使用：泛指一类事物用复数 ${pluralOf(low)}，表示“一个”用 ${art} ${low}。`, 8);
  });

  // 15g. 双重否定
  if (/\b(don't|doesn't|didn't|can't|couldn't|won't|wouldn't|isn't|aren't|wasn't|weren't|never)\b[^.!?]*\b(nothing|nobody|nowhere|neither|no)\b/i.test(s) || /\bnever\b[^.!?]*\bnothing\b/i.test(s)) {
    add('warn', 'grammar', '双重否定', '英语里一个分句通常只用一个否定词；don\'t know nothing 应改为 don\'t know anything 或 know nothing。', 10);
  }

  // 15h. have/has/had + 过去式（应为过去分词）
  const WRONG_PP = WRONG_PP_MAP;
  const ppRe = /\b(have|has|had)\s+([a-z]+)\b/gi;
  while ((m = ppRe.exec(s))) {
    const bad = m[2].toLowerCase();
    if (WRONG_PP[bad]) add('error', 'grammar', `过去分词：${m[1]} ${m[2]}`, `have/has/had 后面用过去分词：${m[1]} ${WRONG_PP[bad]}，不用过去式 ${m[2]}。`, 14);
  }

  // 15i. 比较级后的 than 误写成 then
  if (/\b(taller|shorter|longer|bigger|smaller|happier|older|younger|faster|slower|higher|lower|stronger|weaker|easier|harder|earlier|later|cheaper|richer|poorer|cleaner|safer|quieter|louder|brighter|darker|warmer|cooler|hotter|colder|nicer|prettier|heavier|lighter|thinner|thicker|wider|narrower|deeper|closer|better|worse|more|less)\s+then\b/i.test(s)) {
    add('warn', 'wording', '比较级后用 than，不是 then', '表示“比”用 than；then 是“然后”。', 8);
  }

  // 15j. Its 少了撇号
  if (/\bits\s+(a|an|the|very|so|too|not|going|time)\b/i.test(s)) {
    add('error', 'grammar', 'Its 少了撇号：应为 It\'s', 'Its 是“它的”（所有格）；“它是”要写成 It\'s（It is 的缩写）。', 12);
  }

  // 15k. 介词后直接跟动词原形，应用 -ing
  ts.forEach((t, i) => {
    if (!PREPOSITIONS.has(t.low) || t.low === 'to') return;
    const next = ts[i + 1];
    if (!next) return;
    if (!isVerb(next.low, idx) && !verbBase(next.low, idx)) return;
    if (isNoun(next.low, idx) || UNCOUNTABLE.has(next.low)) return;
    const vb = verbBase(next.low, idx);
    if (/(ing|ed)$/.test(next.low) && vb && vb !== next.low) return;
    const base = isVerb(next.low, idx) ? next.low : (vb && vb !== next.low ? vb : '');
    if (!base) return;
    add('error', 'grammar', `介词 ${t.raw} 后面的动词用 -ing：${t.raw} ${next.raw}`, `介词 ${t.raw} 后面接动词要用 -ing 形式：${t.raw} ${ingOf(base)}。`, 14);
  });

  // 15l. want/plan/decide + to + doing（to 后用原形）
  if (/\b(want|wants|wanted|need|needs|needed|hope|hopes|hoped|plan|plans|planned|decide|decides|decided|try|tries|tried|learn|learns|learned|agree|agrees|agreed)\s+to\s+([a-z]+ing)\b/i.test(s)) {
    const mm = s.match(/\b(want|wants|wanted|need|needs|needed|hope|hopes|hoped|plan|plans|planned|decide|decides|decided|try|tries|tried|learn|learns|learned|agree|agrees|agreed)\s+to\s+([a-z]+ing)\b/i);
    add('error', 'grammar', `to 后面用动词原形：${mm[1]} to ${mm[2]}`, `「${mm[1]} to」后面接动词原形，不用 -ing 形式。`, 12);
  }

  // 15m. look forward to + doing
  const lfRe = /\b(look|looks|looking|looked)\s+forward\s+to\s+([a-z]+)\b/i;
  const lf = lfRe.exec(s);
  if (lf) {
    const w = lf[2].toLowerCase();
    if (!/ing$/.test(w) && (isVerb(w, idx) || verbBase(w, idx)) && !isNoun(w, idx)) {
      add('error', 'grammar', `look forward to + doing：${lf[0]}`, `look forward to 里的 to 是介词，后面接动词 -ing：${ingOf(verbBase(w, idx) || w)}。`, 12);
    }
  }
  // 15n. 使役动词后接主格代词
  ts.forEach((t, i) => {
    if (!['let', 'make', 'have', 'help'].includes(t.low)) return;
    const next = ts[i + 1];
    if (!next || !SUBJECT_TO_OBJECT[next.low]) return;
    add('error', 'grammar', `${t.raw} ${next.raw}：要用宾格`, `「${t.raw}」后面接宾语，要用宾格 ${SUBJECT_TO_OBJECT[next.low]}，不用主格 ${next.raw}。`, 16);
  });
  // 15o. 情态动词后多加了 to
  ts.forEach((t, i) => {
    if (!PURE_MODALS.has(t.low)) return;
    if (ts[i + 1] && ts[i + 1].low === 'to' && ts[i + 2] && (isVerb(ts[i + 2].low, idx) || verbBase(ts[i + 2].low, idx))) {
      add('error', 'grammar', `情态动词后不用 to：${t.raw} to ${ts[i + 2].raw}`, `情态动词 ${t.raw} 后面直接接动词原形 ${ts[i + 2].raw}，不要加 to。`, 12);
    }
  });
  // 15p. 更多常见搭配错误
  if (/\b(open|opens|opened|opening|close|closes|closed|closing)\s+the\s+(light|lights|tv|computer|radio|fan)\b/i.test(s)) {
    add('warn', 'wording', '开/关电器用 turn on / turn off', '开关灯、电视等要用 turn on / turn off，不用 open / close。', 10);
  }
  if (/\b(learn|learns|learned|learnt|learning)\s+knowledge\b/i.test(s)) {
    add('warn', 'wording', '“learn knowledge” 是中式表达', '英语里不说 learn knowledge，可以说 gain / acquire knowledge，或直接用 learn a lot。', 10);
  }
  if (/\b(look|looks|looking|looked)\s+forward\s+to\s+(see|meet|hear|get|go|visit|go|receive|watch|play)\b/i.test(s)) {
    // 已由 15m 处理，这里不重复
  }
  if (/\bby\s+(a|an|the|my|his|her|our|their)\s+(bike|bus|car|train|plane|subway|taxi|ship|boat)\b/i.test(s)) {
    add('warn', 'wording', 'by + 交通工具不加冠词', '表示乘坐交通工具用 by bike / by bus / by car，中间不加 a/an/the。', 8);
  }
  if (/\bso\s+(a|an)\s+[a-z]+/i.test(s)) {
    add('error', 'grammar', `so + a/an 应为 such ${/\bso\s+a\b/i.test(s) ? 'a' : 'an'}`, '“如此……的……”用 such a/an + 形容词 + 名词，或 so + 形容词 + a/an + 名词；不能说 so a/an ...。', 12);
  }
  if (/\bas\s+(taller|shorter|longer|bigger|smaller|happier|older|younger|faster|slower|higher|lower|stronger|weaker|easier|harder|earlier|later|cheaper|richer|poorer|cleaner|safer|quieter|louder|brighter|darker|warmer|cooler|hotter|colder|nicer|prettier|heavier|lighter|thinner|thicker|wider|narrower|deeper|closer)\s+as\b/i.test(s)) {
    add('warn', 'grammar', 'as...as 中间用原级', 'as ... as 表示“和……一样”，中间用形容词/副词原级，不用比较级：as fast as。', 10);
  }
  if (/\b(said|says|say)\s+(me|you|him|her|us|them)\b/i.test(s)) {
    add('warn', 'wording', 'say 后面接人要用 say to sb', 'say 不能直接接人：要说 say to me / say to him，或改用 tell me / tell him。', 10);
  }
  if (/\b(marry|marries|married|marrying)\s+with\b/i.test(s)) {
    add('warn', 'wording', 'marry 后面不加 with', '“和某人结婚”是 marry sb 或 get married to sb，不用 marry with。', 10);
  }
  if (/\b(wait|waits|waited|waiting)\s+(me|you|him|her|us|them)\b/i.test(s)) {
    add('warn', 'wording', 'wait 后面要加 for', '“等某人”是 wait for me / wait for him，wait 后不能直接接人。', 10);
  }
  ts.forEach((t, i) => {
    if (!['like', 'likes', 'liked', 'love', 'loves', 'loved', 'hate', 'hates', 'hated', 'enjoy', 'enjoys', 'enjoyed'].includes(t.low)) return;
    const next = ts[i + 1];
    if (!next) return;
    if (BE_VERBS.has(next.low) || MODALS.has(next.low) || isNoun(next.low, idx)) return;
    const vb = verbBase(next.low, idx);
    if (isVerb(next.low, idx) && !/(ing|ed)$/.test(next.low) && (vb === next.low || !vb)) {
      add('warn', 'grammar', `${t.raw} 后面接 doing / to do：${next.raw}`, `like / love / hate / enjoy 后面接动词要用 doing 或 to do（enjoy 只用 doing）：${t.raw} ${ingOf(next.low)}。`, 10);
    }
  });
  ts.forEach((t, i) => {
    if (!CONFUSE_ADJ[t.low]) return;
    const next = ts[i + 1];
    if (next && ['in', 'with', 'at', 'about'].includes(next.low)) {
      add('warn', 'wording', `${t.raw} / ${CONFUSE_ADJ[t.low]} 用法混淆`, `表示“人感到……”用 -ed 形式 ${CONFUSE_ADJ[t.low]}：be ${CONFUSE_ADJ[t.low]} ${next.raw} ...；${t.raw} 通常形容事物。`, 10);
    }
  });
  if (/\b(it's)\s+(color|colour|name|size|shape|price|style|meaning|value|owner|leg|tail|eye|ear|mouth|hand|head|body|fur|hair|cover|capital|population|weather)\b/i.test(s)) {
    add('error', 'grammar', "Its 少了撇号：应为 Its（它的）", "It's = It is（它是）；表示“它的”要用 Its，不加撇号。", 12);
  }
  if (/\btoo\s+[a-z]+\s+to\s+(goes|does|has|is|was|went|did|had|saw|ate|took)\b/i.test(s)) {
    add('error', 'grammar', 'too...to 后面接动词原形', 'too + 形容词 + to + 动词原形：too young to go to school。', 12);
  }
  // 过去时 + and + 原形（时态不一致）
  ts.forEach((t, i) => {
    if (t.low !== 'and') return;
    const next = ts[i + 1];
    if (!next) return;
    let prevPastTok = null;
    for (let j = i - 1; j >= Math.max(0, i - 3); j--) {
      const w = ts[j].low;
      if (COMMON_ADVERBS.has(w)) continue;
      const isPastWord = (/ed$/.test(w) && w.length > 3 && !COMMON_ADJS.has(w)) || (!!IRREGULAR_VERBS[w] && IRREGULAR_VERBS[w] !== w);
      if (isPastWord) { prevPastTok = ts[j]; break; }
    }
    if (!prevPastTok) return;
    if (isVerb(next.low, idx) && !/(ed|s|ing)$/.test(next.low) && verbBase(next.low, idx) === next.low && !BE_VERBS.has(next.low) && !MODALS.has(next.low)) {
      add('warn', 'grammar', `时态不一致：${prevPastTok.raw} ... and ${next.raw}`, `and 前后时态要一致：前面是过去时 ${prevPastTok.raw}，后面用 ${pastOf(next.low)}。`, 10);
    }
  });
  // 15q. want/need/hope/plan/decide + 动词原形（缺 to）
  ts.forEach((t, i) => {
    if (!['want', 'wants', 'wanted', 'need', 'needs', 'needed', 'hope', 'hopes', 'hoped', 'plan', 'plans', 'planned', 'decide', 'decides', 'decided', 'agree', 'agrees', 'agreed'].includes(t.low)) return;
    const next = ts[i + 1];
    if (!next) return;
    if (isVerb(next.low, idx) && !/(s|ed|ing)$/.test(next.low) && verbBase(next.low, idx) === next.low && !BE_VERBS.has(next.low) && !MODALS.has(next.low) && !isNoun(next.low, idx)) {
      add('error', 'grammar', `${t.raw} 后面要加 to：${t.raw} ${next.raw}`, `「${t.raw}」后面接动词要用 to + 动词原形：${t.raw} to ${next.low}。`, 12);
    }
  });

  // 15s. 反意疑问句：前肯后否、前否后肯
  const tagM = /,\s*(is|are|was|were|do|does|did|can|could|will|would|should|have|has)\s+(it|he|she|they|you|we)\s*\?$/i.exec(s);
  if (tagM) {
    const before = s.slice(0, tagM.index);
    const neg = /\b(not|never|no)\b|n't\b/i.test(before);
    if (!neg) {
      const verb = tagM[1].toLowerCase();
      const negMap = { is: "isn't", are: "aren't", was: "wasn't", were: "weren't", do: "don't", does: "doesn't", did: "didn't", can: "can't", could: "couldn't", will: "won't", would: "wouldn't", should: "shouldn't", have: "haven't", has: "hasn't" };
      add('warn', 'grammar', `反意疑问句：${tagM[0]}`, `前面是肯定句，反意疑问部分要用否定形式 ${negMap[verb]} ${tagM[2]}?；前面有 not/never/no 时才用肯定形式。`, 10);
    }
  }
  // 15t. see/hear/watch + sb + do（不加 to）
  if (/\b(see|sees|saw|seen|hear|hears|heard|watch|watches|watched)\s+(me|you|him|her|us|them|[a-z]+)\s+to\s+([a-z]+)\b/i.test(s)) {
    const mm = s.match(/\b(see|sees|saw|seen|hear|hears|heard|watch|watches|watched)\s+(me|you|him|her|us|them|[a-z]+)\s+to\s+([a-z]+)\b/i);
    add('warn', 'grammar', `感官动词后不加 to：${mm[0]}`, `see / hear / watch sb do sth 表示看到/听到某人做过某事，动词前不加 to；改 ${mm[1]} ${mm[2]} ${mm[3]}。`, 10);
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
  const SAME_FORM_ADVERBS = new Set(['hard', 'fast', 'late', 'early', 'high', 'low', 'well', 'much', 'more', 'most', 'better', 'best']);
  ts.forEach((t, i) => {
    const next = ts[i + 1];
    if (!next) return;
    if (SAME_FORM_ADVERBS.has(next.low)) return;
    if (!isAdjective(next.low, idx)) return;
    if (LINK_VERBS.has(t.low) || LINK_VERBS.has(verbBase(t.low, idx) || '')) return;
    if (ts[i + 2] && (isNoun(ts[i + 2].low, idx) || UNCOUNTABLE.has(ts[i + 2].low))) return; // 形容词修饰后面的名词
    const prev = ts[i - 1];
    const prevLow = prev ? prev.low : '';
    const isFin = isFiniteVerb(t.low, idx, prevLow);
    if (!isFin) return;
    add('error', 'grammar', `动词 ${t.raw} 后面不能直接跟形容词 ${next.raw}`, `「${next.raw}」是形容词，不能直接跟在动词 ${t.raw} 后面；需要加 be 动词，或把形容词改成副词。`, 12);
  });

  // 16e. 连续堆多个名词（中间没有介词/连词/动词）
  // 规则：连续 3 个以上“名词候选”，且其中至少 2 个是确认名词；中间夹一个拼错的词（如 pople）也算
  const stackInfo = t => {
    if (isNounLike(t.low, idx)) return { ok: true, confident: true };
    const low = t.low;
    if (!low || low.length < 2) return { ok: false };
    if (PRONOUNS.has(low) || DETS.has(low) || PREPOSITIONS.has(low) || MODALS.has(low) || BE_VERBS.has(low) ||
        COMMON_ADVERBS.has(low) || SUBORDINATORS.has(low) || INTERJECTIONS.has(low) || COMMON_ADJS.has(low) ||
        LINK_VERBS.has(low) || /ly$/.test(low) || /'/.test(low) || CONTRACTION_VERBS.test(low)) return { ok: false };
    if (isVerb(low, idx) || verbBase(low, idx) || isAdjective(low, idx)) return { ok: false };
    if (idx.get(low)) return { ok: false }; // 词典里查得到但不是名词，说明不是拼错的名词
    return { ok: true, confident: false };
  };
  let runStart = -1, runConfident = 0;
  const flushRun = end => {
    if (runStart >= 0 && end - runStart >= 3 && runConfident >= 2) {
      const words = ts.slice(runStart, end).map(x => x.raw).join(' ');
      add('warn', 'structure', `连续名词堆叠：${words}`, `几个名词直接堆在一起，缺少介词、连词或动词把它们连起来。`, 12);
    }
    runStart = -1;
    runConfident = 0;
  };
  ts.forEach((t, i) => {
    const info = stackInfo(t);
    if (info.ok) {
      if (runStart < 0) { runStart = i; runConfident = 0; }
      if (info.confident) runConfident += 1;
    } else {
      flushRun(i);
    }
  });
  flushRun(ts.length);

  // 16f. 一个分句里出现多个谓语动词（缺连词 / to）
  const finite = [];
  ts.forEach((t, i) => {
    const prev = ts[i - 1];
    if (isNoun(t.low, idx) && /s$/.test(t.low) && isPluralNoun(t.low, idx) && !['is', 'has', 'does'].includes(t.low)) return;
    const f = isFiniteVerb(t.low, idx, prev ? prev.low : '');
    if (f) finite.push({ i, t, f });
  });
  for (let k = 1; k < finite.length; k++) {
    const a = finite[k - 1], b = finite[k];
    if (b.i === a.i) continue;
    // 中间有连词 / 从属连词 / 主语代词（宾语从句）/ 标点，视为合法
    let hasLink = /[.!?;:,]/.test(s.slice(a.t.index + a.t.raw.length, b.t.index));
    for (let j = a.i + 1; j < b.i; j++) {
      const low = ts[j].low;
      if (SUBORDINATORS.has(low) || ['i', 'you', 'he', 'she', 'it', 'we', 'they'].includes(low)) { hasLink = true; break; }
      const gap = s.slice(ts[j - 1].index + ts[j - 1].raw.length, ts[j].index);
      if (/[.!?;:,]/.test(gap)) { hasLink = true; break; }
    }
    if (hasLink) continue;
    if (CAUSATIVE.has(a.f) || CAUSATIVE.has(verbBase(a.f, idx) || '')) continue;
    // "is know" 这类 be+动词原形已由规则 9 处理，不重复报
    if (['is', 'am', 'are', 'was', 'were'].includes(a.f) && b.i === a.i + 1) continue;
    add('error', 'grammar', `一个分句里出现多个谓语动词：${a.t.raw} / ${b.t.raw}`, `「${a.t.raw}」和「${b.t.raw}」都是谓语动词，中间缺少连词（and / but）或 to 等连接，不能直接连在一起。`, 18);
    break;
  }

  // 17. 缺少谓语动词
  const hasPredicate = tokens.some(t => BE_VERBS.has(t) || MODALS.has(t) || isVerbForm(t, idx) || /ed$/.test(t) || /ing$/.test(t) || CONTRACTION_VERBS.test(t));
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
        if (MODALS.has(pl) || BE_VERBS.has(pl) || PREPOSITIONS.has(pl) || CAUSATIVE.has(pl) || /n't$/.test(pl)) continue;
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
  // 使役动词后主格 → 宾格
  t = t.replace(/\b(let|make|have|help)\s+(I|he|she|we|they)\b/gi, (m, v, pr) => `${v} ${SUBJECT_TO_OBJECT[pr.toLowerCase()]}`);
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
  // 主谓一致：只有句首/分句开头的 I 才用 am，避免把 "My friend and I are" 改坏
  t = t.replace(/(^|[.!?]\s+)I\s+(is|are)\b/g, (m, pre) => `${pre}I am`);
  t = t.replace(/\b([A-Za-z]+\s+and\s+I)\s+(am|is)\b/g, '$1 are');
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
  // 主谓一致：复数主语 + is/was/am（动名词主语如 Reading books is 不动）
  t = t.replace(/\b([A-Za-z]+)(\s+)(is|was|am)\b/gi, (m, subj, sp, be, offset, str) => {
    const sl = subj.toLowerCase();
    const before = str.slice(Math.max(0, offset - 40), offset);
    if (/[A-Za-z]+ing\s+$/i.test(before)) return m;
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
  // There is/are 与后面名词一致（some/any 不直接当成复数）
  t = t.replace(/\bthere\s+(is|are|was|were)\s+(many|two|three|four|five|six|seven|eight|nine|ten|several|few)\b/gi, (m, be, q) => `there ${/was|were/i.test(be) ? 'were' : 'are'} ${q}`);
  t = t.replace(/\bthere\s+(is|are|was|were)\s+(some|any)\s+([A-Za-z]+)\b/gi, (m, be, q, noun) => {
    const nl = noun.toLowerCase();
    const past = /was|were/i.test(be);
    if (isPluralNoun(nl, idx) || IRREGULAR_PLURAL_SINGULAR[nl]) return `there ${past ? 'were' : 'are'} ${q} ${noun}`;
    if ((isNoun(nl, idx) || UNCOUNTABLE.has(nl)) && !isPluralNoun(nl, idx)) return `there ${past ? 'was' : 'is'} ${q} ${noun}`;
    return m;
  });
  t = t.replace(/\bthere\s+(is|are|was|were)\s+(a lot of|lots of)\s+([A-Za-z]+)\b/gi, (m, be, q, noun) => {
    const nl = noun.toLowerCase();
    const past = /was|were/i.test(be);
    if (isPluralNoun(nl, idx) || IRREGULAR_PLURAL_SINGULAR[nl]) return `there ${past ? 'were' : 'are'} ${q} ${noun}`;
    if (UNCOUNTABLE.has(nl) || (isNoun(nl, idx) && !isPluralNoun(nl, idx))) return `there ${past ? 'was' : 'is'} ${q} ${noun}`;
    return m;
  });
  t = t.replace(/\bthere\s+(is|are|was|were)\s+([A-Za-z]+)\b/gi, (m, be, noun) => {
    const nl = noun.toLowerCase();
    const past = /was|were/i.test(be);
    if (isPluralNoun(nl, idx) || IRREGULAR_PLURAL_SINGULAR[nl]) return `there ${past ? 'were' : 'are'} ${noun}`;
    if (isNoun(nl, idx) && !UNCOUNTABLE.has(nl) && !isPluralNoun(nl, idx)) return `there ${past ? 'was' : 'is'} ${noun}`;
    return m;
  });
  // 人称代词 + very + 形容词：补 be 动词
  // 去掉 be + very like/love 里多余的 be
  t = t.replace(/\b(am|is|are|was|were)\s+very\s+(like|likes|love|loves)\b/gi, '$2');
  t = t.replace(/\b(he|she|it|i|we|they|you)\s+very\b(?!\s+(?:much|well|like|likes|love|loves)\b)/gi, (m, p) => {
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
  // want/need/hope/plan/decide + 动词原形 → + to
  t = t.replace(/\b(want|wants|wanted|need|needs|needed|hope|hopes|hoped|plan|plans|planned|decide|decides|decided|agree|agrees|agreed)\s+([a-z]+)\b/gi, (m, v, next) => {
    const nl = next.toLowerCase();
    if (BE_VERBS.has(nl) || MODALS.has(nl) || /(s|ed|ing)$/.test(nl) || isNoun(nl, idx)) return m;
    if (isVerb(nl, idx) && verbBase(nl, idx) === nl) return `${v} to ${next}`;
    return m;
  });
  // be + cry/smile 等 → 进行时
  t = t.replace(/\b(is|are|am|was|were)\s+(cry|smile|laugh|lie|die|tie|hurry|worry)\b/gi, (m, be, v) => `${be} ${ingOf(v.toLowerCase())}`);
  // 介词 + 动词原形 → -ing
  t = t.replace(/\b(in|on|at|of|for|about|without|after|before|by|from|with)\s+([a-z]+)\b/gi, (m, prep, v) => {
    const lv = v.toLowerCase();
    if (/ing$/.test(lv) || BE_VERBS.has(lv) || MODALS.has(lv)) return m;
    if (!isVerb(lv, idx) || isNoun(lv, idx) || UNCOUNTABLE.has(lv) || verbBase(lv, idx) !== lv) return m;
    return `${prep} ${ingOf(lv)}`;
  });
  // more/most + 已比较级/短形容词原级
  t = t.replace(/\bmore\s+([A-Za-z]+)\b/gi, (m, a) => {
    const al = a.toLowerCase();
    if (COMPARATIVE_WORDS.has(al)) return a;
    if (SHORT_ADJ_BASES.has(al)) return comparativeOf(al);
    return m;
  });
  t = t.replace(/\bmost\s+([A-Za-z]+)\b/gi, (m, a) => {
    const al = a.toLowerCase();
    if (COMPARATIVE_WORDS.has(al)) return a;
    if (/est$/.test(al) && al.length > 4) return a;
    return m;
  });
  // 双重否定：don't/doesn't/didn't ... no → any
  t = t.replace(/\b(don't|doesn't|didn't)\s+([a-z]+)\s+no\b/gi, '$1 $2 any');
  // too...to + 三单/过去式 → 原形
  t = t.replace(/\b(too\s+[a-z]+\s+to\s+)([A-Za-z]+)\b/gi, (m, pre, v) => {
    const lv = v.toLowerCase(), base = verbBase(lv, idx);
    return base && base !== lv ? `${pre}${base}` : m;
  });
  // and 前后时态一致（前面过去式，后面原形）
  t = t.replace(/\b([A-Za-z]+(?:\s+[a-z]+){0,2})\s+and\s+([a-z]+)\b/g, (m, a, b) => {
    const words = a.split(/\s+/), bl = b.toLowerCase();
    const hasPast = words.some(w => {
      const lw = w.toLowerCase();
      return (/ed$/.test(lw) && lw.length > 3 && !COMMON_ADJS.has(lw)) || (!!IRREGULAR_VERBS[lw] && IRREGULAR_VERBS[lw] !== lw);
    });
    if (!hasPast) return m;
    if (isVerb(bl, idx) && !/(ed|s|ing)$/.test(bl) && verbBase(bl, idx) === bl && !BE_VERBS.has(bl) && !MODALS.has(bl)) return `${a} and ${pastOf(bl)}`;
    return m;
  });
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
  t = t.replace(/\ba\s+([aeiou][a-z]*)\b/gi, (m, n) => (hv.test(n) || uc.test(n) ? m : `an ${n}`));
  t = t.replace(/\ba\s+(honest|hour|honor|honour|heir)\b/gi, 'an $1');
  t = t.replace(/\ban\s+([b-df-hj-np-tv-z][a-z]*)\b/gi, (m, n) => (uc.test(n) || hv.test(n) ? m : `a ${n}`));
  t = t.replace(/\ban\s+(university|useful|united|european|one|once|uniform)\b/gi, 'a $1');
  // 不可数名词前去掉 a/an
  t = t.replace(/\b(a|an)\s+([A-Za-z]+)\b/gi, (m, art, n) => (UNCOUNTABLE.has(n.toLowerCase()) ? n : m));
  // want/plan/decide 等 + to + doing → to + 原形
  t = t.replace(/\b(want|wants|wanted|need|needs|needed|hope|hopes|hoped|plan|plans|planned|decide|decides|decided|try|tries|tried|learn|learns|learned|agree|agrees|agreed)\s+to\s+([a-z]+ing)\b/gi, (m, v, ing) => {
    const base = verbBase(ing, idx);
    return `${v} to ${base && base !== ing ? base : ing}`;
  });
  // look forward to + 原形 → doing
  t = t.replace(/\b(look|looks|looking|looked)\s+forward\s+to\s+([a-z]+)\b/gi, (m, lk, v) => {
    const lv = v.toLowerCase();
    if (/ing$/.test(lv) || !(isVerb(lv, idx) || verbBase(lv, idx)) || isNoun(lv, idx)) return m;
    return `${lk} forward to ${ingOf(verbBase(lv, idx) || lv)}`;
  });
  // have/has/had + 过去式 → 过去分词
  t = t.replace(/\b(have|has|had)\s+([a-z]+)\b/gi, (m, aux, v) => {
    const pp = WRONG_PP_MAP[v.toLowerCase()];
    return pp ? `${aux} ${pp}` : m;
  });
  // open/close/learn 变形
  t = t.replace(/\b(open|opens|opened|opening)\s+the\s+(light|lights|tv|computer|radio|fan)\b/gi, (m, v, o) => `turn on the ${o}`);
  t = t.replace(/\b(close|closes|closed|closing)\s+the\s+(light|lights|tv|computer|radio|fan)\b/gi, (m, v, o) => `turn off the ${o}`);
  t = t.replace(/\b(learn|learns|learned|learnt|learning)\s+knowledge\b/gi, 'gain knowledge');
  // by a bike → by bike
  t = t.replace(/\bby\s+(a|an|the|my|his|her|our|their)\s+(bike|bus|car|train|plane|subway|taxi|ship|boat)\b/gi, 'by $2');
  // so a/an → such a/an
  t = t.replace(/\bso\s+(a|an)\b/gi, 'such $1');
  // It's color → Its color；Its a → It's a
  t = t.replace(/\b(it's)\s+(color|colour|name|size|shape|price|style|meaning|value|owner|leg|tail|eye|ear|mouth|hand|head|body|fur|hair|cover|capital|population|weather)\b/gi, 'its $2');
  t = t.replace(/\bits\s+(a|an|the|very|so|too|not|going|time)\b/gi, "it's $1");
  // say me → say to me
  t = t.replace(/\b(said|says|say)\s+(me|you|him|her|us|them)\b/gi, '$1 to $2');
  // marry with → marry
  t = t.replace(/\b(marry|marries|married|marrying)\s+with\b/gi, '$1');
  // wait me → wait for me
  t = t.replace(/\b(wait|waits|waited|waiting)\s+(me|you|him|her|us|them)\b/gi, '$1 for $2');
  // like/love/hate/enjoy + 动词原形 → doing
  t = t.replace(/\b(like|likes|liked|love|loves|loved|hate|hates|hated|enjoy|enjoys|enjoyed)\s+([a-z]+)\b/gi, (m, v, next) => {
    const nl = next.toLowerCase();
    if (BE_VERBS.has(nl) || MODALS.has(nl) || /ing$/.test(nl) || isNoun(nl, idx)) return m;
    if (isVerb(nl, idx) && verbBase(nl, idx) === nl) return `${v} ${ingOf(nl)}`;
    return m;
  });
  // 不可数错误复数 & 不可数前 a/an
  t = t.replace(/\b([A-Za-z]+)\b/g, w => UNCOUNTABLE_PLURAL_WRONG[w.toLowerCase()] || w);
  t = t.replace(/\b(a|an)\s+([A-Za-z]+)\b/gi, (m, art, noun) => {
    const nl = noun.toLowerCase();
    if (UNCOUNTABLE.has(nl) && !['fruit','chicken','fish','food','tea','coffee','paper','time','work','juice','meat'].includes(nl)) return noun;
    return m;
  });
  // 反意疑问句：前肯后否
  t = t.replace(/,\s*(is|are|was|were|do|does|did|can|could|will|would|should|have|has)\s+(it|he|she|they|you|we)\s*\?$/i, (m, verb, pron, offset, str) => {
    const before = str.slice(0, offset);
    if (/\b(not|never|no)\b|n't\b/i.test(before)) return m;
    const v = verb.toLowerCase();
    const negMap = { is: "isn't", are: "aren't", was: "wasn't", were: "weren't", do: "don't", does: "doesn't", did: "didn't", can: "can't", could: "couldn't", will: "won't", would: "wouldn't", should: "shouldn't", have: "haven't", has: "hasn't" };
    return `, ${negMap[v]} ${pron}?`;
  });
  // 感官动词去掉 to
  t = t.replace(/\b(see|sees|saw|seen|hear|hears|heard|watch|watches|watched)(\s+(?:me|you|him|her|us|them|[a-z]+))\s+to\s+([a-z]+)\b/gi, '$1$2 $3');
  // 情态动词后去掉 to
  t = t.replace(/\b(can|could|will|would|shall|should|may|might|must)\s+to\s+([a-z]+)\b/gi, '$1 $2');
  // 混淆形容词
  t = t.replace(/\b(interesting|boring|exciting|surprising|relaxing|tiring|amazing|embarrassing)\s+(in|with|at|about)\b/gi, (m, a, p) => `${CONFUSE_ADJ[a.toLowerCase()]} ${p}`);
  // as + 比较级 + as → 原级
  t = t.replace(/\bas\s+([A-Za-z]+)\s+as\b/gi, (m, a) => {
    const al = a.toLowerCase();
    if (!COMPARATIVE_WORDS.has(al)) return m;
    for (const base of COMMON_ADJS) if (comparativeOf(base) === al) return `as ${base} as`;
    if (/ier$/.test(al)) return `as ${al.slice(0, -3) + 'y'} as`;
    if (/er$/.test(al)) return `as ${al.slice(0, -2)} as`;
    return m;
  });
  // 比较级 then → than
  t = t.replace(/\b(taller|shorter|longer|bigger|smaller|happier|older|younger|faster|slower|higher|lower|stronger|weaker|easier|harder|earlier|later|cheaper|richer|poorer|cleaner|safer|quieter|louder|brighter|darker|warmer|cooler|hotter|colder|nicer|prettier|heavier|lighter|thinner|thicker|wider|narrower|deeper|closer|better|worse|more|less)\s+then\b/gi, '$1 than');
  // 双重否定 nothing/nobody → anything/anybody
  t = t.replace(/\b(don't|doesn't|didn't)\s+([a-z]+)\s+nothing\b/gi, '$1 $2 anything');
  t = t.replace(/\b(don't|doesn't|didn't)\s+([a-z]+)\s+nobody\b/gi, '$1 $2 anybody');
  // a/an + 形容词 + 不可数名词 → 去掉 a/an
  t = t.replace(/\b(a|an)\s+([A-Za-z]+)\s+(news|advice|information|homework|furniture|equipment|knowledge|music|weather|bread|milk)\b/gi, '$2 $3');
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
