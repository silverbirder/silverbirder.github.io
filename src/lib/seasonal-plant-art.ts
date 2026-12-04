import sharp from 'sharp';
import { primitive } from '../styles/design-tokens.json';
import type { Season } from './seasonal-calendar';

const blue = `hsl(${primitive['palette-blue-700-hue'].value}, ${primitive['palette-blue-700-saturation'].value}, ${primitive['palette-blue-700-lightness'].value})`;
const paper = '#fff';
const svgNamespace = 'http://www.w3.org/2000/svg';

const path = (d: string, attrs = '') => `<path d="${d}" ${attrs}/>`;
const circle = (x: number, y: number, r: number, attrs = '') =>
  `<circle cx="${x}" cy="${y}" r="${r}" ${attrs}/>`;
const ellipse = (x: number, y: number, rx: number, ry: number, attrs = '') =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" ${attrs}/>`;
const paint = (color: string) => `fill="${color}"`;
const at = (x: number, y: number, scale: number, marks: string, angle = 0) =>
  `<g transform="translate(${x} ${y}) scale(${scale}) rotate(${angle})">${marks}</g>`;
const outline = (marks: string, color: string, width: number) =>
  `<g fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${marks}</g>`;

const draw = (d: string, color: string) => path(d, paint(color));
const line = (d: string) => path(d);
const sprig = (shapes: string, width = 0.95) => outline(shapes, blue, width);
const foliage = ['#72866b', '#8c9c77', '#a4af86'];
const rest = (y: number) => line('M-10 ' + y + ' Q1 ' + (y + 1) + ' 14 ' + y);

function lanternPumpkin() {
  return sprig(
    draw(
      'M-26 17 C-36 11 -36 -7 -29 -14 C-23 -21 -14 -21 -7 -19 C-2 -22 7 -21 12 -18 C21 -21 32 -14 34 -4 C37 10 27 21 16 23 C3 26 -16 24 -26 17 Z',
      '#e3a06b',
    ) +
      draw('M-7 -19 C-4 -23 -5 -30 -2 -33 L4 -34 Q1 -26 5 -20', '#889671') +
      line(
        'M-13 -18 C-24 -9 -23 11 -13 20 M13 -17 C24 -9 24 10 14 21 M-22 -16 C-31 -8 -30 8 -24 14 M23 -15 Q35 -6 27 11',
      ) +
      draw('M-18 -3 L-11 -10 L-5 -2 Z M7 -1 L14 -9 L20 -1 Z M-3 5 L0 0 L4 5 Z', '#3a4850') +
      draw(
        'M-17 9 Q-12 17 -3 17 L-1 14 L3 14 L6 17 Q14 15 19 8 L11 10 L8 7 L4 10 Q-10 13 -17 9 Z',
        '#3a4850',
      ) +
      line('M3 -26 Q14 -39 24 -35 Q29 -32 27 -29 Q24 -26 22 -30') +
      draw('M12 -33 Q15 -41 26 -40 Q24 -34 17 -32 Z', '#899b73'),
  );
}

function bonsaiPine() {
  const needleFan = sprig(
    line('M0 1 L-5 -3 M0 1 L-5 -1 M0 1 L-3 -6 M0 1 L1 -6 M0 1 L4 -5 M0 1 L5 -1'),
    0.58,
  );
  const pads = [
    [-27, -7, 1.15, 0],
    [-15, -17, 1.05, 1],
    [4, -24, 0.91, 0],
    [18, -17, 0.95, 1],
    [30, -9, 0.81, 2],
    [7, -9, 1, 2],
    [-2, -32, 0.79, 1],
  ];
  const branchPads = pads
    .map(([x, y, s, i]) =>
      at(
        x,
        y,
        s,
        sprig(
          draw(
            'M-11 5 Q-14 1 -9 -1 Q-10 -6 -3 -7 Q0 -10 6 -7 Q12 -7 11 -3 Q17 -1 13 3 Q8 6 -11 5 Z',
            foliage[i],
          ),
          0.8,
        ) +
          at(-7, 1, 0.62, needleFan, -20) +
          at(0, -1, 0.75, needleFan, 10) +
          at(7, 1, 0.65, needleFan, 28),
      ),
    )
    .join('');
  return (
    sprig(
      draw(
        'M-10 16 C0 9 0 4 -7 -2 C-15 -9 -9 -20 0 -27 L4 -30 L7 -27 Q-2 -22 -4 -15 C-5 -7 1 -6 4 0 C10 8 3 12 -1 16 Z',
        '#a88b73',
      ) +
        line(
          'M-7 0 Q-13 -7 -25 -5 M-8 -10 Q-15 -15 -19 -16 M-5 -15 Q6 -16 17 -18 M2 4 Q14 -4 29 -8 M-1 12 Q5 8 6 5',
        ) +
        draw('M-25 17 Q0 15 25 17 L20 27 H-20 Z', '#ad8e76') +
        draw('M-25 17 Q0 15 25 17 L24 20 Q0 19 -24 20 Z', '#d4bba1') +
        line('M-17 27 V30 H-12 M17 27 V30 H12'),
    ) + branchPads
  );
}

