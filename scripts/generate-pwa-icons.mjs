#!/usr/bin/env node
/**
 * Regenerates the full-bleed app icons (apple-touch-icon + maskable PNGs) from the
 * rounded master icon `public/icons/icon-512.png`.
 *
 * The master has transparent rounded corners; flattening it onto TAP red gives a
 * square with no seam, so the old light halo around the corners (issue #152) can't
 * come back. The master is a PNG on purpose: `public/icon.svg` draws the T with a
 * web font, which renders differently depending on the fonts installed.
 *
 * Usage: node scripts/generate-pwa-icons.mjs
 */
import { fileURLToPath } from "node:url";

import sharp from "sharp";

const TAP_RED = "#b31b1b";
const MASTER = "icons/icon-512.png";
const OUTPUTS = [
  { file: "apple-touch-icon.png", size: 180 },
  { file: "icons/icon-maskable-192.png", size: 192 },
  { file: "icons/icon-maskable-512.png", size: 512 },
];

const pub = (path) => fileURLToPath(new URL(`../public/${path}`, import.meta.url));

const fullBleed = await sharp(pub(MASTER)).flatten({ background: TAP_RED }).png().toBuffer();

for (const { file, size } of OUTPUTS) {
  await sharp(fullBleed)
    .resize(size, size, { kernel: "lanczos3" })
    // Opaque RGB without alpha: iOS and Android masks get nothing to show through.
    .removeAlpha()
    .png({ compressionLevel: 9, palette: false })
    .toFile(pub(file));
  console.log(`✓ public/${file} (${size}×${size})`);
}
