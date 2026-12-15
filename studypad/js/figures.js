// 数学配图 SVG 生成器：题目生成器与静态题库补图共用。
// 所有图形 viewBox 220x150，线条/文字用 currentColor；坐标图带刻度数字。
const W = 220;
const H = 150;
const PAD = 18;
const HEAD = 'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 150" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" font-family="Georgia, serif" font-size="12"';

function wrap(inner) {
  return `<svg ${HEAD}>${inner}</svg>`;
}

const numLabel = v => String(Number(v.toFixed(2))).replace('-', '−');

function txt(x, y, s, anchor, size) {
  return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" fill="currentColor" stroke="none"${anchor ? ` text-anchor="${anchor}"` : ''}${size ? ` font-size="${size}"` : ''}>${s}</text>`;
}

function dot(x, y, r = 2.6) {
  return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="currentColor" stroke="none"/>`;
}

function pointLabel(px, py, text, size = 10) {
  const w = text.length * (size * 0.62);
  let lx = px + 6;
  let anchor = 'start';
  if (lx + w > W - 4) { lx = px - 6; anchor = 'end'; }
  const ly = py - 7 < 12 ? py + 13 : py - 7;
  return txt(lx, ly, text, anchor, size);
}

// 坐标平面：网格 + 坐标轴 + 刻度数字
function plane(xMin, xMax, yMin, yMax) {
  const mapX = x => PAD + ((x - xMin) / (xMax - xMin)) * (W - PAD * 2);
  const mapY = y => H - PAD - ((y - yMin) / (yMax - yMin)) * (H - PAD * 2);
  let inner = '';
  const niceStep = range => {
    const raw = Math.max(range, 1e-6) / 6;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const norm = raw / mag;
    const s = norm <= 1.1 ? 1 : norm <= 2.5 ? 2 : norm <= 6 ? 5 : 10;
    return s * mag;
  };
  const xStep = niceStep(xMax - xMin);
  const yStep = niceStep(yMax - yMin);
  const hasXAxis = yMin <= 0 && yMax >= 0;
  const hasYAxis = xMin <= 0 && xMax >= 0;
  const axisY = hasXAxis ? mapY(0) : H - PAD;
  const axisX = hasYAxis ? mapX(0) : PAD;
  // 网格
  for (let x = Math.ceil(xMin / xStep) * xStep; x <= xMax + 1e-9; x += xStep) {
    if (Math.abs(x) < 1e-9) continue;
    const px = mapX(x);
    inner += `<line x1="${px.toFixed(1)}" y1="${PAD}" x2="${px.toFixed(1)}" y2="${H - PAD}" stroke="currentColor" stroke-opacity=".09" stroke-width="1"/>`;
  }
  for (let y = Math.ceil(yMin / yStep) * yStep; y <= yMax + 1e-9; y += yStep) {
    if (Math.abs(y) < 1e-9) continue;
    const py = mapY(y);
    inner += `<line x1="${PAD}" y1="${py.toFixed(1)}" x2="${W - PAD}" y2="${py.toFixed(1)}" stroke="currentColor" stroke-opacity=".09" stroke-width="1"/>`;
  }
  // 坐标轴
  if (hasXAxis) {
    inner += `<line x1="${PAD - 4}" y1="${axisY.toFixed(1)}" x2="${W - 6}" y2="${axisY.toFixed(1)}" stroke="currentColor" stroke-width="1.2"/>`;
    inner += `<path d="M${W - 10} ${(axisY - 3).toFixed(1)} L${W - 5} ${axisY.toFixed(1)} L${W - 10} ${(axisY + 3).toFixed(1)}" stroke="currentColor" stroke-width="1.2"/>`;
    inner += txt(W - 6, axisY - 5, 'x', null, 10);
  }
  if (hasYAxis) {
    inner += `<line x1="${axisX.toFixed(1)}" y1="${H - PAD + 4}" x2="${axisX.toFixed(1)}" y2="6" stroke="currentColor" stroke-width="1.2"/>`;
    inner += `<path d="M${(axisX - 3).toFixed(1)} 11 L${axisX.toFixed(1)} 5 L${(axisX + 3).toFixed(1)} 11" stroke="currentColor" stroke-width="1.2"/>`;
    inner += txt(axisX + 5, 12, 'y', null, 10);
  }
  // 刻度与数字
  for (let x = Math.ceil(xMin / xStep) * xStep; x <= xMax + 1e-9; x += xStep) {
    if (Math.abs(x) < 1e-9) continue;
    const px = mapX(x);
    if (px < PAD + 2 || px > W - 8) continue;
    inner += `<line x1="${px.toFixed(1)}" y1="${(axisY - 2.5).toFixed(1)}" x2="${px.toFixed(1)}" y2="${(axisY + 2.5).toFixed(1)}" stroke-width="1"/>`;
    const ly = hasXAxis ? axisY + 10.5 : H - 4;
    inner += txt(px, ly, numLabel(x), 'middle', 9);
  }
  for (let y = Math.ceil(yMin / yStep) * yStep; y <= yMax + 1e-9; y += yStep) {
    if (Math.abs(y) < 1e-9) continue;
    const py = mapY(y);
    if (py < 13 || py > H - PAD + 1) continue;
    inner += `<line x1="${(axisX - 2.5).toFixed(1)}" y1="${py.toFixed(1)}" x2="${(axisX + 2.5).toFixed(1)}" y2="${py.toFixed(1)}" stroke-width="1"/>`;
    const lx = hasYAxis ? axisX - 4 : PAD - 2;
    inner += txt(lx, py + 3, numLabel(y), 'end', 9);
  }
  if (hasXAxis && hasYAxis) inner += txt(axisX - 3, axisY + 10, 'O', 'end', 9);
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
    d += `${pen ? 'L' : 'M'}${mapX(x).toFixed(1)} ${mapY(y).toFixed(1)} `;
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

export function figHyperbola(k = 6, opts = {}) {
  const range = 5;
  const { mapX, mapY, inner } = plane(-range, range, -range, range);
  let extra = '';
  if (opts.point && Number.isFinite(opts.point.x) && Number.isFinite(opts.point.y)) {
    const { x, y } = opts.point;
    if (Math.abs(x) <= range && Math.abs(y) <= range) {
      const px = mapX(x), py = mapY(y);
      extra = `<line x1="${px.toFixed(1)}" y1="${py.toFixed(1)}" x2="${px.toFixed(1)}" y2="${mapY(0).toFixed(1)}" stroke="currentColor" stroke-dasharray="3 3" stroke-opacity=".6"/>
        <line x1="${px.toFixed(1)}" y1="${py.toFixed(1)}" x2="${mapX(0).toFixed(1)}" y2="${py.toFixed(1)}" stroke="currentColor" stroke-dasharray="3 3" stroke-opacity=".6"/>
        ${dot(px, py)}${pointLabel(px, py, `(${numLabel(x)}, ${numLabel(y)})`)}`;
    }
  }
  const d = curvePath(x => k / x, -range, range, -range, range, mapX, mapY, 240);
  return wrap(`${inner}<path d="${d}" stroke-width="2"/>${extra}`);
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
    ${pointLabel(ax, ay, `A(${numLabel(x)}, ${numLabel(y)})`)}
    ${pointLabel(bx, by, 'A′')}
  `);
}