function japaneseHolly() {
  const leaf = (tone: string) =>
    sprig(
      draw(
        'M0 0 Q5 -5 9 -6 L8 -11 L14 -8 Q18 -10 20 -9 L22 -13 L25 -8 Q28 -9 31 -7 L36 -9 L33 -3 Q31 0 28 1 L28 5 L24 3 Q21 6 18 5 L16 9 L13 5 Q7 5 0 0 Z',
        tone,
      ) + line('M0 0 Q14 -1 31 -5 M10 -1 L15 -5 M17 -2 L22 1 M22 -3 L25 -6'),
      0.75,
    );
  const pairs = [
    {
      x: -13,
      y: 13,
      leaves: [
        [0.92, -150, 0],
        [0.84, -16, 1],
      ],
    },
    {
      x: -6,
      y: 1,
      leaves: [
        [0.81, -145, 1],
        [0.86, -26, 0],
      ],
    },
    {
      x: 4,
      y: -10,
      leaves: [
        [0.64, -130, 2],
        [0.75, -22, 1],
      ],
    },
    {
      x: 13,
      y: -21,
      leaves: [
        [0.51, -114, 1],
        [0.61, -48, 0],
      ],
    },
  ];
  return (
    sprig(line('M-19 25 Q-15 12 -5 0 Q4 -10 13 -22 L19 -28'), 1.35) +
    pairs
      .map(({ x, y, leaves }) =>
        leaves
          .map(([scale, angle, color]) => at(x, y, scale, leaf(foliage[color]), angle))
          .join(''),
      )
      .join('')
  );
}

const cherryPetal = 'M0 1 C-5 -3 -7 -12 -3 -15 Q-1 -15 0 -12 Q2 -16 5 -14 C9 -10 5 -3 0 1 Z';
function cherryBloom(color: string) {
  return sprig(
    Array.from({ length: 5 }, (_, i) => at(0, 0, 1, draw(cherryPetal, color), i * 72)).join('') +
      line('M0 1 L4 -5 M0 1 L-5 -3 M0 1 L-2 6 M0 1 L6 4') +
      circle(0, 1, 1.4, paint('#caa580')),
    0.65,
  );
}
function blossomingCherry() {
  const blossomGroups = [
    [-26, -8, 0.57, -9],
    [-22, -22, 0.65, 10],
    [-11, -28, 0.67, -7],
    [1, -36, 0.56, 10],
    [15, -31, 0.63, -18],
    [24, -22, 0.6, 15],
    [33, -16, 0.53, 22],
    [19, -13, 0.68, -16],
    [-10, -10, 0.66, 14],
    [-2, -21, 0.61, -14],
    [-15, -18, 0.42, 4],
    [5, -8, 0.44, 18],
  ];
  return (
    sprig(
      draw(
        'M-6 34 Q-2 24 -3 12 Q-5 1 -12 -6 L-9 -8 Q-5 -6 0 0 Q3 -10 6 -21 L9 -19 L6 -7 Q14 -16 23 -18 L24 -15 Q11 -8 6 1 Q1 18 5 27 L10 34 Q1 37 -6 34 Z',
        '#ae8c75',
      ) +
        line(
          'M-1 12 Q-9 1 -24 -12 M-10 -5 Q-13 -18 -20 -22 M6 -8 Q4 -22 0 -34 M15 -11 Q29 -11 31 -15 M-1 25 L2 8 M-10 34 Q1 36 13 34',
        ),
    ) +
    blossomGroups
      .map(([x, y, s, a], i) => at(x, y, s, cherryBloom(i % 3 === 0 ? '#e5a8bc' : '#f1c8d3'), a))
      .join('')
  );
}

