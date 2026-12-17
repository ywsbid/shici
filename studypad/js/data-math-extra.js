// 由 content/*.json 自动生成，请勿手改；改题请改 content 里的 JSON 后运行 npm run content:build
export const mathQuizExtra = [
  {
    "chapter": 25,
    "questions": [
      {
        "type": "choice",
        "stem": "某商店销售一种商品，每件进价 40 元，售价 60 元时每周可卖出 200 件。市场调查发现：售价每降低 1 元，每周可多卖出 20 件。商店希望每周获得 4000 元利润，且尽可能让顾客得到实惠（售价尽量低），则每件应定价（ ）",
        "explain": "设每件降价 x 元，则每件利润 (20 − x) 元，每周销量 (200 + 20x) 件。由 (20 − x)(200 + 20x) = 4000，化简得 (20 − x)(10 + x) = 200，即 x² − 10x = 0，解得 x = 0 或 x = 10。x = 0 时售价 60 元，x = 10 时售价 50 元。要让顾客更实惠，取售价 50 元。",
        "level": 4,
        "options": [
          "50 元",
          "55 元",
          "60 元",
          "45 元"
        ],
        "answer": "A",
        "tag": "应用题"
      },
      {
        "type": "fill",
        "stem": "如图，用长 32 m 的篱笆围一个矩形花圃，其中一面靠墙（墙长 18 m），另外三面用篱笆。设垂直于墙的一边长为 x m，若花圃面积为 120 m²，则 x = ______（单位：m）",
        "explain": "平行于墙的一边长为 (32 − 2x) m。由面积 x(32 − 2x) = 120，得 x² − 16x + 60 = 0，解得 x = 6 或 x = 10。墙长只有 18 m，所以 32 − 2x ≤ 18，即 x ≥ 7（同时 32 − 2x > 0），故 x = 6 舍去，x = 10。此时平行边 32 − 2×10 = 12 m < 18 m，符合条件。",
        "level": 4,
        "answers": [
          "10",
          "10m",
          "10米"
        ],
        "tag": "应用题",
        "fig": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 220 150\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" font-family=\"Georgia, serif\" font-size=\"11\"><line x1=\"24\" y1=\"28\" x2=\"196\" y2=\"28\" stroke-width=\"5\" stroke-opacity=\".35\"/><text x=\"100\" y=\"20\" fill=\"currentColor\" stroke=\"none\">墙（18 m）</text><rect x=\"60\" y=\"28\" width=\"100\" height=\"66\"/><text x=\"104\" y=\"66\" fill=\"currentColor\" stroke=\"none\">120 m²</text><text x=\"100\" y=\"116\" fill=\"currentColor\" stroke=\"none\">32 − 2x</text><text x=\"18\" y=\"66\" fill=\"currentColor\" stroke=\"none\">x</text><line x1=\"52\" y1=\"28\" x2=\"52\" y2=\"94\"/><line x1=\"48\" y1=\"32\" x2=\"52\" y2=\"28\"/><line x1=\"56\" y1=\"32\" x2=\"52\" y2=\"28\"/><line x1=\"48\" y1=\"90\" x2=\"52\" y2=\"94\"/><line x1=\"56\" y1=\"90\" x2=\"52\" y2=\"94\"/></svg>"
      },
      {
        "type": "choice",
        "stem": "已知 x₁、x₂ 是方程 x² − 3x − 2 = 0 的两个实数根，则 x₁² + x₂² 的值为（ ）",
        "explain": "由根与系数的关系：x₁ + x₂ = 3，x₁x₂ = −2。所以 x₁² + x₂² = (x₁ + x₂)² − 2x₁x₂ = 3² − 2×(−2) = 9 + 4 = 13。（应先确认 Δ = (−3)² − 4×1×(−2) = 17 > 0，方程有两个实数根。）",
        "level": 4,
        "options": [
          "5",
          "9",
          "13",
          "17"
        ],
        "answer": "C"
      },
      {
        "type": "choice",
        "stem": "方程 x² = 2x 的解是（ ）",
        "explain": "移项得 x² − 2x = 0，因式分解得 x(x − 2) = 0，所以 x₁ = 0，x₂ = 2。",
        "level": 1,
        "options": [
          "x = 2",
          "x = 0",
          "x₁ = 0，x₂ = 2",
          "x₁ = 0，x₂ = −2"
        ],
        "answer": "C"
      },
      {
        "type": "choice",
        "stem": "用配方法解方程 x² − 4x − 5 = 0，配方后得到的方程是（ ）",
        "explain": "移项得 x² − 4x = 5，两边同时加上一次项系数一半的平方 4，得 x² − 4x + 4 = 9，即 (x − 2)² = 9。",
        "level": 2,
        "options": [
          "(x − 2)² = 9",
          "(x − 2)² = 1",
          "(x + 2)² = 9",
          "(x − 4)² = 21"
        ],
        "answer": "A"
      },
      {
        "type": "choice",
        "stem": "某班每名同学都给其他每名同学各送一张新年贺卡，全班共送出 90 张贺卡，则这个班有（ ）名同学",
        "explain": "设有 x 名同学，每人都送给其余 (x − 1) 人，共送出 x(x − 1) 张。由 x(x − 1) = 90 得 x² − x − 90 = 0，即 (x − 10)(x + 11) = 0，解得 x = 10 或 x = −11（舍去）。所以这个班有 10 名同学。",
        "level": 2,
        "options": [
          "9",
          "10",
          "11",
          "12"
        ],
        "answer": "B",
        "tag": "应用题"
      },
      {
        "type": "choice",
        "stem": "已知 x₁、x₂ 是方程 x² + 2x − 1 = 0 的两个实数根，则 (x₁ − x₂)² 的值为（ ）",
        "explain": "Δ = 2² − 4×1×(−1) = 8 > 0，方程有两个实数根。由根与系数的关系，x₁ + x₂ = −2，x₁x₂ = −1，所以 (x₁ − x₂)² = (x₁ + x₂)² − 4x₁x₂ = (−2)² − 4×(−1) = 4 + 4 = 8。",
        "level": 3,
        "options": [
          "8",
          "4",
          "12",
          "2"
        ],
        "answer": "A"
      },
      {
        "type": "fill",
        "stem": "某商店销售一种进价为每件 30 元的商品，售价为每件 40 元时每天可售出 100 件。调查发现：售价每上涨 1 元，每天少售出 5 件。为了尽量让顾客得到实惠，要使每天获得 1120 元利润，每件应定价 ______ 元",
        "explain": "设每件涨价 x 元，则每件利润为 (10 + x) 元，每天销量为 (100 − 5x) 件。由 (10 + x)(100 − 5x) = 1120，两边除以 5 得 (10 + x)(20 − x) = 224，整理得 x² − 10x + 24 = 0，解得 x = 4 或 x = 6。x = 4 时定价 44 元，x = 6 时定价 46 元；要让顾客得到实惠，取定价 44 元。此时每件利润 14 元，每天售出 80 件，利润 14×80 = 1120 元。",
        "level": 4,
        "answers": [
          "44",
          "44元"
        ],
        "tag": "应用题"
      }
    ]
  },
  {
    "chapter": 26,
    "questions": [
      {
        "type": "choice",
        "stem": "如图，一座抛物线形拱桥，正常水位时水面宽 8 m，拱顶离水面 4 m。以拱顶为原点、对称轴为 y 轴建立坐标系，当水位上升 1 m 时，水面的宽度为（ ）",
        "explain": "取顶点在原点：设 y = ax²，正常水位过点 (4, −4)，得 16a = −4，a = −1/4，所以 y = −x²/4。水位上升 1 m 后水面为 y = −3，代入得 −x²/4 = −3，x² = 12，x = ±2√3，水面宽 2×2√3 = 4√3 m。",
        "level": 4,
        "options": [
          "4 m",
          "3√3 m",
          "4√3 m",
          "8 m"
        ],
        "answer": "C",
        "tag": "应用题",
        "fig": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 220 150\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" font-family=\"Georgia, serif\" font-size=\"12\"><line x1=\"18.0\" y1=\"18\" x2=\"18.0\" y2=\"132\" stroke=\"currentColor\" stroke-opacity=\".09\" stroke-width=\"1\"/><line x1=\"64.0\" y1=\"18\" x2=\"64.0\" y2=\"132\" stroke=\"currentColor\" stroke-opacity=\".09\" stroke-width=\"1\"/><line x1=\"156.0\" y1=\"18\" x2=\"156.0\" y2=\"132\" stroke=\"currentColor\" stroke-opacity=\".09\" stroke-width=\"1\"/><line x1=\"202.0\" y1=\"18\" x2=\"202.0\" y2=\"132\" stroke=\"currentColor\" stroke-opacity=\".09\" stroke-width=\"1\"/><line x1=\"18\" y1=\"115.7\" x2=\"202\" y2=\"115.7\" stroke=\"currentColor\" stroke-opacity=\".09\" stroke-width=\"1\"/><line x1=\"18\" y1=\"95.4\" x2=\"202\" y2=\"95.4\" stroke=\"currentColor\" stroke-opacity=\".09\" stroke-width=\"1\"/><line x1=\"18\" y1=\"75.0\" x2=\"202\" y2=\"75.0\" stroke=\"currentColor\" stroke-opacity=\".09\" stroke-width=\"1\"/><line x1=\"18\" y1=\"54.6\" x2=\"202\" y2=\"54.6\" stroke=\"currentColor\" stroke-opacity=\".09\" stroke-width=\"1\"/><line x1=\"14\" y1=\"34.3\" x2=\"214\" y2=\"34.3\" stroke=\"currentColor\" stroke-width=\"1.2\"/><path d=\"M210 31.3 L215 34.3 L210 37.3\" stroke=\"currentColor\" stroke-width=\"1.2\"/><text x=\"214.0\" y=\"29.3\" fill=\"currentColor\" stroke=\"none\" font-size=\"10\">x</text><line x1=\"110.0\" y1=\"136\" x2=\"110.0\" y2=\"6\" stroke=\"currentColor\" stroke-width=\"1.2\"/><path d=\"M107.0 11 L110.0 5 L113.0 11\" stroke=\"currentColor\" stroke-width=\"1.2\"/><text x=\"115.0\" y=\"12.0\" fill=\"currentColor\" stroke=\"none\" font-size=\"10\">y</text><line x1=\"64.0\" y1=\"31.8\" x2=\"64.0\" y2=\"36.8\" stroke-width=\"1\"/><text x=\"64.0\" y=\"44.8\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"middle\" font-size=\"9\">−2</text><line x1=\"156.0\" y1=\"31.8\" x2=\"156.0\" y2=\"36.8\" stroke-width=\"1\"/><text x=\"156.0\" y=\"44.8\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"middle\" font-size=\"9\">2</text><line x1=\"202.0\" y1=\"31.8\" x2=\"202.0\" y2=\"36.8\" stroke-width=\"1\"/><text x=\"202.0\" y=\"44.8\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"middle\" font-size=\"9\">4</text><line x1=\"107.5\" y1=\"115.7\" x2=\"112.5\" y2=\"115.7\" stroke-width=\"1\"/><text x=\"106.0\" y=\"118.7\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"end\" font-size=\"9\">−4</text><line x1=\"107.5\" y1=\"95.4\" x2=\"112.5\" y2=\"95.4\" stroke-width=\"1\"/><text x=\"106.0\" y=\"98.4\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"end\" font-size=\"9\">−3</text><line x1=\"107.5\" y1=\"75.0\" x2=\"112.5\" y2=\"75.0\" stroke-width=\"1\"/><text x=\"106.0\" y=\"78.0\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"end\" font-size=\"9\">−2</text><line x1=\"107.5\" y1=\"54.6\" x2=\"112.5\" y2=\"54.6\" stroke-width=\"1\"/><text x=\"106.0\" y=\"57.6\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"end\" font-size=\"9\">−1</text><text x=\"107.0\" y=\"44.3\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"end\" font-size=\"9\">O</text><path d=\"M18.0 115.7 L18.9 114.1 L19.8 112.5 L20.8 110.9 L21.7 109.3 L22.6 107.8 L23.5 106.2 L24.4 104.7 L25.4 103.2 L26.3 101.7 L27.2 100.2 L28.1 98.8 L29.0 97.3 L30.0 95.9 L30.9 94.5 L31.8 93.1 L32.7 91.7 L33.6 90.4 L34.6 89.0 L35.5 87.7 L36.4 86.4 L37.3 85.1 L38.2 83.8 L39.2 82.6 L40.1 81.3 L41.0 80.1 L41.9 78.9 L42.8 77.7 L43.8 76.5 L44.7 75.3 L45.6 74.2 L46.5 73.1 L47.4 71.9 L48.4 70.8 L49.3 69.8 L50.2 68.7 L51.1 67.6 L52.0 66.6 L53.0 65.6 L53.9 64.6 L54.8 63.6 L55.7 62.6 L56.6 61.7 L57.6 60.7 L58.5 59.8 L59.4 58.9 L60.3 58.0 L61.2 57.2 L62.2 56.3 L63.1 55.5 L64.0 54.6 L64.9 53.8 L65.8 53.0 L66.8 52.3 L67.7 51.5 L68.6 50.8 L69.5 50.1 L70.4 49.3 L71.4 48.6 L72.3 48.0 L73.2 47.3 L74.1 46.7 L75.0 46.0 L76.0 45.4 L76.9 44.8 L77.8 44.3 L78.7 43.7 L79.6 43.2 L80.6 42.6 L81.5 42.1 L82.4 41.6 L83.3 41.1 L84.2 40.7 L85.2 40.2 L86.1 39.8 L87.0 39.4 L87.9 39.0 L88.8 38.6 L89.8 38.2 L90.7 37.9 L91.6 37.5 L92.5 37.2 L93.4 36.9 L94.4 36.6 L95.3 36.4 L96.2 36.1 L97.1 35.9 L98.0 35.7 L99.0 35.5 L99.9 35.3 L100.8 35.1 L101.7 34.9 L102.6 34.8 L103.6 34.7 L104.5 34.6 L105.4 34.5 L106.3 34.4 L107.2 34.4 L108.2 34.3 L109.1 34.3 L110.0 34.3 L110.9 34.3 L111.8 34.3 L112.8 34.4 L113.7 34.4 L114.6 34.5 L115.5 34.6 L116.4 34.7 L117.4 34.8 L118.3 34.9 L119.2 35.1 L120.1 35.3 L121.0 35.5 L122.0 35.7 L122.9 35.9 L123.8 36.1 L124.7 36.4 L125.6 36.6 L126.6 36.9 L127.5 37.2 L128.4 37.5 L129.3 37.9 L130.2 38.2 L131.2 38.6 L132.1 39.0 L133.0 39.4 L133.9 39.8 L134.8 40.2 L135.8 40.7 L136.7 41.1 L137.6 41.6 L138.5 42.1 L139.4 42.6 L140.4 43.2 L141.3 43.7 L142.2 44.3 L143.1 44.8 L144.0 45.4 L145.0 46.0 L145.9 46.7 L146.8 47.3 L147.7 48.0 L148.6 48.6 L149.6 49.3 L150.5 50.1 L151.4 50.8 L152.3 51.5 L153.2 52.3 L154.2 53.0 L155.1 53.8 L156.0 54.6 L156.9 55.5 L157.8 56.3 L158.8 57.2 L159.7 58.0 L160.6 58.9 L161.5 59.8 L162.4 60.7 L163.4 61.7 L164.3 62.6 L165.2 63.6 L166.1 64.6 L167.0 65.6 L168.0 66.6 L168.9 67.6 L169.8 68.7 L170.7 69.8 L171.6 70.8 L172.6 71.9 L173.5 73.1 L174.4 74.2 L175.3 75.3 L176.2 76.5 L177.2 77.7 L178.1 78.9 L179.0 80.1 L179.9 81.3 L180.8 82.6 L181.8 83.8 L182.7 85.1 L183.6 86.4 L184.5 87.7 L185.4 89.0 L186.4 90.4 L187.3 91.7 L188.2 93.1 L189.1 94.5 L190.0 95.9 L191.0 97.3 L191.9 98.8 L192.8 100.2 L193.7 101.7 L194.6 103.2 L195.6 104.7 L196.5 106.2 L197.4 107.8 L198.3 109.3 L199.2 110.9 L200.2 112.5 L201.1 114.1 L202.0 115.7\" stroke-width=\"2\"/></svg>"
      },
      {
        "type": "choice",
        "stem": "某商品成本 30 元/件，规定售价不低于 40 元且不高于 60 元。当售价为 40 元时每周可售出 300 件，售价每上涨 1 元，每周少售出 10 件。要使每周利润最大，售价应定为（ ）",
        "explain": "设售价为 x 元（40 ≤ x ≤ 60），则每件利润 (x − 30) 元，销量 300 − 10(x − 40) = 700 − 10x 件。每周利润 W = (x − 30)(700 − 10x) = −10x² + 1000x − 21000 = −10(x − 50)² + 4000。因为 40 ≤ 50 ≤ 60，所以 x = 50 时 W 最大，最大利润为 4000 元。",
        "level": 4,
        "options": [
          "45 元，最大利润 3750 元",
          "50 元，最大利润 4000 元",
          "55 元，最大利润 3750 元",
          "60 元，最大利润 3000 元"
        ],
        "answer": "B",
        "tag": "应用题"
      },
      {
        "type": "choice",
        "stem": "抛物线 y = −(x + 2)² + 3 的顶点坐标是（ ）",
        "explain": "顶点式 y = a(x − h)² + k 的顶点坐标为 (h, k)。这里 y = −(x + 2)² + 3 = −(x − (−2))² + 3，所以顶点坐标为 (−2, 3)。",
        "level": 1,
        "options": [
          "(−2, 3)",
          "(2, 3)",
          "(−2, −3)",
          "(2, −3)"
        ],
        "answer": "A"
      },
      {
        "type": "choice",
        "stem": "已知二次函数 y = x² − 6x + m 的图象与 x 轴只有一个公共点，则 m 的值为（ ）",
        "explain": "图象与 x 轴只有一个公共点，说明方程 x² − 6x + m = 0 有两个相等的实数根，判别式 Δ = (−6)² − 4×1×m = 36 − 4m = 0，解得 m = 9。",
        "level": 2,
        "options": [
          "9",
          "−9",
          "6",
          "36"
        ],
        "answer": "A"
      },
      {
        "type": "choice",
        "stem": "二次函数 y = 2x² − 4x + 5 的最小值是（ ）",
        "explain": "配方得 y = 2(x² − 2x) + 5 = 2(x − 1)² + 3。因为二次项系数 2 > 0，抛物线开口向上，当 x = 1 时 y 取得最小值 3。",
        "level": 2,
        "options": [
          "3",
          "5",
          "1",
          "−3"
        ],
        "answer": "A"
      },
      {
        "type": "choice",
        "stem": "抛物线 y = −x² + 2x + 3 与 x 轴交于 A、B 两点，顶点为 D，则 △ABD 的面积为（ ）",
        "explain": "令 y = 0，得 −x² + 2x + 3 = 0，即 x² − 2x − 3 = 0，(x − 3)(x + 1) = 0，所以 A、B 的横坐标为 −1 和 3，AB = 3 − (−1) = 4。配方得 y = −(x − 1)² + 4，顶点 D(1, 4)，D 到 x 轴的距离为 4。所以 △ABD 的面积 = 1/2 × 4 × 4 = 8。",
        "level": 3,
        "options": [
          "6",
          "8",
          "12",
          "16"
        ],
        "answer": "B",
        "tag": "几何"
      },
      {
        "type": "fill",
        "stem": "用长 24 m 的篱笆，一面靠墙（墙足够长）围成一个矩形养鸡场，这个养鸡场的最大面积是 ______ m²",
        "explain": "设垂直于墙的一边长为 x m，则平行于墙的一边长为 (24 − 2x) m，其中 0 < x < 12。面积 S = x(24 − 2x) = −2x² + 24x = −2(x − 6)² + 72。因为 −2 < 0，当 x = 6 时 S 取得最大值 72，此时另一边长为 12 m。所以最大面积是 72 m²。",
        "level": 3,
        "answers": [
          "72"
        ],
        "tag": "应用题"
      }
    ]
  },
  {
    "chapter": 27,
    "questions": [
      {
        "type": "choice",
        "stem": "如图，矩形 OABC 的顶点 O 在原点，A 在 x 轴正半轴上，C 在 y 轴正半轴上，OA = 2，OC = 4。反比例函数 y = k/x（x > 0）的图象经过顶点 B，点 D(4, y) 也在图象上，则 k 的值与 △OBD 的面积为（ ）",
        "explain": "由 OA = 2、OC = 4 得 B(2, 4)，代入 y = k/x 得 k = 2×4 = 8。点 D 横坐标为 4，则纵坐标 y = 8/4 = 2，即 D(4, 2)。O(0,0)、B(2,4)、D(4,2)，△OBD 的面积 = 1/2|2×2 − 4×4| = 1/2|4 − 16| = 6。",
        "level": 4,
        "options": [
          "k = 8，面积为 4",
          "k = 8，面积为 6",
          "k = 4，面积为 6",
          "k = 8，面积为 12"
        ],
        "answer": "B",
        "tag": "几何",
        "fig": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 220 150\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" font-family=\"Georgia, serif\" font-size=\"12\"><line x1=\"36.4\" y1=\"18\" x2=\"36.4\" y2=\"132\" stroke=\"currentColor\" stroke-opacity=\".09\" stroke-width=\"1\"/><line x1=\"73.2\" y1=\"18\" x2=\"73.2\" y2=\"132\" stroke=\"currentColor\" stroke-opacity=\".09\" stroke-width=\"1\"/><line x1=\"146.8\" y1=\"18\" x2=\"146.8\" y2=\"132\" stroke=\"currentColor\" stroke-opacity=\".09\" stroke-width=\"1\"/><line x1=\"183.6\" y1=\"18\" x2=\"183.6\" y2=\"132\" stroke=\"currentColor\" stroke-opacity=\".09\" stroke-width=\"1\"/><line x1=\"18\" y1=\"120.6\" x2=\"202\" y2=\"120.6\" stroke=\"currentColor\" stroke-opacity=\".09\" stroke-width=\"1\"/><line x1=\"18\" y1=\"97.8\" x2=\"202\" y2=\"97.8\" stroke=\"currentColor\" stroke-opacity=\".09\" stroke-width=\"1\"/><line x1=\"18\" y1=\"52.2\" x2=\"202\" y2=\"52.2\" stroke=\"currentColor\" stroke-opacity=\".09\" stroke-width=\"1\"/><line x1=\"18\" y1=\"29.4\" x2=\"202\" y2=\"29.4\" stroke=\"currentColor\" stroke-opacity=\".09\" stroke-width=\"1\"/><line x1=\"14\" y1=\"75.0\" x2=\"214\" y2=\"75.0\" stroke=\"currentColor\" stroke-width=\"1.2\"/><path d=\"M210 72.0 L215 75.0 L210 78.0\" stroke=\"currentColor\" stroke-width=\"1.2\"/><text x=\"214.0\" y=\"70.0\" fill=\"currentColor\" stroke=\"none\" font-size=\"10\">x</text><line x1=\"110.0\" y1=\"136\" x2=\"110.0\" y2=\"6\" stroke=\"currentColor\" stroke-width=\"1.2\"/><path d=\"M107.0 11 L110.0 5 L113.0 11\" stroke=\"currentColor\" stroke-width=\"1.2\"/><text x=\"115.0\" y=\"12.0\" fill=\"currentColor\" stroke=\"none\" font-size=\"10\">y</text><line x1=\"36.4\" y1=\"72.5\" x2=\"36.4\" y2=\"77.5\" stroke-width=\"1\"/><text x=\"36.4\" y=\"85.5\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"middle\" font-size=\"9\">−4</text><line x1=\"73.2\" y1=\"72.5\" x2=\"73.2\" y2=\"77.5\" stroke-width=\"1\"/><text x=\"73.2\" y=\"85.5\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"middle\" font-size=\"9\">−2</text><line x1=\"146.8\" y1=\"72.5\" x2=\"146.8\" y2=\"77.5\" stroke-width=\"1\"/><text x=\"146.8\" y=\"85.5\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"middle\" font-size=\"9\">2</text><line x1=\"183.6\" y1=\"72.5\" x2=\"183.6\" y2=\"77.5\" stroke-width=\"1\"/><text x=\"183.6\" y=\"85.5\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"middle\" font-size=\"9\">4</text><line x1=\"107.5\" y1=\"120.6\" x2=\"112.5\" y2=\"120.6\" stroke-width=\"1\"/><text x=\"106.0\" y=\"123.6\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"end\" font-size=\"9\">−4</text><line x1=\"107.5\" y1=\"97.8\" x2=\"112.5\" y2=\"97.8\" stroke-width=\"1\"/><text x=\"106.0\" y=\"100.8\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"end\" font-size=\"9\">−2</text><line x1=\"107.5\" y1=\"52.2\" x2=\"112.5\" y2=\"52.2\" stroke-width=\"1\"/><text x=\"106.0\" y=\"55.2\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"end\" font-size=\"9\">2</text><line x1=\"107.5\" y1=\"29.4\" x2=\"112.5\" y2=\"29.4\" stroke-width=\"1\"/><text x=\"106.0\" y=\"32.4\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"end\" font-size=\"9\">4</text><text x=\"107.0\" y=\"85.0\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"end\" font-size=\"9\">O</text><path d=\"M18.0 93.2 L18.8 93.4 L19.5 93.5 L20.3 93.7 L21.1 93.9 L21.8 94.0 L22.6 94.2 L23.4 94.4 L24.1 94.5 L24.9 94.7 L25.7 94.9 L26.4 95.1 L27.2 95.3 L28.0 95.5 L28.7 95.6 L29.5 95.8 L30.3 96.0 L31.0 96.3 L31.8 96.5 L32.6 96.7 L33.3 96.9 L34.1 97.1 L34.9 97.3 L35.6 97.6 L36.4 97.8 L37.2 98.0 L37.9 98.3 L38.7 98.5 L39.5 98.8 L40.2 99.1 L41.0 99.3 L41.8 99.6 L42.5 99.9 L43.3 100.2 L44.1 100.5 L44.8 100.8 L45.6 101.1 L46.4 101.4 L47.1 101.7 L47.9 102.0 L48.7 102.4 L49.4 102.7 L50.2 103.1 L51.0 103.4 L51.7 103.8 L52.5 104.2 L53.3 104.6 L54.0 105.0 L54.8 105.4 L55.6 105.8 L56.3 106.3 L57.1 106.7 L57.9 107.2 L58.6 107.7 L59.4 108.2 L60.2 108.7 L60.9 109.2 L61.7 109.7 L62.5 110.3 L63.2 110.9 L64.0 111.5 L64.8 112.1 L65.5 112.7 L66.3 113.4 L67.1 114.1 L67.8 114.8 L68.6 115.5 L69.4 116.3 L70.1 117.1 L70.9 117.9 L71.7 118.8 L72.4 119.7 L73.2 120.6 L74.0 121.6 L74.7 122.6 L75.5 123.6 L76.3 124.7 L77.0 125.9 L77.8 127.1 L78.6 128.4 L79.3 129.7 L80.1 131.1 L80.9 132.6 L81.6 134.2 L82.4 135.8 L83.2 137.5 L83.9 139.4 L84.7 141.3 L85.5 143.4 L86.2 145.6 L87.0 148.0 L87.8 150.5 L88.5 153.2 L89.3 156.1 L90.1 159.2 L90.8 162.6 L91.6 166.2 L92.4 170.2 L93.1 174.5 L93.9 179.2 L94.7 184.4 L95.4 190.2 L96.2 196.6 L97.0 203.8 L97.7 211.8 L98.5 220.9 L99.3 231.3 L100.0 243.4 M120.0 -93.4 L120.7 -81.3 L121.5 -70.9 L122.3 -61.8 L123.0 -53.8 L123.8 -46.6 L124.6 -40.2 L125.3 -34.4 L126.1 -29.2 L126.9 -24.5 L127.6 -20.2 L128.4 -16.2 L129.2 -12.6 L129.9 -9.2 L130.7 -6.1 L131.5 -3.2 L132.2 -0.5 L133.0 2.0 L133.8 4.4 L134.5 6.6 L135.3 8.7 L136.1 10.6 L136.8 12.5 L137.6 14.2 L138.4 15.8 L139.1 17.4 L139.9 18.9 L140.7 20.3 L141.4 21.6 L142.2 22.9 L143.0 24.1 L143.7 25.3 L144.5 26.4 L145.3 27.4 L146.0 28.4 L146.8 29.4 L147.6 30.3 L148.3 31.2 L149.1 32.1 L149.9 32.9 L150.6 33.7 L151.4 34.5 L152.2 35.2 L152.9 35.9 L153.7 36.6 L154.5 37.3 L155.2 37.9 L156.0 38.5 L156.8 39.1 L157.5 39.7 L158.3 40.3 L159.1 40.8 L159.8 41.3 L160.6 41.8 L161.4 42.3 L162.1 42.8 L162.9 43.3 L163.7 43.7 L164.4 44.2 L165.2 44.6 L166.0 45.0 L166.7 45.4 L167.5 45.8 L168.3 46.2 L169.0 46.6 L169.8 46.9 L170.6 47.3 L171.3 47.6 L172.1 48.0 L172.9 48.3 L173.6 48.6 L174.4 48.9 L175.2 49.2 L175.9 49.5 L176.7 49.8 L177.5 50.1 L178.2 50.4 L179.0 50.7 L179.8 50.9 L180.5 51.2 L181.3 51.5 L182.1 51.7 L182.8 52.0 L183.6 52.2 L184.4 52.4 L185.1 52.7 L185.9 52.9 L186.7 53.1 L187.4 53.3 L188.2 53.5 L189.0 53.7 L189.7 54.0 L190.5 54.2 L191.3 54.4 L192.0 54.5 L192.8 54.7 L193.6 54.9 L194.3 55.1 L195.1 55.3 L195.9 55.5 L196.6 55.6 L197.4 55.8 L198.2 56.0 L198.9 56.1 L199.7 56.3 L200.5 56.5 L201.2 56.6 L202.0 56.8\" stroke-width=\"2\"/><line x1=\"183.6\" y1=\"52.2\" x2=\"183.6\" y2=\"75.0\" stroke=\"currentColor\" stroke-dasharray=\"3 3\" stroke-opacity=\".6\"/>\n        <line x1=\"183.6\" y1=\"52.2\" x2=\"110.0\" y2=\"52.2\" stroke=\"currentColor\" stroke-dasharray=\"3 3\" stroke-opacity=\".6\"/>\n        <circle cx=\"183.6\" cy=\"52.2\" r=\"2.6\" fill=\"currentColor\" stroke=\"none\"/><text x=\"177.6\" y=\"45.2\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"end\" font-size=\"10\">(4, 2)</text></svg>"
      },
      {
        "type": "choice",
        "stem": "如图，一次函数 y = x + 2 的图象与反比例函数 y = k/x 的图象交于点 A(1, a) 和点 B，则点 B 的坐标与 △AOB 的面积为（ ）",
        "explain": "点 A(1, a) 在直线 y = x + 2 上，所以 a = 1 + 2 = 3，A(1, 3)。A 在 y = k/x 上，所以 k = 1×3 = 3，反比例函数为 y = 3/x。联立 x + 2 = 3/x，得 x² + 2x − 3 = 0，即 (x + 3)(x − 1) = 0，x = 1 或 x = −3。x = −3 时 y = −1，所以 B(−3, −1)。△AOB 的面积 = 1/2|x_A·y_B − x_B·y_A| = 1/2|1×(−1) − (−3)×3| = 1/2×8 = 4。",
        "level": 4,
        "options": [
          "B(−3, −1)，面积为 4",
          "B(−1, −3)，面积为 4",
          "B(−3, −1)，面积为 8",
          "B(−3, 1)，面积为 4"
        ],
        "answer": "A",
        "tag": "几何",
        "fig": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 220 150\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" font-family=\"Georgia, serif\" font-size=\"12\"><line x1=\"36.4\" y1=\"18\" x2=\"36.4\" y2=\"132\" stroke=\"currentColor\" stroke-opacity=\".09\" stroke-width=\"1\"/><line x1=\"73.2\" y1=\"18\" x2=\"73.2\" y2=\"132\" stroke=\"currentColor\" stroke-opacity=\".09\" stroke-width=\"1\"/><line x1=\"146.8\" y1=\"18\" x2=\"146.8\" y2=\"132\" stroke=\"currentColor\" stroke-opacity=\".09\" stroke-width=\"1\"/><line x1=\"183.6\" y1=\"18\" x2=\"183.6\" y2=\"132\" stroke=\"currentColor\" stroke-opacity=\".09\" stroke-width=\"1\"/><line x1=\"18\" y1=\"120.6\" x2=\"202\" y2=\"120.6\" stroke=\"currentColor\" stroke-opacity=\".09\" stroke-width=\"1\"/><line x1=\"18\" y1=\"97.8\" x2=\"202\" y2=\"97.8\" stroke=\"currentColor\" stroke-opacity=\".09\" stroke-width=\"1\"/><line x1=\"18\" y1=\"52.2\" x2=\"202\" y2=\"52.2\" stroke=\"currentColor\" stroke-opacity=\".09\" stroke-width=\"1\"/><line x1=\"18\" y1=\"29.4\" x2=\"202\" y2=\"29.4\" stroke=\"currentColor\" stroke-opacity=\".09\" stroke-width=\"1\"/><line x1=\"14\" y1=\"75.0\" x2=\"214\" y2=\"75.0\" stroke=\"currentColor\" stroke-width=\"1.2\"/><path d=\"M210 72.0 L215 75.0 L210 78.0\" stroke=\"currentColor\" stroke-width=\"1.2\"/><text x=\"214.0\" y=\"70.0\" fill=\"currentColor\" stroke=\"none\" font-size=\"10\">x</text><line x1=\"110.0\" y1=\"136\" x2=\"110.0\" y2=\"6\" stroke=\"currentColor\" stroke-width=\"1.2\"/><path d=\"M107.0 11 L110.0 5 L113.0 11\" stroke=\"currentColor\" stroke-width=\"1.2\"/><text x=\"115.0\" y=\"12.0\" fill=\"currentColor\" stroke=\"none\" font-size=\"10\">y</text><line x1=\"36.4\" y1=\"72.5\" x2=\"36.4\" y2=\"77.5\" stroke-width=\"1\"/><text x=\"36.4\" y=\"85.5\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"middle\" font-size=\"9\">−4</text><line x1=\"73.2\" y1=\"72.5\" x2=\"73.2\" y2=\"77.5\" stroke-width=\"1\"/><text x=\"73.2\" y=\"85.5\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"middle\" font-size=\"9\">−2</text><line x1=\"146.8\" y1=\"72.5\" x2=\"146.8\" y2=\"77.5\" stroke-width=\"1\"/><text x=\"146.8\" y=\"85.5\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"middle\" font-size=\"9\">2</text><line x1=\"183.6\" y1=\"72.5\" x2=\"183.6\" y2=\"77.5\" stroke-width=\"1\"/><text x=\"183.6\" y=\"85.5\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"middle\" font-size=\"9\">4</text><line x1=\"107.5\" y1=\"120.6\" x2=\"112.5\" y2=\"120.6\" stroke-width=\"1\"/><text x=\"106.0\" y=\"123.6\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"end\" font-size=\"9\">−4</text><line x1=\"107.5\" y1=\"97.8\" x2=\"112.5\" y2=\"97.8\" stroke-width=\"1\"/><text x=\"106.0\" y=\"100.8\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"end\" font-size=\"9\">−2</text><line x1=\"107.5\" y1=\"52.2\" x2=\"112.5\" y2=\"52.2\" stroke-width=\"1\"/><text x=\"106.0\" y=\"55.2\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"end\" font-size=\"9\">2</text><line x1=\"107.5\" y1=\"29.4\" x2=\"112.5\" y2=\"29.4\" stroke-width=\"1\"/><text x=\"106.0\" y=\"32.4\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"end\" font-size=\"9\">4</text><text x=\"107.0\" y=\"85.0\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"end\" font-size=\"9\">O</text><path d=\"M18.0 81.8 L18.8 81.9 L19.5 82.0 L20.3 82.0 L21.1 82.1 L21.8 82.1 L22.6 82.2 L23.4 82.3 L24.1 82.3 L24.9 82.4 L25.7 82.5 L26.4 82.5 L27.2 82.6 L28.0 82.7 L28.7 82.7 L29.5 82.8 L30.3 82.9 L31.0 83.0 L31.8 83.0 L32.6 83.1 L33.3 83.2 L34.1 83.3 L34.9 83.4 L35.6 83.5 L36.4 83.6 L37.2 83.6 L37.9 83.7 L38.7 83.8 L39.5 83.9 L40.2 84.0 L41.0 84.1 L41.8 84.2 L42.5 84.3 L43.3 84.4 L44.1 84.5 L44.8 84.7 L45.6 84.8 L46.4 84.9 L47.1 85.0 L47.9 85.1 L48.7 85.3 L49.4 85.4 L50.2 85.5 L51.0 85.7 L51.7 85.8 L52.5 85.9 L53.3 86.1 L54.0 86.2 L54.8 86.4 L55.6 86.6 L56.3 86.7 L57.1 86.9 L57.9 87.1 L58.6 87.3 L59.4 87.4 L60.2 87.6 L60.9 87.8 L61.7 88.0 L62.5 88.2 L63.2 88.5 L64.0 88.7 L64.8 88.9 L65.5 89.2 L66.3 89.4 L67.1 89.7 L67.8 89.9 L68.6 90.2 L69.4 90.5 L70.1 90.8 L70.9 91.1 L71.7 91.4 L72.4 91.8 L73.2 92.1 L74.0 92.5 L74.7 92.8 L75.5 93.2 L76.3 93.7 L77.0 94.1 L77.8 94.5 L78.6 95.0 L79.3 95.5 L80.1 96.0 L80.9 96.6 L81.6 97.2 L82.4 97.8 L83.2 98.5 L83.9 99.1 L84.7 99.9 L85.5 100.7 L86.2 101.5 L87.0 102.4 L87.8 103.3 L88.5 104.3 L89.3 105.4 L90.1 106.6 L90.8 107.8 L91.6 109.2 L92.4 110.7 L93.1 112.3 L93.9 114.1 L94.7 116.0 L95.4 118.2 L96.2 120.6 L97.0 123.3 L97.7 126.3 L98.5 129.7 L99.3 133.6 L100.0 138.1 L100.8 143.4 L101.6 149.6 L102.3 157.1 L103.1 166.2 L103.9 177.6 L104.6 192.3 L105.4 211.8 L106.2 239.2 M113.8 -89.2 L114.6 -61.8 L115.4 -42.3 L116.1 -27.6 L116.9 -16.2 L117.7 -7.1 L118.4 0.4 L119.2 6.6 L120.0 11.9 L120.7 16.4 L121.5 20.3 L122.3 23.7 L123.0 26.7 L123.8 29.4 L124.6 31.8 L125.3 34.0 L126.1 35.9 L126.9 37.7 L127.6 39.3 L128.4 40.8 L129.2 42.2 L129.9 43.4 L130.7 44.6 L131.5 45.7 L132.2 46.7 L133.0 47.6 L133.8 48.5 L134.5 49.4 L135.3 50.1 L136.1 50.9 L136.8 51.5 L137.6 52.2 L138.4 52.8 L139.1 53.4 L139.9 54.0 L140.7 54.5 L141.4 55.0 L142.2 55.5 L143.0 55.9 L143.7 56.3 L144.5 56.8 L145.3 57.2 L146.0 57.5 L146.8 57.9 L147.6 58.2 L148.3 58.6 L149.1 58.9 L149.9 59.2 L150.6 59.5 L151.4 59.8 L152.2 60.1 L152.9 60.3 L153.7 60.6 L154.5 60.8 L155.2 61.1 L156.0 61.3 L156.8 61.5 L157.5 61.8 L158.3 62.0 L159.1 62.2 L159.8 62.4 L160.6 62.6 L161.4 62.7 L162.1 62.9 L162.9 63.1 L163.7 63.3 L164.4 63.4 L165.2 63.6 L166.0 63.8 L166.7 63.9 L167.5 64.1 L168.3 64.2 L169.0 64.3 L169.8 64.5 L170.6 64.6 L171.3 64.7 L172.1 64.9 L172.9 65.0 L173.6 65.1 L174.4 65.2 L175.2 65.3 L175.9 65.5 L176.7 65.6 L177.5 65.7 L178.2 65.8 L179.0 65.9 L179.8 66.0 L180.5 66.1 L181.3 66.2 L182.1 66.3 L182.8 66.4 L183.6 66.5 L184.4 66.5 L185.1 66.6 L185.9 66.7 L186.7 66.8 L187.4 66.9 L188.2 67.0 L189.0 67.0 L189.7 67.1 L190.5 67.2 L191.3 67.3 L192.0 67.3 L192.8 67.4 L193.6 67.5 L194.3 67.5 L195.1 67.6 L195.9 67.7 L196.6 67.7 L197.4 67.8 L198.2 67.9 L198.9 67.9 L199.7 68.0 L200.5 68.0 L201.2 68.1 L202.0 68.2\" stroke-width=\"2\"/><line x1=\"128.4\" y1=\"40.8\" x2=\"128.4\" y2=\"75.0\" stroke=\"currentColor\" stroke-dasharray=\"3 3\" stroke-opacity=\".6\"/>\n        <line x1=\"128.4\" y1=\"40.8\" x2=\"110.0\" y2=\"40.8\" stroke=\"currentColor\" stroke-dasharray=\"3 3\" stroke-opacity=\".6\"/>\n        <circle cx=\"128.4\" cy=\"40.8\" r=\"2.6\" fill=\"currentColor\" stroke=\"none\"/><text x=\"134.4\" y=\"33.8\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"start\" font-size=\"10\">(1, 3)</text></svg>"
      },
      {
        "type": "choice",
        "stem": "若点 A(−2, m) 在反比例函数 y = 6/x 的图象上，则 m 的值为（ ）",
        "explain": "把 x = −2，y = m 代入 y = 6/x，得 m = 6 ÷ (−2) = −3。",
        "level": 1,
        "options": [
          "3",
          "−3",
          "12",
          "−12"
        ],
        "answer": "B"
      },
      {
        "type": "choice",
        "stem": "若反比例函数 y = (k − 1)/x 的图象位于第一、三象限，则 k 的取值范围是（ ）",
        "explain": "反比例函数 y = a/x 的图象位于第一、三象限时，比例系数 a > 0。这里 a = k − 1，所以 k − 1 > 0，解得 k > 1。",
        "level": 2,
        "options": [
          "k > 1",
          "k < 1",
          "k > 0",
          "k < −1"
        ],
        "answer": "A"
      },
      {
        "type": "choice",
        "stem": "已知点 A(−2, y₁)、B(1, y₂)、C(3, y₃) 都在反比例函数 y = −6/x 的图象上，则 y₁、y₂、y₃ 的大小关系是（ ）",
        "explain": "分别代入求值：x = −2 时 y₁ = −6 ÷ (−2) = 3；x = 1 时 y₂ = −6 ÷ 1 = −6；x = 3 时 y₃ = −6 ÷ 3 = −2。因为 −6 < −2 < 3，所以 y₂ < y₃ < y₁。",
        "level": 3,
        "options": [
          "y₁ < y₂ < y₃",
          "y₂ < y₃ < y₁",
          "y₃ < y₂ < y₁",
          "y₂ < y₁ < y₃"
        ],
        "answer": "B"
      },
      {
        "type": "choice",
        "stem": "直线 y = x 与反比例函数 y = k/x（k > 0）的图象交于 A、B 两点，若 AB = 4√2，则 k 的值为（ ）",
        "explain": "联立 y = x 与 y = k/x，得 x² = k。因为 k > 0，所以 x = ±√k，两交点为 A(√k, √k)、B(−√k, −√k)。AB = √[(2√k)² + (2√k)²] = √(8k) = 2√(2k)。由 2√(2k) = 4√2 得 √(2k) = 2√2，两边平方得 2k = 8，所以 k = 4。",
        "level": 4,
        "options": [
          "2",
          "4",
          "8",
          "16"
        ],
        "answer": "B",
        "tag": "几何"
      },
      {
        "type": "fill",
        "stem": "已知反比例函数 y = k/x 的图象经过点 (3, 4)，当 x = 6 时，y = ______",
        "explain": "把 (3, 4) 代入 y = k/x，得 k = 3×4 = 12，所以 y = 12/x。当 x = 6 时，y = 12 ÷ 6 = 2。",
        "level": 2,
        "answers": [
          "2"
        ]
      }
    ]
  },
  {
    "chapter": 28,
    "questions": [
      {
        "type": "choice",
        "stem": "如图，在 Rt△ABC 中，∠ACB = 90°，AC = 3，BC = 4。将 △ABC 绕点 C 逆时针旋转 90° 得到 △A′B′C，连接 AA′，则 AA′ 的长为（ ）",
        "explain": "由旋转的性质得 CA′ = CA = 3，旋转角 ∠ACA′ = 90°。所以 △CAA′ 是等腰直角三角形，AA′ = √(CA² + CA′²) = √(3² + 3²) = 3√2。",
        "level": 4,
        "options": [
          "3",
          "3√2",
          "4",
          "5"
        ],
        "answer": "B",
        "tag": "几何",
        "fig": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 220 150\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" font-family=\"Georgia, serif\" font-size=\"12\"><line x1=\"36.4\" y1=\"18\" x2=\"36.4\" y2=\"132\" stroke=\"currentColor\" stroke-opacity=\".09\" stroke-width=\"1\"/><line x1=\"73.2\" y1=\"18\" x2=\"73.2\" y2=\"132\" stroke=\"currentColor\" stroke-opacity=\".09\" stroke-width=\"1\"/><line x1=\"146.8\" y1=\"18\" x2=\"146.8\" y2=\"132\" stroke=\"currentColor\" stroke-opacity=\".09\" stroke-width=\"1\"/><line x1=\"183.6\" y1=\"18\" x2=\"183.6\" y2=\"132\" stroke=\"currentColor\" stroke-opacity=\".09\" stroke-width=\"1\"/><line x1=\"18\" y1=\"120.6\" x2=\"202\" y2=\"120.6\" stroke=\"currentColor\" stroke-opacity=\".09\" stroke-width=\"1\"/><line x1=\"18\" y1=\"97.8\" x2=\"202\" y2=\"97.8\" stroke=\"currentColor\" stroke-opacity=\".09\" stroke-width=\"1\"/><line x1=\"18\" y1=\"52.2\" x2=\"202\" y2=\"52.2\" stroke=\"currentColor\" stroke-opacity=\".09\" stroke-width=\"1\"/><line x1=\"18\" y1=\"29.4\" x2=\"202\" y2=\"29.4\" stroke=\"currentColor\" stroke-opacity=\".09\" stroke-width=\"1\"/><line x1=\"14\" y1=\"75.0\" x2=\"214\" y2=\"75.0\" stroke=\"currentColor\" stroke-width=\"1.2\"/><path d=\"M210 72.0 L215 75.0 L210 78.0\" stroke=\"currentColor\" stroke-width=\"1.2\"/><text x=\"214.0\" y=\"70.0\" fill=\"currentColor\" stroke=\"none\" font-size=\"10\">x</text><line x1=\"110.0\" y1=\"136\" x2=\"110.0\" y2=\"6\" stroke=\"currentColor\" stroke-width=\"1.2\"/><path d=\"M107.0 11 L110.0 5 L113.0 11\" stroke=\"currentColor\" stroke-width=\"1.2\"/><text x=\"115.0\" y=\"12.0\" fill=\"currentColor\" stroke=\"none\" font-size=\"10\">y</text><line x1=\"36.4\" y1=\"72.5\" x2=\"36.4\" y2=\"77.5\" stroke-width=\"1\"/><text x=\"36.4\" y=\"85.5\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"middle\" font-size=\"9\">−4</text><line x1=\"73.2\" y1=\"72.5\" x2=\"73.2\" y2=\"77.5\" stroke-width=\"1\"/><text x=\"73.2\" y=\"85.5\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"middle\" font-size=\"9\">−2</text><line x1=\"146.8\" y1=\"72.5\" x2=\"146.8\" y2=\"77.5\" stroke-width=\"1\"/><text x=\"146.8\" y=\"85.5\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"middle\" font-size=\"9\">2</text><line x1=\"183.6\" y1=\"72.5\" x2=\"183.6\" y2=\"77.5\" stroke-width=\"1\"/><text x=\"183.6\" y=\"85.5\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"middle\" font-size=\"9\">4</text><line x1=\"107.5\" y1=\"120.6\" x2=\"112.5\" y2=\"120.6\" stroke-width=\"1\"/><text x=\"106.0\" y=\"123.6\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"end\" font-size=\"9\">−4</text><line x1=\"107.5\" y1=\"97.8\" x2=\"112.5\" y2=\"97.8\" stroke-width=\"1\"/><text x=\"106.0\" y=\"100.8\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"end\" font-size=\"9\">−2</text><line x1=\"107.5\" y1=\"52.2\" x2=\"112.5\" y2=\"52.2\" stroke-width=\"1\"/><text x=\"106.0\" y=\"55.2\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"end\" font-size=\"9\">2</text><line x1=\"107.5\" y1=\"29.4\" x2=\"112.5\" y2=\"29.4\" stroke-width=\"1\"/><text x=\"106.0\" y=\"32.4\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"end\" font-size=\"9\">4</text><text x=\"107.0\" y=\"85.0\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"end\" font-size=\"9\">O</text>\n    <line x1=\"110.0\" y1=\"75.0\" x2=\"165.2\" y2=\"75.0\" stroke=\"currentColor\" stroke-dasharray=\"4 4\"/>\n    <line x1=\"110.0\" y1=\"75.0\" x2=\"110.0\" y2=\"40.8\" stroke=\"currentColor\" stroke-dasharray=\"4 4\"/>\n    <circle cx=\"165.2\" cy=\"75.0\" r=\"2.6\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"110.0\" cy=\"40.8\" r=\"2.6\" fill=\"currentColor\" stroke=\"none\"/>\n    <text x=\"171.2\" y=\"68.0\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"start\" font-size=\"10\">A(3, 0)</text>\n    <text x=\"116.0\" y=\"33.8\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"start\" font-size=\"10\">A′</text>\n  </svg>"
      },
      {
        "type": "choice",
        "stem": "如图，正方形 ABCD 的边长为 2，点 E 在边 CD 上，DE = 1。将 △ADE 绕点 A 逆时针旋转 90° 得到 △ABF，连接 EF，则 EF 的长为（ ）",
        "explain": "由旋转的性质得 AE = AF，∠EAF = 90°。在 Rt△ADE 中，AE = √(AD² + DE²) = √(2² + 1²) = √5。所以 △EAF 是等腰直角三角形，EF = √2 · AE = √2 × √5 = √10。",
        "level": 4,
        "options": [
          "√5",
          "√10",
          "3",
          "2√2"
        ],
        "answer": "B",
        "tag": "几何",
        "fig": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 220 150\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" font-family=\"Georgia, serif\" font-size=\"11\"><rect x=\"70\" y=\"40\" width=\"60\" height=\"60\"/><text x=\"62\" y=\"36\" fill=\"currentColor\" stroke=\"none\">A</text><text x=\"134\" y=\"36\" fill=\"currentColor\" stroke=\"none\">B</text><text x=\"134\" y=\"114\" fill=\"currentColor\" stroke=\"none\">C</text><text x=\"62\" y=\"114\" fill=\"currentColor\" stroke=\"none\">D</text><line x1=\"70\" y1=\"100\" x2=\"100\" y2=\"100\" stroke-width=\"2\"/><text x=\"96\" y=\"114\" fill=\"currentColor\" stroke=\"none\">E</text><line x1=\"70\" y1=\"40\" x2=\"100\" y2=\"100\"/><line x1=\"130\" y1=\"40\" x2=\"160\" y2=\"30\"/><line x1=\"70\" y1=\"40\" x2=\"160\" y2=\"30\"/><text x=\"156\" y=\"26\" fill=\"currentColor\" stroke=\"none\">F</text><line x1=\"100\" y1=\"100\" x2=\"160\" y2=\"30\"/></svg>"
      },
      {
        "type": "choice",
        "stem": "将点 (1, −2) 绕原点逆时针旋转 90° 后，得到的点的坐标是（ ）",
        "explain": "点 (x, y) 绕原点逆时针旋转 90° 后得到 (−y, x)。把 x = 1，y = −2 代入，得 (−(−2), 1)，即 (2, 1)。",
        "level": 1,
        "options": [
          "(2, 1)",
          "(−2, −1)",
          "(−2, 1)",
          "(1, 2)"
        ],
        "answer": "A"
      },
      {
        "type": "choice",
        "stem": "正五边形绕它的中心旋转，能与自身重合的最小旋转角度是（ ）",
        "explain": "正 n 边形绕中心旋转 360°/n 的整数倍时能与自身重合，最小旋转角度为 360°/n。正五边形的最小旋转角度为 360° ÷ 5 = 72°。",
        "level": 2,
        "options": [
          "36°",
          "45°",
          "72°",
          "144°"
        ],
        "answer": "C"
      },
      {
        "type": "choice",
        "stem": "将 △ABC 绕点 A 顺时针旋转 60° 得到 △AB′C′，点 B 的对应点为 B′。若 AB = 5，则 BB′ 的长为（ ）",
        "explain": "由旋转的性质得 AB′ = AB = 5，且旋转角 ∠BAB′ = 60°。所以 △ABB′ 是顶角为 60° 的等腰三角形，即等边三角形，故 BB′ = AB = 5。",
        "level": 3,
        "options": [
          "5",
          "10",
          "2.5",
          "5√3"
        ],
        "answer": "A",
        "tag": "几何"
      },
      {
        "type": "choice",
        "stem": "在 Rt△ABC 中，∠C = 90°，AC = 4，BC = 3，将 △ABC 绕点 B 旋转 90° 得到 △A′BC′，连接 AA′，则 AA′ 的长为（ ）",
        "explain": "由勾股定理得 AB = √(4² + 3²) = 5。由旋转的性质得 BA′ = BA = 5，且旋转角 ∠ABA′ = 90°。在 Rt△ABA′ 中，AA′ = √(AB² + BA′²) = √(5² + 5²) = 5√2。",
        "level": 4,
        "options": [
          "5",
          "5√2",
          "7",
          "10"
        ],
        "answer": "B",
        "tag": "几何"
      },
      {
        "type": "fill",
        "stem": "从 6:00 到 6:20，钟面上的分针绕钟面中心旋转了 ______ 度",
        "explain": "钟面一周为 360°，分针 60 分钟旋转一周，每分钟旋转 360° ÷ 60 = 6°。从 6:00 到 6:20 经过 20 分钟，分针旋转了 6° × 20 = 120°。",
        "level": 2,
        "answers": [
          "120",
          "120°"
        ],
        "tag": "趣味"
      }
    ]
  },
  {
    "chapter": 29,
    "questions": [
      {
        "type": "choice",
        "stem": "如图，AB 是 ⊙O 的直径，弦 CD ⊥ AB 于点 E，CD = 8，AE = 2，则 ⊙O 的半径为（ ）",
        "explain": "连接 OC。由垂径定理得 CE = 1/2 CD = 4。设 ⊙O 半径为 r，则 OC = r，OE = OA − AE = r − 2。在 Rt△OCE 中，由勾股定理 r² = 4² + (r − 2)²，即 r² = 16 + r² − 4r + 4，4r = 20，解得 r = 5。",
        "level": 4,
        "options": [
          "4",
          "5",
          "6",
          "2√5"
        ],
        "answer": "B",
        "tag": "几何",
        "fig": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 220 150\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" font-family=\"Georgia, serif\" font-size=\"12\"><circle cx=\"110\" cy=\"75\" r=\"50\"/>\n    <line x1=\"64.2\" y1=\"95\" x2=\"155.8\" y2=\"95\"/>\n    <line x1=\"110\" y1=\"75\" x2=\"110\" y2=\"95\" stroke-dasharray=\"4 4\"/>\n    <path d=\"M110 87 L118 87 L118 95\" stroke-width=\"1.2\"/>\n    <line x1=\"110\" y1=\"75\" x2=\"64.2\" y2=\"95\" stroke=\"currentColor\" stroke-opacity=\".55\" stroke-width=\"1.2\"/><text x=\"81.1\" y=\"86.0\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"end\" font-size=\"9.5\">OA=5</text><text x=\"110.0\" y=\"110.0\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"middle\" font-size=\"9.5\">AB=8</text>\n    <circle cx=\"110\" cy=\"75\" r=\"2.2\" fill=\"currentColor\" stroke=\"none\"/>\n    <circle cx=\"64.2\" cy=\"95\" r=\"2.2\" fill=\"currentColor\" stroke=\"none\"/>\n    <circle cx=\"155.8\" cy=\"95\" r=\"2.2\" fill=\"currentColor\" stroke=\"none\"/>\n    <text x=\"116.0\" y=\"71.0\" fill=\"currentColor\" stroke=\"none\">O</text><text x=\"52.2\" y=\"99.0\" fill=\"currentColor\" stroke=\"none\">A</text><text x=\"159.8\" y=\"99.0\" fill=\"currentColor\" stroke=\"none\">B</text>\n  </svg>"
      },
      {
        "type": "choice",
        "stem": "如图，点 A、B、C 都在 ⊙O 上，∠BAC = 60°，⊙O 的半径为 4，则弦 BC 的长为（ ）",
        "explain": "同弧所对的圆心角等于圆周角的 2 倍，所以 ∠BOC = 2∠BAC = 120°。过 O 作 OD ⊥ BC 于 D，则 ∠BOD = 60°，BD = OB·sin60° = 4 × √3/2 = 2√3，所以 BC = 2BD = 4√3。",
        "level": 4,
        "options": [
          "4",
          "4√3",
          "8",
          "8√3"
        ],
        "answer": "B",
        "tag": "几何",
        "fig": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 220 150\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" font-family=\"Georgia, serif\" font-size=\"12\"><circle cx=\"110\" cy=\"74\" r=\"48\"/>\n    <line x1=\"110\" y1=\"74\" x2=\"68.4\" y2=\"98.0\"/>\n    <line x1=\"110\" y1=\"74\" x2=\"151.6\" y2=\"98.0\"/>\n    <line x1=\"109.99999999999999\" y1=\"26\" x2=\"68.4\" y2=\"98.0\"/>\n    <line x1=\"109.99999999999999\" y1=\"26\" x2=\"151.6\" y2=\"98.0\"/>\n    <path d=\"M123.0 74 A13,13 0 0 0 98.7 80.5\" stroke-width=\"1.2\"/>\n    <text x=\"98.0\" y=\"37.0\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"end\" font-size=\"9.5\">60°</text>\n    <circle cx=\"110\" cy=\"74\" r=\"2.2\" fill=\"currentColor\" stroke=\"none\"/>\n    <text x=\"116.0\" y=\"69.0\" fill=\"currentColor\" stroke=\"none\">O</text><text x=\"56.4\" y=\"103.0\" fill=\"currentColor\" stroke=\"none\">A</text><text x=\"155.6\" y=\"103.0\" fill=\"currentColor\" stroke=\"none\">B</text><text x=\"106.0\" y=\"20.0\" fill=\"currentColor\" stroke=\"none\">C</text>\n  </svg>"
      },
      {
        "type": "choice",
        "stem": "三角形的外心是（ ）",
        "explain": "三角形外心到三角形三个顶点的距离相等，是三边垂直平分线的交点；三条角平分线的交点是三角形的内心。",
        "level": 1,
        "options": [
          "三条中线的交点",
          "三条高线的交点",
          "三边垂直平分线的交点",
          "三条角平分线的交点"
        ],
        "answer": "C"
      },
      {
        "type": "choice",
        "stem": "四边形 ABCD 内接于 ⊙O，若 ∠B = 65°，则 ∠D 的度数为（ ）",
        "explain": "圆内接四边形的对角互补，所以 ∠B + ∠D = 180°，∠D = 180° − 65° = 115°。",
        "level": 2,
        "options": [
          "65°",
          "115°",
          "25°",
          "125°"
        ],
        "answer": "B",
        "tag": "几何"
      },
      {
        "type": "choice",
        "stem": "已知一个扇形的弧长为 6π cm，面积为 15π cm²，则这个扇形的半径是（ ）",
        "explain": "扇形面积公式 S = 1/2 lr（l 为弧长，r 为半径）。由 15π = 1/2 × 6π × r，得 3πr = 15π，所以 r = 5 cm。",
        "level": 3,
        "options": [
          "5 cm",
          "3 cm",
          "10 cm",
          "6 cm"
        ],
        "answer": "A"
      },
      {
        "type": "choice",
        "stem": "在半径为 4 的 ⊙O 中，弦 AB = 4√2，点 C 是 ⊙O 上一点（不与 A、B 重合），则 ∠ACB 的度数为（ ）",
        "explain": "连接 OA、OB。因为 OA = OB = 4，AB = 4√2，所以 OA² + OB² = 16 + 16 = 32 = AB²，故 ∠AOB = 90°。当点 C 在优弧 AB 上时，∠ACB 所对弧为 AB，∠ACB = 1/2 ∠AOB = 45°；当点 C 在劣弧 AB 上时，∠ACB 所对弧为优弧 AB，∠ACB = 1/2 × (360° − 90°) = 135°。所以 ∠ACB 的度数为 45° 或 135°。",
        "level": 4,
        "options": [
          "45°",
          "135°",
          "45° 或 135°",
          "60° 或 120°"
        ],
        "answer": "C",
        "tag": "几何"
      },
      {
        "type": "fill",
        "stem": "一个扇形的圆心角为 120°，半径为 3，则这个扇形的面积为 ______π",
        "explain": "扇形面积 S = (n/360) × πr²，其中 n = 120，r = 3。所以 S = (120/360) × π × 3² = 1/3 × 9π = 3π。",
        "level": 2,
        "answers": [
          "3",
          "3π"
        ]
      }
    ]
  },
  {
    "chapter": 30,
    "questions": [
      {
        "type": "choice",
        "stem": "如图，在 Rt△ABC 中，∠C = 90°，AC = 3，BC = 4。以点 C 为圆心、r 为半径作 ⊙C，当 ⊙C 与斜边 AB 相切时，r 的值为（ ）",
        "explain": "⊙C 与 AB 相切时，圆心 C 到 AB 的距离等于半径 r。由面积法：1/2 × AC × BC = 1/2 × AB × d，且 AB = √(3² + 4²) = 5，所以 d = (3 × 4) / 5 = 12/5，即 r = 12/5。",
        "level": 4,
        "options": [
          "12/5",
          "3",
          "4",
          "5"
        ],
        "answer": "A",
        "tag": "几何",
        "fig": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 220 150\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" font-family=\"Georgia, serif\" font-size=\"12\"><circle cx=\"110\" cy=\"66\" r=\"36\"/>\n    <line x1=\"24\" y1=\"106.4\" x2=\"196\" y2=\"106.4\"/>\n    <line x1=\"110\" y1=\"66\" x2=\"110\" y2=\"106.4\" stroke-dasharray=\"4 4\"/>\n    <circle cx=\"110\" cy=\"66\" r=\"2.2\" fill=\"currentColor\" stroke=\"none\"/>\n    <circle cx=\"110.0\" cy=\"106.4\" r=\"2.6\" fill=\"currentColor\" stroke=\"none\"/><text x=\"117.0\" y=\"89.2\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"start\" font-size=\"9.5\">d=2.4</text><text x=\"144.0\" y=\"60.0\" fill=\"currentColor\" stroke=\"none\" text-anchor=\"start\" font-size=\"9.5\">r=2.4</text>\n    <text x=\"115.0\" y=\"61.0\" fill=\"currentColor\" stroke=\"none\">O</text><text x=\"198.0\" y=\"110.4\" fill=\"currentColor\" stroke=\"none\">l</text>\n  </svg>"
      },
      {
        "type": "choice",
        "stem": "在 Rt△ABC 中，∠C = 90°，AC = 6，BC = 8，则 △ABC 内切圆的半径为（ ）",
        "explain": "斜边 AB = √(6² + 8²) = 10。直角三角形内切圆半径 r = (a + b − c) / 2 = (6 + 8 − 10) / 2 = 2。（也可由面积法：1/2 × 6 × 8 = 1/2 × r × (6 + 8 + 10)，解得 r = 2。）",
        "level": 4,
        "options": [
          "1",
          "2",
          "2.5",
          "3"
        ],
        "answer": "B",
        "tag": "几何"
      },
      {
        "type": "choice",
        "stem": "若直线 l 与 ⊙O 相切，⊙O 的半径为 6，则圆心 O 到直线 l 的距离为（ ）",
        "explain": "直线与圆相切时，圆心到直线的距离等于圆的半径，所以距离为 6。",
        "level": 1,
        "options": [
          "3",
          "6",
          "12",
          "不能确定"
        ],
        "answer": "B"
      },
      {
        "type": "choice",
        "stem": "一个正多边形的中心角为 45°，则这个正多边形的边数是（ ）",
        "explain": "正 n 边形的中心角为 360°/n。由 360°/n = 45° 得 n = 360 ÷ 45 = 8，所以这个正多边形是正八边形。",
        "level": 2,
        "options": [
          "6",
          "8",
          "10",
          "12"
        ],
        "answer": "B"
      },
      {
        "type": "choice",
        "stem": "在 Rt△ABC 中，∠C = 90°，AC = 9，BC = 12，则 △ABC 的内切圆半径为（ ）",
        "explain": "由勾股定理得斜边 AB = √(9² + 12²) = 15。直角三角形内切圆半径 r = (两条直角边之和 − 斜边) ÷ 2 = (9 + 12 − 15) ÷ 2 = 3。",
        "level": 3,
        "options": [
          "3",
          "4",
          "2.5",
          "6"
        ],
        "answer": "A",
        "tag": "几何"
      },
      {
        "type": "choice",
        "stem": "PA 切 ⊙O 于点 A，AB 是 ⊙O 的一条弦，若 ∠PAB = 40°，则 ∠AOB 的度数为（ ）",
        "explain": "因为 PA 切 ⊙O 于点 A，所以 OA ⊥ PA，∠OAP = 90°，从而 ∠OAB = 90° − ∠PAB = 90° − 40° = 50°。又 OA = OB，所以 ∠OBA = ∠OAB = 50°，在 △OAB 中，∠AOB = 180° − 50° − 50° = 80°。",
        "level": 3,
        "options": [
          "40°",
          "80°",
          "100°",
          "140°"
        ],
        "answer": "B",
        "tag": "几何"
      },
      {
        "type": "fill",
        "stem": "PA、PB 分别切 ⊙O 于点 A、B，若 ∠APB = 50°，则 ∠AOB = ______°",
        "explain": "由切线性质得 OA ⊥ PA，OB ⊥ PB，所以 ∠OAP = ∠OBP = 90°。在四边形 OAPB 中，∠AOB = 360° − 90° − 90° − 50° = 130°。",
        "level": 2,
        "answers": [
          "130",
          "130°"
        ]
      }
    ]
  }
];
