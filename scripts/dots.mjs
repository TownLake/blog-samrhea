// Draws the dot bands at build time.
//
//   node scripts/dots.mjs                 For every post with `dots_image`, writes its dot map (a tiny
//                                         greyscale PNG, one pixel per dot) next to the post. Then writes a
//                                         static SVG of every band to public/dots/, shown until the page
//                                         script takes over (and for good without JavaScript). The band
//                                         on every other page shows src/dots/home.dots.svg, a drawing on
//                                         a 113×20 canvas, or a planet if that file is gone.
//   npm run dots -- photo.jpg             Previews a photo or a drawing as dots in dots-preview.png.
//       [--focus "x y"] [--out file.png]
//
// A `dots_image` is a photo, which fills the band, or a drawing: an SVG on a 136×52 canvas, one unit per
// dot, whose greys are dot sizes and which leaves the dunes showing wherever it is transparent.
//
// The dots themselves are drawn by the page script's own maths (src/dots/band.js).
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { crc32 } from 'node:zlib';
import sharp from 'sharp';
import { PALETTE, frame, grid, seedFor } from '../src/dots/band.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const postsDir = join(root, 'src/content/posts');
const outDir = join(root, 'public/dots');
const homeDrawing = join(root, 'src/dots/home.dots.svg');

/** Bands at the full column width. Their heights and pitches match `.band` in global.css. */
const HOME = { w: 680, h: 120, pitch: 6 };
const POST = { w: 680, h: 260, pitch: 5 };
/** A dot map has one pixel per dot of the full-width band. */
const COLS = POST.w / POST.pitch, ROWS = POST.h / POST.pitch;
const HOME_COLS = Math.floor(HOME.w / HOME.pitch), HOME_ROWS = HOME.h / HOME.pitch;
/** Bump to regenerate every dot map after changing how they're made. */
const RECIPE = 'dots-1';
const BACKGROUND = '#11100F';

/** `dots_focus: "x y"` is the crop centre, as fractions ("0.5 0.3") or percentages ("50% 30%"). */
function parseFocus(focus = '50% 50%') {
  const parts = focus.trim().split(/[\s,]+/).map((part) => (part.endsWith('%') ? parseFloat(part) / 100 : parseFloat(part)));
  if (parts.length !== 2 || parts.some((n) => !(n >= 0 && n <= 1))) throw new Error(`dots_focus "${focus}" should look like "50% 30%" or "0.5 0.3"`);
  return parts;
}

/**
 * A photo as a dot map: cropped to the band's shape around the focus, greyscale, contrast boosted.
 * `anchor` is where the focus ended up across the map (0 to 1). Narrower bands keep that part in view.
 */
async function dotMap(photo, focus) {
  const [fx, fy] = parseFocus(focus);
  const { data, info } = await sharp(photo).rotate().greyscale().raw().toBuffer({ resolveWithObject: true });
  const width = Math.min(info.width, Math.round((info.height * COLS) / ROWS));
  const height = Math.min(info.height, Math.round((width * ROWS) / COLS));
  const left = Math.round(Math.min(info.width - width, Math.max(0, fx * info.width - width / 2)));
  const top = Math.round(Math.min(info.height - height, Math.max(0, fy * info.height - height / 2)));
  const png = await sharp(data, { raw: info })
    .extract({ left, top, width, height })
    .resize(COLS, ROWS, { fit: 'fill' })
    .normalise({ lower: 2, upper: 98 })
    .linear(1.3, -0.15 * 255)
    .toColourspace('b-w')
    .png({ compressionLevel: 9 })
    .toBuffer();
  return { png, anchor: Math.min(1, Math.max(0, (fx * info.width - left) / width)) };
}

/**
 * A drawing as a dot map: its greys and its transparency, one unit per dot, untouched. Unless a focus
 * is given, the anchor is the middle of what's drawn.
 */