function pottedHydrangea() {
  const leaf = (color: string) =>
    sprig(
      draw(
        'M0 0 Q-9 -12 -4 -17 L-6 -20 L-2 -22 L-4 -25 L0 -26 L1 -30 L5 -27 L7 -29 L9 -25 L12 -24 L11 -20 L14 -17 L12 -13 Q10 -5 0 0 Z',
        color,
      ) + line('M0 0 Q4 -12 5 -25 M3 -10 L-2 -16 M4 -13 L9 -19 M4 -18 L1 -22'),
      0.66,
    );
  const sepal = (color: string) =>
    sprig(
      Array.from({ length: 4 }, (_, i) =>
        at(0, 0, 1, draw('M0 1 C-3 0 -4 -4 -2 -7 Q0 -10 3 -7 C5 -5 3 -1 0 1 Z', color), i * 90),
      ).join('') + circle(0, 0, 1.15, paint('#c0b6bd')),
      0.52,
    );
  const florets = [
    [-17, -16],
    [-9, -27],
    [-2, -30],
    [9, -27],
    [17, -20],
    [-19, -9],
    [-9, -16],
    [1, -23],
    [12, -14],
    [19, -9],
    [-11, -7],
    [-2, -13],
    [5, -8],
    [14, -7],
    [-1, -4],
    [2, -32],
  ];
  return (
    sprig(
      line('M0 21 Q-2 4 0 -17 M-2 13 Q-8 6 -12 4 M1 11 Q9 3 13 3') +
        draw('M-13 20 H13 L10 38 H-10 Z', '#caa993') +
        line('M-13 24 H13 M-7 36 H8'),
    ) +
    at(-4, 17, 0.86, leaf('#a1a986'), -58) +
    at(4, 14, 0.78, leaf('#97a681'), 49) +
    florets
      .map(([x, y], i) =>
        at(
          x,
          y,
          i % 4 === 0 ? 0.63 : 0.74,
          sepal(['#aeb6d0', '#c2b2cb', '#c7c4d9'][i % 3]),
          i * 21,
        ),
      )
      .join('')
  );
}

function bambooWishes() {
  const leaf = (d: string) => draw(d, '#91a281');
  const tuft = sprig(
    leaf('M0 1 Q-8 -2 -20 -10 Q-11 -11 0 1 Z') +
      leaf('M0 1 Q-5 -5 -8 -15 Q-1 -12 0 1 Z') +
      leaf('M0 1 Q3 -7 8 -11 Q8 -4 0 1 Z') +
      leaf('M0 1 Q7 -3 18 -4 Q12 2 0 1 Z'),
    0.72,
  );
  const ties: [number, number, number, string][] = [
    [-17, -8, -6, '#a7b5ca'],
    [10, -9, 6, '#d2a7a5'],
    [-4, -21, 12, '#e0c99f'],
  ];
  const hangTag = (tone: string) =>
    sprig(line('M0 -9 V-5') + draw('M-3 -5 H3 L3 11 H-3 Z', tone) + line('M0 -2 V4 M0 6 V8'), 0.76);
  return (
    sprig(
      line(
        'M-6 35 Q-2 11 3 -10 Q6 -27 12 -39 M-1 11 L-15 -1 L-25 -8 M0 0 Q11 -10 23 -16 M3 -13 L-5 -24 L-12 -29 M6 -20 L17 -27 L26 -33',
      ) +
        line('M-7 18 L-3 18 M-3 8 L0 9 M2 -7 L5 -7 M6 -23 L9 -22') +
        draw('M-17 34 H7 L4 47 H-14 Z', '#b59e82') +
        line('M-16 39 H5 M-12 42 H3'),
    ) +
    [
      [-25, -8, 0.8, -20],
      [-15, -1, 0.7, -9],
      [23, -16, 0.84, 41],
      [-12, -29, 0.74, -12],
      [26, -33, 0.76, 20],
      [12, -39, 0.82, 28],
    ]
      .map(([x, y, s, a]) => at(x, y, s, tuft, a))
      .join('') +
    ties.map(([x, y, a, tone]) => at(x, y, 0.96, hangTag(tone), a)).join('')
  );
}

