import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const GREEN = [30, 107, 82];
const CREAM = [244, 242, 237];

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

// 圆角矩形内判定
function inRoundRect(x, y, w, h, r) {
  const cx = Math.min(Math.max(x, r), w - r);
  const cy = Math.min(Math.max(y, r), h - r);
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
}

// 线段距离
function segDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

export function drawIcon(size, { round = false, padding = 0 } = {}) {
  const buf = Buffer.alloc(size * size * 4);
  const s = size;
  const pad = padding * s;
  const boxW = s - pad * 2;
  const radius = round ? boxW / 2 : boxW * 0.22;

  // 笔画：一个抽象的「A」形书本（两斜边 + 横画 + 底部书页线）
  const cx = s / 2;
  const topY = pad + boxW * 0.26;
  const botY = pad + boxW * 0.74;
  const leftX = pad + boxW * 0.27;
  const rightX = pad + boxW * 0.73;
  const midY = pad + boxW * 0.55;
  const stroke = boxW * 0.075;

  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const i = (y * s + x) * 4;
      const inside = inRoundRect(x + 0.5, y + 0.5, s - pad * 2, s - pad * 2, radius) &&
        x >= pad && y >= pad && x < s - pad && y < s - pad;
      if (!inside) { buf[i + 3] = 0; continue; }

      buf[i] = GREEN[0]; buf[i + 1] = GREEN[1]; buf[i + 2] = GREEN[2]; buf[i + 3] = 255;

      const d = Math.min(
        segDist(x, y, leftX, botY, cx, topY),
        segDist(x, y, cx, topY, rightX, botY),
        segDist(x, y, leftX + boxW * 0.11, midY, rightX - boxW * 0.11, midY)
      );
      const t = Math.max(0, Math.min(1, (stroke / 2 + 1 - d) / 1.5));
      if (t > 0) {
        buf[i] = Math.round(GREEN[0] + (CREAM[0] - GREEN[0]) * t);
        buf[i + 1] = Math.round(GREEN[1] + (CREAM[1] - GREEN[1]) * t);
        buf[i + 2] = Math.round(GREEN[2] + (CREAM[2] - GREEN[2]) * t);
      }
    }
  }
  return encodePng(s, s, buf);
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
// 自适应图标前景 108dp
writeFileSync(`${out}/res/mipmap-xxxhdpi/ic_launcher_foreground.png`, drawIcon(432, { padding: 0.2 }));
writeFileSync(`${out}/../icon-512.png`, drawIcon(512, { padding: 0.02 }));
console.log('icons written');
