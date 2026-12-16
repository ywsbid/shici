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

// ============================================================
// 进阶配图：通用绘制工具 + 带点/线/交点的函数图 + 几何旋转预设
// ============================================================
function sLine(x1, y1, x2, y2, o = {}) {
  return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"${o.dash ? ' stroke-dasharray="4 4"' : ''}${o.op != null ? ` stroke-opacity="${o.op}"` : ''}${o.w != null ? ` stroke-width="${o.w}"` : ''}/>`;
}

function sPoly(pts, o = {}) {
  const s = pts.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  return `<polygon points="${s}"${o.fill ? ` fill="${o.fill}"` : ''}${o.dash ? ' stroke-dasharray="4 4"' : ''}${o.w != null ? ` stroke-width="${o.w}"` : ''}/>`;
}

function sPath(pts, closed = false, o = {}) {
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ') + (closed ? ' Z' : '');
  return `<path d="${d}"${o.fill ? ` fill="${o.fill}"` : ''}${o.dash ? ' stroke-dasharray="4 4"' : ''}${o.w != null ? ` stroke-width="${o.w}"` : ''}/>`;
}

function sArc(cx, cy, r, a1, a2, o = {}) {
  let diff = ((a2 - a1) % 360 + 360) % 360;
  if (diff > 180) { diff = 360 - diff; [a1, a2] = [a2, a1]; }
  const p1b = [cx + r * Math.cos(a1 * Math.PI / 180), cy + r * Math.sin(a1 * Math.PI / 180)];
  const p2b = [cx + r * Math.cos(a2 * Math.PI / 180), cy + r * Math.sin(a2 * Math.PI / 180)];
  return `<path d="M${p1b[0].toFixed(1)} ${p1b[1].toFixed(1)} A${r} ${r} 0 ${diff > 180 ? 1 : 0} 1 ${p2b[0].toFixed(1)} ${p2b[1].toFixed(1)}"${o.w != null ? ` stroke-width="${o.w}"` : ' stroke-width="1.2"'}/>`;
}

function sAngle(cx, cy, ax, ay, bx, by, r = 14, label) {
  let a1 = Math.atan2(ay - cy, ax - cx) * 180 / Math.PI;
  let a2 = Math.atan2(by - cy, bx - cx) * 180 / Math.PI;
  let d = ((a2 - a1) % 360 + 360) % 360;
  if (d > 180) { [a1, a2] = [a2, a1]; d = 360 - d; }
  let out = sArc(cx, cy, r, a1, a2);
  if (label) {
    const mid = (a1 + d / 2) * Math.PI / 180;
    out += txt(cx + Math.cos(mid) * (r + 11), cy + Math.sin(mid) * (r + 11) + 3, label, 'middle', 9);
  }
  return out;
}

function sRightMark(vx, vy, ax, ay, bx, by, size = 7) {
  const n = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  const u1 = n(ax - vx, ay - vy), u2 = n(bx - vx, by - vy);
  const p1 = [vx + u1[0] * size, vy + u1[1] * size];
  const p2 = [vx + (u1[0] + u2[0]) * size, vy + (u1[1] + u2[1]) * size];
  const p3 = [vx + u2[0] * size, vy + u2[1] * size];
  return sPath([p1, p2, p3], false, { w: 1.1 });
}

