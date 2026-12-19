// Bakes the brand duotone (black shadows, #FFDE59 highlights) into copies of the road photos.
// Doing it in CSS with mix-blend-mode proved unreliable in Chrome next to animated layers.
//
//   node scripts/make-duotone.mjs   -> public/photos/duotone/*.jpg
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const SRC = "public/photos";
const OUT = path.join(SRC, "duotone");
const YELLOW = [0xff, 0xde, 0x59];

fs.mkdirSync(OUT, { recursive: true });

for (const file of fs.readdirSync(SRC).filter((f) => f.endsWith(".jpg"))) {
  const { data, info } = await sharp(path.join(SRC, file))
    .resize({ width: 2000, withoutEnlargement: true })
    .grayscale()
    .normalise({ lower: 2, upper: 98 })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const rgb = Buffer.alloc(info.width * info.height * 3);
  for (let i = 0; i < data.length; i++) {
    // Lift the midtones so highlights reach the full brand yellow rather than mustard.
    const g = Math.min(1, Math.pow(data[i] / 255, 0.7) * 1.1);
    rgb[i * 3] = YELLOW[0] * g;
    rgb[i * 3 + 1] = YELLOW[1] * g;
    rgb[i * 3 + 2] = YELLOW[2] * g;
  }

  await sharp(rgb, { raw: { width: info.width, height: info.height, channels: 3 } })
    .jpeg({ quality: 78, mozjpeg: true })
    .toFile(path.join(OUT, file));
  console.log(`duotone/${file}`);
}
