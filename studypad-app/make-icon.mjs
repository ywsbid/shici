import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const GREEN = [30, 107, 82];
const CREAM = [247, 244, 236];
const GOLD = [212, 160, 66];

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePng(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function inRoundRect(x, y, w, h, r) {
  const cx = Math.min(Math.max(x, r), w - r);
  const cy = Math.min(Math.max(y, r), h - r);
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
}

function segDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function polyDist(px, py, pts) {
  let d = Infinity;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    d = Math.min(d, segDist(px, py, a[0], a[1], b[0], b[1]));
  }
  return d;
}

// 墨知图标：展开的书页 + 书页上的墨点 + 右上角一颗星（不指向单一学科）
export function drawIcon(size, { round = false, padding = 0 } = {}) {
  const buf = Buffer.alloc(size * size * 4);
  const s = size;
  const pad = padding * s;
  const boxW = s - pad * 2;
  const radius = round ? boxW / 2 : boxW * 0.22;
  const u = boxW / 100;          // 100 单位坐标系
  const ox = pad, oy = pad;

  // 书页：左右两页（梯形）
  const leftPage = [[16, 34], [48, 30], [48, 76], [16, 80]].map(([x, y]) => [ox + x * u, oy + y * u]);
  const rightPage = [[52, 30], [84, 34], [84, 80], [52, 76]].map(([x, y]) => [ox + x * u, oy + y * u]);
  const hasPage = (x, y) =>
    inPoly(x, y, leftPage) || inPoly(x, y, rightPage);
  // 书脊两侧的墨线（三条横线，模拟文字）
  const lines = [
    [[22, 45], [42, 43]], [[22, 54], [42, 52]], [[22, 63], [38, 61]],
    [[58, 43], [78, 45]], [[58, 52], [78, 54]], [[58, 61], [74, 63]],
  ].map(l => l.map(([x, y]) => [ox + x * u, oy + y * u]));
  // 书脊竖线
  const spine = [[ox + 50 * u, oy + 29 * u], [ox + 50 * u, oy + 77 * u]];
  // 星：五角星，中心 (78, 24)
  const star = makeStar(78, 24, 7.5, 3.2, 5).map(([x, y]) => [ox + x * u, oy + y * u]);

  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const i = (y * s + x) * 4;
      const inside = inRoundRect(x + 0.5, y + 0.5, s - pad * 2, s - pad * 2, radius) &&
        x >= pad && y >= pad && x < s - pad && y < s - pad;
      if (!inside) { buf[i + 3] = 0; continue; }
      buf[i] = GREEN[0]; buf[i + 1] = GREEN[1]; buf[i + 2] = GREEN[2]; buf[i + 3] = 255;

      const px = x + 0.5, py = y + 0.5;
      // 书页填充（奶油色）
      const onLeft = inPoly(px, py, leftPage), onRight = inPoly(px, py, rightPage);
      let col = null;
      if (onLeft || onRight) col = CREAM;
      // 书脊和文字墨线（绿色）
      let dLine = segDist(px, py, spine[0][0], spine[0][1], spine[1][0], spine[1][1]);
      for (const l of lines) dLine = Math.min(dLine, segDist(px, py, l[0][0], l[0][1], l[1][0], l[1][1]));
      if (dLine < 1.8 * u) col = GREEN;
      // 星（金色）
      if (inPoly(px, py, star) || polyDist(px, py, star) < 1.1 * u) col = GOLD;

      if (col) {
        buf[i] = col[0]; buf[i + 1] = col[1]; buf[i + 2] = col[2];
      }
    }
  }
  return encodePng(s, s, buf);
}

function inPoly(px, py, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
    if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
}

function makeStar(cx, cy, rOut, rIn, points) {
  const out = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? rOut : rIn;
    const a = -Math.PI / 2 + i * Math.PI / points;
    out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return out;
}

const out = process.argv[2] || '.';
const sizes = {
  'mipmap-mdpi': 48, 'mipmap-hdpi': 72, 'mipmap-xhdpi': 96,
  'mipmap-xxhdpi': 144, 'mipmap-xxxhdpi': 192,
};
for (const [dir, px] of Object.entries(sizes)) {
  writeFileSync(`${out}/res/${dir}/ic_launcher.png`, drawIcon(px, { padding: 0.02 }));
  writeFileSync(`${out}/res/${dir}/ic_launcher_round.png`, drawIcon(px, { round: true }));
  writeFileSync(`${out}/res/${dir}/ic_launcher_foreground.png`, drawIcon(px * 2, { padding: 0.18 }));
}
writeFileSync(`${out}/res/mipmap-xxxhdpi/ic_launcher_foreground.png`, drawIcon(432, { padding: 0.2 }));
writeFileSync(`${out}/../../../icon-512.png`, drawIcon(512, { padding: 0.02 }));
console.log('icons written');