// 自定义配图：把点/线/圆/多边形/文字/角标拼成一张图（方便新题写图形）
export function figCustom(spec = {}) {
  const width = spec.width || 220;
  const height = spec.height || 150;
  let inner = '';
  for (const el of spec.elements || []) {
    if (!el || !el.t) continue;
    if (el.t === 'line') inner += sLine(el.x1, el.y1, el.x2, el.y2, { dash: el.dash, op: el.op, w: el.w });
    else if (el.t === 'poly') inner += sPoly(el.points || [], { fill: el.fill, dash: el.dash, w: el.w });
    else if (el.t === 'path') inner += `<path d="${el.d}"${el.fill ? ` fill="${el.fill}"` : ''}${el.dash ? ' stroke-dasharray="4 4"' : ''}${el.w != null ? ` stroke-width="${el.w}"` : ''}/>`;
    else if (el.t === 'circle') inner += `<circle cx="${el.cx}" cy="${el.cy}" r="${el.r}"${el.dash ? ' stroke-dasharray="4 4"' : ''}${el.op != null ? ` stroke-opacity="${el.op}"` : ''}/>`;
    else if (el.t === 'dot') inner += dot(el.x, el.y, el.r || 2.4);
    else if (el.t === 'text') inner += txt(el.x, el.y, el.s, el.anchor, el.size || 10);
    else if (el.t === 'arc') inner += sArc(el.cx, el.cy, el.r, el.a1, el.a2);
    else if (el.t === 'angle') inner += sAngle(el.cx, el.cy, el.ax, el.ay, el.bx, el.by, el.r || 14, el.label);
    else if (el.t === 'right') inner += sRightMark(el.vx, el.vy, el.ax, el.ay, el.bx, el.by, el.size || 7);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" font-family="Georgia, serif" font-size="12">${inner}</svg>`;
}

// 进阶抛物线：带顶点、对称轴、交点、已知点与直线
export function figParabolaRich(opts = {}) {
  const { a = 1, b = 0, c = 0, points = [], lines = [], vertex: showVertex = true, intercepts: showIntercepts = true } = opts;
  const f = x => a * x * x + b * x + c;
  const h = -b / (2 * a);
  const D = b * b - 4 * a * c;
  const roots = D > 1e-9 ? [(-b - Math.sqrt(D)) / (2 * a), (-b + Math.sqrt(D)) / (2 * a)].sort((p, q) => p - q) : [];
  const interPts = [];
  for (const ln of lines) {
    const k = ln.k ?? 0, m = ln.m ?? ln.b ?? 0;
    const A = a, B = b - k, C = c - m;
    const d = B * B - 4 * A * C;
    if (Math.abs(A) > 1e-9 && d >= -1e-9) {
      const xs = d < 1e-9 ? [-B / (2 * A)] : [(-B - Math.sqrt(d)) / (2 * A), (-B + Math.sqrt(d)) / (2 * A)];
      for (const x of xs) interPts.push({ x, y: k * x + m });
    }
  }
  const labelPts = points.filter(p => p && Number.isFinite(p.x) && Number.isFinite(p.y));
  const xr = [h - 3, h + 3, ...roots, ...labelPts.map(p => p.x), ...interPts.map(p => p.x)];
  const xMin = opts.xMin ?? Math.min(...xr) - 0.8;
  const xMax = opts.xMax ?? Math.max(...xr) + 0.8;
  const yr = [0];
  for (let i = 0; i <= 40; i++) { const y = f(xMin + (xMax - xMin) * i / 40); if (Number.isFinite(y)) yr.push(y); }
  for (const ln of lines) { const k = ln.k ?? 0, m = ln.m ?? ln.b ?? 0; yr.push(k * xMin + m, k * xMax + m); }
  for (const p of labelPts) yr.push(p.y);
  let yMin = opts.yMin ?? Math.min(...yr);
  let yMax = opts.yMax ?? Math.max(...yr);
  const pad = Math.max(0.8, (yMax - yMin) * 0.12);
  if (opts.yMin === undefined) yMin -= pad;
  if (opts.yMax === undefined) yMax += pad;
  const { mapX, mapY, inner } = plane(xMin, xMax, yMin, yMax);
  let extra = '';
  if (showVertex) extra += sLine(mapX(h), PAD, mapX(h), H - PAD, { dash: true, op: 0.4 });
  for (const ln of lines) {
    const k = ln.k ?? 0, m = ln.m ?? ln.b ?? 0;
    extra += sLine(mapX(xMin), mapY(k * xMin + m), mapX(xMax), mapY(k * xMax + m), { w: 1.6, op: 0.85 });
    if (ln.label) extra += txt(W - PAD - 2, mapY(k * xMax + m) - 5, ln.label, 'end', 9.5);
  }
  extra += `<path d="${curvePath(f, xMin, xMax, yMin, yMax, mapX, mapY, 220)}" stroke-width="2.2"/>`;
  if (showVertex) {
    const vx = mapX(h), vy = mapY(f(h));
    extra += dot(vx, vy) + pointLabel(vx, vy, opts.vertexLabel || '顶点', 9);
  }
  if (showIntercepts) {
    roots.forEach((r, i) => {
      if (r < xMin || r > xMax) return;
      const px = mapX(r), py = mapY(0);
      extra += dot(px, py) + txt(px, py + (f(h) > 0 ? 13 : -6), i === 0 ? 'A' : 'B', 'middle', 9.5);
    });
    if (xMin <= 0 && xMax >= 0) {
      const px = mapX(0), py = mapY(f(0));
      extra += dot(px, py) + pointLabel(px, py, 'C', 9.5);
    }
  }
  for (const p of labelPts) {
    const px = mapX(p.x), py = mapY(p.y);
    extra += dot(px, py) + (p.label ? pointLabel(px, py, p.label, 9.5) : '');
  }
  for (const p of interPts) {
    const px = mapX(p.x), py = mapY(p.y);
    if (px >= PAD - 2 && px <= W - PAD + 2 && py >= PAD - 2 && py <= H - PAD + 2) extra += dot(px, py, 2.2);
  }
  return wrap(`${inner}${extra}`);
}

// 进阶反比例函数：双支曲线 + 直线 + 交点 + 标记点
export function figHyperbolaRich(opts = {}) {
  const k = opts.k ?? 6;
  const lines = opts.lines || [];
  const points = opts.points || [];
  const interPts = [];
  for (const ln of lines) {
    const kk = ln.k ?? 1, m = ln.m ?? ln.b ?? 0;
    const A = kk, B = m, C = -k;
    if (Math.abs(A) > 1e-9) {
      const d = B * B - 4 * A * C;
      if (d >= -1e-9) {
        const xs = d < 1e-9 ? [-B / (2 * A)] : [(-B - Math.sqrt(d)) / (2 * A), (-B + Math.sqrt(d)) / (2 * A)];
        for (const x of xs) if (Math.abs(x) > 1e-9) interPts.push({ x, y: k / x });
      }
    }
  }
  let r = opts.range ?? 6;
  for (const p of [...points, ...interPts]) {
    if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) r = Math.max(r, Math.min(12, Math.max(Math.abs(p.x), Math.abs(p.y)) + 1));
  }
  const { mapX, mapY, inner } = plane(-r, r, -r, r);
  let extra = '';
  for (const ln of lines) {
    const kk = ln.k ?? 1, m = ln.m ?? ln.b ?? 0;
    extra += sLine(mapX(-r), mapY(kk * (-r) + m), mapX(r), mapY(kk * r + m), { w: 1.5, op: 0.85 });
  }
  extra += `<path d="${curvePath(x => k / x, -r, r, -r, r, mapX, mapY, 300)}" stroke-width="2.2"/>`;
  for (const p of points) {
    if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
    const px = mapX(p.x), py = mapY(p.y);
    extra += dot(px, py) + (p.label ? pointLabel(px, py, p.label, 9.5) : '');
  }
  for (const p of interPts) {
    if (Math.abs(p.x) > r || Math.abs(p.y) > r) continue;
    const px = mapX(p.x), py = mapY(p.y);
    extra += dot(px, py, 2.2) + (p.label ? pointLabel(px, py, p.label, 9.5) : '');
  }
  return wrap(`${inner}${extra}`);
}