async function drawingMap(drawing, focus, cols = COLS, rows = ROWS) {
  const { data } = await sharp(drawing).resize(cols, rows, { fit: 'fill' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let weight = 0, sum = 0;
  for (let k = 0; k < cols * rows; k++) {
    weight += data[k * 4 + 3];
    sum += data[k * 4 + 3] * ((k % cols) + 0.5);
  }
  const png = await sharp(data, { raw: { width: cols, height: rows, channels: 4 } }).toColourspace('b-w').png({ compressionLevel: 9 }).toBuffer();
  return { png, anchor: focus ? parseFocus(focus)[0] : weight ? sum / weight / cols : 0.5 };
}

const isDrawing = (ref) => /\.svg$/i.test(ref);
const mapOf = (source, ref, focus) => (isDrawing(ref) ? drawingMap : dotMap)(source, focus);

/** The pixels of a dot map, as the RGBA band.js samples. */
async function pixels(png, anchor = 0.5) {
  const { data, info } = await sharp(png).toColourspace('srgb').ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { w: info.width, h: info.height, data, anchor };
}

// A dot map carries a PNG text chunk, "dots": a hash of what it was made from, so it's only remade when
// that changes, then its anchor, which Band.astro reads.
const TEXT = Buffer.from('tEXt'), LABEL = Buffer.from('dots\0');

function stamp(png, key) {
  const body = Buffer.concat([TEXT, LABEL, Buffer.from(key)]);
  const chunk = Buffer.alloc(body.length + 8);
  chunk.writeUInt32BE(body.length - 4);
  body.copy(chunk, 4);
  chunk.writeUInt32BE(crc32(body), body.length + 4);
  return Buffer.concat([png.subarray(0, 33), chunk, png.subarray(33)]); // right after the header chunk
}

function stampOf(png) {
  for (let at = 8; at < png.length; at += png.readUInt32BE(at) + 12) {
    const body = png.subarray(at + 4, at + 8 + png.readUInt32BE(at));
    if (body.subarray(0, 9).equals(Buffer.concat([TEXT, LABEL]))) return body.subarray(9).toString();
  }
}

/** A band's first frame as an SVG. Each dot is a zero-length stroke with round caps, grouped by colour and size. */
function svg({ w, h, pitch }, seed, image) {
  const g = frame(grid(w, h, pitch, seed, image), 0);
  const paths = new Map();
  for (let k = 0; k < g.n; k++) {
    if (!g.r[k]) continue;
    const key = `${g.tint[k]} ${Math.round(g.r[k] * 10)}`; // radii in steps of 0.1px
    paths.set(key, `${paths.get(key) ?? ''}M${k % g.cols} ${Math.floor(k / g.cols)}z`);
  }
  const groups = PALETTE.map((colour, c) => {
    const sizes = [...paths].filter(([key]) => key.startsWith(`${c} `));
    return `<g stroke="${colour}">${sizes.map(([key, d]) => `<path stroke-width="${+((key.split(' ')[1] / 10) * 2 / pitch).toFixed(4)}" d="${d}"/>`).join('')}</g>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><g fill="none" stroke-linecap="round" transform="translate(${g.x0} ${g.y0}) scale(${pitch})">${groups.join('')}</g></svg>\n`;
}

const isUrl = (ref) => /^https?:\/\//.test(ref);

async function fetchPhoto(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`couldn't fetch ${url} (${res.status})`);
  return Buffer.from(await res.arrayBuffer());
}

/** A top-level string from a post's front matter. */
function field(frontMatter, key) {
  const match = new RegExp(`^${key}:[ \\t]*(?:"([^"]*)"|'([^']*)'|([^#\\r\\n]*))`, 'm').exec(frontMatter);
  return (match?.[1] ?? match?.[2] ?? match?.[3])?.trim() || undefined;
}

/** Returns the dot map at `out`, making it first unless it carries `key`: a hash of what it's made from. */
async function current(out, key, make) {
  const existing = existsSync(out) ? readFileSync(out) : undefined;
  if (existing && stampOf(existing)?.startsWith(`${key} `)) return existing;
  const map = await make();
  const png = stamp(map.png, `${key} ${map.anchor.toFixed(3)}`);
  writeFileSync(out, png);
  console.log(`dots: wrote ${relative(root, out)} (${png.length} bytes)`);
  return png;
}

/** Makes sure a post's dot map is current and returns it. `ref` is a URL, or a path from the post or the repo root. */
async function dotMapFor(file, ref, focus) {
  const out = join(postsDir, file.replace(/\.md$/, '.dots.png'));
  const existing = existsSync(out) ? readFileSync(out) : undefined;
  const local = isUrl(ref) ? undefined : [resolve(postsDir, ref), resolve(root, ref)].find(existsSync);
  if (!isUrl(ref) && !local) {
    // The photo itself doesn't need to be committed, as long as its dot map is.
    if (existing) return existing;
    throw new Error(`${file}: dots_image "${ref}" not found, and there is no ${relative(root, out)} to use instead`);
  }

  const hash = createHash('sha1').update(`${RECIPE}|${ref}|${focus ?? ''}|`);
  const key = (local ? hash.update(readFileSync(local)) : hash).digest('hex');
  return current(out, key, async () => mapOf(local ?? (await fetchPhoto(ref)), ref, focus));
}

/** The dot map of the drawing in the band every other page shares, if there is one. */
async function homeMap() {
  if (!existsSync(homeDrawing)) return;
  const key = createHash('sha1').update(`${RECIPE}|home|`).update(readFileSync(homeDrawing)).digest('hex');
  return pixels(await current(homeDrawing.replace(/\.svg$/, '.png'), key, () => drawingMap(homeDrawing, undefined, HOME_COLS, HOME_ROWS)));
}

async function build() {
  rmSync(outDir, { recursive: true, force: true });
  const write = (name, contents) => {
    const path = join(outDir, `${name}.svg`);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, contents);
  };

  write('home', svg(HOME, 0, await homeMap()));
  let pictures = 0, posts = 0;
  for (const file of readdirSync(postsDir).filter((name) => name.endsWith('.md'))) {
    const frontMatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(readFileSync(join(postsDir, file), 'utf8'))?.[1] ?? '';
    if (field(frontMatter, 'draft') === 'true') continue;
    const slug = field(frontMatter, 'slug') ?? file.replace(/\.md$/, '');
    const ref = field(frontMatter, 'dots_image');
    const image = ref && (await pixels(await dotMapFor(file, ref, field(frontMatter, 'dots_focus'))));
    write(slug, svg(POST, seedFor(slug), image));
    posts++;
    if (image) pictures++;
  }
  console.log(`dots: ${posts + 1} bands drawn, ${pictures} from a picture`);
}

async function preview(photo, { focus, out = 'dots-preview.png' }) {
  const map = await mapOf(isUrl(photo) ? await fetchPhoto(photo) : photo, photo, focus);
  const image = await pixels(map.png, map.anchor);
  await sharp(Buffer.from(svg(POST, seedFor(photo), image)), { density: 216 }).flatten({ background: BACKGROUND }).png().toFile(out);
  console.log(`dots: ${photo} → ${out} (${COLS}×${ROWS} dots)`);
}

const { values, positionals } = parseArgs({ allowPositionals: true, options: { focus: { type: 'string' }, out: { type: 'string' } } });
await (positionals[0] ? preview(positionals[0], values) : build());