export function figCircleChord(opts = {}) {
  const cx = 110, cy = 75, r = 50;
  const dy = 20;
  const dx = Math.sqrt(r * r - dy * dy);
  const ay = cy + dy;
  const ax = cx - dx, bx = cx + dx;
  let extra = '';
  if (opts.r != null || opts.chord != null) {
    extra += `<line x1="${cx}" y1="${cy}" x2="${ax.toFixed(1)}" y2="${ay}" stroke="currentColor" stroke-opacity=".55" stroke-width="1.2"/>`;
  }
  if (opts.r != null) {
    const mx = (cx + ax) / 2, my = (cy + ay) / 2;
    extra += txt(mx - 6, my + 1, `OA=${numLabel(opts.r)}`, 'end', 9.5);
  }
  if (opts.chord != null) {
    extra += txt(cx, ay + 15, `AB=${numLabel(opts.chord)}`, 'middle', 9.5);
  }
  return wrap(`<circle cx="${cx}" cy="${cy}" r="${r}"/>
    <line x1="${ax.toFixed(1)}" y1="${ay}" x2="${bx.toFixed(1)}" y2="${ay}"/>
    <line x1="${cx}" y1="${cy}" x2="${cx}" y2="${ay}" stroke-dasharray="4 4"/>
    <path d="M${cx} ${ay - 8} L${cx + 8} ${ay - 8} L${cx + 8} ${ay}" stroke-width="1.2"/>
    ${extra}
    <circle cx="${cx}" cy="${cy}" r="2.2" fill="currentColor" stroke="none"/>
    <circle cx="${ax.toFixed(1)}" cy="${ay}" r="2.2" fill="currentColor" stroke="none"/>
    <circle cx="${bx.toFixed(1)}" cy="${ay}" r="2.2" fill="currentColor" stroke="none"/>
    ${txt(cx + 6, cy - 4, 'O')}${txt(ax - 12, ay + 4, 'A')}${txt(bx + 4, ay + 4, 'B')}
  `);
}