// ---------- 几何 / 旋转 预设图 ----------
export function figG1_TangentDiameter() {
  const A = [110, 24], B = [50, 62], C = [170, 62], O = [80, 43];
  const r = Math.hypot(60, 38) / 2;
  const D = [110, 62];
  const E = [127.2, 34.9];
  return wrap(`${sLine(...A, ...B)}${sLine(...A, ...C)}${sLine(...B, ...C)}
    <circle cx="${O[0]}" cy="${O[1]}" r="${r.toFixed(1)}"/>
    ${sLine(...O, ...D, { dash: true })}${sLine(...D, ...E)}${sRightMark(E[0], E[1], D[0], D[1], A[0], A[1])}
    ${dot(...A)}${dot(...B)}${dot(...C)}${dot(...D)}${dot(...E)}${dot(...O)}
    ${txt(A[0] - 2, A[1] - 5, 'A', 'middle', 10)}${txt(B[0] - 10, B[1] + 10, 'B', 'middle', 10)}${txt(C[0] + 6, C[1] + 8, 'C', 'end', 10)}
    ${txt(D[0] + 5, D[1] + 12, 'D', 'start', 10)}${txt(E[0] + 6, E[1] - 3, 'E', 'start', 10)}${txt(O[0] - 11, O[1] + 3, 'O', 'end', 10)}
  `);
}

