// 生成占位图片：app_icon.png + 6 张背景图（温暖渐变纯色）。
// 用户后续可直接用同名文件覆盖 public/assets/ 下的这些占位文件。
import { deflateSync, crc32 } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = join(__dirname, '..', 'public', 'assets');
mkdirSync(outDir, { recursive: true });

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])) >>> 0, 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function encodePng(width, height, pixelFn) {
  const raw = Buffer.alloc(height * (1 + width * 4));
  let off = 0;
  for (let y = 0; y < height; y++) {
    raw[off++] = 0; // filter: none
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = pixelFn(x, y, width, height);
      raw[off++] = r;
      raw[off++] = g;
      raw[off++] = b;
      raw[off++] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type: RGBA
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// 线性插值
function lerp(a, b, t) {
  return Math.round(a + (b - a) * t);
}

// 竖直渐变背景
function gradient(top, bottom) {
  return (x, y, w, h) => {
    const t = y / (h - 1);
    return [
      lerp(top[0], bottom[0], t),
      lerp(top[1], bottom[1], t),
      lerp(top[2], bottom[2], t),
      255,
    ];
  };
}

// 图标：暖橙底 + 居中圆形渐变（示意「晨曦」）
function iconPixel(x, y, w, h) {
  const cx = w / 2;
  const cy = h / 2;
  const d = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
  const maxD = Math.sqrt(cx * cx + cy * cy);
  const t = Math.max(0, Math.min(1, d / maxD));
  const base = [249, 115, 22]; // warm-500
  const light = [253, 186, 116]; // warm-300
  const r = lerp(light[0], base[0], t);
  const g = lerp(light[1], base[1], t);
  const b = lerp(light[2], base[2], t);
  return [r, g, b, 255];
}

const files = [
  { name: 'app_icon.png', w: 512, h: 512, fn: iconPixel },
  { name: 'background_default.jpg', w: 1080, h: 1920, fn: gradient([251, 191, 36], [194, 65, 12]) },
  { name: 'background_1.jpg', w: 1080, h: 1920, fn: gradient([253, 186, 116], [234, 88, 12]) },
  { name: 'background_2.jpg', w: 1080, h: 1920, fn: gradient([254, 215, 170], [251, 146, 60]) },
  { name: 'background_3.jpg', w: 1080, h: 1920, fn: gradient([255, 237, 213], [249, 115, 22]) },
  { name: 'background_4.jpg', w: 1080, h: 1920, fn: gradient([252, 211, 77], [180, 83, 9]) },
  { name: 'background_5.jpg', w: 1080, h: 1920, fn: gradient([254, 243, 199], [217, 119, 6]) },
];

for (const f of files) {
  const buf = encodePng(f.w, f.h, f.fn);
  const path = join(outDir, f.name);
  writeFileSync(path, buf);
  console.log('✓', path);
}
console.log('完成：已生成 7 个占位图片文件。');
