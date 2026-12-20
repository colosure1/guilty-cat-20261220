// Caught Red-Handed: The Guilty Cat, caught in the act.
// Node standard library only: draws a 1024x1024 scene into an RGB
// buffer and encodes it as PNG by hand (zlib deflate + CRC32).
// Punchline: an orange cat sits far too neatly, one paw still wet
// with coffee, while a trail of coffee paw prints leads straight from the
// tipped mug straight to him. His caption insists he was asleep.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;
const px = new Uint8Array(W * H * 3);

type RGB = [number, number, number];
const C = {
  wallTop: [250, 238, 214] as RGB,
  wallBot: [243, 219, 182] as RGB,
  floor: [176, 124, 78] as RGB,
  floorDark: [150, 102, 62] as RGB,
  rug: [94, 140, 150] as RGB,
  rugEdge: [70, 112, 122] as RGB,
  orange: [242, 140, 44] as RGB,
  orangeDark: [214, 108, 28] as RGB,
  cream: [255, 240, 214] as RGB,
  pink: [246, 150, 160] as RGB,
  coffee: [92, 52, 28] as RGB,
  coffeeLight: [130, 80, 44] as RGB,
  mug: [196, 52, 52] as RGB,
  mugDark: [158, 36, 36] as RGB,
  white: [255, 255, 255] as RGB,
  ink: [42, 32, 28] as RGB,
  bubble: [255, 252, 244] as RGB,
  sweat: [110, 190, 235] as RGB,
};

function set(x: number, y: number, c: RGB) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}

function rect(x0: number, y0: number, x1: number, y1: number, c: RGB) {
  for (let y = Math.floor(y0); y < y1; y++)
    for (let x = Math.floor(x0); x < x1; x++) set(x, y, c);
}

function ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) set(x, y, c);
    }
}

function ring(cx: number, cy: number, r: number, thick: number, c: RGB) {
  for (let y = Math.floor(cy - r); y <= cy + r; y++)
    for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d <= r && d >= r - thick) set(x, y, c);
    }
}

function triangle(
  ax: number, ay: number, bx: number, by: number,
  cx: number, cy: number, c: RGB,
) {
  const minX = Math.floor(Math.min(ax, bx, cx));
  const maxX = Math.ceil(Math.max(ax, bx, cx));
  const minY = Math.floor(Math.min(ay, by, cy));
  const maxY = Math.ceil(Math.max(ay, by, cy));
  const area = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
  for (let y = minY; y <= maxY; y++)
    for (let x = minX; x <= maxX; x++) {
      const w0 = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / area;
      const w1 = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / area;
      const w2 = 1 - w0 - w1;
      if (w0 >= 0 && w1 >= 0 && w2 >= 0) set(x, y, c);
    }
}

function thickLine(
  x0: number, y0: number, x1: number, y1: number,
  thick: number, c: RGB,
) {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
  for (let i = 0; i <= steps; i++) {
    const t = steps === 0 ? 0 : i / steps;
    ellipse(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, thick, thick, c);
  }
}

// --- room: wall gradient, floor planks, rug -------------------------
for (let y = 0; y < 700; y++) {
  const t = y / 700;
  const c: RGB = [
    Math.round(C.wallTop[0] + (C.wallBot[0] - C.wallTop[0]) * t),
    Math.round(C.wallTop[1] + (C.wallBot[1] - C.wallTop[1]) * t),
    Math.round(C.wallTop[2] + (C.wallBot[2] - C.wallTop[2]) * t),
  ];
  rect(0, y, W, y + 1, c);
}
rect(0, 700, W, H, C.floor);
for (let x = 0; x < W; x += 128) rect(x, 700, x + 5, H, C.floorDark);
rect(0, 688, W, 702, C.floorDark);
ellipse(512, 880, 470, 118, C.rugEdge);
ellipse(512, 876, 448, 106, C.rug);

// --- tipped mug and coffee spill (left) -----------------------------
ellipse(300, 852, 215, 52, C.coffee);
ellipse(268, 844, 150, 36, C.coffeeLight);
ellipse(452, 878, 62, 18, C.coffee);
ellipse(168, 886, 48, 14, C.coffee);
// mug lying on its side, mouth facing the spill
rect(196, 742, 330, 838, C.mug);
rect(196, 742, 330, 766, C.mugDark);
ellipse(330, 790, 26, 48, C.mugDark);
ellipse(330, 790, 16, 36, C.coffee);
ring(178, 790, 42, 15, C.mug);
ellipse(262, 790, 34, 34, C.white);
ellipse(262, 790, 22, 22, C.mug);
// drips from mug mouth into the puddle
thickLine(352, 812, 392, 848, 7, C.coffee);
ellipse(402, 854, 16, 8, C.coffee);

// --- coffee paw prints: spill -> cat --------------------------------
function pawPrint(cx: number, cy: number, s: number, c: RGB) {
  ellipse(cx, cy, 20 * s, 15 * s, c);
  ellipse(cx - 24 * s, cy - 16 * s, 8 * s, 11 * s, c);
  ellipse(cx - 8 * s, cy - 24 * s, 8 * s, 11 * s, c);
  ellipse(cx + 9 * s, cy - 24 * s, 8 * s, 11 * s, c);
  ellipse(cx + 24 * s, cy - 15 * s, 8 * s, 11 * s, c);
}
pawPrint(492, 824, 1.0, C.coffee);
pawPrint(556, 872, 1.05, C.coffee);
pawPrint(612, 824, 1.1, C.coffee);
pawPrint(664, 876, 1.15, C.coffee);