export function figG2_TangentIncenter() {
  const O = [92, 80], r = 42;
  const A = [50, 80], B = [134, 80];
  const C = [92 + r * Math.cos(-50 * Math.PI / 180), 80 + r * Math.sin(-50 * Math.PI / 180)];
  const tx = -Math.sin(-50 * Math.PI / 180), ty = Math.cos(-50 * Math.PI / 180);
  const D = [C[0] + tx * 44, C[1] + ty * 44];
  const F = [92 + r * Math.cos(140 * Math.PI / 180), 80 + r * Math.sin(140 * Math.PI / 180)];
  const P = [100, 72];
  return wrap(`<circle cx="${O[0]}" cy="${O[1]}" r="${r}"/>
    ${sLine(...A, ...B)}${sLine(...A, ...C)}${sLine(...B, ...C)}
    ${sLine(C[0] - tx * 4, C[1] - ty * 4, ...D, { w: 1.6 })}
    ${sLine(...C, ...F, { dash: true })}${sRightMark(C[0], C[1], O[0], O[1], D[0], D[1])}
    ${dot(...A)}${dot(...B)}${dot(...C)}${dot(...F)}${dot(...P, 2.2)}${dot(...O)}
    ${txt(A[0] - 10, A[1] + 10, 'A', 'middle', 10)}${txt(B[0] + 6, B[1] + 10, 'B', 'start', 10)}${txt(C[0] + 4, C[1] - 6, 'C', 'start', 10)}
    ${txt(D[0] + 4, D[1] + 2, 'D', 'start', 10)}${txt(F[0] - 10, F[1] + 4, 'F', 'end', 10)}${txt(P[0] + 2, P[1] - 6, 'P', 'start', 10)}${txt(O[0] + 5, O[1] + 12, 'O', 'start', 10)}
  `);
}

export function figG3_ChordMidArc() {
  const O = [110, 76], r = 48;
  const A = [62, 76], B = [158, 76];
  const C = [110 + r * Math.cos(-60 * Math.PI / 180), 76 + r * Math.sin(-60 * Math.PI / 180)];
  const D = [C[0], 76 + (76 - C[1])];
  const E = [C[0], 76];
  const F = [110 + r * Math.cos(-30 * Math.PI / 180), 76 + r * Math.sin(-30 * Math.PI / 180)];
  const t = (C[0] - A[0]) / (F[0] - A[0]);
  const G = [C[0], A[1] + (F[1] - A[1]) * t];
  return wrap(`<circle cx="${O[0]}" cy="${O[1]}" r="${r}"/>
    ${sLine(...A, ...B)}${sLine(...C, ...D)}${sLine(...A, ...F)}${sLine(...C, ...F)}${sLine(...D, ...F)}
    ${sRightMark(E[0], E[1], C[0], C[1], A[0], A[1])}
    ${dot(...A)}${dot(...B)}${dot(...C)}${dot(...D)}${dot(...E)}${dot(...F)}${dot(...G)}${dot(...O)}
    ${txt(A[0] - 10, A[1] + 4, 'A', 'end', 10)}${txt(B[0] + 6, B[1] + 4, 'B', 'start', 10)}${txt(C[0] + 4, C[1] - 5, 'C', 'start', 10)}
    ${txt(D[0] + 4, D[1] + 5, 'D', 'start', 10)}${txt(E[0] - 6, E[1] + 12, 'E', 'end', 10)}${txt(F[0] + 4, F[1] - 4, 'F', 'start', 10)}
    ${txt(G[0] + 5, G[1] - 2, 'G', 'start', 10)}${txt(O[0] + 4, O[1] + 12, 'O', 'start', 10)}
  `);
}

export function figG4_RotateRight() {
  const A = [85, 105], B = [115, 105], C = [115, 75];
  const rot = (p, deg) => {
    const rad = deg * Math.PI / 180;
    const dx = p[0] - A[0], dy = p[1] - A[1];
    return [A[0] + dx * Math.cos(rad) - dy * Math.sin(rad), A[1] + dx * Math.sin(rad) + dy * Math.cos(rad)];
  };
  const E = rot(B, -120), F = rot(C, -120);
  return wrap(`<polygon points="${sPoly([[A[0], A[1]], [B[0], B[1]], [C[0], C[1]]])}" fill="none"/>
    ${sPoly([A, E, F], { dash: true })}
    ${sLine(...B, ...E)}${sRightMark(B[0], B[1], A[0], A[1], C[0], C[1])}
    ${dot(...A)}${dot(...B)}${dot(...C)}${dot(...E)}${dot(...F)}
    ${txt(A[0] - 6, A[1] + 12, 'A', 'end', 10)}${txt(B[0] + 5, B[1] + 12, 'B', 'start', 10)}${txt(C[0] + 5, C[1] - 3, 'C', 'start', 10)}
    ${txt(E[0] - 6, E[1] - 4, 'E', 'end', 10)}${txt(F[0] - 2, F[1] - 6, 'F', 'middle', 10)}
  `);
}

