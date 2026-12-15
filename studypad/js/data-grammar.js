// 英语语法复习 · 九年级上册（人教版 2024）
// 每个语法点：{ id, title, unit, points: [要点], quiz: [{ stem, options[4], answer, explain }] }
export const grammarTopics = [
  {
    id: 'g1',
    title: '现在完成时',
    unit: 'Unit 1–2',
    points: [
      '构成：have / has + 过去分词（done）。',
      '表示过去发生的动作对现在造成的影响，或从过去持续到现在的动作。',
      '常与 already、yet、ever、never、for + 时间段、since + 时间点 连用。',
      '短暂性动词（come、go、die、buy）不能与 for/since 连用，要改用 be 动词的延续形式。',
    ],
    quiz: [
      { stem: 'I ______ my homework already.', options: ['finish', 'finished', 'have finished', 'am finishing'], answer: 'C', explain: 'already 常与现在完成时连用，主语 I 用 have + 过去分词 finished。' },
      { stem: 'He ______ in this city since 2018.', options: ['lives', 'lived', 'has lived', 'is living'], answer: 'C', explain: 'since 2018 表示从过去持续到现在，用现在完成时 has lived。' },
      { stem: 'She has ______ to Beijing twice.', options: ['been', 'gone', 'go', 'went'], answer: 'A', explain: '表示“去过某地”（人已回来）用 have been to；have gone to 表示“去了某地还没回来”。' },
    ],
  },
  {
    id: 'g2',
    title: '一般过去时与现在完成时',
    unit: 'Unit 3–4',
    points: [
      '一般过去时：表示过去某个时间发生的动作或存在的状态，常与 yesterday、last year、ago、in 2019 连用。',
      '现在完成时：强调对现在的影响或持续到现在，不能与具体的过去时间连用。',
      '判断关键：有明确的过去时间就用一般过去时。',
    ],
    quiz: [
      { stem: 'My father ______ to Shanghai last week.', options: ['goes', 'went', 'has gone', 'has been'], answer: 'B', explain: 'last week 是明确的过去时间，用一般过去时 went。' },
      { stem: '— Where is Tom? — He ______ to the library.', options: ['has been', 'has gone', 'went', 'goes'], answer: 'B', explain: '问 Tom 现在在哪，说明“去了还没回来”，用 has gone to。' },
      { stem: 'We ______ each other for ten years.', options: ['know', 'knew', 'have known', 'are knowing'], answer: 'C', explain: 'for ten years 表示持续到现在，用现在完成时 have known。' },
    ],
  },
  {
    id: 'g3',
    title: '被动语态',
    unit: 'Unit 5',
    points: [
      '构成：be + 过去分词；时态由 be 体现（am/is/are done，was/were done，will be done，have been done）。',
      '动作执行者用 by 引出；不知道或不必说明执行者时省略 by。',
      '情态动词的被动语态：can / must / should + be + 过去分词。',
    ],
    quiz: [
      { stem: 'English ______ in many countries.', options: ['speaks', 'is spoken', 'spoke', 'is speaking'], answer: 'B', explain: 'English 是动作的承受者，用被动语态 is spoken。' },
      { stem: 'The bridge ______ last year.', options: ['built', 'was built', 'is built', 'builds'], answer: 'B', explain: 'last year 是过去时间，且桥是被建造的，用一般过去时的被动 was built。' },
      { stem: 'The homework must ______ on time.', options: ['hand in', 'be handed in', 'hands in', 'be hand in'], answer: 'B', explain: '情态动词 must 后接被动语态 be + 过去分词 handed in。' },
    ],
  },
  {
    id: 'g4',
    title: '宾语从句',
    unit: 'Unit 6',
    points: [
      '三要素：引导词、语序（陈述句语序）、时态呼应。',
      '引导词：that（陈述句）、whether/if（一般疑问句）、what/where/when/who 等（特殊疑问句）。',
      '主句是现在时，从句时态按需要；主句是过去时，从句一般用相应的过去时态。',
      '从句表达客观真理时，时态仍用一般现在时。',
    ],
    quiz: [
      { stem: 'Could you tell me ______?', options: ['where is the station', 'where the station is', 'where was the station', 'the station where is'], answer: 'B', explain: '宾语从句要用陈述句语序：where the station is。' },
      { stem: 'He asked me ______ I had finished the work.', options: ['what', 'if', 'that', 'which'], answer: 'B', explain: '一般疑问句作宾语从句用 if 或 whether 引导，表示“是否”。' },
      { stem: 'The teacher told us that the earth ______ around the sun.', options: ['moved', 'moves', 'had moved', 'is moving'], answer: 'B', explain: '地球绕太阳转是客观真理，从句仍用一般现在时 moves。' },
    ],
  },
  {
    id: 'g5',
    title: '定语从句',
    unit: 'Unit 7',
    points: [
      '关系代词：who / whom（指人）、which（指物）、that（人/物都可用）、whose（表所属）。',
      '关系代词在从句中作主语时不能省略；作宾语时可省略。',
      '先行词被序数词、最高级或 all、only、very 等修饰时，常用 that。',
    ],
    quiz: [
      { stem: 'The book ______ I bought yesterday is very useful.', options: ['who', 'which', 'where', 'what'], answer: 'B', explain: '先行词是 book（物），关系代词在从句中作 bought 的宾语，用 which/that。' },
      { stem: 'This is the man ______ helped me a lot.', options: ['who', 'which', 'whose', 'where'], answer: 'A', explain: '先行词 man 指人，关系代词在从句中作主语，用 who/that。' },
      { stem: 'I still remember the day ______ we first met.', options: ['which', 'when', 'where', 'that'], answer: 'B', explain: '先行词 the day 指时间，关系词在从句中作时间状语，用 when。' },
    ],
  },
  {
    id: 'g6',
    title: '情态动词',
    unit: 'Unit 7–8',
    points: [
      'can / could 表示能力、许可；may / might 表示许可、推测；must 表示必须、肯定推测。',
      'must 提问的否定回答用 needn\u2019t 或 don\u2019t have to，不用 mustn\u2019t。',
      'should 表示“应该”，用于提建议。',
      'can\u2019t 表示否定推测“不可能”；must 表示肯定推测“一定”。',
    ],
    quiz: [
      { stem: '— Must I finish it today? — No, you ______.', options: ['mustn\u2019t', 'needn\u2019t', 'can\u2019t', 'shouldn\u2019t'], answer: 'B', explain: 'must 提问的否定回答用 needn\u2019t（不必）。' },
      { stem: 'The light is on. He ______ be at home.', options: ['can\u2019t', 'must', 'may not', 'needn\u2019t'], answer: 'B', explain: '灯亮着，表示肯定推测“一定在家”，用 must。' },
      { stem: 'You ______ talk in the library. It\u2019s noisy.', options: ['mustn\u2019t', 'needn\u2019t', 'don\u2019t have to', 'may'], answer: 'A', explain: '在图书馆不能大声说话，表示禁止用 mustn\u2019t。' },
    ],
  },
  {
    id: 'g7',
    title: '条件状语从句',
    unit: 'Unit 8',
    points: [
      '由 if 引导的条件状语从句，表示“如果……就……”。',
      '主将从现：主句用一般将来时，if 从句用一般现在时表示将来。',
      'unless = if not，表示“除非”。',
    ],
    quiz: [
      { stem: 'If it ______ tomorrow, we will stay at home.', options: ['rains', 'will rain', 'rained', 'is raining'], answer: 'A', explain: '条件状语从句主将从现：主句 will stay，if 从句用一般现在时 rains。' },
      { stem: 'You will fail the exam ______ you study hard.', options: ['if', 'unless', 'because', 'so'], answer: 'B', explain: 'unless = if not，意为“除非你努力学习，否则会考试不及格”。' },
      { stem: 'If you ______ hard, you will pass it.', options: ['work', 'will work', 'worked', 'working'], answer: 'A', explain: '主句 will pass 用一般将来时，if 从句用一般现在时 work。' },
    ],
  },
  {
    id: 'g8',
    title: 'used to 与 be used to',
    unit: 'Unit 4',
    points: [
      'used to do sth：过去常常做某事（现在不做了）。',
      'be used to doing sth：习惯于做某事（to 是介词，后接动名词）。',
      'be used to do sth：被用来做某事（被动语态）。',
    ],
    quiz: [
      { stem: 'He ______ get up early, but now he doesn\u2019t.', options: ['used to', 'is used to', 'was used to', 'use to'], answer: 'A', explain: '表示过去常常做（现在不做），用 used to do。' },
      { stem: 'I am used to ______ up early.', options: ['get', 'getting', 'got', 'gets'], answer: 'B', explain: 'be used to doing sth 表示习惯于做某事，to 是介词，后接动名词 getting。' },
      { stem: 'The knife is used to ______ apples.', options: ['cut', 'cutting', 'cuts', 'be cut'], answer: 'A', explain: 'be used to do sth 表示被用来做某事，此处是“刀被用来切苹果”，用 cut。' },
    ],
  },
];
