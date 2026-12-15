// 英语造句本地分析引擎：按规则优先级输出问题（语义/语法优先，格式其次），并提供可确定的自动修改。
const BE_VERBS = new Set(['am', 'is', 'are', 'was', 'were', 'be', 'been', 'being']);
const MODALS = new Set(['can', 'could', 'will', 'would', 'shall', 'should', 'may', 'might', 'must', 'do', 'does', 'did', 'have', 'has', 'had']);
const COMMON_VERBS = new Set(('study go come like want need play watch work live speak read write eat drink get make take see look listen help learn teach know think say tell ask answer run walk swim sing dance buy sell give put find keep begin start stop finish use try call feel become leave bring wear drive ride fly jump sit stand sleep wake wash clean cook open close wait meet join visit travel enjoy love hate hope wish remember forget understand change turn move show share protect improve develop grow happen arrive return reach pass fail win lose choose decide plan prepare spend save waste pollute recycle reduce reuse produce provide offer allow suggest advise invite encourage support praise blame thank apologize agree discuss prefer practice repeat copy bring build carry climb count cover cross describe draw drop fall fill follow grow hear hold hope hurry introduce invite jump keep knock laugh learn lend let lie lift listen look lose make manage marry mean meet mend mind miss move need notice offer open order own pass pay pick plan point practice prefer prepare promise pull push put raise reach realize receive recognize refuse relax remember remind repair repeat reply report rest return ride ring rise roll save say see seem sell send serve set shake share shine shoot shout show shut sing sink sit sleep slide smell smile speak spell spend stand start stay steal stick stop study succeed suggest swim take talk taste teach tear tell thank think throw touch travel treat try turn understand use visit wait wake walk want warn wash waste watch wear win wipe wish wonder work worry write').split(/\s+/));
const COMMON_NOUNS = new Set('hand finger book apple pen desk chair teacher student school bag cat dog car bus bike boy girl man woman child children person people friend family brother sister mother father parent head eye ear nose mouth arm leg foot heart room door table window computer phone class classroom lesson homework bed kitchen garden city town village country world place home house street road park shop store restaurant hospital bank station airport water milk bread rice egg meat fish chicken fruit vegetable potato tomato breakfast lunch dinner cake time day week month year morning afternoon evening night weather rain snow wind sun moon sky tree flower grass river lake sea mountain animal panda tiger lion elephant tiger bird horse music movie film game sport sports football basketball photo picture story song question answer problem idea plan way reason example number name age birthday holiday festival gift letter message email news paper card map key clock watch box bottle cup glass plate knife fork spoon bowl toy doll ball kite bicycle train plane ship boat ticket money price shop market'.split(/\s+/));
const UNCOUNTABLE = new Set('water milk bread rice time music homework information news weather work money advice furniture air food tea coffee juice meat chicken fish fruit sugar salt paper'.split(/\s+/));
const DETS = new Set(['a', 'an', 'the', 'my', 'your', 'his', 'her', 'its', 'our', 'their', 'this', 'that', 'these', 'those', 'some', 'any', 'no']);
const PREPOSITIONS = new Set(['with', 'to', 'for', 'from', 'of', 'by', 'about', 'at', 'in', 'on', 'without', 'after', 'before', 'between', 'among', 'near', 'around', 'behind', 'under', 'over', 'into', 'onto', 'through', 'during', 'against']);
const REFLEXIVE = { myself: 'I', yourself: 'you', himself: 'he', herself: 'she', itself: 'it', ourselves: 'we', yourselves: 'you', themselves: 'they' };
const OBJECT_TO_SUBJECT = { me: 'I', him: 'he', her: 'she', us: 'we', them: 'they' };
const SUBJECT_TO_OBJECT = { i: 'me', he: 'him', she: 'her', we: 'us', they: 'them' };
const IRREGULAR_PLURAL = { child: 'children', man: 'men', woman: 'women', person: 'people', foot: 'feet', tooth: 'teeth', mouse: 'mice', goose: 'geese', sheep: 'sheep', fish: 'fish' };
const IRREGULAR_PLURAL_SINGULAR = { people: 'a person', children: 'a child', men: 'a man', women: 'a woman', feet: 'a foot', teeth: 'a tooth', mice: 'a mouse', geese: 'a goose' };
const SINGULAR_S_WORDS = new Set(['news', 'maths', 'physics', 'politics', 'ethics', 'means', 'series', 'species', 'class', 'glass', 'dress', 'bus', 'yes', 'this', 'that', 'is', 'was', 'has', 'does', 'us', 'his', 'its', 'ours', 'theirs', 'yours']);
const CAT_LABEL = { grammar: '语法', semantic: '语义', structure: '结构', wording: '搭配', mechanics: '格式' };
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
  const add = (level, category, title, detail, weight) => {
    if (issues.some(x => x.title === title && x.detail === detail)) return;
    issues.push({ level, category, categoryLabel: CAT_LABEL[category] || '', title, detail, weight: weight || (level === 'error' ? 18 : 6) });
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

  // 4. 主谓一致
  ts.forEach((t, i) => {
    const next = ts[i + 1];
    if (!next) return;
    const be = next.low;
    if (['is', 'was', 'am'].includes(be)) {
      if (t.low === 'i') {
        if (be === 'is' || be === 'are') add('error', 'grammar', `主谓一致：I ${next.raw}`, `主语 I 后面的 be 动词用 am（过去式用 was），不用 ${next.raw}。`, 20);
      } else if (isPluralSubject(t.low, idx)) {
        const right = be === 'was' ? 'were' : 'are';
        add('error', 'grammar', `主谓一致：${t.raw} ${next.raw}`, `主语 ${t.raw} 是复数，be 动词要用 ${right}，不用 ${next.raw}。`, 22);
      }
    }
    if (['he', 'she', 'it'].includes(t.low)) {
      if (['are', 'were', 'am'].includes(be)) {
        const right = be === 'were' ? 'was' : 'is';
        add('error', 'grammar', `主谓一致：${t.raw} ${next.raw}`, `第三人称单数 ${t.raw} 后面的 be 动词要用 ${right}，不用 ${next.raw}。`, 20);
      } else if (!BE_VERBS.has(be) && !MODALS.has(be) && isVerb(be, idx) && !/(s|ed|ing)$/.test(be)) {
        add('error', 'grammar', `主谓一致：${t.raw} ${next.raw}`, `主语是第三人称单数 ${t.raw}，动词要用三单形式 ${thirdPerson(be)}。`, 20);
      }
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
      add('error', 'grammar', `be 动词多余：${t.raw} ${next.raw}`, `「${next.raw}」本身是实义动词，前面不需要 be 动词，直接用 ${next.raw}（主语是第三人称单数时用三单形式）。`, 16);
      return;
    }
    if (isVerb(v, idx) && !/(ing|ed)$/.test(v)) {
      add('error', 'grammar', `be 动词用法：${t.raw} ${next.raw}`, `be 动词后不能直接接动词原形 ${next.raw}，应用进行时（${ingOf(v)}）或被动语态（过去分词）。`, 16);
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
    if (plural || art || UNCOUNTABLE.has(v)) return;
    // A is B 语义检查（带冠词/限定词的合理表达不误判）
    let si = i - 1;
    if (si < 0) return;
    let subj = ts[si];
    if (DETS.has(subj.low) || subj.low === 'i') { si--; if (si < 0) return; subj = ts[si]; }
    if (!subj || subj.low === v || !isNoun(subj.low, idx)) return;
    const det = si > 0 && DETS.has(ts[si - 1].low) ? ts[si - 1].low : '';
    const sg = singularForm(v);
    const suggest = det === 'my' ? `My ${subj.low} is part of my ${sg}.`
      : det === 'our' ? `Our ${subj.low} is part of our ${sg}.`
      : `A ${subj.low} is part of a ${sg}.`;
    add('error', 'semantic', `语义：${subj.raw} is ${pred.raw} 不成立`, `「${subj.raw}」和「${pred.raw}」不是同一种事物，不能直接说 ${subj.raw} is ${pred.raw}。想表达所属关系可以写：${suggest}`, 18);
  });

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
  if (wordCount < 3) add('error', 'structure', '句子太短', `只有 ${wordCount} 个词，至少写 3 个词，把意思表达完整。`, 8);
  else if (wordCount === 3) add('warn', 'structure', '内容偏短', `只有 3 个词，可以补充时间、地点、原因等信息，让句子更完整。`, 4);
  if (!/^[A-Z"']/.test(s)) add('warn', 'mechanics', '句首没有大写', '英文句子第一个单词的首字母要大写。', 6);
  if (!/[.!?]$/.test(s)) add('warn', 'mechanics', '句末缺少标点', '根据语气在句末加上 .（陈述句）、?（疑问句）或 !（感叹句）。', 6);
  if (/[\u4e00-\u9fa5]/.test(s)) add('warn', 'mechanics', '句子里有中文字符', '英文造句请全部用英文写。', 4);
  if (/[，。；：？！]/.test(s)) add('warn', 'mechanics', '用了中文标点', '英文句子要使用半角标点 , . ; : ? !。', 4);
  if (/\s{2,}/.test(s)) add('warn', 'mechanics', '有多余空格', '单词之间只保留一个空格。', 3);
  if (/\s+[,.;!?]/.test(s)) add('warn', 'mechanics', '标点前有空格', '标点要紧跟在前一个单词后面，不加空格。', 3);
  if (/(^|\s)(\w+)\s+\2(\s|$)/i.test(s)) add('warn', 'mechanics', '有重复的单词', '相邻两个词一样，检查是不是写重了。', 3);

  // 17. 缺少谓语动词
  const hasPredicate = tokens.some(t => BE_VERBS.has(t) || MODALS.has(t) || isVerb(t, idx) || /ed$/.test(t) || /ing$/.test(t));
  if (!hasPredicate) add('error', 'structure', '句子缺少谓语动词', '完整的英语句子需要有谓语动词，如 is / are / like / study 等。', 18);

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
  t = t.charAt(0).toUpperCase() + t.slice(1);
  if (!/[.!?]$/.test(t)) t += '.';
  return t;
}