export function figG6_EquilateralInner() {
  const A = [110, 25], B = [60, 112], C = [160, 112];
  const P = [104, 82], Pp = [146, 112];
  return wrap(`${sPoly([A, B, C])}
    ${sLine(...P, ...A, { op: 0.9 })}${sLine(...P, ...B, { op: 0.9 })}${sLine(...P, ...C, { op: 0.9 })}
    ${sPoly([C, B, Pp], { dash: true, op: 0.7 })}${sLine(...P, ...Pp, { dash: true })}
    ${dot(...A)}${dot(...B)}${dot(...C)}${dot(...P)}${dot(...Pp)}
    ${txt(A[0], A[1] - 6, 'A', 'middle', 10)}${txt(B[0] - 10, B[1] + 6, 'B', 'middle', 10)}${txt(C[0] + 10, C[1] + 6, 'C', 'middle', 10)}
    ${txt(P[0] - 2, P[1] - 5, 'P', 'end', 10)}${txt(Pp[0] + 4, Pp[1] - 4, 'P′', 'start', 10)}
    ${txt(66, 118, 'PA=3 PB=4 PC=5', 'start', 8.5)}
  `);
}

export function figHandInHand() {
  const A = [46, 70], B = [114, 70], C = [80, 129];
  const D = [136, 129], E = [108, 80];
  const inter = (p1, p2, p3, p4) => {
    const d1 = [p2[0] - p1[0], p2[1] - p1[1]], d2 = [p4[0] - p3[0], p4[1] - p3[1]];
    const den = d1[0] * d2[1] - d1[1] * d2[0];
    const t = ((p3[0] - p1[0]) * d2[1] - (p3[1] - p1[1]) * d2[0]) / (den || 1);
    return [p1[0] + d1[0] * t, p1[1] + d1[1] * t];
  };
  const F = inter(A, D, B, E);
  return wrap(`${sPoly([A, B, C])}${sPoly([C, D, E], { w: 1.4 })}
    ${sLine(...A, ...D, { dash: true })}${sLine(...B, ...E, { dash: true })}
    ${sAngle(F[0], F[1], A[0], A[1], B[0], B[1], 13, '60°')}
    ${dot(...A)}${dot(...B)}${dot(...C)}${dot(...D)}${dot(...E)}${dot(...F)}
    ${txt(A[0] - 8, A[1] - 2, 'A', 'end', 10)}${txt(B[0], B[1] - 6, 'B', 'middle', 10)}${txt(C[0], C[1] + 12, 'C', 'middle', 10)}
    ${txt(D[0] + 4, D[1] + 10, 'D', 'start', 10)}${txt(E[0] + 4, E[1] - 4, 'E', 'start', 10)}${txt(F[0] + 4, F[1] - 4, 'F', 'start', 10)}
  `);
}

export function figT03_TangentsCompat() {
  const O = [84, 92], r = 32, P = [186, 92];
  const d = P[0] - O[0];
  const ax = O[0] + r * r / d, ay1 = O[1] - r * Math.sqrt(d * d - r * r) / d, ay2 = O[1] + r * Math.sqrt(d * d - r * r) / d;
  const A = [ax, ay1], B = [ax, ay2];
  const C = [132, 110], Dp = [O[0] + r * 0.943, O[1] + r * 0.334];
  return wrap(`<circle cx="${O[0]}" cy="${O[1]}" r="${r}"/>
    ${sLine(...P, ...A)}${sLine(...P, ...B)}${sLine(...O, ...P, { dash: true })}
    ${sLine(...O, ...C, { dash: true })}${sLine(...O, ...A, { op: 0.6 })}${sLine(...A, ...B, { op: 0.5 })}
    ${sRightMark(A[0], A[1], O[0], O[1], P[0], P[1])}
    ${dot(...O)}${dot(...A)}${dot(...B)}${dot(...P)}${dot(...C)}${dot(...Dp)}
    ${txt(O[0], O[1] + 13, 'O', 'middle', 10)}${txt(A[0] - 4, A[1] - 6, 'A', 'end', 10)}${txt(B[0] + 4, B[1] + 10, 'B', 'start', 10)}
    ${txt(P[0] + 5, P[1] + 4, 'P', 'start', 10)}${txt(C[0] + 4, C[1] + 3, 'C', 'start', 10)}${txt(Dp[0] + 5, Dp[1] - 3, 'D', 'start', 10)}
  `);
}