// --- the cat: sitting far too neatly (right) ------------------------
const catX = 800;
// tail curled around the base, tip twitching up
thickLine(catX + 128, 872, catX + 196, 838, 26, C.orange);
thickLine(catX + 196, 838, catX + 188, 762, 24, C.orange);
ellipse(catX + 188, 752, 26, 30, C.orangeDark);
// body and cream belly
ellipse(catX, 716, 148, 196, C.orange);
ellipse(catX, 752, 92, 140, C.cream);
// haunches
ellipse(catX - 132, 856, 62, 58, C.orange);
ellipse(catX + 132, 856, 62, 58, C.orange);
// front legs straight as rulers; left paw wet with coffee
rect(catX - 62, 742, catX - 14, 896, C.orange);
rect(catX + 14, 742, catX + 62, 896, C.orange);
ellipse(catX - 38, 902, 40, 20, C.coffee);
ellipse(catX + 38, 902, 40, 20, C.orange);
thickLine(catX - 52, 896, catX - 52, 910, 3, C.ink);
thickLine(catX - 24, 896, catX - 24, 910, 3, C.ink);
thickLine(catX + 24, 896, catX + 24, 910, 3, C.ink);
thickLine(catX + 52, 896, catX + 52, 910, 3, C.ink);
// body stripes
for (const dy of [-120, -72, -24]) {
  thickLine(catX - 140, 716 + dy, catX - 96, 700 + dy, 9, C.orangeDark);
  thickLine(catX + 140, 716 + dy, catX + 96, 700 + dy, 9, C.orangeDark);
}
// head
ellipse(catX, 452, 142, 122, C.orange);
// flattened guilty ears, splayed sideways
triangle(catX - 96, 372, catX - 196, 330, catX - 128, 452, C.orange);
triangle(catX + 96, 372, catX + 196, 330, catX + 128, 452, C.orange);
triangle(catX - 112, 392, catX - 168, 356, catX - 128, 436, C.pink);
triangle(catX + 112, 392, catX + 168, 356, catX + 128, 436, C.pink);
// forehead stripes
for (const dx of [-44, 0, 44])
  thickLine(catX + dx, 344, catX + dx, 386, 8, C.orangeDark);
// muzzle
ellipse(catX, 516, 78, 52, C.cream);
triangle(catX - 16, 492, catX + 16, 492, catX, 512, C.pink);
// flat guilty mouth
thickLine(catX - 34, 540, catX + 34, 540, 5, C.ink);
// huge eyes glancing sideways at the spill
ellipse(catX - 58, 446, 40, 46, C.white);
ellipse(catX + 58, 446, 40, 46, C.white);
ellipse(catX - 76, 452, 17, 24, C.ink);
ellipse(catX + 40, 452, 17, 24, C.ink);
ellipse(catX - 82, 442, 6, 8, C.white);
ellipse(catX + 34, 442, 6, 8, C.white);
// raised worried eyebrows
thickLine(catX - 96, 392, catX - 30, 376, 7, C.orangeDark);
thickLine(catX + 96, 392, catX + 30, 376, 7, C.orangeDark);
// whiskers
for (const dy of [-14, 0, 14]) {
  thickLine(catX - 70, 512 + dy, catX - 176, 500 + dy * 2, 3, C.ink);
  thickLine(catX + 70, 512 + dy, catX + 176, 500 + dy * 2, 3, C.ink);
}
// one nervous sweat drop
triangle(catX + 158, 356, catX + 182, 408, catX + 134, 408, C.sweat);
ellipse(catX + 158, 410, 24, 20, C.sweat);

// --- speech bubble ---------------------------------------------------
ellipse(320, 268, 272, 142, C.ink);
ellipse(320, 264, 264, 134, C.bubble);
triangle(520, 360, 640, 430, 460, 384, C.bubble);

// --- caption inside the bubble: tiny 5x7 pixel font -----------------
const GLYPH: Record<string, string[]> = {
  I: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "#####"],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  ".": [".....", ".....", ".....", ".....", ".....", ".##..", ".##.."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
};
function drawText(text: string, cx: number, cy: number, scale: number) {
  const charW = 6 * scale;
  let x = cx - (text.length * charW - scale) / 2;
  const y0 = cy - (7 * scale) / 2;
  for (const ch of text) {
    const g = GLYPH[ch];
    if (g)
      for (let r = 0; r < 7; r++)
        for (let col = 0; col < 5; col++)
          if (g[r][col] === "#")
            rect(x + col * scale, y0 + r * scale,
              x + (col + 1) * scale, y0 + (r + 1) * scale, C.ink);
    x += charW;
  }
}
drawText("I WAS", 320, 216, 10);
drawText("ASLEEP.", 320, 312, 10);

// --- PNG encode ------------------------------------------------------
const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++)
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
const raw = Buffer.alloc(H * (1 + W * 3));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 3)] = 0;
  Buffer.from(px.buffer, y * W * 3, W * 3).copy(raw, y * (1 + W * 3) + 1);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 2; // color type RGB
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);

const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, "entry.png"), png);
console.log(`entry ready: ${W}x${H} PNG, ${png.length} bytes, cat innocent`);