function morningGloryVine() {
  const leaf = (tone: string) =>
    sprig(
      draw(
        'M0 0 Q-6 -6 -12 -4 Q-19 -7 -13 -16 Q-10 -22 -4 -17 L0 -26 Q5 -19 6 -16 Q11 -21 15 -15 Q19 -7 11 -4 Q5 -6 0 0 Z',
        tone,
      ) + line('M0 0 V-21 M0 -9 L-9 -13 M0 -8 L9 -12'),
      0.8,
    );
  const trumpet = (tone: string) =>
    sprig(
      draw(
        'M-1 13 Q-5 5 -12 2 C-18 -3 -15 -11 -8 -15 Q-2 -18 3 -14 Q10 -19 15 -11 Q21 -5 14 1 Q9 5 4 6 L0 13 Z',
        tone,
      ) +
        draw('M-2 6 Q2 1 2 -6 Q7 -2 12 -5 Q9 1 5 1 Q5 5 -2 6 Z', '#eee6eb') +
        line('M2 0 L-7 -10 M3 -1 L10 -11 M3 1 L12 0 M-1 3 L-11 -1'),
      0.86,
    );
  return (
    sprig(
      line('M-13 19 L-16 -31 M13 19 L16 -31 M-16 -28 Q0 -33 16 -28 M-15 -8 Q0 -12 15 -8') +
        line('M-6 23 Q9 8 -4 1 C-16 -6 -7 -16 2 -15 C14 -16 10 -29 4 -27 Q-4 -26 1 -20') +
        draw('M-16 20 H16 L12 38 H-12 Z', '#bf9b86') +
        line('M-15 24 H15 M-9 36 H9'),
    ) +
    at(-7, 13, 0.58, leaf('#93a281'), -52) +
    at(6, 1, 0.66, leaf('#91a27e'), 48) +
    at(9, -17, 0.92, trumpet('#a2a7cc'), 29) +
    at(-11, -4, 0.64, trumpet('#c9a9cb'), -35)
  );
}

function silverGrass() {
  const plume = (tone: string) =>
    sprig(
      draw(
        'M0 7 C-2 -2 -3 -12 -9 -24 C-5 -22 -1 -17 0 -12 Q3 -15 5 -24 Q7 -18 5 -12 Q7 -13 10 -17 Q10 -8 4 -2 Q2 1 0 7 Z',
        tone,
      ) +
        line('M0 6 Q2 -6 4 -18 M1 -2 L-5 -16 M2 -4 L8 -12 M0 -4 L-3 -15 M2 -9 L6 -14 M1 -1 L5 -8'),
      0.69,
    );
  return (
    sprig(
      line('M-5 30 Q-7 5 -15 -12 M-2 31 Q1 6 5 -22 M2 32 Q9 15 18 -7') +
        draw('M-4 30 Q-18 10 -27 14 Q-14 19 -4 33 Z', '#a2a688') +
        draw('M4 30 Q16 8 25 10 Q12 19 4 34 Z', '#b2aa83') +
        draw('M-10 29 H9 L11 34 L8 45 H-8 L-11 34 Z', '#c3a88d') +
        line('M-9 34 Q0 37 10 34'),
    ) +
    at(-15, -15, 0.89, plume('#d6c6a7'), -18) +
    at(5, -25, 0.95, plume('#ded0b3'), 8) +
    at(19, -9, 0.81, plume('#d8c4a3'), 25)
  );
}