export function figT04_DiameterArc() {
  const O = [110, 84], r = 44;
  const A = [66, 84], B = [154, 84];
  const C = [110, 40];
  const D = [110 + r * Math.cos(-30 * Math.PI / 180), 84 + r * Math.sin(-30 * Math.PI / 180)];
  const P = [130, 84];
  return wrap(`<circle cx="${O[0]}" cy="${O[1]}" r="${r}"/>
    ${sLine(...A, ...B)}${sLine(...C, ...D, { w: 1.6 })}${sLine(...P, ...C)}${sLine(...P, ...D)}
    ${dot(...O)}${dot(...A)}${dot(...B)}${dot(...C)}${dot(...D)}${dot(...P)}
    ${txt(A[0] - 8, A[1] + 4, 'A', 'end', 10)}${txt(B[0] + 6, B[1] + 4, 'B', 'start', 10)}${txt(C[0], C[1] - 6, 'C', 'middle', 10)}
    ${txt(D[0] + 5, D[1] - 4, 'D', 'start', 10)}${txt(P[0] - 2, P[1] + 13, 'P', 'middle', 10)}${txt(O[0], O[1] + 13, 'O', 'middle', 10)}
  `);
}

export function figT06_SquareRotate() {
  const A = [60, 44], B = [130, 44], C = [130, 114], D = [60, 114], O = [95, 79];
  const E = [78, 96], F = [130, 79];
  return wrap(`${sPoly([A, B, C, D])}${sLine(...A, ...C, { dash: true })}${sLine(...B, ...D, { dash: true })}
    ${sLine(...A, ...E)}${sLine(...A, ...F)}${sLine(...E, ...F, { w: 1.6 })}
    ${dot(...A)}${dot(...B)}${dot(...C)}${dot(...D)}${dot(...O)}${dot(...E)}${dot(...F)}
    ${txt(A[0] - 4, A[1] - 4, 'A', 'end', 10)}${txt(B[0] + 4, B[1] - 4, 'B', 'start', 10)}${txt(C[0] + 4, C[1] + 9, 'C', 'start', 10)}
    ${txt(D[0] - 4, D[1] + 9, 'D', 'end', 10)}${txt(O[0] + 4, O[1] + 11, 'O', 'start', 10)}${txt(E[0] - 6, E[1] + 8, 'E', 'end', 10)}${txt(F[0] - 4, F[1] - 6, 'F', 'end', 10)}
  `);
}

export function figT10_CircularSection() {
  const O = [110, 56], r = 46;
  const half = 27.6, yy = 56 + Math.sqrt(r * r - half * half);
  const A = [110 - half, yy], B = [110 + half, yy], C = [110, 10], Dp = [110, yy];
  return wrap(`<circle cx="${O[0]}" cy="${O[1]}" r="${r}"/>
    ${sLine(...A, ...B, { w: 1.8 })}${sLine(...C, ...Dp, { dash: true })}${sLine(...O, ...C, { dash: true, op: 0.5 })}
    ${dot(...A)}${dot(...B)}${dot(...C)}${dot(...Dp)}${dot(...O)}
    ${txt(A[0] - 6, A[1] + 12, 'A', 'end', 10)}${txt(B[0] + 6, B[1] + 12, 'B', 'start', 10)}${txt(C[0], C[1] - 2, 'C', 'middle', 10)}
    ${txt(Dp[0] + 6, Dp[1] + 4, 'D', 'start', 10)}${txt(O[0] + 6, O[1] - 4, 'O', 'start', 10)}
    ${txt(110, 142, 'AB=2.4 m, R=2 m', 'middle', 9)}
  `);
}

export function figG10_ParabolaCircle() {
  const { mapX, mapY, inner } = plane(-2.6, 4.2, -4.6, 3.2);
  const f = x => x * x - 2 * x - 3;
  const d = curvePath(f, -2.6, 4.2, -4.6, 3.2, mapX, mapY, 160);
  const cx = mapX(-0.5), cy = mapY(-1.5);
  const scale = (mapX(1) - mapX(0));
  const cr = 1.58 * scale;
  const pts = [['A', -1, 0], ['C', 0, -3], ['O', 0, 0]];
  return wrap(`${inner}<path d="${d}" stroke-width="2.2"/>
    <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${cr.toFixed(1)}" stroke-dasharray="4 4"/>
    ${pts.map(([lb, x, y]) => dot(mapX(x), mapY(y)) + pointLabel(mapX(x), mapY(y), lb, 9.5)).join('')}
  `);
}

