// The drawings in the dot bands, as shapes. `npm run draw` (scripts/draw.mjs) turns an entry into its post's
// SVG, src/content/posts/<post>.dots.svg, which is what the build reads.
//
// An entry is keyed by the post's file name:
//   title   what it is, for the comment in the SVG
//   hw      half the drawing's width, which keeps it inside the band
//   cx      optional: where its middle goes, 0 to 136. Without it, it sits where the post's planet used to.
//   flip    optional: mirrored
//   shapes  drawn in order around x = 0, on a canvas 52 units tall. One unit is one dot.
//
// A shape is a fill (F), a line (L), a black hole (X) or a black line (XL). Tones are dot sizes: B bright,
// M mid, D dim. A D fill barely shows, and bright on mid is hard to tell apart: outline a container with
// lines, and cut detail out of a bright shape in black.
//
// The jersey on 2023-08-26-benfica was drawn by hand and isn't here.

const B = 1, M = 0.72, D = 0.5;
const F = (d, tone = B) => ({ d, tone });
const L = (d, w = 2, tone = B) => ({ d, tone, line: w });
const X = (d) => ({ d, cut: true });
const XL = (d, w = 1.5) => ({ d, cut: true, line: w });
/** Shapes moved to (x, y) and scaled, for reusing a part at another size. */
const at = (shapes, x, y, s = 1) => shapes.map((sh) => ({ ...sh, t: `translate(${x} ${y}) scale(${s})` }));