export function figInscribedAngle(opts = {}) {
  const cx = 110, cy = 74, r = 48;
  const pt = deg => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)];
  // SVG 中 y 向下：A、B 在下半圆，C 在正上方，∠ACB 对着弧 AB
  const [ax, ay] = pt(150);
  const [bx, by] = pt(30);
  const [qx, qy] = pt(270);
  let extra = '';
  if (opts.inscribed != null) {
    extra += txt(qx - 12, qy + 11, `${numLabel(opts.inscribed)}°`, 'end', 9.5);
  }
  return wrap(`<circle cx="${cx}" cy="${cy}" r="${r}"/>
    <line x1="${cx}" y1="${cy}" x2="${ax.toFixed(1)}" y2="${ay.toFixed(1)}"/>
    <line x1="${cx}" y1="${cy}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}"/>
    <line x1="${qx}" y1="${qy}" x2="${ax.toFixed(1)}" y2="${ay.toFixed(1)}"/>
    <line x1="${qx}" y1="${qy}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}"/>
    <path d="M${(cx + 13).toFixed(1)} ${cy} A13,13 0 0 0 ${(cx - 11.3).toFixed(1)} ${(cy + 6.5).toFixed(1)}" stroke-width="1.2"/>
    ${extra}
    <circle cx="${cx}" cy="${cy}" r="2.2" fill="currentColor" stroke="none"/>
    ${txt(cx + 6, cy - 5, 'O')}${txt(ax - 12, ay + 5, 'A')}${txt(bx + 4, by + 5, 'B')}${txt(qx - 4, qy - 6, 'C')}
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

export function figTangent(opts = {}) {
  const ox = 94, oy = 82, r = 36;
  const deg = -68;
  const ax = ox + r * Math.cos((deg * Math.PI) / 180);
  const ay = oy + r * Math.sin((deg * Math.PI) / 180);
  const tx = -Math.sin((deg * Math.PI) / 180);
  const ty = Math.cos((deg * Math.PI) / 180);
  const px = ax + tx * 72, py = ay + ty * 72;
  let extra = '';
  if (opts.leg != null) {
    const mx = (ax + px) / 2, my = (ay + py) / 2;
    extra += txt(mx - 2, my - 8, `PA=${numLabel(opts.leg)}`, 'middle', 9.5);
  }
  if (opts.r != null) {
    const mx = (ox + ax) / 2, my = (oy + ay) / 2;
    extra += txt(mx - 14, my + 10, `OA=${numLabel(opts.r)}`, 'middle', 9.5);
  }
  return wrap(`<circle cx="${ox}" cy="${oy}" r="${r}"/>
    <line x1="${ax.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${px.toFixed(1)}" y2="${py.toFixed(1)}"/>
    <line x1="${ox}" y1="${oy}" x2="${ax.toFixed(1)}" y2="${ay.toFixed(1)}"/>
    <line x1="${ox}" y1="${oy}" x2="${px.toFixed(1)}" y2="${py.toFixed(1)}" stroke-dasharray="4 4"/>
    <path d="M${(ax - tx * 7).toFixed(1)} ${(ay - ty * 7).toFixed(1)}" stroke="currentColor" stroke-width="1.2"/>
    ${extra}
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
  const a0 = -90 * Math.PI / 180, a1 = (-90 + 360 / n) * Math.PI / 180;
  const ar = 15;
  const p0 = [cx + ar * Math.cos(a0), cy + ar * Math.sin(a0)];
  const p1 = [cx + ar * Math.cos(a1), cy + ar * Math.sin(a1)];
  const large = 360 / n > 180 ? 1 : 0;
  return wrap(`<polygon points="${poly}"/>
    <circle cx="${cx}" cy="${cy}" r="${ri.toFixed(1)}" stroke-dasharray="4 4"/>
    <line x1="${cx}" y1="${cy}" x2="${pts[0][0].toFixed(1)}" y2="${pts[0][1].toFixed(1)}" stroke-width="1.2"/>
    <line x1="${cx}" y1="${cy}" x2="${pts[1][0].toFixed(1)}" y2="${pts[1][1].toFixed(1)}" stroke-width="1.2"/>
    <path d="M${p0[0].toFixed(1)} ${p0[1].toFixed(1)} A${ar},${ar} 0 ${large} 1 ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}" stroke-width="1.2"/>
    <circle cx="${cx}" cy="${cy}" r="2.2" fill="currentColor" stroke="none"/>
    ${txt(cx + 5, cy + 12, 'O')}
  `);
}

