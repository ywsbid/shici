// 化学非选择题的答案要点（关键词分组 / 方程式 / 数值），供 chem-check.js 自动判断使用。
// id 与 data-chemistry.js 中的 card 题一一对应；改题后同步修改。
export const CHEM_KEYPOINTS = {
  'c1-q5': [
    { text: '俯视读数20mL，实际体积小于20mL', keywords: [['小于']], weight: 1 },
    { text: '液体体积不超过试管容积的1/3', keywords: [['1/3', '三分之一']], weight: 1 },
    { text: '酒精灯外焰温度最高', keywords: [['外焰']], weight: 1 },
  ],
  'c2-q1': [
    { text: '发生装置：固液不加热型 B；收集装置：排水法 E', keywords: [['固液不加热', '固液常温', '不加热'], ['排水法', '排水'], ['B'], ['E']], weight: 1 },
    { text: '过氧化氢分解方程式', equations: [{ forms: [['H2O2', 'H₂O₂', '过氧化氢'], ['H2O', '水'], ['O2', '氧气']] }], weight: 1 },
    { text: '二氧化锰起催化作用', keywords: [['催化', '催化剂']], weight: 1 },
    { text: '铁丝燃烧现象：火星四射、放热、生成黑色固体', keywords: [['火星四射', '剧烈燃烧'], ['黑色固体', '黑色']], weight: 1 },
    { text: '铁丝燃烧方程式 3Fe+2O2→Fe3O4', equations: [{ forms: [['Fe', '铁'], ['O2', '氧气'], ['Fe3O4', '四氧化三铁']] }], weight: 1 },
  ],
  'c2-q2': [
    { text: '白磷燃烧方程式 4P+5O2→2P2O5', equations: [{ forms: [['P', '白磷', '磷'], ['O2', '氧气'], ['P2O5', '五氧化二磷']] }], weight: 1 },
    { text: '燃烧条件：温度达到可燃物着火点', keywords: [['着火点'], ['温度', '达到']], weight: 1 },
    { text: '过氧化氢分解方程式', equations: [{ forms: [['H2O2', 'H₂O₂', '过氧化氢'], ['H2O', '水'], ['O2', '氧气']] }], weight: 1 },
    { text: '通 CO2 灭火原理：隔绝氧气', keywords: [['隔绝氧气', '隔绝空气', '隔绝O2']], weight: 1 },
    { text: '装置不足：未处理有毒白烟 P2O5', keywords: [['白烟', 'P2O5', 'P₂O₅', '五氧化二磷'], ['有毒', '污染', '处理', '不足']], weight: 1 },
  ],
  'c2-q5': [
    { text: '高锰酸钾分解方程式 2KMnO4→K2MnO4+MnO2+O2', equations: [{ forms: [['KMnO4', '高锰酸钾'], ['K2MnO4', '锰酸钾'], ['MnO2', '二氧化锰'], ['O2', '氧气']] }], weight: 1 },
    { text: '试管口塞棉花：防止高锰酸钾粉末进入导管', keywords: [['棉花'], ['粉末', '导管']], weight: 1 },
    { text: '排水法收集完毕先把导管移出水面', keywords: [['导管移出', '移出水面', '撤出导管', '撤出']], weight: 1 },
    { text: '向上排空气法验满：带火星木条放集气瓶口复燃', keywords: [['带火星', '燃着', '复燃'], ['木条'], ['瓶口'], ['复燃', '熄灭']], weight: 1 },
  ],
  'c3-q5': [
    { text: '分子之间有间隔，混合后总体积减小', keywords: [['间隔']], weight: 1 },
    { text: 'CO 与 CO2 化学性质不同是因为分子构成不同', keywords: [['分子构成不同', '分子构成', '构成不同', '分子不同']], weight: 1 },
    { text: 'Fe2O3 中铁元素显 +3 价', keywords: [['+3', '+3价', '正三价', '正3价']], weight: 1 },
  ],
  'c4-q3': [
    { text: '操作顺序：先静置后过滤', keywords: [['静置'], ['过滤']], weight: 1 },
    { text: '过滤用玻璃仪器：漏斗（或玻璃棒）', keywords: [['漏斗', '玻璃棒']], weight: 1 },
    { text: '木炭层作用：吸附色素和异味', keywords: [['吸附'], ['色素', '异味']], weight: 1 },
    { text: '蒸发停止加热：出现较多固体时', keywords: [['较多', '大量', '出现固体'], ['固体'], ['停止加热', '停止']], weight: 1 },
  ],
  'c4-q6': [
    { text: '电解水方程式 2H2O→2H2+O2', equations: [{ forms: [['H2O', '水'], ['H2', '氢气'], ['O2', '氧气']] }], weight: 1 },
    { text: '生成氢气 4g、氧气 32g', numbers: [{ value: 4, tol: 0.01, unit: 'g' }, { value: 32, tol: 0.01, unit: 'g' }], weight: 1 },
  ],
  'c5-q1': [
    { text: '有元素化合价改变（C、H 化合价变化）', keywords: [['化合价'], ['改变', '变化', '变']], weight: 1 },
    { text: '分子总数改变（反应前 2 分子，反应后 4 分子）', keywords: [['分子总数', '分子数', '分子个数'], ['改变', '变化', '变']], weight: 1 },
    { text: '催化剂质量反应前后不变', keywords: [['催化剂'], ['质量'], ['不变']], weight: 1 },
    { text: '催化剂化学性质反应前后不变', keywords: [['催化剂'], ['化学性质'], ['不变']], weight: 1 },
  ],
  'c5-q2': [
    { text: '列比例式 38/8 = x/12t', numbers: [{ value: 38, tol: 0.01 }, { value: 8, tol: 0.01 }, { value: 12, tol: 0.01 }], weight: 1 },
    { text: '解得 x = 57t', numbers: [{ value: 57, tol: 0.01, unit: 't' }], weight: 1 },
    { text: '氢气燃烧产物为水，无污染', keywords: [['水', 'H2O', 'H₂O'], ['无污染', '不污染', '清洁']], weight: 1 },
  ],
  'c5-q3': [
    { text: 'Na2CO3 中 C:O 质量比 = 1:4', keywords: [['1:4', '1：4', '12:48', '12：48']], weight: 1 },
    { text: 'NaOH 溶质质量 4g', numbers: [{ value: 4, tol: 0.01, unit: 'g' }], weight: 1 },
    { text: '生成 Na2CO3 质量 5.3g', numbers: [{ value: 5.3, tol: 0.02, unit: 'g' }], weight: 1 },
    { text: '参加反应 CH4 0.8g、O2 3.2g', numbers: [{ value: 0.8, tol: 0.02, unit: 'g' }, { value: 3.2, tol: 0.05, unit: 'g' }], weight: 1 },
    { text: '反应后溶液质量 104g', numbers: [{ value: 104, tol: 0.1, unit: 'g' }], weight: 1 },
    { text: '溶质质量分数约 5.1%', numbers: [{ value: 5.1, tol: 0.15, unit: '%' }], weight: 1 },
  ],
  'c5-q5': [
    { text: '该物质一定含有 C、H、O 三种元素', keywords: [['三种', '3种', 'cho']], weight: 1 },
    { text: '质量比 C:H:O = 1.2:0.2:1.6 = 6:1:8', keywords: [['6:1:8', '6：1：8', '1.2:0.2:1.6', '12:2:16']], weight: 1 },
    { text: '各元素质量 C 1.2g、H 0.2g、O 1.6g', numbers: [{ value: 1.2, tol: 0.02, unit: 'g' }, { value: 0.2, tol: 0.02, unit: 'g' }, { value: 1.6, tol: 0.05, unit: 'g' }], weight: 1 },
  ],
  'c6-q0': [
    { text: '制取 CO2 方程式 CaCO3+2HCl→CaCl2+H2O+CO2', equations: [{ forms: [['CaCO3', '碳酸钙'], ['HCl', '盐酸'], ['CaCl2', '氯化钙'], ['H2O', '水'], ['CO2', '二氧化碳']] }], weight: 1 },
    { text: '验满：燃着木条放集气瓶口（短导管口）', keywords: [['燃着', '燃烧', '燃'], ['木条'], ['瓶口', '集气瓶口', '短导管口', '导管口']], weight: 1 },
    { text: '木条熄灭即满', keywords: [['熄灭'], ['满', '集满']], weight: 1 },
  ],
  'c6-q1': [
    { text: 'X 的化学式为 H2O', keywords: [['H2O', 'H₂O', '水']], weight: 1 },
    { text: '依据质量守恒：反应前后原子种类、数目不变', keywords: [['质量守恒', '原子种类', '原子个数', '原子数目'], ['不变']], weight: 1 },
    { text: '左侧原子 C 1、O 2、H 6；右侧 CH3OH C 1、O 1、H 4', keywords: [['CH3OH', 'CH₃OH'], ['H2O', 'H₂O', '水']], weight: 1 },
  ],
  'c6-q4': [
    { text: '木炭还原氧化铜方程式 C+2CuO→2Cu+CO2', equations: [{ forms: [['C', '木炭', '碳'], ['CuO', '氧化铜'], ['Cu', '铜'], ['CO2', '二氧化碳']] }], weight: 1 },
    { text: '现象：黑色固体变红、澄清石灰水变浑浊', keywords: [['黑色'], ['红色', '变红'], ['浑浊']], weight: 1 },
    { text: '酒精灯加网罩：集中火焰、提高温度', keywords: [['集中'], ['提高温度', '温度']], weight: 1 },
    { text: '结束时先把导管从石灰水中撤出', keywords: [['撤出', '移出', '拔出'], ['导管']], weight: 1 },
  ],
  'c7-q1': [
    { text: '裹蜡冷却属物理变化', keywords: [['物理变化', '物理']], weight: 1 },
    { text: '蛋壳主要成分 CaCO3，选白醋', keywords: [['CaCO3', 'CaCO₃', '碳酸钙'], ['白醋', '醋酸', '醋']], weight: 1 },
    { text: '去蜡选 c：80℃热水中', keywords: [['3c', '热水', '80℃', '80°C', '去蜡']], weight: 1 },
    { text: '废石蜡处理：回收利用', keywords: [['回收', '回收利用', '再利用']], weight: 1 },
  ],
  'c7-q3': [
    { text: '甲烷燃烧方程式 CH4+2O2→CO2+2H2O', equations: [{ forms: [['CH4', '甲烷'], ['O2', '氧气'], ['CO2', '二氧化碳'], ['H2O', '水']] }], weight: 1 },
    { text: '干冷烧杯内壁出现水雾', keywords: [['水雾']], weight: 1 },
    { text: '石灰水变浑浊', keywords: [['浑浊']], weight: 1 },
    { text: '泄漏处置：关闭阀门并开窗通风', keywords: [['关闭阀门', '关闭', '关阀门'], ['通风', '开窗']], weight: 1 },
  ],
};