export function figProbabilityArea() {
  const cx = 110, cy = 75, r = 48;
  return wrap(`<circle cx="${cx}" cy="${cy}" r="${r}"/>
    <path d="M${cx - 24} ${cy + 14} C ${cx - 30} ${cy - 12}, ${cx - 4} ${cy - 30}, ${cx + 14} ${cy - 18} C ${cx + 34} ${cy - 6}, ${cx + 26} ${cy + 22}, ${cx + 4} ${cy + 26} C ${cx - 10} ${cy + 30}, ${cx - 18} ${cy + 24}, ${cx - 24} ${cy + 14} Z" fill="currentColor" fill-opacity=".14"/>
    ${txt(cx, cy + 4, 'A', 'middle', 12)}
  `);
}

// ---------- 自动出题用的参数化几何图 ----------
export function figDiameterChord({ r = 5, oe = 3 } = {}) {
  const O = [110, 76], R = 46;
  const ox = O[0] - (oe / r) * R;
  const half = Math.sqrt(Math.max(0, r * r - oe * oe)) / r * R;
  const A = [O[0] - R, O[1]], B = [O[0] + R, O[1]];
  const E = [ox, O[1]], C = [ox, O[1] - half], D = [ox, O[1] + half];
  return wrap(`<circle cx="${O[0]}" cy="${O[1]}" r="${R}"/>
    ${sLine(...A, ...B)}${sLine(...C, ...D, { w: 1.6 })}${sLine(...O, ...E, { dash: true })}
    ${sRightMark(E[0], E[1], C[0], C[1], B[0], B[1])}
    ${dot(...O)}${dot(...A)}${dot(...B)}${dot(...C)}${dot(...D)}${dot(...E)}
    ${txt(A[0] - 4, A[1] + 12, 'A', 'middle', 10)}${txt(B[0] + 4, B[1] + 12, 'B', 'middle', 10)}
    ${txt(C[0] + 5, C[1] - 4, 'C', 'start', 10)}${txt(D[0] + 5, D[1] + 10, 'D', 'start', 10)}
    ${txt(E[0] + 3, E[1] - 5, 'E', 'start', 10)}${txt(O[0] + 5, O[1] - 5, 'O', 'start', 10)}
  `);
}

export function figRightTriangleIncircle({ a = 6, b = 8, c = 10 } = {}) {
  const u = Math.min(140 / Math.max(a, b), 88 / Math.max(a, b, c));
  const C = [54, 122], A = [54, 122 - a * u], B = [54 + b * u, 122];
  const r = (a + b - c) / 2;
  const I = [C[0] + r * u, C[1] - r * u];
  return wrap(`${sLine(...C, ...A)}${sLine(...C, ...B)}${sLine(...A, ...B)}
    <circle cx="${I[0].toFixed(1)}" cy="${I[1].toFixed(1)}" r="${(r * u).toFixed(1)}"/>
    ${sRightMark(C[0], C[1], A[0], A[1], B[0], B[1])}
    ${dot(...A)}${dot(...B)}${dot(...C)}${dot(...I)}
    ${txt(A[0] - 5, A[1] + 4, 'A', 'end', 10)}${txt(B[0] + 4, B[1] + 4, 'B', 'start', 10)}${txt(C[0] - 5, C[1] + 4, 'C', 'end', 10)}
    ${txt(I[0] + 4, I[1] + 3, 'I', 'start', 10)}
  `);
}

export function figSquareRotateModel({ s = 2, t = 1 } = {}) {
  const w = 60;
  const A = [70, 40], B = [70 + w, 40], C = [70 + w, 40 + w], D = [70, 40 + w];
  const E = [70 + (t / s) * w, 40 + w];
  const F = [70 + w, 40 - (t / s) * w];
  return wrap(`${sPoly([A, B, C, D])}${sLine(...A, ...E, { dash: true })}${sLine(...A, ...F, { dash: true })}${sLine(...E, ...F, { w: 1.6 })}
    ${dot(...A)}${dot(...B)}${dot(...C)}${dot(...D)}${dot(...E)}${dot(...F)}
    ${txt(A[0] - 4, A[1] - 4, 'A', 'end', 10)}${txt(B[0] + 4, B[1] - 4, 'B', 'start', 10)}
    ${txt(C[0] + 4, C[1] + 10, 'C', 'start', 10)}${txt(D[0] - 4, D[1] + 10, 'D', 'end', 10)}
    ${txt(E[0], E[1] + 13, 'E', 'middle', 10)}${txt(F[0] + 4, F[1] - 3, 'F', 'start', 10)}
  `);
}

