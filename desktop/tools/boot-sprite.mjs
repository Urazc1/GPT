import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { crc32, deflateSync } from "node:zlib";
import assert from "node:assert/strict";

// Store the original bitmap unchanged. Repack only the frame positions so
// browsers needn't allocate a texture 21,000 pixels high.
const bmp = readFileSync("materials/activity.bmp");
assert.equal(
  createHash("sha256").update(bmp).digest("hex"),
  "7ac6141518bb34b6b27186569102c8d475eeb5cb75388f5256f458d82933d416",
);
assert.equal(bmp.toString("ascii", 0, 2), "BM");
assert.equal(bmp.readInt32LE(18), 200);
assert.equal(bmp.readInt32LE(22), 21000);
assert.equal(bmp.readUInt16LE(28), 24);
assert.equal(bmp.readUInt32LE(30), 0);
const width = 3000,
  height = 1400,
  offset = bmp.readUInt32LE(10);
const scan = Buffer.alloc(height * (1 + width * 3));
for (let f = 0; f < 105; f++) {
  for (let y = 0; y < 200; y++) {
    // A positive BMP height means the bottom row comes first.
    let src = offset + (20999 - (200 * f + y)) * 600;
    let dst =
      (200 * Math.floor(f / 15) + y) * (1 + width * 3) + 1 + (f % 15) * 600;
    for (let x = 0; x < 200; x++, src += 3, dst += 3) {
      scan[dst] = bmp[src + 2];
      scan[dst + 1] = bmp[src + 1];
      scan[dst + 2] = bmp[src];
    }
  }
}
const u32 = (n) => {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
};
function chunk(name, payload) {
  const data = Buffer.concat([Buffer.from(name), payload]);
  return Buffer.concat([u32(payload.length), data, u32(crc32(data))]);
}
const png = Buffer.concat([
  Buffer.from("89504e470d0a1a0a", "hex"),
  chunk(
    "IHDR",
    Buffer.concat([u32(width), u32(height), Buffer.from([8, 2, 0, 0, 0])]),
  ),
  chunk("IDAT", deflateSync(scan, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);
writeFileSync("src/assets/boot.png", png);
console.log("105 frames -> 15 × 7, 24-bit RGB PNG", png.length);