// Paths.
const rect = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}z`;
const rrect = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${-(w - 2 * r)}q${-r} 0 ${-r} ${-r}v${-(h - 2 * r)}q0 ${-r} ${r} ${-r}z`;
const circle = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const ellipse = (x, y, rx, ry) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0z`;
const heart = (x, y, s = 1) => `M${x} ${y + 3 * s}q${-3 * s} ${-5 * s} ${-7 * s} ${-2 * s}q${-3 * s} ${3 * s} ${s} ${8 * s}l${6 * s} ${6 * s}l${6 * s} ${-6 * s}q${4 * s} ${-5 * s} ${s} ${-8 * s}q${-4 * s} ${-3 * s} ${-7 * s} ${2 * s}z`;
const waves = (x, y, n) => `M${x} ${y}q5 -4 10 0${'t10 0'.repeat(n - 1)}`;
function gear(x, y, ro, ri, n) {
  const pts = [];
  for (let k = 0; k < 4 * n; k++) {
    const a = ((k - 0.5) * Math.PI) / (2 * n), r = k % 4 < 2 ? ro : ri;
    pts.push(`${(x + r * Math.cos(a)).toFixed(1)} ${(y + r * Math.sin(a)).toFixed(1)}`);
  }
  return `M${pts.join('L')}Z`;
}

// Lettering is a 5×7 dot font. Add a glyph here before using a new character.
const FONT = {
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  6: ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  9: ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  '?': ['01110', '10001', '00001', '00010', '00100', '00000', '00100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};
/** `str` centred on `cx` with its top at `y`, each cell of a glyph `scale` units square (2 or more). */
function text(str, cx, y, scale) {
  const x0 = Math.round(cx - (str.length * 6 * scale - scale) / 2);
  let d = '';
  [...str].forEach((ch, n) => FONT[ch].forEach((row, j) => {
    for (const run of row.matchAll(/1+/g)) d += `M${x0 + (n * 6 + run.index) * scale} ${y + j * scale}h${run[0].length * scale}v${scale}h-${run[0].length * scale}z`;
  }));
  return d;
}

// Parts used more than once.
const toothbrush = (label) => [
  F(rrect(-34, 17, 52, 5, 2.5), M),
  F(rect(14, 15, 20, 7), B),
  F(rect(16, 6, 16, 9), B), X(rect(20, 6, 1.5, 8)), X(rect(25.5, 6, 1.5, 8)),
  F(text(label, 0, 30, 2), B),
];
const books = (year) => [
  F(text(year, 0, 3, 2), B),
  F(rect(-22, 22, 38, 8), M), X(rect(-17, 25, 8, 2)),
  F(rect(-16, 31, 36, 8), B), X(rect(8, 34, 8, 2)),
  F(rect(-20, 40, 40, 8), M), X(rect(-15, 43, 12, 2)),
];
const car = [
  F('M-30 30H30Q33 30 33 34V40H-33V34Q-33 30 -30 30Z', M),
  F('M-17 30L-10 19H10L19 30Z', M),
  F('M-12 29L-8 21H-1V29Z', B), F('M2 21H9L15 29H2Z', B),
  F(circle(-18, 41, 6), B), X(circle(-18, 41, 2)),
  F(circle(18, 41, 6), B), X(circle(18, 41, 2)),
  F(rect(30, 32, 3, 3), B),
];
const probe = [
  F(rect(-7, 8, 14, 8), M), F(rect(-7, 36, 14, 8), M), F(rect(-1, 16, 2, 4), M), F(rect(-1, 32, 2, 4), M),
  L('M-10 26H-26', 2, M), F(circle(-29, 26, 3.5), M),
  F(rrect(-10, 20, 20, 12, 3), B), X(circle(2, 26, 2.5)),
  L('M10 26H16', 2, B), L('M13 15Q23 26 13 37', 2.5, B),
];
const globe = [
  F(circle(0, 26, 16), M),
  F('M-8 14Q-2 12 0 18Q-2 24 -8 24Q-12 20 -8 14Z', B),
  F('M4 24Q12 22 12 30Q8 38 4 34Z', B),
  F('M-10 30Q-4 30 -6 38Q-10 38 -10 30Z', B),
];
const helicopter = [
  F(rect(-30, 13, 60, 2.5), B), F(rect(-1, 15, 2, 7), B),
  F('M14 27H40V31H14Z', M), L(circle(40, 26, 5), 2, B),
  F(ellipse(0, 30, 18, 9), M),
  F('M-16 29Q-12 22 -4 22V30H-17Z', B),
  L('M-8 39V44M8 39V44', 2, M), L('M-14 45H14', 2, B),
];
const doll = [
  F('M0 4Q9 4 9 14Q9 19 13 24Q18 32 16 42Q15 48 0 48Q-15 48 -16 42Q-18 32 -13 24Q-9 19 -9 14Q-9 4 0 4Z', M),
  F(circle(0, 14, 6), B), X(circle(-2.2, 13, 1)), X(circle(2.2, 13, 1)),
  F(ellipse(0, 36, 9, 8), B), X(circle(0, 36, 3)),
];
const barchart = [
  F(rect(-22, 34, 8, 12), M), F(rect(-10, 26, 8, 20), B), F(rect(2, 30, 8, 16), M), F(rect(14, 16, 8, 30), B),
  F(rect(-26, 46, 52, 2), B),
];
const ship = (parts) => [L(waves(-46, 49, 9), 2, M), ...parts];
const clock = [
  L(circle(0, 26, 19), 3.5, B), F(rect(-1, 10, 2, 4), B), F(rect(-1, 38, 2, 4), B), F(rect(-16, 25, 4, 2), B), F(rect(12, 25, 4, 2), B),
  L('M0 26V14M0 26L9 31', 2.5, B), F(circle(0, 26, 2), B),
];
const keyhole = (x, y, r) => [X(circle(x, y, r)), X(`M${x - r / 2} ${y + r * 0.6}L${x - r * 0.9} ${y + r * 3}H${x + r * 0.9}L${x + r / 2} ${y + r * 0.6}Z`)];

export const drawings = {
  '2019-04-07-analyze-media-habits': { title: 'A television showing a chart', hw: 26, shapes: [
    L('M-8 2L0 10L8 2', 2, B), F(rect(-15, 41, 4, 5), B), F(rect(11, 41, 4, 5), B),
    F(rrect(-25, 10, 50, 31, 3), M), X(rect(-21, 14, 42, 23)),
    F(rect(-16, 27, 5, 8), B), F(rect(-8, 22, 5, 13), B), F(rect(0, 25, 5, 10), B), F(rect(8, 17, 5, 18), B),
  ] },
  '2019-06-20-signal-traffic-noise': { title: 'A traffic light', hw: 12, shapes: [
    F(rect(-2, 42, 4, 8), M), F(rrect(-10, 3, 20, 40, 4), M),
    X(circle(0, 11, 5.5)), X(circle(0, 23, 5.5)), X(circle(0, 35, 5.5)),
    F(circle(0, 11, 4.5), B), L(circle(0, 23, 3), 1.6, M), L(circle(0, 35, 3), 1.6, M),
  ] },
  '2019-07-20-sidecar-cloudflared': { title: 'A motorcycle and sidecar', hw: 40, shapes: [
    L(circle(-30, 38, 8), 3, B), L(circle(28, 38, 8), 3, B),
    L('M-30 38L-18 24H8L28 38', 2.5, B), F(rect(-28, 20, 12, 3.5), B), F('M-14 19H4L8 25H-14Z', B),
    L('M10 26L16 13H22', 2.5, B), F(circle(20, 20, 2.5), M),
    F('M-14 43Q-16 30 -4 29H14Q24 32 22 43Z', M), F('M2 29L6 22H10V29Z', B), F(circle(4, 45, 4.5), B), X(circle(4, 45, 1.5)),
  ] },
  '2019-09-02-switching-country-phones': { title: 'A phone with a signal', hw: 14, shapes: [
    F(rrect(-13, 3, 26, 46, 4), M), X(rect(-10, 8, 20, 33)), F(circle(0, 45, 2), B),
    F(rect(-7, 29, 3.5, 6), B), F(rect(-1.75, 23, 3.5, 12), B), F(rect(3.5, 16, 3.5, 19), B),
  ] },
  '2019-10-01-porting-blog-to-workers-sites': { title: 'A crab', hw: 34, shapes: [
    L('M-14 36L-25 42M-12 40L-21 48M14 36L25 42M12 40L21 48', 2, M),
    L('M-14 28Q-26 26 -27 16M14 28Q26 26 27 16', 3, M),
    F(circle(-27, 12, 6.5), B), X('M-27 13L-32 3H-22Z'), F(circle(27, 12, 6.5), B), X('M27 13L32 3H22Z'),
    F(rect(-6.5, 17, 2.5, 8), B), F(rect(4, 17, 2.5, 8), B), F(circle(-5.25, 16, 2.8), B), F(circle(5.25, 16, 2.8), B),
    F(ellipse(0, 33, 17, 10), B),
  ] },
  '2019-10-08-workers-deploy-pipeline': { title: 'A locked delivery truck', hw: 36, shapes: [
    F(rect(-34, 38, 62, 3), M),
    F('M6 22H20L28 30V38H6Z', M), F('M10 25H19L24 30H10Z', B),
    F(rrect(-34, 13, 40, 25, 2), B), ...keyhole(-14, 22, 3.2),
    F(circle(-22, 42, 6), B), X(circle(-22, 42, 2)), F(circle(18, 42, 6), B), X(circle(18, 42, 2)),
  ] },
  '2019-11-24-euro-office-time': { title: 'Two clocks on different times', hw: 38, shapes: [
    ...at(clock, -16, 0),
    ...at([L(circle(0, 26, 19), 4.5, M), L('M0 26V12M0 26L-10 20', 4, M), F(circle(0, 26, 3), M)], 26, 16, 0.55),
  ] },
  '2019-12-01-serverless-cms': { title: 'A folder with a page sticking out', hw: 26, shapes: [
    F(rect(-12, 5, 26, 18), B), X(rect(-8, 9, 16, 1.6)), X(rect(-8, 13, 11, 1.6)),
    F('M-24 14H-8L-4 19H24V24H-24Z', B), F(rrect(-24, 20, 48, 27, 3), M),
  ] },
  '2019-12-14-workers-github-deploy': { title: 'A factory', hw: 32, shapes: [
    F(circle(21, 7, 3.5), M), F(circle(28, 4, 2.5), M),
    F(rect(16, 12, 9, 35), B),
    F('M-30 47V26L-16 18V26L-2 18V26L12 18V47Z', M), X(rect(-24, 34, 5, 7)), X(rect(-12, 34, 5, 7)), X(rect(0, 34, 5, 7)),
  ] },
  '2019-12-28-multibanco-setup': { title: 'A bank card, crossed out', hw: 34, shapes: [
    F(rrect(-28, 10, 52, 31, 3), M), X(rect(-28, 16, 52, 5)), F(rect(-22, 26, 9, 7), B), F(rect(-22, 36, 22, 2), B),
    X(circle(22, 37, 12)), F(circle(22, 37, 10), B), X(rect(15, 35, 14, 4)),
  ] },
  '2020-01-18-ios-photo-sharing': { title: 'A camera', hw: 26, shapes: [
    F('M-10 16L-7 10H7L10 16Z', M), F(rect(-20, 13, 7, 3), B),
    F(rrect(-24, 16, 48, 29, 3), M), F(rect(14, 20, 6, 4), B),
    X(circle(0, 31, 11)), L(circle(0, 31, 8.5), 3, B), F(circle(0, 31, 3.5), B),
  ] },
  '2020-01-26-calcheck-and-meeting-note-accountability': { title: 'A calendar with a tick', hw: 24, shapes: [
    F(rrect(-22, 8, 44, 39, 3), M), F(rect(-22, 8, 44, 9), B), F(rect(-13, 4, 3.5, 8), B), F(rect(9.5, 4, 3.5, 8), B),
    X(rect(-19, 19, 38, 25)), L('M-10 31L-3 38L11 24', 3.5, B),
  ] },
  '2020-02-01-siri-keyboard': { title: 'A microphone', hw: 34, shapes: [
    L('M18 13Q23 20 18 27M-18 13Q-23 20 -18 27', 2, M), L('M26 8Q35 20 26 32M-26 8Q-35 20 -26 32', 2, M),
    L('M-12 20Q-12 36 0 36Q12 36 12 20', 2.5, M), F(rect(-1.5, 36, 3, 8), B), F(rect(-9, 44, 18, 3), B),
    F(rrect(-7, 5, 14, 24, 7), B), X(rect(-4, 12, 8, 2)), X(rect(-4, 17, 8, 2)), X(rect(-4, 22, 8, 2)),
  ] },
  '2020-02-08-dimestore-cowboy': { title: 'A horse', hw: 26, shapes: [
    L('M-7 20Q-15 28 -15 45', 3.5, M),
    F('M-12 48Q-12 30 -4 22Q-2 12 4 7L5 1L10 9Q18 18 24 30Q26 36 20 38Q16 38 14 34Q8 32 4 34Q6 42 8 48Z', B),
    X(circle(10, 20, 1.7)), X(circle(21, 34, 1.2)),
  ] },
  '2020-02-16-iphone-mtls-key': { title: 'A key', hw: 32, shapes: [
    L(circle(-19, 26, 9), 4, B), F(rect(-10, 24, 39, 4), B), F(rect(15, 28, 4.5, 8), B), F(rect(23, 28, 4.5, 6), B),
  ] },
  '2020-02-21-dog-parties-in-portugal': { title: 'A dog in a party hat', hw: 26, shapes: [
    F('M-14 22Q-25 21 -23 37Q-18 40 -14 33Z', M), F('M14 22Q25 21 23 37Q18 40 14 33Z', M),
    F('M-14 27Q-14 16 0 16Q14 16 14 27V37Q14 48 0 48Q-14 48 -14 37Z', B),
    X(circle(-6, 28, 1.9)), X(circle(6, 28, 1.9)), X(ellipse(0, 36, 3.6, 2.6)), XL('M0 38V41M-5 41Q0 45 5 41', 1.4),
    XL('M-11 19H11', 2.5), F('M-9 17L0 2L9 17Z', B), XL('M-4.5 11L4 8M-7 15.5L7 12.5', 1.6), F(circle(0, 2.5, 2.8), B),
  ] },
  '2020-03-01-adfree-video-archive': { title: 'A film projector', hw: 44, shapes: [
    F('M24 27L45 17V45L24 35Z', D),
    L('M-12 41L-16 49M4 41L8 49', 2.5, B),
    L(circle(-13, 13, 7), 3, B), F(circle(-13, 13, 1.8), B), L(circle(5, 13, 7), 3, B), F(circle(5, 13, 1.8), B),
    F(rrect(-22, 22, 38, 19, 3), M), F(rect(16, 26, 8, 10), B),
  ] },
  '2020-03-21-share-demos': { title: 'A screen with a play button', hw: 26, shapes: [
    F(rect(-3, 37, 6, 6), M), F(rect(-13, 43, 26, 3), B),
    F(rrect(-25, 5, 50, 32, 3), M), X(rect(-21, 9, 42, 24)), F('M-6 13L9 21L-6 29Z', B),
  ] },
  '2020-03-28-migrate-blog-to-workers': { title: 'A rocket lifting off', hw: 26, shapes: [
    F(circle(-14, 47, 4.5), D), F(circle(14, 47, 4.5), D), F(circle(-22, 49, 3), D), F(circle(22, 49, 3), D),
    F('M-6 37H6L0 51Z', M),
    F('M-9 27L-18 40H-9Z', M), F('M9 27L18 40H9Z', M),
    F('M0 2Q9 12 9 26V37H-9V26Q-9 12 0 2Z', B), X(circle(0, 19, 3.5)), X(rect(-9, 30, 18, 2)),
  ] },
  '2020-04-05-zero-trust-gitlab': { title: 'A fox', hw: 26, shapes: [
    F('M8 45Q30 48 30 31Q30 22 21 19Q26 30 10 38Z', M), F('M21 19Q30 22 30 31L23 27Z', B),
    F('M-12 47Q-17 30 -7 24L-11 9L-3 16H3L11 9L7 24Q15 30 11 47Z', B),
    X(circle(-4, 21, 1.4)), X(circle(4, 21, 1.4)), X('M-2 26H2L0 29Z'),
  ] },
  '2020-05-15-mistakes-i-try-to-never-make-again': { title: 'A checklist on a clipboard', hw: 18, shapes: [
    L(rrect(-17, 6, 34, 42, 3), 2.5, M), F(rect(-7, 3, 14, 6), B),
    ...[15, 23, 31, 39].flatMap((y) => [F(rect(-12, y, 4, 4), B), F(rect(-5, y + 1, 15, 2), M)]),
  ] },
  '2020-06-21-cloudflare-api-github-actions-config': { title: 'Two gears', hw: 30, shapes: [
    F(gear(-8, 29, 18, 13.5, 8), M), X(circle(-8, 29, 5)),
    F(gear(18, 13, 11, 7.5, 6), B), X(circle(18, 13, 3)),
  ] },
  '2020-06-28-zero-trust-vs-code': { title: 'A storm cloud', hw: 32, shapes: [
    F('M-22 28Q-31 28 -31 20Q-31 12 -20 13Q-16 4 -4 6Q4 1 12 8Q24 6 26 16Q33 18 31 24Q29 28 22 28Z', M),
    F('M3 24L-8 39H-1L-5 50L11 33H3L9 24Z', B),
  ] },
  '2020-08-18-one-year-lisbon': { title: 'A Lisbon tram', cx: 78, shapes: [
    L('M2 13L20 3', 2, B),
    F('M-34 16H34V38Q34 40 32 40H-32Q-34 40 -34 38Z', D),
    F(rect(-36, 12, 72, 4), B),
    ...[-30, -17.5, -5, 7.5, 20].map((x) => (F(rect(x, 20, 10, 9), B))),
    F(rect(-34, 33, 68, 2), M),
    F(rect(-27, 40, 54, 2), M),
    F(circle(-19, 44, 4), B),
    F(circle(19, 44, 4), B),
  ] },
  '2020-08-22-a-trip-back-to-boys-state': { title: 'A capitol', hw: 42, shapes: [
    F(rect(-40, 34, 12, 8), M), F(rect(28, 34, 12, 8), M),
    F('M-14 26Q-14 9 0 9Q14 9 14 26Z', M), F(rect(-2, 3, 4, 7), B), F(rect(-16, 24, 32, 4), B),
    ...[-22, -14, -6, 3, 11, 19].map((x) => F(rect(x, 31, 3, 11), M)),
    F(rect(-26, 28, 52, 3), B), F(rect(-42, 42, 84, 3), B), F(rect(-34, 45, 68, 3), M),
  ] },
  '2021-07-17-zero-trust-samba': { title: 'A filing cabinet', hw: 18, shapes: [
    F(rrect(-16, 4, 32, 44, 2), M), X(rect(-16, 18, 32, 1.6)), X(rect(-16, 33, 32, 1.6)),
    F(rect(-5, 9, 10, 3), B), F(rect(-5, 24, 10, 3), B), F(rect(-5, 39, 10, 3), B),
  ] },
  '2021-08-29-zero-trust-mac-browser': { title: 'A padlock', hw: 18, shapes: [
    L('M-9 24V15Q-9 6 0 6Q9 6 9 15V24', 4, B), F(rrect(-16, 22, 32, 25, 3), B), ...keyhole(0, 31, 3.4),
  ] },
  '2021-12-28-foreign-license-exchange': { title: 'A car', hw: 35, shapes: car },
  '2022-10-15-fixing-the-french-internet': { title: 'A football', hw: 30, shapes: [
    F('M-29 26Q-14 7 0 7Q14 7 29 26Q14 45 0 45Q-14 45 -29 26Z', B),
    X(rect(-10, 25, 20, 2)), ...[-8, -3, 2, 7].map((x) => X(rect(x, 21, 1.8, 10))),
    XL('M-18 13Q-13 26 -18 39M18 13Q13 26 18 39', 2),
  ] },
  '2022-12-17-five-minute-ai-site': { title: 'A typewriter', hw: 30, shapes: [
    F(rect(-12, 4, 24, 20), B), X(rect(-8, 8, 16, 1.6)), X(rect(-8, 13, 12, 1.6)),
    F(circle(-26, 24.5, 3.2), M), F(circle(26, 24.5, 3.2), M), F(rect(-23, 22, 46, 5), B),
    F('M-24 29H24L29 46H-29Z', M),
    ...[-18, -12, -6, 0, 6, 12, 18].map((x) => F(rect(x - 1.5, 33, 3, 3), B)), ...[-15, -9, -3, 3, 9, 15].map((x) => F(rect(x - 1.5, 39, 3, 3), B)),
  ] },
  '2022-12-26-twitter-vs-linkedin': { title: 'A bird and a necktie', hw: 40, shapes: [
    L('M-20 40V47M-13 40V47', 1.8, M), F('M-28 28L-40 21L-35 35Z', B),
    F(ellipse(-17, 31, 13, 10), B), F(circle(-6, 19, 7), B), F('M0 17L9 20L0 23Z', M), X(circle(-4, 18, 1.5)), XL('M-25 29Q-17 37 -9 31', 1.6),
    F('M20 7H32L30 15H22Z', B), F('M22 15H30L34 38L26 47L18 38Z', M), XL('M20 24L33 30M19 33L33 39', 1.6),
  ] },
  '2023-01-02-hey-siri-purge': { title: 'A voice, as a waveform', hw: 36, shapes: [
    ...[4, 10, 20, 8, 28, 40, 28, 8, 20, 10, 4].map((h, i) => F(rrect(-34.5 + i * 6, 26 - h / 2, 3, h, 1.5), i % 2 ? M : B)),
  ] },
  '2023-02-19-siri-dns-filtering': { title: 'A shield', hw: 22, shapes: [
    F('M0 4L21 11V26Q21 40 0 49Q-21 40 -21 26V11Z', B), XL('M-10 26L-3 33L11 18', 4),
  ] },
  '2023-03-28-book-lovers': { title: 'A book with a heart on it', hw: 18, shapes: [
    F(rrect(-16, 5, 33, 42, 2), M), F(rect(-16, 5, 5, 42), B), F(heart(3, 18, 1.5), B),
  ] },
  '2023-03-29-peril': { title: 'A warning light', hw: 32, shapes: [
    L('M-17 17L-26 10M17 17L26 10M0 8V2M-21 27H-31M21 27H31', 2, M),
    F('M-11 31Q-11 12 0 12Q11 12 11 31Z', B), F(rect(-15, 31, 30, 7), M), F(rect(-20, 38, 40, 3), B),
  ] },
  '2023-04-02-habits-q1': { title: 'A toothbrush, 2023 Q1', hw: 36, shapes: toothbrush('23 Q1') },
  '2023-04-08-portugal-true': { title: 'A speech bubble', hw: 26, shapes: [
    F('M-10 33L-17 47L3 35Z', B), F(rrect(-25, 7, 50, 29, 9), B),
    X(circle(-11, 21.5, 3)), X(circle(0, 21.5, 3)), X(circle(11, 21.5, 3)),
  ] },
  '2023-04-23-for-profit': { title: 'A coin', hw: 20, shapes: [
    F(circle(0, 26, 20), D), L(circle(0, 26, 19), 2.5, B), F(text('S', 0, 16, 3), B), F(rect(-1.5, 12, 3, 28), B),
  ] },
  '2023-04-27-thrawn': { title: 'A wedge-shaped starship', hw: 42, shapes: [
    F('M42 26L-36 6V46Z', M), F('M-36 19L-4 24V28L-36 33Z', B), F(rect(-30, 21, 9, 10), B), X(rect(-27, 24, 3, 4)),
    XL('M-4 26H40', 1),
  ] },
  '2023-05-13-beach-read': { title: 'A beach umbrella', hw: 38, shapes: [
    F('M-38 47Q0 40 38 47V49H-38Z', M), L('M0 22V45', 2, M),
    F('M-28 24Q-26 4 0 4Q26 4 28 24Q21 19 14 24Q7 19 0 24Q-7 19 -14 24Q-21 19 -28 24Z', B),
    XL('M0 4Q-9 10 -14 23', 1.6), XL('M0 4Q9 10 14 23', 1.6),
  ] },
  '2023-06-23-legacy-of-spies': { title: 'A fedora', hw: 34, shapes: [
    F(ellipse(0, 37, 33, 6), M),
    F('M-17 36Q-20 12 -6 11Q0 16 6 11Q20 12 17 36Z', B), X(rect(-18, 28, 36, 4)),
  ] },
  '2023-07-05-habits-q2': { title: 'A toothbrush, 2023 Q2', hw: 36, shapes: toothbrush('23 Q2') },
  '2023-07-08-zero-hour': { title: 'A helicopter', hw: 46, shapes: helicopter },
  '2023-07-10-people-vacation': { title: 'A suitcase', hw: 24, shapes: [
    L('M-8 16V9H8V16', 2.5, B), F(rrect(-22, 16, 44, 30, 3), M), F(rect(-13, 16, 3, 30), B), F(rect(10, 16, 3, 30), B),
  ] },
  '2023-07-21-kindle': { title: 'An e-reader', hw: 16, shapes: [
    F(rrect(-15, 4, 30, 44, 3), M), X(rect(-11, 8, 22, 31)),
    F(rect(-8, 12, 16, 2), B), F(rect(-8, 17, 16, 2), B), F(rect(-8, 22, 11, 2), B), F(rect(-8, 27, 16, 2), B), F(rect(-8, 32, 8, 2), B),
    F(circle(0, 43.5, 2), B),
  ] },
  '2023-08-11-dead-or-alive': { title: 'A target', hw: 26, shapes: [
    L('M0 2V8M0 44V50M-26 26H-20M20 26H26', 2, M),
    F(circle(0, 26, 20), B), X(circle(0, 26, 15)), F(circle(0, 26, 10.5), M), X(circle(0, 26, 6)), F(circle(0, 26, 2.5), B),
  ] },
  '2023-09-10-locked-on': { title: 'A missile', hw: 48, shapes: [
    F(rect(-48, 25, 9, 2), M), F(rect(-60, 25, 6, 2), D),
    F('M-30 22L-39 13H-31L-24 22Z', B), F('M-30 30L-39 39H-31L-24 30Z', B),
    F('M-6 22L-11 16H-3L2 22Z', B), F('M-6 30L-11 36H-3L2 30Z', B),
    F('M-30 22H18Q30 23 36 26Q30 29 18 30H-30Z', M), F('M18 22Q30 23 36 26Q30 29 18 30Z', B),
  ] },
  '2023-09-11-measure-what-matters': { title: 'A rising chart', hw: 28, shapes: [
    F(rect(-22, 36, 8, 10), M), F(rect(-10, 30, 8, 16), M), F(rect(2, 23, 8, 23), M), F(rect(14, 15, 8, 31), B),
    F(rect(-26, 46, 52, 2), B), L('M-24 24L10 6', 2, B), F('M14 3L4 3L10 12Z', B),
  ] },
  '2023-10-07-threat-vector': { title: 'A laptop', hw: 32, shapes: [
    F(rrect(-21, 7, 42, 28, 2), M), X(rect(-17, 11, 34, 20)),
    F(rect(-14, 14, 6, 2), B), F(rect(-14, 19, 15, 2), B), F(rect(-14, 24, 9, 2), M),
    F('M-26 36H26L31 43H-31Z', B),
  ] },
  '2023-10-08-empires-of-the-sea': { title: 'An anchor', hw: 24, shapes: [
    L(circle(0, 8, 4), 2, B), F(rect(-1.5, 12, 3, 32), B), F(rect(-10, 17, 20, 3), B),
    L('M-18 30Q-16 44 0 45Q16 44 18 30', 3, B), F('M-23 34L-18 24L-12 33Z', B), F('M23 34L18 24L12 33Z', B),
  ] },
  '2023-10-20-pt-verbs': { title: 'Mountains', hw: 42, shapes: [
    F('M-42 47L-14 11L3 33L14 18L42 47Z', M),
    F('M-14 11L-23 23L-17 20L-12 25L-6 21Z', B), F('M14 18L7 27L12 25L17 28L21 25Z', B),
  ] },
  '2023-10-23-attention': { title: 'An hourglass', cx: 44, shapes: [
    F('M-12 7H12Q12 18 3 26Q12 34 12 45H-12Q-12 34 -3 26Q-12 18 -12 7Z', D),
    F('M-9 15H9Q7 21 0 25Q-7 21 -9 15Z', B),
    F('M-10 45Q-7 38 0 36Q7 38 10 45Z', B),
    F(rect(-1, 25, 2, 12), B),
    F(rect(-15, 4, 30, 3), B),
    F(rect(-15, 45, 30, 3), B),
  ] },
  '2023-11-04-doctor-gpt': { title: 'A first aid kit', hw: 24, shapes: [
    L('M-8 14V8H8V14', 2.5, B), F(rrect(-23, 14, 46, 31, 3), M), X(circle(0, 29.5, 13)), F(rect(-3.5, 19.5, 7, 20), B), F(rect(-10, 26, 20, 7), B),
  ] },
  '2023-11-05-full-force': { title: 'A pickaxe', hw: 26, shapes: [
    F(rect(-2, 12, 4, 37), B), F('M-26 24Q0 0 26 24Q0 11 -26 24Z', B), F(rect(-3.5, 8, 7, 8), B),
  ] },
  '2023-12-11-habits-q3': { title: 'A toothbrush, 2023 Q3', hw: 36, shapes: toothbrush('23 Q3') },
  '2023-12-21-phone-tool': { title: 'A circus tent', hw: 28, shapes: [
    F(rect(-1, 1, 2, 7), B), F('M1 1H9L1 6Z', B),
    F(rect(-22, 26, 44, 21), M), X(rect(-15, 28, 4, 19)), X(rect(11, 28, 4, 19)),
    X('M-5 47V37Q0 31 5 37V47Z'),
    F('M0 7L-27 26H27Z', B), X('M0 7L-15 26H-8Z'), X('M0 7L8 26H15Z'),
    F(rect(-27, 25, 54, 3), B),
  ] },
  '2023-12-27-commander-in-chief': { title: 'A tank', hw: 40, shapes: [
    F(rect(10, 22, 29, 3), B), F('M-13 30V21H10L15 30Z', B),
    F('M-30 30H30L35 38H-35Z', M),
    F(rrect(-35, 38, 70, 9, 4.5), B), ...[-25, -12.5, 0, 12.5, 25].map((x) => X(circle(x, 42.5, 2.2))),
  ] },
  '2023-12-31-reading-list': { title: 'A stack of books, 2023', hw: 24, shapes: books('2023') },
  '2024-01-03-habits-q4': { title: 'A toothbrush, 2023 Q4', hw: 36, shapes: toothbrush('23 Q4') },
  '2024-01-04-alda-bot': { title: 'A robot with something to say', hw: 34, shapes: [
    F(rect(-27, 23, 4, 10), M), F(rect(9, 23, 4, 10), M), F(rect(-8, 6, 2, 9), B), F(circle(-7, 5, 2.6), B),
    F(rrect(-23, 14, 32, 27, 5), B), X(circle(-14, 25, 3)), X(circle(0, 25, 3)), X(rect(-14, 33, 14, 2.5)),
    F(rrect(16, 5, 18, 13, 4), M), F('M19 17L15 24L25 18Z', M), X(rect(20, 9, 10, 1.6)), X(rect(20, 13, 7, 1.6)),
  ] },
  '2024-01-05-true-faith': { title: 'A flag', hw: 26, shapes: [
    F(rect(-25, 4, 2.5, 45), B),
    F(rect(-22, 6, 46, 27), M), F(rect(-22, 6, 19, 14), B),
    X(rect(-3, 10, 27, 2)), X(rect(-3, 16, 27, 2)), X(rect(-22, 22, 46, 2)), X(rect(-22, 28, 46, 2)),
  ] },
  '2024-01-15-nebuchadnezzar': { title: 'A wine glass beside a very large bottle', hw: 30, shapes: [
    F('M-27 6H-5Q-4 24 -16 27Q-28 24 -27 6Z', D), F('M-27.3 14H-4.7Q-5 24 -16 27Q-27 24 -27.3 14Z', B),
    F(rect(-17, 27, 2, 17), B), F(rect(-25, 44, 18, 3), B),
    F('M10 20Q10 11 14 8V2H20V8Q24 11 24 20V46Q24 48 22 48H12Q10 48 10 46Z', M), F(rect(11, 27, 12, 11), B),
  ] },
  '2024-01-22-power-empire': { title: 'A nearly flat battery', hw: 28, shapes: [
    L(rrect(-24, 15, 46, 22, 3), 3, B), F(rect(23, 21, 5, 10), B), F(rect(-19, 20, 8, 12), M),
  ] },
  '2024-01-30-health-data': { title: 'A heart and its trace', hw: 42, shapes: [
    F(heart(0, 9, 2.6), M),
    L('M-42 28H-13L-8 17L-1 40L6 21L10 28H42', 2, B),
  ] },
  '2024-02-22-altar-to-cradle': { title: 'A chapel', hw: 22, shapes: [
    F(rect(-1, 1, 2, 12), B), F(rect(-4, 4, 8, 2), B),
    F('M-16 47V27L0 14L16 27V47Z', M), L('M-20 28L0 12L20 28', 3, B),
    X('M-4 47V39Q0 34 4 39V47Z'), X(circle(0, 27, 3)),
  ] },
  '2024-03-02-europe-needs-vegas': { title: 'A slot machine', hw: 28, shapes: [
    L('M18 28H25V13', 2.5, B), F(circle(25, 10, 3.5), B),
    F(rrect(-18, 8, 36, 40, 3), M), F(rect(-10, 3, 20, 6), B),
    X(rect(-14, 14, 28, 13)), F(rect(-12, 16, 7, 9), B), F(rect(-3.5, 16, 7, 9), B), F(rect(5, 16, 7, 9), B),
    F(rect(-12, 37, 24, 5), B),
  ] },
  '2024-03-14-naps-and-junk-food': { title: 'A wrapped sweet', hw: 28, shapes: [
    F('M-9 26L-27 15V37Z', M), F('M9 26L27 15V37Z', M),
    F(circle(0, 26, 12), B), XL('M-5 16Q4 26 -5 36', 2), XL('M3 15Q12 26 3 37', 2),
  ] },
  '2024-03-15-portuguese-scales': { title: 'A balance', hw: 36, shapes: [
    L('M-24 12L-32 30M-24 12L-16 30M24 12L32 30M24 12L16 30', 1.6, M),
    F(rect(-1.5, 8, 3, 36), B), F(rect(-12, 44, 24, 3), B), F(rect(-26, 10, 52, 3), B), F(circle(0, 7, 3), B),
    F('M-35 30H-13Q-15 38 -24 38Q-33 38 -35 30Z', M), F('M13 30H35Q33 38 24 38Q15 38 13 30Z', M),
  ] },
  '2024-04-01-habits-q1': { title: 'A toothbrush, 2024 Q1', hw: 36, shapes: toothbrush('24 Q1') },
  '2024-04-06-lawrence': { title: 'A camel', hw: 30, shapes: [
    L('M-24 26L-29 35', 2, M),
    ...[-20, -11, 4, 12].map((x) => F(rect(x, 32, 3.5, 15), M)),
    F('M-24 30Q-24 22 -16 22Q-10 9 -3 22Q2 22 8 22Q14 20 14 14L16 5H24L27 10L21 12L20 24Q20 34 12 34H-18Q-24 34 -24 30Z', B),
  ] },
  '2024-04-08-troubled': { title: 'A graduation cap', hw: 32, shapes: [
    F('M-16 27V39Q0 47 16 39V27L0 34Z', M), F('M0 11L31 22L0 33L-31 22Z', B),
    L('M23 23V38', 2, B), F(rect(21, 38, 4, 7), B),
  ] },
  '2024-04-10-netflix-ai-toggles': { title: 'Two switches, one on and one off', hw: 22, shapes: [
    F(rrect(-20, 6, 40, 17, 8.5), M), X(circle(11, 14.5, 8)), F(circle(11, 14.5, 6), B),
    F(rrect(-20, 29, 40, 17, 8.5), D), X(circle(-11, 37.5, 8)), F(circle(-11, 37.5, 6), M),
  ] },
  '2024-04-12-apple-mechanical-watch': { title: 'A wristwatch', hw: 18, shapes: [
    F(rect(-7, 1, 14, 50), M), F(rect(13, 24, 3.5, 4), B),
    F(circle(0, 26, 14), B), X(circle(0, 26, 10)), L('M0 26V19M0 26L5 29', 2, B),
  ] },
  '2024-04-14-phone-hour': { title: 'A stopwatch', hw: 20, shapes: [
    F(rect(-3, 5, 6, 7), B), L('M12 14L16 10', 3, B),
    L(circle(0, 29, 16), 3.5, B), L('M0 29V18', 2.5, B), F(circle(0, 29, 2.2), B), F(rect(9, 28, 3, 2), M), F(rect(-12, 28, 3, 2), M), F(rect(-1, 38, 2, 3), M),
  ] },
  '2024-04-16-conquerers': { title: 'A ship under sail', cx: 58, shapes: [
    L('M-46 49q5 -4 10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0t10 0', 2, M),
    F(rect(-1, 3, 2, 31), B),
    F('M1 3H9L1 8Z', B),
    F('M-13 9Q0 12 13 9V29Q0 32 -13 29Z', B),
    X(rect(-1, 13, 2, 13)),
    X(rect(-6, 17, 12, 2)),
    F('M17 8L37 31H17Z', M),
    F('M-17 10V31H-35Z', M),
    F('M-36 28H-24V34H36L28 45H-26L-36 35Z', M),
    F(rect(-24, 37, 50, 2), B),
  ] },
  '2024-04-22-acores': { title: 'An island', hw: 44, shapes: [
    F(circle(28, 10, 5.5), B),
    F('M-36 41Q-22 22 -6 30Q6 12 18 29Q28 33 38 41Z', M), F('M0 22Q6 12 12 22Q6 20 0 22Z', B),
    L(waves(-44, 44, 9), 2, B), L(waves(-39, 49, 8), 2, M),
  ] },
  '2024-04-22-copyright': { title: 'An open book', hw: 30, shapes: [
    F('M-29 12Q-14 7 -1.5 14V45Q-14 38 -29 42Z', B), F('M29 12Q14 7 1.5 14V45Q14 38 29 42Z', B),
    X(rect(-24, 17, 18, 2)), X(rect(-24, 23, 18, 2)), X(rect(-24, 29, 12, 2)),
    XL(circle(15, 25, 7), 2), XL('M18 22.5Q12 20.5 12 25Q12 29.5 18 27.5', 2),
  ] },
  '2024-04-27-icloud-lock': { title: 'A cloud with a keyhole', hw: 38, shapes: [
    F('M-26 42Q-37 42 -37 31Q-37 21 -26 21Q-24 9 -10 9Q0 3 10 11Q24 9 28 22Q38 24 37 34Q35 42 26 42Z', B), ...keyhole(0, 23, 4),
  ] },
  '2024-04-28-islamic-spain': { title: 'A dome and a minaret', hw: 34, shapes: [
    F(rect(-33, 9, 7, 38), M), F('M-35 9L-29.5 1L-24 9Z', B), F(rect(-35, 20, 11, 2), B),
    F(rect(-18, 30, 44, 17), M), F('M-10 30Q-13 15 4 9Q21 15 18 30Z', B), F(rect(3, 3, 2, 7), B),
    X('M-1 47V39Q-4 33 4 31Q12 33 9 39V47Z'),
  ] },
  '2024-05-04-newborn-sleep': { title: 'A crib, and someone asleep in it', cx: 50, shapes: [
    ...[-22, -14, -6, 2, 10, 18].map((x) => (F(rect(x, 27, 3, 14), M))),
    F(rect(-30, 24, 60, 3), B),
    F(rect(-30, 41, 60, 3), B),
    F(rect(-33, 20, 4, 29), B),
    F(rect(29, 20, 4, 29), B),
    F(circle(-31, 18, 3), B),
    F(circle(31, 18, 3), B),
    L('M-4 11h6l-6 6h6', 2, M),
    L('M9 2h10l-10 10h10', 2, B),
  ] },
  '2024-05-20-american-titles': { title: 'A crown', cx: 96, shapes: [
    F('M-26 35L-29 13L-14 26L0 9L14 26L29 13L26 35Z', M),
    F(rect(-26, 35, 52, 9), B),
    F(circle(-29, 11, 3), B),
    F(circle(0, 7, 3), B),
    F(circle(29, 11, 3), B),
    X(circle(-15, 39.5, 2)),
    X(circle(0, 39.5, 2)),
    X(circle(15, 39.5, 2)),
  ] },
  '2024-06-01-portuguese-healthcare': { title: 'A flask', cx: 100, shapes: [
    F('M-5 6H5V20L18 43Q20 47 15 47H-15Q-20 47 -18 43L-5 20Z', D),
    F('M-12 32H12L18 43Q20 47 15 47H-15Q-20 47 -18 43Z', B),
    F(rect(-7, 4, 14, 3), B),
    X(circle(-5, 40, 2)),
    X(circle(5, 37, 1.6)),
    F(circle(1, 25, 2), B),
    F(circle(-1, 15, 1.5), B),
  ] },
  '2024-06-08-oath-of-office': { title: 'A satellite', hw: 36, shapes: [
    F(rect(-35, 20, 24, 12), M), F(rect(11, 20, 24, 12), M), XL('M-23 20V32M23 20V32', 1.2),
    F(rect(-11, 25, 22, 2), B), F(rect(-6, 19, 12, 14), B),
    F(rect(-1, 12, 2, 7), B), L('M-6 13Q0 6 6 13', 2.5, B),
    L('M-4 39Q0 36 4 39M-8 44Q0 38 8 44', 2, M),
  ] },
  '2024-06-09-hail-mary': { title: 'A spaceship', cx: 76, shapes: [
    F(rect(-70, 25, 5, 2), D),
    F(rect(-61, 25, 5, 2), D),
    F('M-31 21L-52 26L-31 31Z', B),
    F('M-30 18L-41 7H-25L-13 18Z', B),
    F('M-30 34L-41 45H-25L-13 34Z', B),
    F('M-30 18H12Q30 19 38 26Q30 33 12 34H-30Z', M),
    F('M16 18.2Q31 19.5 38 26Q31 32.5 16 33.8Z', B),
    X(circle(2, 26, 3.5)),
    X(rect(-22, 18, 2, 16)),
  ] },
  '2024-06-11-eot-dst': { title: 'A baby bottle', hw: 14, shapes: [
    F('M-4 11Q-6 2 0 2Q6 2 4 11Z', B), F(rect(-9, 10, 18, 5), B),
    F(rrect(-10, 15, 20, 33, 4), M), F('M-10 28H10V44Q10 48 6 48H-6Q-10 48 -10 44Z', B), X(rect(2, 33, 6, 1.5)), X(rect(2, 39, 6, 1.5)),
  ] },
  '2024-06-16-code-of-honor': { title: 'A floppy disk', hw: 20, shapes: [
    F('M-18 7H12L18 13V45H-18Z', M), F(rect(-8, 7, 16, 11), B), X(rect(2, 9, 4, 7)),
    F(rect(-12, 26, 24, 19), B), X(rect(-8, 31, 16, 1.5)), X(rect(-8, 36, 16, 1.5)),
  ] },
  '2024-06-18-1453': { title: 'A cannon', hw: 40, shapes: [
    F(circle(37, 14, 3.5), B), F(rect(28, 16, 4, 2), M),
    F('M-28 21L22 16V27L-28 32Q-33 26.5 -28 21Z', B),
    L(circle(-8, 37, 10), 3, M), L('M-8 27V47M-18 37H2', 2, M), F(circle(-8, 37, 3), B),
  ] },
  '2024-07-01-habits-q2': { title: 'A toothbrush, 2024 Q2', hw: 36, shapes: toothbrush('24 Q2') },
  '2024-07-15-texas-visit': { title: 'A cowboy hat', hw: 40, shapes: [
    F('M-39 27Q-30 46 0 44Q30 46 39 27Q26 39 0 38Q-26 39 -39 27Z', B),
    F('M-16 37Q-19 11 -8 11Q0 18 8 11Q19 11 16 37Q0 40 -16 37Z', B), XL('M-16.5 30Q0 34 16.5 30', 2.5), XL('M-17 36.5Q0 40 17 36.5', 1.4),
  ] },
  '2024-07-18-new-parent-questions': { title: 'A question block', hw: 20, shapes: [
    L(rrect(-19, 6, 38, 40, 3), 3, M), F(text('?', 0, 12, 4), B),
  ] },
  '2024-08-01-pt-daycares': { title: 'A pacifier', hw: 20, shapes: [
    L(circle(0, 38, 7), 3, B),
    F('M-6 22Q-10 5 0 5Q10 5 6 22Z', B),
    F(ellipse(0, 24, 18, 7), M), X(circle(-11, 24, 2)), X(circle(11, 24, 2)),
  ] },
  '2024-08-08-tone-rewriter': { title: 'A pencil', hw: 28, shapes: [
    F(rect(-21, 7, 2, 9), B), F(rect(-24.5, 10.5, 9, 2), B),
    L(waves(-26, 48, 3), 2, M),
    F('M-16.5 34.4L15.5 8.2L20.5 14.4L-11.5 40.6Z', M), F('M-16.5 34.4L-11.5 40.6L-23 45Z', B),
    F('M15.5 8.2L19.5 4.9L24.5 11.1L20.5 14.4Z', B),
  ] },
  '2024-08-14-chain-of-command': { title: 'A capsule and two pills', hw: 26, shapes: [
    F('M-16 12H0V30H-16Q-25 30 -25 21Q-25 12 -16 12Z', B), F('M0 12H16Q25 12 25 21Q25 30 16 30H0Z', M),
    F(circle(-10, 42, 5.5), M), XL('M-15 42H-5', 1.4), F(circle(12, 42, 5.5), B), XL('M7 42H17', 1.4),
  ] },
  '2024-08-18-mercy-gods': { title: 'A beetle', hw: 26, shapes: [
    L('M-11 22L-23 16M-12 30H-25M-11 38L-23 46M11 22L23 16M12 30H25M11 38L23 46', 2, B),
    L('M-3 8L-8 2M3 8L8 2', 2, M),
    F(ellipse(0, 31, 12.5, 16), M), F(circle(0, 13, 6.5), B), XL('M0 19V47', 1.5),
  ] },
  '2024-08-27-old-mans-war': { title: 'An alien', hw: 20, shapes: [
    F('M0 5Q21 5 19 26Q15 44 0 49Q-15 44 -19 26Q-21 5 0 5Z', B),
    X('M-14 21Q-6 21 -3 31Q-12 33 -14 21Z'), X('M14 21Q6 21 3 31Q12 33 14 21Z'), X(rect(-2, 40, 4, 1.6)),
  ] },
  '2024-09-21-workers-ai-watch': { title: 'A smart watch with a robot on it', hw: 20, shapes: [
    F(rect(-9, 1, 18, 50), M), F(rect(15, 20, 3, 7), B),
    F(rrect(-15, 11, 30, 30, 7), B), X(rrect(-11.5, 14.5, 23, 23, 4)),
    F(rect(-7, 20, 4.5, 4.5), B), F(rect(2.5, 20, 4.5, 4.5), B), F(rect(-6, 30, 12, 2.5), B),
  ] },
  '2024-10-01-habits-q3': { title: 'A toothbrush, 2024 Q3', hw: 36, shapes: toothbrush('24 Q3') },
  '2024-10-03-ghost-brigades': { title: 'A ghost', hw: 16, shapes: [
    F('M-15 47V20Q-15 5 0 5Q15 5 15 20V47L10 42L5 47L0 42L-5 47L-10 42Z', B),
    X(circle(-5.5, 20, 2.8)), X(circle(5.5, 20, 2.8)), X(ellipse(0, 30, 2.8, 4)),
  ] },
  '2024-10-06-plan-a-date': { title: 'A heart with an arrow through it', hw: 38, shapes: [
    L('M-36 42L-14 32', 3, B), L('M-37 37L-31 40M-33 46L-29 42', 2, B),
    F(heart(0, 9, 2.6), B),
    L('M14 19L34 10', 3, B), F('M40 7L28 7L34 17Z', B),
  ] },
  '2024-10-24-plan-a-date-data': { title: 'A bar chart with a heart', hw: 28, shapes: [...barchart, F(heart(-14, 6, 1.1), B)] },
  '2024-10-26-nap-writing': { title: 'An alarm clock', hw: 20, shapes: [
    F(circle(-12, 10, 5.5), B), F(circle(12, 10, 5.5), B), F(rect(-1, 5, 2, 6), B),
    L('M-10 41L-15 48M10 41L15 48', 3, B),
    L(circle(0, 28, 15), 3.5, B), L('M0 28V19M0 28H7', 2.5, B),
  ] },
  '2024-11-25-red-winter': { title: 'A stealth jet from above', hw: 38, shapes: [
    F('M0 5L37 41L22 36L12 45L0 38L-12 45L-22 36L-37 41Z', M), F('M0 13L5.5 25H-5.5Z', B),
  ] },
  '2024-12-07-lisbon-races': { title: 'A car at speed', hw: 44, shapes: [
    ...at(car, 8, 0), F(rect(-44, 24, 14, 2), M), F(rect(-40, 31, 10, 2), M), F(rect(-44, 38, 14, 2), M),
  ] },
  '2024-12-15-command-and-control': { title: 'A container ship', hw: 46, shapes: ship([
    F(rect(26, 8, 4, 7), M), F(rect(22, 14, 11, 18), B), X(rect(24, 17, 7, 2)),
    F(rect(-32, 24, 12, 8), B), F(rect(-19, 24, 12, 8), M), F(rect(-6, 24, 12, 8), B), F(rect(7, 24, 12, 8), M),
    F(rect(-32, 15, 12, 8), M), F(rect(-19, 15, 12, 8), B), F(rect(-6, 15, 12, 8), M),
    F('M-40 32H42L35 44H-35Z', M),
  ]) },
  '2025-01-02-reading-list': { title: 'A stack of books, 2024', hw: 24, shapes: books('2024') },
  '2025-01-10-act-of-defiance': { title: 'A submarine', hw: 40, shapes: [
    F(circle(-14, 8, 2), M), F(circle(-20, 13, 1.5), M),
    L('M2 13V6H8', 2, B), F('M-8 22V13H6L9 22Z', B),
    L('M-37 23V37', 3, B),
    F('M-36 30Q-36 22 -24 22H22Q38 24 38 30Q38 36 22 38H-24Q-36 38 -36 30Z', M),
    X(circle(-2, 30, 2)), X(circle(8, 30, 2)), X(circle(18, 30, 2)),
  ] },
  '2025-01-14-gray-matters': { title: 'A brain', hw: 26, shapes: [
    F(rect(3, 37, 6, 9), M),
    F('M-18 30Q-25 18 -12 12Q-4 3 8 9Q23 8 23 22Q27 34 12 38Q4 44 -4 38Q-16 41 -18 30Z', B),
    XL('M-11 16Q-2 20 -9 29', 1.6), XL('M2 9Q9 18 2 24Q-3 30 6 37', 1.6), XL('M15 14Q10 22 19 29', 1.6),
  ] },
  '2025-01-14-lisbon-coffee': { title: 'An espresso cup', cx: 92, shapes: [
    F('M-22 44h44q2 0 2 1.5t-2 1.5h-44q-2 0 -2 -1.5t2 -1.5z', B),
    L('M13 24Q24 24 23 30Q22 37 10 37', 3, B),
    F('M-14 20H14L11 38Q10 43 4 43H-4Q-10 43 -11 38Z', B),
    X(rect(-11, 23, 22, 2)),
    L('M-5 16Q-9 12 -5 9Q-1 6 -5 2', 2, M),
    L('M5 16Q1 12 5 9Q9 6 5 2', 2, M),
  ] },
  '2025-01-27-defense-protocol': { title: 'A speedboat', hw: 46, shapes: [
    L(waves(-44, 47, 9), 2, M), F(rect(-56, 38, 20, 2), M), F(rect(-50, 33, 12, 2), D),
    F('M-2 30L5 20H11L9 30Z', B),
    F('M-32 30H20L38 25L27 41H-28Z', M), F(rect(-27, 34, 50, 2), B),
  ] },
  '2025-02-10-collapsing-empire': { title: 'A ringed planet, cracking', hw: 30, shapes: [
    L(ellipse(0, 26, 28, 6), 2.5, B), F(circle(0, 26, 15), M), XL('M-4 11L3 21L-3 28L4 41', 1.6),
    L('M-28 26a28 6 0 0 0 56 0', 2.5, B),
  ] },
  '2025-02-23-ai-search': { title: 'A magnifying glass', cx: 100, shapes: [
    L('M6 33L22 48', 5, B),
    F(circle(-5, 21, 13), D),
    L(circle(-5, 21, 14.5), 3, B),
    L('M-13 19Q-12 13 -6 12', 2, B),
  ] },
  '2025-02-23-consuming-fire': { title: 'A flame', hw: 16, shapes: [
    F('M0 3Q15 18 15 32Q15 47 0 47Q-15 47 -15 32Q-15 22 -6 16Q-4 24 0 22Q-2 12 0 3Z', M),
    F('M0 27Q7.5 33 7.5 39Q7.5 46 0 46Q-7.5 46 -7.5 39Q-7.5 33 0 27Z', B),
  ] },
  '2025-02-25-last-emperox': { title: 'An imperial crown', hw: 26, shapes: [
    F('M-23 37L-25 17L-15 27L-8 14L0 26L8 14L15 27L25 17L23 37Z', M),
    F(rect(-1, 1, 2, 9), B), F(rect(-4, 3.5, 8, 2), B), F(circle(0, 12, 3), B), F(rect(-23, 36, 46, 9), B),
    X(circle(-13, 40.5, 2)), X(circle(0, 40.5, 2)), X(circle(13, 40.5, 2)),
  ] },
  '2025-03-03-redshirts': { title: 'A shirt', hw: 32, shapes: [
    F('M-8 7Q0 14 8 7L20 11L31 22L24 29L18 24V47H-18V24L-24 29L-31 22L-20 11Z', M), F(circle(9, 21, 3), B),
  ] },
  '2025-03-13-2034-a-novel-of-the-next-world-war': { title: 'A warship', hw: 46, shapes: ship([
    F(rect(-1, 5, 2, 10), M), F(rect(-5, 8, 10, 2), M),
    F(rect(-4, 14, 9, 11), B), F(rect(-11, 24, 22, 10), B), X(rect(-8, 27, 16, 2)),
    F(rect(15, 29, 8, 5), B), F(rect(23, 30, 11, 2), B), F(rect(-25, 29, 8, 5), M),
    F('M-40 34H42L34 44H-36Z', M),
  ]) },
  '2025-03-26-agent-to-stars': { title: 'A flying saucer', hw: 32, shapes: [
    F('M-10 30L-21 51H21L10 30Z', D),
    F('M-11 20Q-11 7 0 7Q11 7 11 20Z', B), F(ellipse(0, 24, 31, 7), M),
    X(circle(-19, 24, 2)), X(circle(-6.5, 25, 2)), X(circle(6.5, 25, 2)), X(circle(19, 24, 2)),
  ] },
  '2025-04-08-surprise-rat-poison': { title: 'A rat', cx: 60, shapes: [
    L('M22 38Q36 46 43 37Q48 28 38 23', 2, B),
    F(ellipse(4, 34, 20, 11), M),
    F('M-10 25Q-24 26 -35 37Q-26 43 -10 43Z', M),
    F(circle(-12, 22, 5.5), B),
    X(circle(-22, 33, 2)),
    F(rect(-10, 43, 7, 3), B),
    F(rect(11, 43, 7, 3), B),
  ] },
  '2025-04-12-moon-hits-your-eye': { title: 'A moon made of cheese', hw: 22, shapes: [
    F(circle(0, 26, 20), B),
    X(circle(-7, 17, 4.5)), X(circle(7, 31, 5.5)), X(circle(-9, 34, 3)), X(circle(9, 14, 2.5)), X(circle(-1, 26, 1.6)),
  ] },
  '2025-04-14-starter-villain': { title: 'A cat', hw: 22, shapes: [
    L('M11 44Q25 45 23 31', 3, B),
    F('M-11 47Q-15 28 -5 22L-7 10L-1 15H5L11 10L9 22Q17 30 13 47Z', B),
    X(circle(-1.5, 20, 1.4)), X(circle(5.5, 20, 1.4)),
  ] },
  '2025-04-18-kaiju': { title: 'A very large lizard', hw: 34, shapes: [
    F('M-33 46L-18 30Q-10 20 2 22L6 12Q8 5 16 5L27 9V15L16 17L14 24Q17 34 9 40V47H3V41H-6V47H-12V38Q-22 40 -33 46Z', B),
    F('M-16 27L-13 19L-9 24Z', M), F('M-8 23L-4 15L0 21Z', M), F('M2 20L5 13L8 17Z', M),
    X(circle(18, 10, 1.5)), F(rect(13, 24, 7, 2.5), B),
  ] },
  '2025-04-27-livesuit': { title: 'A suit of armour', hw: 22, shapes: [
    F(rect(-21, 22, 6, 17), M), F(rect(15, 22, 6, 17), M),
    F(rect(-10, 39, 8, 9), B), F(rect(2, 39, 8, 9), B),
    F(rrect(-13, 21, 26, 18, 3), M), F(circle(0, 29, 3), B),
    F(rrect(-9, 5, 18, 14, 3), B), X(rect(-6, 10, 12, 3)),
  ] },
  '2025-06-03-razors-edge': { title: 'An asteroid', hw: 38, shapes: [
    F(circle(35, 11, 3), M), F(circle(-34, 41, 2.5), M),
    F('M-21 15L-6 7L12 9L25 20L23 35L10 45L-8 43L-23 32Z', M),
    X(circle(-7, 22, 4.5)), X(circle(10, 31, 3.5)), X(circle(6, 16, 2)),
  ] },
  '2025-06-17-sell-us-rope': { title: 'Two theatre masks', hw: 32, shapes: [
    F('M4 15H30V31Q30 46 17 48Q4 46 4 31Z', M), X(ellipse(11, 26, 3, 2)), X(ellipse(23, 26, 3, 2)), XL('M10 41Q17 34 24 41', 2),
    F('M-31 6H-5V22Q-5 37 -18 39Q-31 37 -31 22Z', B), X(ellipse(-24, 16, 3, 2)), X(ellipse(-12, 16, 3, 2)), XL('M-25 27Q-18 34 -11 27', 2),
  ] },
  '2025-08-22-honor-thieves': { title: 'A gas giant and two moons', hw: 34, shapes: [
    F(circle(0, 27, 16), M), XL('M-14 20H14M-16 29H16M-12 37H12', 2),
    F(circle(27, 11, 4.5), B), F(circle(-29, 40, 3), B),
  ] },
  '2025-09-09-sheepdog': { title: 'An airliner', hw: 42, shapes: [
    F('M-34 22L-41 7H-33L-22 22Z', B), F('M-4 28L-17 43H-9L11 28Z', B),
    F('M-37 26Q-37 22 -28 22H24Q36 24 39 28Q34 31 24 31H-31Q-37 30 -37 26Z', M),
    ...[-18, -11, -4, 3, 10, 17].map((x) => X(circle(x, 25.5, 1.3))), X(rect(28, 25, 5, 2)),
  ] },
  '2025-09-15-moscow-x': { title: 'Nesting dolls', hw: 34, shapes: [...at(doll, -12, 0), ...at(doll, 16, 19.5, 0.58), ...at(doll, 31, 29, 0.38)] },
  '2025-10-08-rounds': { title: 'A racing car', hw: 42, shapes: [
    F(rect(-40, 19, 13, 3), B), F(rect(-37, 22, 4, 13), B), F(rect(30, 37, 11, 3), B),
    F('M-34 34H-10L-4 26H10L20 32H36V39H-34Z', M), F(circle(4, 24, 4.5), B),
    F(circle(-22, 40, 7.5), B), X(circle(-22, 40, 2.5)), F(circle(23, 40, 7.5), B), X(circle(23, 40, 2.5)),
  ] },
  '2025-10-15-damascus-station': { title: 'A map pin', hw: 18, shapes: [
    F(ellipse(0, 48, 9, 2), M),
    F('M0 47Q-17 28 -17 20Q-17 5 0 5Q17 5 17 20Q17 28 0 47Z', B), X(circle(0, 20, 6.5)),
  ] },
  '2025-10-20-the-persian': { title: 'A tooth', hw: 18, shapes: [
    F('M-12 7Q-17 7 -17 18Q-17 28 -11 44Q-9 49 -6 40Q-4 30 0 30Q4 30 6 40Q9 49 11 44Q17 28 17 18Q17 7 12 7Q6 7 0 11Q-6 7 -12 7Z', B),
  ] },
  '2025-12-14-the-seventh-floor': { title: 'A briefcase', hw: 24, shapes: [
    L('M-7 18V11H7V18', 2.5, B), F(rrect(-23, 18, 46, 28, 3), M), XL('M-23 29H23', 1.6), F(rect(-3.5, 26, 7, 6), B),
  ] },
  '2025-12-21-we-are-legion': { title: 'A space probe', hw: 34, shapes: probe },
  '2025-12-24-for-we-are-many': { title: 'Three space probes', hw: 42, shapes: [...at(probe, -20, -4, 0.62), ...at(probe, 18, 3, 0.8), ...at(probe, -22, 23, 0.5)] },
  '2025-12-27-all-these-worlds': { title: 'Three worlds', hw: 40, shapes: [
    L(ellipse(-24, 29, 19, 4), 2, B), F(circle(-24, 29, 11.5), M), L('M-43 29a19 4 0 0 0 38 0', 2, B),
    F(circle(8, 18, 8), B), X(circle(5, 16, 2)), F(circle(30, 36, 5.5), M),
  ] },
  '2026-01-03-reading-list': { title: 'A stack of books, 2025', hw: 24, shapes: books('2025') },
  '2026-02-01-heavens-river': { title: 'A beaver', hw: 40, shapes: [
    F(ellipse(-29, 39, 11, 5), B), XL('M-36 37L-24 41M-32 35L-22 39', 1.2),
    F(ellipse(-2, 32, 18, 12), M), F(rect(-10, 43, 7, 3), B), F(rect(6, 43, 7, 3), B),
    F(circle(18, 23, 8.5), M), F(circle(15, 15, 2.8), B), X(circle(21, 21, 1.4)), F(rect(24, 27, 3.5, 4.5), B),
  ] },
  '2026-02-21-not-till-we-are-lost': { title: 'A space probe, a long way from anywhere', hw: 46, shapes: [
    ...[[-44, 40], [-36, 44], [-28, 42], [-21, 36], [-15, 29], [-8, 24], [0, 22], [8, 23]].map(([x, y]) => F(circle(x, y, 1.8), B)),
    ...at(probe, 30, 10, 0.6),
  ] },
  '2026-05-10-faith-of-beasts': { title: 'A wolf, howling', hw: 30, shapes: [
    F(circle(-22, 11, 6.5), M),
    F('M-10 47L-8 31Q-7 22 1 18L13 3L14 14L23 20L18 23L22 27L12 30Q8 38 11 47Z', B), X(circle(12, 17, 1.4)),
  ] },
  '2026-06-20-executive-power': { title: 'A helicopter kicking up dust', hw: 46, flip: true, shapes: [
    ...at(helicopter, 0, -6), L('M-30 47H-14M-6 49H10M18 47H32', 2, M),
  ] },
  '2026-07-19-london-falling': { title: 'A clock tower', hw: 30, shapes: [
    F(rect(4, 33, 26, 15), M), ...[6, 12, 18, 24].map((x) => F(rect(x, 29, 3, 4), M)), X(rect(9, 38, 3, 6)), X(rect(16, 38, 3, 6)), X(rect(23, 38, 3, 6)),
    F(rect(-18, 13, 17, 35), M), F('M-19 13L-9.5 1L0 13Z', B),
    F(circle(-9.5, 22, 6), B), XL('M-9.5 22V18M-9.5 22H-6.5', 1.3),
    X(rect(-14, 32, 2.5, 11)), X(rect(-7.5, 32, 2.5, 11)), F(rect(-21, 46, 23, 3), B),
  ] },
  '2026-09-10-rules-of-engagement': { title: 'An aircraft from above', hw: 32, shapes: [
    F('M0 3Q4.5 8 4.5 16L31 31V36L4.5 30V40L13 46V49.5L0 46.5L-13 49.5V46L-4.5 40V30L-31 36V31L-4.5 16Q-4.5 8 0 3Z', B),
  ] },
  '2026-09-25-outland': { title: 'A volcano', hw: 36, shapes: [
    F(circle(0, 9, 5.5), B), F(circle(9, 5, 4), M), F(circle(-8, 5, 3.5), M),
    F('M-36 47L-9 17H9L36 47Z', M), F('M-9 17H9L4 23H-4Z', B), L('M-1 23Q-6 32 -2 41', 2, B), L('M3 23Q8 30 6 36', 2, B),
  ] },
  '2026-09-26-earthside': { title: 'Two Earths', hw: 34, shapes: [...at(globe, -16, 0), ...at(globe, 20, 8, 0.7)] },
  '2026-10-06-last-colony': { title: 'A barn and a silo', hw: 30, shapes: [
    F(rect(18, 17, 11, 30), M), F('M18 17Q23.5 8 29 17Z', B),
    F('M-22 47V24L-13 13H7L16 24V47Z', M), L('M-25 25L-14 12H8L19 25', 3, B),
    X(rect(-6, 18, 6, 6)), F(rect(-11, 32, 16, 15), B), XL('M-11 32L5 47M5 32L-11 47', 1.6),
  ] },
  '2026-10-08-zoes-tale': { title: 'A helmet', hw: 26, shapes: [
    L('M-14 34Q-12 45 0 46Q12 45 14 34', 2, M),
    F('M-20 31Q-21 9 0 9Q21 9 20 31Z', B), F(rrect(-25, 30, 50, 5, 2.5), M),
  ] },
  '2026-10-22-human-division': { title: 'A world split in two', hw: 22, shapes: [...at(globe, 0, -4, 1.15), X('M-2 0L4 0L0 52L-6 52Z')] },
};