export function figEquilateralInnerModel({ pa = 3, pb = 4, pc = 5 } = {}) {
  const A = [110, 25], B = [60, 112], C = [160, 112];
  const P = [104, 82], Pp = [146, 112];
  return wrap(`${sPoly([A, B, C])}
    ${sLine(...P, ...A)}${sLine(...P, ...B)}${sLine(...P, ...C)}
    ${sPoly([C, B, Pp], { dash: true })}${sLine(...P, ...Pp, { dash: true })}
    ${dot(...A)}${dot(...B)}${dot(...C)}${dot(...P)}${dot(...Pp)}
    ${txt(A[0], A[1] - 6, 'A', 'middle', 10)}${txt(B[0] - 9, B[1] + 7, 'B', 'middle', 10)}${txt(C[0] + 9, C[1] + 7, 'C', 'middle', 10)}
    ${txt(P[0] - 2, P[1] - 5, 'P', 'end', 10)}${txt(Pp[0] + 4, Pp[1] - 4, 'P′', 'start', 10)}
    ${txt(110, 142, `PA=${numLabel(pa)}  PB=${numLabel(pb)}  PC=${numLabel(pc)}`, 'middle', 9)}
  `);
}

export function figRightRotate90({ a = 3, b = 4 } = {}) {
  const u = 50 / Math.max(a, b, 1);
  const C = [110, 118];
  const A = [110, 118 - a * u], B = [110 + b * u, 118];
  const A2 = [110 - a * u, 118], B2 = [110, 118 - b * u];
  return wrap(`${sPoly([A, B, C])}${sPoly([A2, B2, C], { dash: true })}
    ${sLine(...A, ...A2, { dash: true, op: 0.8 })}
    ${sRightMark(C[0], C[1], A[0], A[1], B[0], B[1])}
    ${dot(...A)}${dot(...B)}${dot(...C)}${dot(...A2)}${dot(...B2)}
    ${txt(A[0] - 5, A[1] + 3, 'A', 'end', 10)}${txt(B[0] + 4, B[1] + 5, 'B', 'start', 10)}${txt(C[0] - 5, C[1] + 5, 'C', 'end', 10)}
    ${txt(A2[0] - 4, A2[1] + 8, 'A′', 'end', 10)}${txt(B2[0] + 3, B2[1] - 4, 'B′', 'start', 10)}
  `);
}

export function figCircleTwoTangents({ angle = 50 } = {}) {
  const O = [76, 80], R = 32;
  const half = angle / 2;
  const op = R / Math.sin(half * Math.PI / 180);
  const P = [O[0] + op, O[1]];
  const th = (90 - half) * Math.PI / 180;
  const A = [O[0] + R * Math.cos(th), O[1] - R * Math.sin(th)];
  const B = [O[0] + R * Math.cos(th), O[1] + R * Math.sin(th)];
  const C = [O[0] - R, O[1]];
  return wrap(`<circle cx="${O[0]}" cy="${O[1]}" r="${R}"/>
    ${sLine(...P, ...A)}${sLine(...P, ...B)}${sLine(...O, ...A, { op: 0.6 })}${sLine(...O, ...B, { op: 0.6 })}
    ${sLine(...O, ...P, { dash: true, op: 0.6 })}
    ${sLine(...C, ...A, { op: 0.55 })}${sLine(...C, ...B, { op: 0.55 })}
    ${sAngle(P[0], P[1], A[0], A[1], B[0], B[1], 14, `${numLabel(angle)}°`)}
    ${dot(...O)}${dot(...A)}${dot(...B)}${dot(...P)}${dot(...C)}
    ${txt(O[0] - 5, O[1] - 5, 'O', 'end', 10)}${txt(A[0] - 4, A[1] - 5, 'A', 'end', 10)}${txt(B[0] - 4, B[1] + 10, 'B', 'end', 10)}
    ${txt(P[0] + 4, P[1] + 5, 'P', 'start', 10)}${txt(C[0], C[1] + 14, 'C', 'middle', 10)}
  `);
}
