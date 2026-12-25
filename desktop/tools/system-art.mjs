import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { crc32, deflateSync } from "node:zlib";
import assert from "node:assert/strict";
function png(file, w, h, pixel) {
  const scan = Buffer.alloc((4 * w + 1) * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      scan.set(pixel(x, y), y * (4 * w + 1) + 1 + x * 4);
  const uint = (n) => {
    const b = Buffer.alloc(4);
    b.writeUInt32BE(n);
    return b;
  };
  function chunk(tag, data) {
    const body = Buffer.concat([Buffer.from(tag), data]);
    return Buffer.concat([uint(data.length), body, uint(crc32(body))]);
  }
  writeFileSync(
    "src/assets/" + file + ".png",
    Buffer.concat([
      Buffer.from("89504e470d0a1a0a", "hex"),
      chunk(
        "IHDR",
        Buffer.concat([uint(w), uint(h), Buffer.from([8, 6, 0, 0, 0])]),
      ),
      chunk("IDAT", deflateSync(scan)),
      chunk("IEND", Buffer.alloc(0)),
    ]),
  );
}
// TT.experience uses 24-bit DIBs and the #ff00ff color key in Skin.xml.
for (const name of readdirSync("materials/tt").filter((n) =>
  n.endsWith(".bmp"),
)) {
  const bmp = readFileSync("materials/tt/" + name);
  const offset = bmp.readUInt32LE(10),
    w = bmp.readUInt32LE(18),
    h = bmp.readUInt32LE(22);
  assert.equal(bmp.readUInt16LE(28), 24);
  assert.equal(bmp.readUInt32LE(30), 0);
  const stride = (w * 3 + 3) & ~3;
  assert.ok(offset + h * stride <= bmp.length);
  png("tt/" + name.slice(0, -4), w, h, (x, y) => {
    const i = offset + (h - 1 - y) * stride + x * 3;
    const r = bmp[i + 2],
      g = bmp[i + 1],
      b = bmp[i];
    return [r, g, b, r === 255 && g === 0 && b === 255 ? 0 : 255];
  });
}
// Award EPA 1.0: 17 x 6 character cells, each with an attribute and 14 eight-bit rows.
const epa = readFileSync("materials/BIOSLOGO.EPA");
assert.equal(epa.readUInt16LE(0), 0x0611);
const colors = [
  [0, 0, 0, 255],
  [85, 255, 85, 255],
  [255, 255, 85, 255],
];
png("energy", 136, 84, (x, y) => {
  const cell = Math.floor(y / 14) * 17 + Math.floor(x / 8);
  const bit = epa[104 + cell * 14 + (y % 14)] & (128 >> (x % 8));
  return colors[bit ? epa[2 + cell] : 0];
});
// 18 frames, stored left-to-right as uncompressed BGRA rows in RT_BITMAP 5003.
const dib = readFileSync("materials/imageres-5003.dib");
assert.equal(dib.readUInt32LE(4), 450);
assert.equal(dib.readUInt32LE(8), 25);
assert.equal(dib.readUInt16LE(14), 32);
png("spinner", 450, 25, (x, y) => {
  const p = 40 + 4 * ((24 - y) * 450 + x);
  return [dib[p + 2], dib[p + 1], dib[p], dib[p + 3]];
});

// Preserve the separate 32-bit drawings for each shell icon size.
const ie = readFileSync("materials/iexplore_7.ico");
assert.equal(ie.readUInt32LE(0), 0x10000);
const entries = Array.from({ length: ie.readUInt16LE(4) }, (_, i) =>
  ie.subarray(6 + 16 * i, 22 + 16 * i),
);
for (const size of [16, 24, 32, 48]) {
  const entry = entries.find(
    (e) => e[0] === size && e[1] === size && e.readUInt16LE(6) === 32,
  );
  assert.ok(entry, `Missing ${size}px IE icon`);
  const offset = entry.readUInt32LE(12);
  const length = entry.readUInt32LE(8);
  assert.ok(offset + length <= ie.length);
  const header = Buffer.concat([ie.subarray(0, 6), entry]);
  header.writeUInt16LE(1, 4);
  header.writeUInt32LE(header.length, 18);
  writeFileSync(
    `src/assets/ie${size}.ico`,
    Buffer.concat([header, ie.subarray(offset, offset + length)]),
  );
}
