// 数学配图 SVG 生成器：题目生成器与静态题库补图共用。
// 所有图形 viewBox 220x150，线条/文字用 currentColor，适配浅色深色主题。
const W = 220;
const H = 150;
const PAD = 18;
const HEAD = 'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 150" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" font-family="Georgia, serif" font-size="12"';

function wrap(inner) {
  return `<svg ${HEAD}>${inner}</svg>`;
}

function txt(x, y, s, anchor) {
  return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" fill="currentColor" stroke="none"${anchor ? ` text-anchor="${anchor}"` : ''}>${s}</text>`;
}

function dot(x, y, r = 2.6) {
  return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="currentColor" stroke="none"/>`;
}

// 坐标平面基础部分
function plane(xMin, xMax, yMin, yMax) {
  const mapX = x => PAD + ((x - xMin) / (xMax - xMin)) * (W - PAD * 2);
  const mapY = y => H - PAD - ((y - yMin) / (yMax - yMin)) * (H - PAD * 2);
  let inner = '';
  const span = Math.max(xMax - xMin, yMax - yMin);
  const step = span <= 8 ? 1 : span <= 16 ? 2 : 5;
  for (let x = Math.ceil(xMin / step) * step; x <= xMax; x += step) {
    if (x === 0) continue;
    inner += `<line x1="${mapX(x).toFixed(1)}" y1="${PAD}" x2="${mapX(x).toFixed(1)}" y2="${H - PAD}" stroke="currentColor" stroke-opacity=".1" stroke-width="1"/>`;
  }
  for (let y = Math.ceil(yMin / step) * step; y <= yMax; y += step) {
    if (y === 0) continue;
    inner += `<line x1="${PAD}" y1="${mapY(y).toFixed(1)}" x2="${W - PAD}" y2="${mapY(y).toFixed(1)}" stroke="currentColor" stroke-opacity=".1" stroke-width="1"/>`;
  }
  if (yMin <= 0 && yMax >= 0) {
    const yy = mapY(0);
    inner += `<line x1="${PAD - 4}" y1="${yy.toFixed(1)}" x2="${W - 6}" y2="${yy.toFixed(1)}" stroke="currentColor" stroke-width="1.2"/>`;
    inner += `<path d="M${W - 10} ${(yy - 3).toFixed(1)} L${W - 5} ${yy.toFixed(1)} L${W - 10} ${(yy + 3).toFixed(1)}" stroke="currentColor" stroke-width="1.2"/>`;
    inner += txt(W - 6, yy - 6, 'x');
  }
  if (xMin <= 0 && xMax >= 0) {
    const xx = mapX(0);
    inner += `<line x1="${xx.toFixed(1)}" y1="${H - PAD + 4}" x2="${xx.toFixed(1)}" y2="6" stroke="currentColor" stroke-width="1.2"/>`;
    inner += `<path d="M${(xx - 3).toFixed(1)} 11 L${xx.toFixed(1)} 5 L${(xx + 3).toFixed(1)} 11" stroke="currentColor" stroke-width="1.2"/>`;
    inner += txt(xx + 6, 13, 'y');
  }
  return { mapX, mapY, inner };
}

function curvePath(fn, xMin, xMax, yMin, yMax, mapX, mapY, points = 160) {
  let d = '';
  let pen = false;
  const limitHi = yMax + (yMax - yMin);
  const limitLo = yMin - (yMax - yMin);
  for (let i = 0; i <= points; i++) {
    const x = xMin + ((xMax - xMin) * i) / points;
    let y;
    try { y = fn(x); } catch { y = NaN; }
    if (!Number.isFinite(y) || y > limitHi || y < limitLo) { pen = false; continue; }
    const px = mapX(x).toFixed(1);
    const py = mapY(y).toFixed(1);
    d += `${pen ? 'L' : 'M'}${px} ${py} `;
    pen = true;
  }
  return d.trim();
}

export function figParabola({ a = 1, b = 0, c = 0, fn = null, xMin: xa, xMax: xb, yMin: ya, yMax: yb } = {}) {
  const f = fn || (x => a * x * x + b * x + c);
  let xMin, xMax;
  if (fn) {
    xMin = xa ?? -3;
    xMax = xb ?? 3;
  } else {
    const h = -b / (2 * a);
    xMin = xa ?? Math.floor(h) - 4;
    xMax = xb ?? Math.ceil(h) + 4;
  }
  const samples = [];
  for (let i = 0; i <= 60; i++) samples.push(f(xMin + ((xMax - xMin) * i) / 60));
  let yMin = ya ?? Math.min(0, ...samples);
  let yMax = yb ?? Math.max(0, ...samples);
  const padY = Math.max(0.8, (yMax - yMin) * 0.12);
  yMin -= padY;
  yMax += padY;
  const { mapX, mapY, inner } = plane(xMin, xMax, yMin, yMax);
  const d = curvePath(f, xMin, xMax, yMin, yMax, mapX, mapY, 200);
  return wrap(`${inner}<path d="${d}" stroke-width="2"/>`);
}

export function figHyperbola(k = 6) {
  const range = 5;
  const { mapX, mapY, inner } = plane(-range, range, -range, range);
  const f = x => k / x;
  const d = curvePath(f, -range, range, -range, range, mapX, mapY, 240);
  return wrap(`${inner}<path d="${d}" stroke-width="2"/>`);
}

export function figPointRotation({ x, y, rx, ry } = {}) {
  const m = Math.max(4, Math.abs(x || 0), Math.abs(y || 0), Math.abs(rx || 0), Math.abs(ry || 0)) + 1;
  const { mapX, mapY, inner } = plane(-m, m, -m, m);
  const ox = mapX(0), oy = mapY(0);
  const ax = mapX(x), ay = mapY(y), bx = mapX(rx), by = mapY(ry);
  return wrap(`${inner}
    <line x1="${ox.toFixed(1)}" y1="${oy.toFixed(1)}" x2="${ax.toFixed(1)}" y2="${ay.toFixed(1)}" stroke="currentColor" stroke-dasharray="4 4"/>
    <line x1="${ox.toFixed(1)}" y1="${oy.toFixed(1)}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}" stroke="currentColor" stroke-dasharray="4 4"/>
    ${dot(ax, ay)}${dot(bx, by)}
    ${txt(ax + 5, ay - 5, 'A')}${txt(bx + 5, by - 5, 'A′')}${txt(ox + 5, oy + 12, 'O')}
  `);
}

export function figCircleChord() {
  const cx = 110, cy = 75, r = 50;
  const dy = 20;
  const dx = Math.sqrt(r * r - dy * dy);
  const ay = cy + dy;
  const ax = cx - dx, bx = cx + dx;
  return wrap(`<circle cx="${cx}" cy="${cy}" r="${r}"/>
    <line x1="${ax.toFixed(1)}" y1="${ay}" x2="${bx.toFixed(1)}" y2="${ay}"/>
    <line x1="${cx}" y1="${cy}" x2="${cx}" y2="${ay}" stroke-dasharray="4 4"/>
    <path d="M${cx} ${ay - 8} L${cx + 8} ${ay - 8} L${cx + 8} ${ay}" stroke-width="1.2"/>
    <circle cx="${cx}" cy="${cy}" r="2.2" fill="currentColor" stroke="none"/>
    <circle cx="${ax.toFixed(1)}" cy="${ay}" r="2.2" fill="currentColor" stroke="none"/>
    <circle cx="${bx.toFixed(1)}" cy="${ay}" r="2.2" fill="currentColor" stroke="none"/>
    ${txt(cx + 6, cy - 4, 'O')}${txt(ax - 12, ay + 4, 'A')}${txt(bx + 4, ay + 4, 'B')}
  `);
}

export function figInscribedAngle() {
  const cx = 110, cy = 78, r = 48;
  const pt = deg => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)];
  const [ax, ay] = pt(210);
  const [bx, by] = pt(330);
  const [px, py] = pt(270);
  const [qx, qy] = pt(90);
  return wrap(`<circle cx="${cx}" cy="${cy}" r="${r}"/>
    <line x1="${cx}" y1="${cy}" x2="${ax.toFixed(1)}" y2="${ay.toFixed(1)}"/>
    <line x1="${cx}" y1="${cy}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}"/>
    <line x1="${qx}" y1="${qy}" x2="${ax.toFixed(1)}" y2="${ay.toFixed(1)}"/>
    <line x1="${qx}" y1="${qy}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}"/>
    <circle cx="${cx}" cy="${cy}" r="2.2" fill="currentColor" stroke="none"/>
    ${txt(cx + 5, cy + 12, 'O')}${txt(ax - 12, ay + 4, 'A')}${txt(bx + 4, by + 4, 'B')}${txt(qx - 4, qy - 6, 'C')}
  `);
}

export function figDiameterTriangle() {
  const cx = 110, cy = 75, r = 48;
  const deg = -52;
  const cxp = cx + r * Math.cos((deg * Math.PI) / 180);
  const cyp = cy + r * Math.sin((deg * Math.PI) / 180);
  const ax = cx - r, bx = cx + r;
  return wrap(`<circle cx="${cx}" cy="${cy}" r="${r}"/>
    <line x1="${ax}" y1="${cy}" x2="${bx}" y2="${cy}"/>
    <line x1="${ax}" y1="${cy}" x2="${cxp.toFixed(1)}" y2="${cyp.toFixed(1)}"/>
    <line x1="${bx}" y1="${cy}" x2="${cxp.toFixed(1)}" y2="${cyp.toFixed(1)}"/>
    <circle cx="${cx}" cy="${cy}" r="2.2" fill="currentColor" stroke="none"/>
    ${txt(ax - 12, cy + 4, 'A')}${txt(bx + 4, cy + 4, 'B')}${txt(cxp + 4, cyp - 5, 'C')}${txt(cx + 4, cy + 12, 'O')}
  `);
}

export function figTangent() {
  const ox = 94, oy = 82, r = 36;
  const deg = -68;
  const ax = ox + r * Math.cos((deg * Math.PI) / 180);
  const ay = oy + r * Math.sin((deg * Math.PI) / 180);
  const tx = -Math.sin((deg * Math.PI) / 180);
  const ty = Math.cos((deg * Math.PI) / 180);
  const px = ax + tx * 72, py = ay + ty * 72;
  return wrap(`<circle cx="${ox}" cy="${oy}" r="${r}"/>
    <line x1="${ax.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${px.toFixed(1)}" y2="${py.toFixed(1)}"/>
    <line x1="${ox}" y1="${oy}" x2="${ax.toFixed(1)}" y2="${ay.toFixed(1)}"/>
    <line x1="${ox}" y1="${oy}" x2="${px.toFixed(1)}" y2="${py.toFixed(1)}" stroke-dasharray="4 4"/>
    <circle cx="${ox}" cy="${oy}" r="2.2" fill="currentColor" stroke="none"/>
    <circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="2.2" fill="currentColor" stroke="none"/>
    <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="2.2" fill="currentColor" stroke="none"/>
    ${txt(ox + 5, oy + 12, 'O')}${txt(ax - 4, ay - 6, 'A')}${txt(px + 5, py - 4, 'P')}
  `);
}

export function figSector() {
  const cx = 110, cy = 78, r = 48;
  const pt = deg => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)];
  const [ax, ay] = pt(205);
  const [bx, by] = pt(335);
  return wrap(`<circle cx="${cx}" cy="${cy}" r="${r}" stroke-opacity=".45"/>
    <path d="M${cx} ${cy} L${ax.toFixed(1)} ${ay.toFixed(1)} A${r},${r} 0 0 1 ${bx.toFixed(1)} ${by.toFixed(1)} Z" fill="rgba(30,107,82,.14)" stroke="currentColor"/>
    <circle cx="${cx}" cy="${cy}" r="2.2" fill="currentColor" stroke="none"/>
    ${txt(cx + 5, cy - 5, 'O')}${txt(ax - 12, ay + 6, 'A')}${txt(bx + 4, by + 6, 'B')}
  `);
}

export function figRegularPolygon(n = 6) {
  const cx = 110, cy = 75, r = 46;
  const pts = [];
  for (let i = 0; i < n; i++) {
    const deg = -90 + (360 * i) / n;
    pts.push([cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)]);
  }
  const poly = pts.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const ri = r * Math.cos(Math.PI / n);
  return wrap(`<polygon points="${poly}"/>
    <circle cx="${cx}" cy="${cy}" r="${ri.toFixed(1)}" stroke-dasharray="4 4"/>
    <circle cx="${cx}" cy="${cy}" r="2.2" fill="currentColor" stroke="none"/>
    ${txt(cx + 5, cy + 12, 'O')}
  `);
}

export function figLineCircle(relation = 'intersect') {
  const cx = 110, cy = 68, r = 38;
  const d = relation === 'intersect' ? 24 : relation === 'tangent' ? r : r + 22;
  const ly = cy + d;
  return wrap(`<circle cx="${cx}" cy="${cy}" r="${r}"/>
    <line x1="24" y1="${ly}" x2="196" y2="${ly}"/>
    <line x1="${cx}" y1="${cy}" x2="${cx}" y2="${ly}" stroke-dasharray="4 4"/>
    <circle cx="${cx}" cy="${cy}" r="2.2" fill="currentColor" stroke="none"/>
    ${txt(cx + 5, cy - 5, 'O')}${txt(198, ly + 4, 'l')}${txt(cx + 5, (cy + ly) / 2 + 4, 'd')}
  `);
}
