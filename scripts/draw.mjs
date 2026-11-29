// Writes dot-band drawings from the shapes in scripts/drawings.mjs.
//
//   npm run draw -- kaiju habits-q1    For every post whose file name contains one of the words, writes
//                                      <post>.dots.svg and previews it in dots-preview.png, as its band
//                                      at the full column width and at a phone's.
//   npm run draw -- --preview kaiju    Only the preview. No SVG is written.
//   npm run draw -- --check            Lists the drawings whose SVG isn't what this would write.
//
// It never writes a post that wasn't named. Afterwards, point the post's `dots_image` at the SVG and run
// `npm run dots`, which makes the dot map the page uses.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import sharp from 'sharp';
import { PALETTE, frame, grid, scene, seedFor } from '../src/dots/band.js';
import { drawings } from './drawings.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const postsDir = join(root, 'src/content/posts');
/** A post's band at the full column width and on a phone, as in `.band-post` in global.css, and its dot map. */
const WIDE = { w: 680, h: 260 }, PHONE = { w: 327, h: 180 }, PITCH = 5;
const COLS = 136, ROWS = 52;
const BACKGROUND = '#11100F';

const grey = (tone) => '#' + Math.round(tone * 255).toString(16).padStart(2, '0').repeat(3);

function slugOf(name) {
  const post = join(postsDir, `${name}.md`);
  if (!existsSync(post)) throw new Error(`scripts/drawings.mjs has "${name}", but there is no ${relative(root, post)}`);
  return /^slug:\s*["']?([^"'\r\n]+)/m.exec(readFileSync(post, 'utf8'))?.[1].trim() ?? name;
}

/** An entry as the post's SVG. Under the shapes, a black edge two dots wide clears the dunes from around them. */
function svgOf(name, { title, hw = 30, cx, flip, shapes }) {
  // Sit where the post's planet used to, as far as the drawing's width allows.
  cx ??= Math.round(Math.min(COLS - 3 - hw, Math.max(hw + 3, scene(seedFor(slugOf(name))).cx * COLS)));
  const move = (shape) => (shape.t ? ` transform="${shape.t}"` : '');
  const halo = shapes
    .filter((shape) => !shape.cut)
    .map((shape) => `<path d="${shape.d}" stroke-width="${(shape.line ?? 0) + 4}"${shape.line ? ' fill="none"' : ''}${move(shape)}/>`)
    .join('\n      ');
  const body = shapes
    .map((shape) => {
      const colour = shape.cut ? '#000' : grey(shape.tone);
      return shape.line
        ? `<path d="${shape.d}" fill="none" stroke="${colour}" stroke-width="${shape.line}"${move(shape)}/>`
        : `<path d="${shape.d}" fill="${colour}"${move(shape)}/>`;
    })
    .join('\n    ');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${COLS} ${ROWS}">
  <!-- ${title}. One unit is one dot: greys are dot sizes, and the dunes show where nothing is drawn. -->
  <g transform="translate(${cx} 0)${flip ? ' scale(-1 1)' : ''}" stroke-linecap="round" stroke-linejoin="round">
    <g fill="#000" stroke="#000">
      ${halo}
    </g>
    ${body}
  </g>
</svg>
`;
}

/** A drawing as the dots of its post's band, `w` by `h` pixels, drawn at `zoom`. */
async function band(drawing, slug, { w, h }, zoom) {
  const { data } = await sharp(Buffer.from(drawing)).resize(COLS, ROWS, { fit: 'fill' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  // A narrow band centres on the middle of what's drawn, as scripts/dots.mjs has it.
  let weight = 0, sum = 0;
  for (let k = 0; k < COLS * ROWS; k++) {
    weight += data[k * 4 + 3];
    sum += data[k * 4 + 3] * ((k % COLS) + 0.5);
  }
  const g = frame(grid(w, h, PITCH, seedFor(slug), { w: COLS, h: ROWS, data, anchor: weight ? sum / weight / COLS : 0.5 }), 0);
  let dots = '';
  for (let k = 0; k < g.n; k++) {
    if (g.r[k]) dots += `<circle cx="${g.x[k]}" cy="${g.y[k]}" r="${g.r[k].toFixed(2)}" fill="${PALETTE[g.tint[k]]}"/>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * zoom}" height="${h * zoom}"><rect width="${w}" height="${h}" fill="${BACKGROUND}"/>${dots}</svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

/** One row per drawing: the full-width band on the left, a phone's on the right. */
async function preview(names, out) {
  const zoom = 1.5, gap = 10, step = WIDE.h * zoom + gap;
  const tiles = [];
  for (const [row, name] of names.entries()) {
    const drawing = svgOf(name, drawings[name]), slug = slugOf(name), top = Math.round(row * step);
    tiles.push({ input: await band(drawing, slug, WIDE, zoom), left: 0, top }, { input: await band(drawing, slug, PHONE, zoom), left: WIDE.w * zoom + gap, top });
  }
  const width = Math.round((WIDE.w + PHONE.w) * zoom + gap), height = Math.round(names.length * step - gap);
  await sharp({ create: { width, height, channels: 3, background: '#3a3a3a' } }).composite(tiles).png().toFile(out);
  console.log(`draw: previewed in ${out}, top to bottom: ${names.join(', ')}`);
}

const pathOf = (name) => join(postsDir, `${name}.dots.svg`);

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { preview: { type: 'boolean' }, check: { type: 'boolean' }, out: { type: 'string', default: 'dots-preview.png' } },
});

if (values.check) {
  const stale = Object.keys(drawings).filter((name) => !existsSync(pathOf(name)) || readFileSync(pathOf(name), 'utf8') !== svgOf(name, drawings[name]));
  for (const name of stale) console.log(`draw: ${relative(root, pathOf(name))} ${existsSync(pathOf(name)) ? 'differs' : 'is missing'}`);
  console.log(`draw: ${Object.keys(drawings).length - stale.length} of ${Object.keys(drawings).length} drawings match their SVG`);
  process.exitCode = stale.length ? 1 : 0;
} else {
  const names = Object.keys(drawings).filter((name) => positionals.some((word) => name.includes(word)));
  if (!names.length) {
    console.error(positionals.length ? `draw: no drawing in scripts/drawings.mjs matches ${positionals.join(', ')}` : 'draw: name the posts to draw, such as "npm run draw -- kaiju". See the top of scripts/draw.mjs.');
    process.exit(1);
  }
  if (!values.preview) {
    for (const name of names) {
      writeFileSync(pathOf(name), svgOf(name, drawings[name]));
      const wired = /^dots_image:/m.test(readFileSync(join(postsDir, `${name}.md`), 'utf8'));
      console.log(`draw: wrote ${relative(root, pathOf(name))}${wired ? '' : ` (the post has no dots_image yet: add dots_image: "${name}.dots.svg")`}`);
    }
  }
  await preview(names, values.out);
}