function autumnRedwood() {
  const paired = (tone: string) =>
    sprig(
      draw('M0 2 C3 -4 12 -10 24 -10 Q21 -4 17 -2 L16 0 L12 0 Q6 3 0 2 Z', tone) +
        line('M0 2 Q10 -2 22 -9 M5 0 L8 -4 M8 -1 L11 -6 M12 -3 L15 -8 M15 -5 L19 -9'),
      0.68,
    );
  const layers = [
    [-32, 0.43, 0.56],
    [-23, 0.66, 0.54],
    [-14, 0.83, 0.74],
    [-4, 1, 0.91],
    [5, 1.15, 1.04],
    [13, 1.1, 1.02],
    [20, 0.92, 0.83],
  ];
  return (
    sprig(draw('M-3 40 L-1 -44 Q0 -49 1 -44 L4 40 Z', '#b28d74') + rest(40), 1.0) +
    layers
      .map(
        ([y, left, right], i) =>
          '<g transform="translate(1 ' +
          y +
          ') scale(' +
          -left +
          ' ' +
          left +
          ') rotate(' +
          (-7 + (i % 3) * 8) +
          ')">' +
          paired(['#d19a70', '#bc7c56', '#d1a16f'][i % 3]) +
          '</g>' +
          at(0, y - 2, right, paired(['#d4a178', '#cd8e60', '#bf805c'][i % 3]), i < 4 ? 4 : 10),
      )
      .join('') +
    at(0, -41, 0.47, paired('#d0a079'), -61)
  );
}

function decoratedFir() {
  const whorl = (tone: string) =>
    sprig(
      draw(
        'M-30 5 Q-22 -1 -17 -2 Q-12 -4 -9 -9 Q-4 -8 0 -18 Q3 -10 9 -10 Q18 -2 24 -2 L30 5 Q24 7 19 6 L17 8 Q9 6 5 7 Q0 9 -5 7 L-14 8 L-17 6 Q-25 8 -30 5 Z',
        tone,
      ) + line('M-21 4 Q-10 1 -5 -7 M-4 5 L1 -7 M8 3 Q14 2 20 4'),
      0.78,
    );
  const star = sprig(
    draw('M0 -9 L2.4 -3 L8 -2 L4 2 L5.5 7 L0 4 L-5 7 L-4 1 L-8 -2 L-2.3 -3 Z', '#dfc17f'),
    0.78,
  );
  const balls: [number, number, number, string][] = [
    [-9, -4, 2.6, '#bd7774'],
    [9, 5, 2.7, '#d5b67b'],
    [-14, 12, 2.3, '#d1bf90'],
    [2, 13, 2.7, '#b77b78'],
    [19, 19, 2.6, '#c8ac7c'],
    [-19, 22, 2.8, '#bd7d79'],
    [-4, 24, 2.4, '#acbdba'],
  ];
  return (
    sprig(
      draw('M-2 18 H3 V35 H-2 Z', '#a88b76') +
        draw('M-15 33 H15 L11 45 H-11 Z', '#c5a38e') +
        line('M-14 37 H14 M0 -29 Q-1 -23 1 -14'),
    ) +
    at(0, 21, 1.02, whorl('#899a78')) +
    at(-1, 13, 0.89, whorl('#8b9e7c'), -4) +
    at(1, 5, 0.72, whorl('#96a782'), 3) +
    at(-1, -3, 0.55, whorl('#8f9f78'), -3) +
    at(1, -11, 0.43, whorl('#9eab87'), 3) +
    at(0, -21, 0.31, whorl('#9eae85')) +
    at(0, -32, 0.83, star) +
    sprig(
      line('M-13 2 Q1 8 12 4 M-20 16 Q0 23 20 16') +
        balls.map(([x, y, r, tone]) => circle(x, y, r, paint(tone))).join(''),
      0.65,
    )
  );
}

function inTreePot(art: string, rim: number) {
  const interior = sprig(ellipse(0, rim, 20, 3.2, paint('#ad927c')), 0.85);
  const bottom = rim + 13;
  const wall = draw(
    'M-20 ' +
      rim +
      ' Q0 ' +
      (rim + 5) +
      ' 20 ' +
      rim +
      ' L16 ' +
      bottom +
      ' Q0 ' +
      (bottom + 3) +
      ' -16 ' +
      bottom +
      ' Z',
    '#c4a08a',
  );
  const lip = line('M-19 ' + (rim + 3) + ' Q0 ' + (rim + 8) + ' 19 ' + (rim + 3));
  return interior + art + sprig(wall + lip, 0.86);
}

