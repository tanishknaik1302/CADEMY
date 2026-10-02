/**
 * Regenerates the logo assets from brand/logo-source.png (white linework on navy):
 *   public/brand/logo.png    white linework on transparent, cropped to the artwork, at 2×
 *   src/app/icon.png         64 × 64 favicon on the navy plate (reads on light browser tabs)
 *   src/app/apple-icon.png   180 × 180 touch icon on the navy plate
 * Run: npx tsx scripts/brand-assets.ts   (sharp is installed with Next.js)
 */
import sharp from 'sharp';

const SOURCE = 'brand/logo-source.png';
const NAVY = { r: 13, g: 25, b: 37 }; // #0d1925, the logo's background and the site's --bg
const INK = [242, 245, 247]; // colour of the transparent logo's lines

const luminance = (r: number, g: number, b: number) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

async function main() {
  const { data, info } = await sharp(SOURCE).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const background = luminance(NAVY.r, NAVY.g, NAVY.b);
  const rgba = Buffer.alloc(info.width * info.height * 4);
  let minX = info.width;
  let minY = info.height;
  let maxX = 0;
  let maxY = 0;

  // Alpha from how much brighter than the navy each pixel is; faint noise is dropped.
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * 3;
      const o = (y * info.width + x) * 4;
      let a = (luminance(data[i]!, data[i + 1]!, data[i + 2]!) - background) / (255 - background);
      a = a < 0.05 ? 0 : Math.min(1, a * 1.08);
      rgba[o] = INK[0]!;
      rgba[o + 1] = INK[1]!;
      rgba[o + 2] = INK[2]!;
      rgba[o + 3] = Math.round(a * 255);
      if (a > 0) {
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
    }
  }

  const pad = 2;
  const left = Math.max(0, minX - pad);
  const top = Math.max(0, minY - pad);
  const crop = {
    left,
    top,
    width: Math.min(info.width - left, maxX - minX + 1 + 2 * pad),
    height: Math.min(info.height - top, maxY - minY + 1 + 2 * pad),
  };

  const transparent = await sharp(rgba, { raw: { width: info.width, height: info.height, channels: 4 } }).extract(crop).png().toBuffer();
  await sharp(transparent).resize({ width: crop.width * 2, kernel: 'lanczos3' }).png({ compressionLevel: 9 }).toFile('public/brand/logo.png');

  const plate = (size: number, inset: number) =>
    sharp(SOURCE)
      .removeAlpha()
      .extract(crop)
      .resize({ width: size - 2 * inset, height: size - 2 * inset, fit: 'contain', background: NAVY, kernel: 'lanczos3' })
      .extend({ top: inset, bottom: inset, left: inset, right: inset, background: NAVY })
      .png({ compressionLevel: 9 });
  await plate(64, 2).toFile('src/app/icon.png');
  await plate(180, 14).toFile('src/app/apple-icon.png');

  for (const file of ['public/brand/logo.png', 'src/app/icon.png', 'src/app/apple-icon.png']) {
    const m = await sharp(file).metadata();
    console.log(`${file}  ${m.width} × ${m.height}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