export function figLineCircle({ relation = 'intersect', r, d } = {}) {
  if (typeof arguments[0] === 'string') relation = arguments[0];
  const cx = 110, cy = 66, rr = 36;
  const dist = d != null ? Math.min(64, Math.max(12, d * (rr / Math.max(r || 6, 1)) * 0.9 + 8)) : relation === 'intersect' ? 24 : relation === 'tangent' ? rr : rr + 20;
  const rel = r != null && d != null ? (d < r ? 'intersect' : d === r ? 'tangent' : 'separate') : relation;
  const ly = cy + dist;
  let extra = '';
  if (rel === 'intersect') {
    const half = Math.sqrt(Math.max(0, rr * rr - dist * dist));
    extra += dot(cx - half, ly) + dot(cx + half, ly);
  } else if (rel === 'tangent') {
    extra += dot(cx, ly);
  }
  if (d != null) extra += txt(cx + 7, (cy + ly) / 2 + 3, `d=${numLabel(d)}`, 'start', 9.5);
  if (r != null) extra += txt(cx + rr - 2, cy - 6, `r=${numLabel(r)}`, 'start', 9.5);
  return wrap(`<circle cx="${cx}" cy="${cy}" r="${rr}"/>
    <line x1="24" y1="${ly.toFixed(1)}" x2="196" y2="${ly.toFixed(1)}"/>
    <line x1="${cx}" y1="${cy}" x2="${cx}" y2="${ly.toFixed(1)}" stroke-dasharray="4 4"/>
    <circle cx="${cx}" cy="${cy}" r="2.2" fill="currentColor" stroke="none"/>
    ${extra}
    ${txt(cx + 5, cy - 5, 'O')}${txt(198, ly + 4, 'l')}
  `);
}