function inHollyVase(art: string) {
  const opening = sprig(ellipse(-19, 22, 5, 1.8, paint('#92aab9')), 0.8);
  const body = draw(
    'M-24 22 Q-22 27 -27 33 C-32 40 -28 48 -19 48 C-10 48 -6 40 -11 33 Q-16 27 -14 22 Q-19 25 -24 22 Z',
    '#d0dce4',
  );
  return opening + art + sprig(body + line('M-27 36 Q-19 39 -11 36'), 0.85);
}

const artBySeason = {
  'new-year': { artwork: bonsaiPine(), height: 50 },
  setsubun: { artwork: inHollyVase(japaneseHolly()), height: 54 },
  spring: { artwork: inTreePot(blossomingCherry(), 31), height: 132 },
  rain: { artwork: pottedHydrangea(), height: 47 },
  tanabata: { artwork: bambooWishes(), height: 110 },
  summer: { artwork: morningGloryVine(), height: 67 },
  moon: { artwork: silverGrass(), height: 67 },
  halloween: { artwork: lanternPumpkin(), height: 32 },
  autumn: { artwork: inTreePot(autumnRedwood(), 37), height: 138 },
  christmas: { artwork: decoratedFir(), height: 120 },
} satisfies Record<Season, { artwork: string; height: number }>;

export const plantSeasons = Object.keys(artBySeason) as Season[];
type PlantBounds = { x: number; y: number; width: number; height: number };
const measuredPlants = new Map<Season, Promise<PlantBounds>>();

async function measurePlant(artwork: string): Promise<PlantBounds> {
  const edge = 64;
  const ratio = 4;
  const size = 2 * edge * ratio;
  const svg = `<svg xmlns="${svgNamespace}" width="${size}" height="${size}" viewBox="-${edge} -${edge} ${edge * 2} ${edge * 2}">${artwork}</svg>`;
  const { info } = await sharp(Buffer.from(svg))
    .trim({ background: '#00000000' })
    .png()
    .toBuffer({ resolveWithObject: true });
  return {
    x: -edge - (info.trimOffsetLeft ?? 0) / ratio,
    y: -edge - (info.trimOffsetTop ?? 0) / ratio,
    width: info.width / ratio,
    height: info.height / ratio,
  };
}

async function getPlant(season: Season) {
  const plant = artBySeason[season];
  const bounds = measuredPlants.get(season) ?? measurePlant(plant.artwork);
  measuredPlants.set(season, bounds);
  return { ...plant, bounds: await bounds };
}

export async function homePlantLayout(season: Season) {
  const { height, bounds } = await getPlant(season);
  return {
    height,
    ratio: bounds.width / bounds.height,
    viewBox: `${bounds.x} ${bounds.y} ${bounds.width} ${bounds.height}`,
  };
}

export function homePlantImage(season: Season) {
  const art = artBySeason[season].artwork
    .replace(/fill="[^"]*"/gu, (fill) => (fill === 'fill="none"' ? fill : `fill="${paper}"`))
    .replace(/ stroke="[^"]*"| stroke-width="[^"]*"/gu, '')
    .replace(/<(path|circle|ellipse)(?= )/gu, '<$1 vector-effect="non-scaling-stroke"');
  return `<svg xmlns="${svgNamespace}"><g id="plant">${art}</g></svg>`;
}

export async function articlePlantArtwork(season: Season, titleBottom: number) {
  const { artwork, bounds } = await getPlant(season);
  const bottom = 572;
  const space = Math.min(159, bottom - titleBottom - 24);
  const scale = Math.min(184 / bounds.width, space / bounds.height);
  if (scale <= 0) return '';
  const x = 1003 - (bounds.width * scale) / 2;
  const y = bottom - bounds.height * scale;
  return `<g transform="translate(${x} ${y}) scale(${scale}) translate(${-bounds.x} ${-bounds.y})">${artwork}</g>`;
}
