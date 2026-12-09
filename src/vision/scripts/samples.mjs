import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

/**
 * The photos the page ships with: one per duplicate, plus a small thumbnail each.
 *
 * The folder is the source of truth. Exact copies are dropped by hash, and near copies by a
 * difference hash, so the same board photographed twice appears once.
 */

const here = new URL(".", import.meta.url).pathname;
const samples = join(here, "..", "..", "..", "samples");
const publicDir = join(here, "..", "..", "..", "public", "vision", "samples");
const fullDir = join(publicDir, "full");
const thumbDir = join(publicDir, "thumb");

const THUMB = 220;
const SIMILAR = 6;

const files = collect();
const kept = [];
const seenHash = new Map();
const seenNear = [];

for (const file of files) {
  const bytes = readFileSync(file);
  const exact = createHash("sha256").update(bytes).digest("hex");
  const twin = seenHash.get(exact);
  if (twin) {
    console.log(`duplicate ${relative(file)} matches ${relative(twin)}`);
    continue;
  }

  const image = sharp(bytes);
  const { width, height } = await image.metadata();
  const grey = await image.clone().greyscale().resize(9, 8, { fit: "fill" }).raw().toBuffer();
  const hash = dhash(grey);
  const near = seenNear.find((entry) => hamming(entry.dhash, hash) <= SIMILAR);
  if (near) {
    console.log(`near duplicate ${relative(file)} looks like ${relative(near.file)}`);
    continue;
  }

  seenHash.set(exact, file);
  seenNear.push({ dhash: hash, file });
  kept.push({ file, thumb: `thumb/${name(file)}.jpg`, width: width ?? 0, height: height ?? 0 });
}

mkdirSync(fullDir, { recursive: true });
mkdirSync(thumbDir, { recursive: true });
for (const sample of kept) {
  // The recogniser works at 800px, so 1600 keeps every detail it can use and makes the
  // deployed artifact small enough to rebuild on every push.
  await sharp(sample.file)
    .rotate()
    .resize({ width: 1600, withoutEnlargement: true })
    .jpeg({ quality: 82 })
    .toFile(join(fullDir, name(sample.file)));
  await sharp(sample.file).resize({ width: THUMB }).jpeg({ quality: 72 }).toFile(join(publicDir, sample.thumb));
}

writeFileSync(
  join(publicDir, "manifest.json"),
  `${JSON.stringify(
    kept.map((sample) => ({ file: name(sample.file), thumb: sample.thumb })),
    null,
    1,
  )}\n`,
);

console.log(`${files.length} photos, ${kept.length} unique, ${files.length - kept.length} dropped`);

function collect() {
  const out = [];
  // Only the committed photos: `custom` holds whatever was uploaded on this machine, and those
  // are not ours to publish.
  for (const dir of ["board-games"]) {
    const path = join(samples, dir);
    if (!existsSync(path)) continue;
    for (const entry of readdirSync(path).toSorted()) {
      const file = join(path, entry);
      if (statSync(file).isFile() && /\.(jpe?g|png|webp)$/i.test(entry)) out.push(file);
    }
  }
  return out;
}

function name(file) {
  return file.split("/").pop();
}

function relative(file) {
  return file.slice(samples.length + 1);
}

/** 64 bits, one per neighbour comparison, which survives resizing and re-compression. */
function dhash(grey) {
  let bits = 0n;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const left = grey[y * 9 + x] ?? 0;
      const right = grey[y * 9 + x + 1] ?? 0;
      bits = (bits << 1n) | (left > right ? 1n : 0n);
    }
  }
  return bits;
}

function hamming(a, b) {
  let diff = a ^ b;
  let count = 0;
  while (diff) {
    diff &= diff - 1n;
    count += 1;
  }
  return count;
}
