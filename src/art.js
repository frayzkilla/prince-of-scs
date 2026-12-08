import { FLOOR, HEIGHT, ROOMS, WIDTH } from './level.js';
import { EAT_DURATION, RECORD_DURATION, RECORD_MARK, RECORD_STOW, RECORD_WRITE } from './game.js';

const colors = {
  ink: '#101614', wall: '#263b32', mint: '#80cd9a', amber: '#efb665',
};

const scenes = new WeakMap();
const MOON_X = 262;
const sberGlyphs = [
  ['.####', '#....', '#....', '#....', '#....', '#....', '.####'],
  ['#####', '#....', '#....', '####.', '#...#', '#...#', '####.'],
  ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
];

function painter(ctx) {
  return (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  };
}

function sberSign(p) {
  const x = 299;
  const y = 149;
  p(x + 2, y + 3, 110, 30, '#172820');
  p(x, y, 110, 30, '#49675a');
  p(x + 1, y + 1, 108, 27, '#243f35');
  p(x + 4, y + 3, 102, 1, '#345549');
  p(x + 4, y + 26, 102, 1, '#1b312a');
  for (const bolt of [x + 5, x + 104]) {
    p(bolt, y + 6, 1, 1, '#769789');
    p(bolt, y + 23, 1, 1, '#769789');
  }

  const mark = [
    '......bbbb......',
    '....bbb..bbb....',
    '...bb......bb...',
    '..bb............',
    '.bb...........gg',
    '.bb.........ggg.',
    'yy..gg....ggg...',
    'yy...gg.ggg....g',
    'yy....ggg.....gg',
    'yy............gg',
    '.yy..........gg.',
    '.yy..........gg.',
    '..yy........gg..',
    '...yyy....ggg...',
    '....yyyygggg....',
    '......yyyy......',
  ];
  const colors = { b: '#65babe', y: '#d3ce69', g: '#7ccc86' };
  mark.forEach((row, dy) => {
    [...row].forEach((pixel, dx) => {
      if (colors[pixel]) p(x + 16 + dx, y + 7 + dy, 1, 1, colors[pixel]);
    });
  });
  sberGlyphs.forEach((glyph, index) => {
    glyph.forEach((row, dy) => {
      [...row].forEach((pixel, dx) => {
        if (pixel === '#') p(x + 43 + index * 12 + dx * 2, y + 8 + dy * 2, 2, 2, '#9ed3a0');
      });
    });
  });
}

function city(p, x, y, w, h, phase) {
  p(x - 3, y - 3, w + 6, h + 6, '#14221d');
  p(x - 2, y - 2, w + 4, h + 4, '#607363');
  p(x, y, w, h, '#263c40');
  p(x, y + h - 24, w, 24, '#4d5446');
  if (MOON_X > x + 5 && MOON_X < x + w - 5) {
    p(MOON_X - 3, 83, 6, 8, '#d6d3ac');
    p(MOON_X - 4, 84, 8, 6, '#d6d3ac');
  }
  for (let i = 0; i < w / 10; i++) {
    const height = 11 + (i * 13 + phase * 7) % 42;
    const left = x + i * 10;
    const top = y + h - height;
    const building = i % 2 ? '#202e2c' : '#2c3c37';
    const width = Math.min(9, w - i * 10);
    p(left, top, width, height, building);
    if (i % 3 === 0) p(left + 3, top - 4, 1, 4, building);
    for (let row = top + 5; row < y + h - 2; row += 6) {
      if ((row + i) % 5 > 1 && width > 5) p(left + 3, row, 2, 1, i % 3 ? '#6c745a' : '#b89460');
    }
  }
  p(x + Math.floor(w / 2), y, 2, h, '#4b6153');
  p(x, y + 15, w, 1, '#3c534d');
  p(x - 4, y + h + 2, w + 8, 2, '#82917a');
}

function door(p, x) {
  p(x, 166, 29, 54, '#4b6251');
  p(x + 3, 169, 23, 51, '#141f1b');
  p(x + 6, 172, 17, 47, '#1d2b24');
  p(x + 8, 173, 2, 45, '#314338');
  p(x + 18, 194, 3, 2, '#88866a');
  p(x + 8, 160, 12, 3, '#4ea674');
}

function platform(p, surface) {
  const { x, y, w, kind } = surface;
  if (kind === 'floor') {
    p(x, y, w, 32, '#242c23');
    p(x, y + 3, w, 4, '#4e5944');
    p(x, y, w, 2, '#97a483');
    p(x, y + 11, w, 2, '#161e19');
    p(x, y + 25, w, 2, '#414a38');
    for (let i = x + 12; i < x + w - 3; i += 28) {
      p(i, y + 14, 1, 11, '#313c2e');
      p(i + 11, y + 17, 2, 1, '#4b513b');
    }
    return;
  }
  if (['cabinet', 'rack', 'crate'].includes(kind)) {
    const rack = kind === 'rack';
    const tint = rack ? '#334742' : '#4e4b34';
    p(x, y, w, FLOOR - y, '#1b2420');
    p(x + 3, y + 4, w - 6, FLOOR - y - 6, tint);
    p(x + 1, y + 2, 2, FLOOR - y - 3, '#657362');
    for (let row = y + 8; row + 6 < FLOOR; row += 10) {
      p(x + 7, row, w - 14, 6, rack ? '#202e2c' : '#3a3b2b');
      p(x + 8, row + 1, w - 16, 1, rack ? '#4a5d54' : '#69664b');
      p(x + w - 16, row + 3, 2, 1, rack ? '#83ce92' : '#bda879');
      if (rack) p(x + w - 21, row + 3, 2, 1, '#c6a960');
    }
    p(x, y, w, 2, rack ? '#8ca089' : '#b5a476');
    return;
  }
  const bench = kind === 'bench';
  if (surface.solid) {
    p(x, y + 6, w, FLOOR - y - 6, '#40342e');
    p(x + 6, y + 10, w - 12, 14, '#59473a');
    p(x + 6, y + 10, w - 12, 1, '#78604b');
    p(x + 4, FLOOR - 5, w - 8, 5, '#322c26');
  }
  p(x + 5, y + 5, 3, FLOOR - y - 5, '#434c41');
  p(x + w - 8, y + 5, 3, FLOOR - y - 5, '#39463b');
  p(x + 3, y + 8, w - 6, 2, '#283a31');
  if (kind === 'table') p(x + 8, y + 5, w - 16, 5, '#414044');
  if (kind === 'desk') {
    p(x + w - 23, y + 8, 16, Math.min(14, FLOOR - y - 8), '#45584c');
    p(x + w - 20, y + 11, 6, 1, '#849580');
  }
  p(x, y, w, 2, bench ? '#82a789' : '#c9ab7c');
  p(x, y + 2, w, 4, bench ? '#456c53' : '#795944');
  p(x + 2, y + 6, w - 4, 1, '#3a4031');
}

function monitor(p, x, y, locked, note = false) {
  p(x - 12, y - 22, 24, 17, '#141c1a');
  p(x - 11, y - 22, 22, 1, '#879381');
  p(x - 10, y - 20, 20, 12, locked ? '#233c3a' : '#54846d');
  p(x - 8, y - 18, 16, 1, locked ? '#416362' : '#a9db99');
  p(x - 3, y - 5, 6, 4, '#3b4e43');
  p(x - 7, y - 2, 14, 2, '#728179');
  p(x + 8, y - 7, 2, 1, '#83cf87');
  if (locked) {
    p(x - 2, y - 15, 5, 4, '#9cb2aa');
    p(x - 1, y - 17, 3, 2, '#9cb2aa');
  } else {
    p(x - 7, y - 15, 4, 5, '#293e36');
    p(x - 1, y - 15, 7, 1, '#b3d5a5');
    p(x - 1, y - 12, 5, 1, '#b3d5a5');
  }
  if (note) {
    p(x + 8, y - 18, 6, 8, '#eab955');
    p(x + 9, y - 16, 4, 1, '#795135');
    p(x + 9, y - 14, 3, 1, '#795135');
  }
}

function planter(p, x, y) {
  p(x - 6, y - 14, 12, 14, '#85705b');
  p(x - 8, y - 15, 16, 3, '#a08c69');
  p(x - 1, y - 32, 2, 17, '#547659');
  p(x - 8, y - 30, 7, 5, '#427552');
  p(x + 1, y - 37, 7, 8, '#639764');
  p(x - 12, y - 25, 10, 4, '#62945f');
  p(x + 1, y - 26, 10, 4, '#3c674b');
}

function backdrop(ctx, room, index) {
  const p = painter(ctx);
  p(0, 0, WIDTH, HEIGHT, colors.ink);
  p(0, 20, WIDTH, 200, colors.wall);
  p(0, 85, WIDTH, 135, '#30443a');
  p(0, 152, WIDTH, 67, '#2b3c33');
  p(0, 205, WIDTH, 15, '#223129');
  for (let x = 25; x < WIDTH; x += 73) p(x, 78, 1, 137, '#3a4d40');
  for (let x = 7; x < WIDTH; x += 37) {
    p(x, 33, 2, 2, '#465847');
    p(x + 13, 144, 3, 1, '#384d40');
  }
  p(0, 16, WIDTH, 14, '#26352c');
  p(0, 29, WIDTH, 3, '#4b5c4d');
  p(0, 48, WIDTH, 2, '#1c2b24');
  p(0, 149, WIDTH, 2, '#3e5546');

  if (['server', 'storage'].includes(room.theme)) {
    for (let x = 38; x < 446; x += 56) {
      p(x, 83, 49, 126, '#23352e');
      p(x + 1, 82, 47, 2, '#44584a');
      for (let y = 93; y < 150; y += 6) {
        p(x + 7, y, 33, 1, '#3d4c40');
        if (room.theme === 'server') p(x + 35, y, 2, 1, y % 4 ? '#53845c' : '#978251');
      }
    }
    p(31, 65, 418, 3, '#6d7260');
    p(32, 69, 416, 2, '#3c483a');
  } else {
    city(p, 37, 76, 126, 67, index * 3);
    city(p, 177, 76, 126, 67, index * 3 + 1);
    city(p, 317, 76, 126, 67, index * 3 + 2);
  }

  for (const x of [49, 217, 386]) {
    p(x, 57, 45, 4, '#202d25');
    p(x + 2, 61, 41, 2, '#d7cba0');
    p(x + 6, 63, 33, 1, '#778b71');
  }
  if (room.left !== null) door(p, 0);
  if (room.right !== null) door(p, WIDTH - 29);
  p(0, 31, 9, 135, '#1b2923');
  p(WIDTH - 9, 31, 9, 135, '#1b2923');

  if (room.theme === 'lobby') {
    sberSign(p);
    for (const x of [239, 265]) {
      p(x, 188, 9, 32, '#5b7467');
      p(x + 1, 188, 8, 3, '#99a895');
      p(x + 3, 196, 21, 2, '#72877b');
      p(x + 3, 198, 12, 2, '#43584d');
      p(x + 3, 190, 3, 2, '#8ad088');
    }
    planter(p, 432, FLOOR);
  }
  if (room.theme === 'meeting') {
    p(151, 94, 146, 44, '#1c2b25');
    p(155, 98, 138, 35, '#566e59');
    p(163, 106, 52, 2, '#8ca48a');
    p(163, 113, 30, 2, '#8ca48a');
    planter(p, 415, FLOOR);
  }
  if (room.theme === 'office') {
    for (const x of [91, 246, 400]) {
      p(x, 161, 28, 12, '#58735c');
      p(x + 3, 166, 17, 1, '#8aa684');
    }
  }
  if (room.theme === 'print') {
    p(143, 132, 83, 4, '#82826b');
    for (const x of [151, 166, 205]) {
      p(x, 121, 13, 11, '#6f5c46');
      p(x + 2, 123, 8, 1, '#ae8a5c');
    }
  }
  if (room.theme === 'archive') {
    for (const x of [65, 285]) {
      p(x, 109, 110, 75, '#293a31');
      for (let shelf = 120; shelf <= 166; shelf += 23) {
        p(x + 4, shelf + 13, 102, 3, '#516455');
        for (let folder = 8; folder < 97; folder += 11) {
          p(x + folder, shelf, 8, 13, folder % 3 ? '#5d6452' : '#746a55');
          p(x + folder + 2, shelf + 3, 3, 2, '#8a8b70');
        }
      }
    }
  }
  if (room.theme === 'security') {
    p(129, 111, 54, 25, '#27332d');
    p(128, 109, 52, 23, '#536b5f');
    p(141, 116, 10, 11, '#799b88');
    p(156, 118, 17, 2, '#91a496');
    p(156, 124, 13, 1, '#91a496');
    for (const x of [249, 278]) {
      p(x, 192, 8, 28, '#5e746b');
      p(x + 1, 190, 6, 3, '#9eb69d');
      p(x + 6, 198, 13, 2, '#7b9487');
    }
  }
  if (room.theme === 'break') {
    p(353, 159, 24, 31, '#56615c');
    p(355, 161, 20, 13, '#243630');
    p(362, 176, 6, 5, '#a2b3a5');
    p(359, 183, 11, 2, '#2b3833');
    planter(p, 421, FLOOR);
  }
  if (room.theme === 'lift') {
    const { x, w } = room.lift;
    p(x - 7, 135, w + 14, 85, '#5a6b60');
    p(x - 4, 139, w + 8, 81, '#252f2c');
    p(x, 144, w, 76, '#53675f');
    p(x + w / 2 - 1, 144, 2, 76, '#25372f');
    p(x + 3, 146, 1, 72, '#758879');
    p(x + w - 4, 146, 1, 72, '#758879');
    p(x - 23, 173, 9, 15, '#495b50');
    p(x - 21, 176, 5, 3, colors.amber);
    p(x + 29, 127, 16, 5, '#264035');
    p(x + 32, 129, 10, 1, colors.mint);
    planter(p, 255, FLOOR);
  }

  if (room.channel) {
    const { x, w } = room.channel;
    p(x, FLOOR - 2, w, 34, '#101713');
    p(x + 4, FLOOR + 6, w - 8, 12, '#293a36');
    p(x + 4, FLOOR + 11, w - 8, 2, '#ad8150');
    p(x + 4, FLOOR + 16, w - 8, 2, '#548680');
    for (let bracket = x + 12; bracket < x + w - 6; bracket += 24) {
      p(bracket, FLOOR + 7, 3, 14, '#59635c');
    }
    p(x - 21, FLOOR - 3, 17, 3, '#748275');
  }
  room.platforms.forEach(surface => platform(p, surface));
  if (room.channel) {
    const { x, w } = room.channel;
    for (const edge of [x - 12, x + w]) {
      p(edge, FLOOR, 12, 4, '#323126');
      for (let stripe = 0; stripe < 12; stripe += 4) {
        p(edge + stripe, FLOOR, 2, 4, colors.amber);
      }
    }
  }
  if (room.puddle) {
    const { x, w, bucketX } = room.puddle;
    p(x, FLOOR - 3, w, 4, '#547e80');
    p(x + 4, FLOOR - 5, w - 10, 4, '#80b3b0');
    p(x + 8, FLOOR - 4, 11, 1, '#c2dcd0');
    p(x + w - 12, FLOOR - 2, 7, 1, '#a2cac3');
    p(bucketX - 2, FLOOR - 13, 17, 4, '#9baaad');
    p(bucketX, FLOOR - 10, 13, 10, '#657d86');
    p(bucketX + 2, FLOOR - 10, 3, 8, '#adc2c2');
    p(bucketX + 3, FLOOR - 16, 8, 2, '#b9c9bf');
    p(bucketX + 11, FLOOR - 14, 2, 7, '#b9c9bf');
  }
  for (const { x, top, bottom } of room.cables ?? []) {
    p(x - 5, top - 2, 12, 4, '#738171');
    p(x - 1, top, 3, bottom - top, '#9a7950');
    for (let y = top + 3; y < bottom; y += 5) p(x - 1, y, 3, 1, '#ccb078');
  }
  p(0, 0, WIDTH, 2, '#5d745e');
  p(0, HEIGHT - 3, WIDTH, 3, colors.ink);
}

function drawCake(p, cake, time) {
  const { x, y, w, h } = cake;
  const left = x - w / 2;
  p(left - 2, y - 2, w + 4, 2, '#7f9c9b');
  p(left, y - 2, w, 1, '#c2d6ca');
  if (time >= EAT_DURATION) return;

  const width = w - Math.floor(time) * 5;
  const start = x - width / 2;
  p(start, y - 9, width, 7, '#c78865');
  p(start, y - 7, width, 2, '#f4d0a6');
  p(start, y - 5, width, 1, '#a35153');
  p(start + 1, y - 11, width - 2, 4, '#eab9b6');
  p(start + 2, y - 11, width - 4, 1, '#f6ddd1');
  p(x - 1, y - h + 1, 3, 3, '#c55363');
  p(x, y - h, 1, 1, '#f1a793');
}

function drawItem(p, item, found) {
  const { x, y, kind } = item;
  if (kind === 'pass') {
    if (!found) {
      p(x - 5, y - 10, 10, 10, '#d7e8d7');
      p(x - 5, y - 10, 10, 3, '#4b9d72');
      p(x - 4, y - 6, 3, 4, '#607f86');
      p(x, y - 5, 4, 1, '#607f86');
      p(x, y - 3, 3, 1, '#607f86');
      p(x - 1, y - 12, 2, 3, '#b4c6bf');
    }
    return;
  }
  if (kind === 'pc' || kind === 'note') {
    monitor(p, x, y, kind === 'note' || found, kind === 'note' && !found);
    return;
  }
  if (kind === 'print') {
    p(x - 15, y - 16, 30, 16, '#56645d');
    p(x - 12, y - 18, 24, 4, '#89978b');
    p(x - 10, y - 11, 20, 6, '#1f2c25');
    p(x + 9, y - 15, 3, 2, colors.mint);
  }
  if (!found) {
    const offset = kind === 'print' ? 5 : 0;
    p(x - 9, y - 3 - offset, 19, 3, '#9d6242');
    p(x - 7, y - 7 - offset, 15, 5, '#e0cf9d');
    p(x - 5, y - 6 - offset, 7, 1, '#a77858');
    p(x + 4, y - 6 - offset, 3, 3, '#bd6548');
  }
}

const STRIDE_DISTANCE = 42;
const FOOT_CONTACT = 0.54;
const WALK_REACH = 6;
const reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

function stepFoot(phase, standingX, weight) {
  let x;
  let lift = 0;
  let bend;
  let pitch;
  if (phase < FOOT_CONTACT) {
    const contact = phase / FOOT_CONTACT;
    const heel = Math.max(0, 1 - contact / 0.22);
    const push = Math.max(0, (contact - 0.68) / 0.32);
    // Keep the sole planted between the heel strike and the push off the toes.
    x = Math.max(-WALK_REACH, Math.min(WALK_REACH, (FOOT_CONTACT / 2 - phase) * STRIDE_DISTANCE));
    bend = 0.7 + Math.sin(Math.PI * contact) * 0.8;
    pitch = 2 * push - heel;
  } else {
    const swing = (phase - FOOT_CONTACT) / (1 - FOOT_CONTACT);
    const tuck = Math.sin(Math.PI * swing ** 0.72);
    x = -WALK_REACH * Math.cos(Math.PI * swing);
    lift = 3 * tuck + Math.max(0, 1 - swing * 6);
    bend = 0.8 + 2.2 * tuck;
    pitch = 2 - 3 * swing;
  }
  return {
    x: standingX + (x - standingX) * weight,
    lift: Math.round(lift * weight),
    pitch: Math.round(pitch * weight),
    bend: 0.6 + (bend - 0.6) * weight,
  };
}

function pixelStroke(p, x1, y1, x2, y2, size, color) {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1))));
  for (let i = 0; i <= steps; i++) {
    p(x1 + (x2 - x1) * i / steps, y1 + (y2 - y1) * i / steps, size, size, color);
  }
}

function drawLeg(p, hipX, hipY, footX, lift, near) {
  const kneeX = Math.round((hipX + footX) / 2) + 1;
  const kneeY = Math.round((hipY - lift - 3) / 2);
  const denim = near ? '#779bb6' : '#3a5469';
  pixelStroke(p, hipX - 1, hipY, kneeX - 1, kneeY, 3, denim);
  pixelStroke(p, kneeX - 1, kneeY, footX - 1, -3 - lift, 3, denim);
  if (near) p(footX, -4 - lift, 1, 2, '#adbfcd');
  p(footX - 1, -2 - lift, 5, 1, near ? '#e5eee4' : '#9aaca9');
  p(footX - 1, -1 - lift, 6, 1, near ? '#c1d0c3' : '#778c8a');
}

function drawWalkingLeg(p, hipX, hipY, foot, near) {
  const ankleX = foot.x;
  const heelY = -1 - foot.lift - Math.max(0, foot.pitch);
  const ankleY = heelY - 2;
  const dx = ankleX - hipX;
  const dy = ankleY - hipY;
  const length = Math.max(1, Math.hypot(dx, dy));

  // Offset the knee forward from the hip-to-ankle line so the shin folds under it.
  const kneeX = (hipX + ankleX) / 2 + foot.bend * dy / length;
  const kneeY = (hipY + ankleY) / 2 - foot.bend * dx / length;
  const thigh = near ? '#779bb6' : '#3a5469';
  const shin = near ? '#88a9bf' : '#486478';
  pixelStroke(p, hipX - 1, hipY, kneeX - 1, kneeY, 3, thigh);
  pixelStroke(p, kneeX, kneeY + 1, ankleX, ankleY, 2, shin);

  const upper = near ? '#e5eee4' : '#9aaca9';
  const sole = near ? '#c1d0c3' : '#778c8a';
  for (let column = 0; column < 5; column++) {
    const y = heelY + Math.round(foot.pitch * column / 4);
    p(ankleX - 1 + column, y - 1, 1, 1, upper);
    p(ankleX - 1 + column, y, 1, 1, sole);
  }
}

function drawSleeve(p, shoulderX, shoulderY, wristX, wristY, color) {
  const elbowX = Math.round((shoulderX + wristX) / 2) - 1;
  const elbowY = Math.max(shoulderY, Math.round((shoulderY + wristY) / 2) + 2);
  pixelStroke(p, shoulderX - 1, shoulderY, elbowX - 1, elbowY, 3, color);
  pixelStroke(p, elbowX - 1, elbowY, wristX - 1, wristY, 2, color);
}

function drawClipboard(p, time, shoulderX, shoulderY) {
  const reach = Math.min(1, time / RECORD_WRITE, (RECORD_DURATION - time) / (RECORD_DURATION - RECORD_STOW));
  const lift = reach * reach * (3 - 2 * reach);
  const x = shoulderX - 2 + Math.round(3 * lift);
  const y = shoulderY + 2 - Math.round(4 * lift);
  const progress = Math.max(0, Math.min(1, (time - RECORD_WRITE) / (RECORD_MARK - RECORD_WRITE)));

  drawSleeve(p, shoulderX - 1, shoulderY, x, y + 5, '#38544e');
  p(x, y, 12, 12, '#244776');
  p(x + 1, y + 1, 10, 10, '#3c7fbd');
  p(x + 1, y + 2, 1, 7, '#6ba9d5');
  p(x + 2, y + 2, 8, 8, '#f7f8f6');
  p(x + 4, y, 4, 2, '#a8bdcb');
  p(x + 5, y - 1, 2, 1, '#d8e1e4');
  p(x - 1, y + 5, 3, 2, '#d6a17c');
  p(x + 1, y + 6, 1, 1, '#e1ad87');

  const lines = progress * 3;
  for (let i = 0; i < 3 && i < lines; i++) {
    const length = Math.ceil(Math.min(1, lines - i) * (i === 2 ? 3 : 4));
    p(x + 3, y + 4 + i * 2, length, 1, '#52647b');
  }
  const row = Math.min(2, Math.floor(lines));
  const tuck = time >= RECORD_STOW ? 1 - lift : 0;
  const nibX = x + 3 + Math.round((lines - row) * (row === 2 ? 3 : 4) * (1 - tuck));
  const nibY = y + 4 + row * 2;
  const wristX = nibX - 2;
  const wristY = nibY - 3;
  drawSleeve(p, shoulderX, shoulderY, wristX, wristY, '#5d766d');
  pixelStroke(p, wristX, wristY - 1, nibX, nibY, 1, '#344448');
  p(wristX - 1, wristY, 3, 2, '#d6a17c');
}

function hero(ctx, actor, elapsed, fall, recording, eatingTime) {
  const { x, y, face, mode, vx, landing, braking } = actor;
  const walking = mode === 'ground' && Boolean(vx) && !braking && !fall && !recording;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(walking ? Math.sign(vx) : face, 1);
  if (fall?.cause === 'slip' || fall?.cause === 'box') {
    const progress = Math.min(1, fall.time / 0.38);
    ctx.translate(0, -Math.round(5 * progress));
    ctx.rotate(-Math.PI * progress / 2);
  }
  const p = painter(ctx);
  const hanging = mode === 'hang' || mode === 'pull';
  const onRope = mode === 'rope';
  const midair = mode === 'air';
  const settle = braking ? Math.sin(Math.PI * (1 - Math.abs(vx) / braking)) : 0;
  const ropeStep = Math.floor(elapsed * 15) % 2;
  let [front, frontLength, back, backLength, handX, handY] = [2 + Math.round(2 * settle), 7, -3, 7, 4, 6];
  let nearFoot;
  let farFoot;
  let backWrist = 0;
  let bob = 0;
  if (walking) {
    const gentle = reducedMotion?.matches;
    const phase = ((actor.walkDistance ?? 0) / STRIDE_DISTANCE + FOOT_CONTACT / 2) % 1;
    const weight = Math.min(1, Math.abs(vx) / 55);
    nearFoot = stepFoot(phase, 2, weight);
    farFoot = stepFoot((phase + 0.5) % 1, -3, weight);
    const armSwing = gentle ? 0.38 : 0.78;
    handX = Math.round(2 - nearFoot.x * armSwing);
    handY = 6 - Math.round(Math.abs(handX - 2) / 3);
    backWrist = Math.round(1 - farFoot.x * armSwing);
    if (!gentle) bob = Math.round(weight * Math.cos(2 * Math.PI * phase) ** 2);
  }
  if (midair) [front, frontLength, back, backLength, handX, handY] = [5, 4, -4, 6, 7, 2];
  if (hanging) [front, frontLength, back, backLength, handX, handY] = [3, 7, -1, 6, 7, -4];
  if (onRope) [front, frontLength, back, backLength, handX, handY] =
    ropeStep ? [2, 4, -2, 7, 4, -4] : [1, 7, -3, 5, 3, -2];

  if (!fall && !midair && !hanging && !onRope) {
    p(-4, 0, 10, 1, 'rgba(24, 35, 29, .38)');
    p(-6, 0, 2, 1, 'rgba(24, 35, 29, .16)');
    p(6, 0, 2, 1, 'rgba(24, 35, 29, .16)');
  }
  if (fall?.cause === 'slip') [front, frontLength, back, backLength, handX, handY] = [8, 6, 3, 7, -9, -3];
  if (fall?.cause === 'box') [front, frontLength, back, backLength, handX, handY] = [4, 5, -4, 4, 5, -7];
  if (onRope) handX = -1;
  const lean = braking ? -Math.round(2 * settle) : walking ? Math.round(Math.abs(vx) / 75) : 0;
  const torsoX = onRope ? -3 : Math.round(lean / 2);
  const crouch = braking ? Math.round(settle) : landing > 0 ? 2 : mode === 'pull' ? Math.round((1 - actor.climb) * 2) : 0;
  const torsoY = -18 + crouch + bob;
  const shoulderX = torsoX + 1;
  const shoulderY = torsoY + 2;
  const hipY = torsoY + 9;
  if (walking) drawWalkingLeg(p, -2, hipY, farFoot, false);
  else drawLeg(p, -2, hipY, back, 7 - backLength, false);
  p(-3, hipY - 1, 6, 4, '#4d6c83');
  if (walking) drawWalkingLeg(p, 1, hipY, nearFoot, true);
  else drawLeg(p, 1, hipY, front, 7 - frontLength, true);

  if (walking) {
    const backWristY = shoulderY + 7 - Math.round(Math.abs(backWrist - 1) / 3);
    drawSleeve(p, shoulderX - 1, shoulderY, backWrist, backWristY, '#38544e');
    p(backWrist, backWristY, 2, 2, '#ab7b64');
  }
  p(torsoX - 4, torsoY + 1, 9, 5, '#233a37');
  p(torsoX - 3, torsoY + 6, 7, 3, '#233a37');
  p(torsoX - 3, torsoY + 1, 2, 7, '#3c5650');
  p(torsoX, torsoY, 4, 2, '#789184');
  p(torsoX + 4, torsoY + 3, 1, 4, '#a7c7a8');
  const head = torsoX + 1;
  p(head - 1, torsoY - 2, 3, 3, '#ac775f');
  p(head - 3, torsoY - 7, 7, 6, '#c39070');
  p(head - 3, torsoY - 8, 7, 2, '#5e433b');
  p(head - 4, torsoY - 6, 2, 4, '#543932');
  p(head + 3, torsoY - 4, 2, 2, '#e6b192');
  p(head + 2, torsoY - 5, 1, 1, '#3a3031');
  p(head + 1, torsoY - 1, 3, 1, '#794e44');
  if (recording) {
    drawClipboard(p, recording.time, shoulderX, shoulderY);
  } else if (eatingTime !== null) {
    const bite = eatingTime % 1;
    const lift = Math.min(1, bite * 5, (1 - bite) * 5);
    const wristX = 7 - Math.round(3 * lift);
    const wristY = shoulderY + 6 - Math.round(9 * lift);
    drawSleeve(p, shoulderX, shoulderY, wristX, wristY, '#5d766d');
    p(wristX, wristY, 2, 2, '#d6a17c');
    if (bite < 0.46) p(wristX + 2, wristY - 1, 2, 2, '#eab9b6');
  } else {
    const reach = hanging || onRope || fall;
    const wristY = shoulderY + handY + (reach ? -1 : 1);
    if (onRope) {
      const lowerGrip = shoulderY + (ropeStep ? 4 : 2);
      drawSleeve(p, shoulderX - 1, shoulderY, -1, lowerGrip, '#38544e');
      p(-1, lowerGrip, 2, 2, '#ab7b64');
    }
    drawSleeve(p, shoulderX, shoulderY, handX, wristY, '#5d766d');
    p(shoulderX - 1, shoulderY, 3, 1, '#789184');
    p(handX, wristY, 2, 2, '#d6a17c');
  }
  ctx.restore();
}

export function draw(canvas, run) {
  const ctx = canvas.getContext('2d');
  const index = run?.roomIndex ?? 0;
  const room = ROOMS[index];
  let scene = scenes.get(room);
  if (!scene) {
    scene = document.createElement('canvas');
    scene.width = WIDTH;
    scene.height = HEIGHT;
    backdrop(scene.getContext('2d'), room, index);
    scenes.set(room, scene);
  }
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(scene, 0, 0);
  const p = painter(ctx);
  for (const item of room.items) drawItem(p, item, run?.found.has(item.id));
  const cakeTime = run?.cakeTime ?? 0;
  if (room.cake) drawCake(p, room.cake, cakeTime);
  if (room.box && run?.box) {
    const { box } = run;
    const shake = box.phase === 'warning' ? (Math.floor(box.time * 30) % 3 - 1) * 2 : 0;
    const x = room.box.x - 7 + shake;
    p(x, box.y, 14, 12, '#9b744a');
    p(x + 1, box.y + 1, 12, 2, '#d2ab6a');
    p(x + 6, box.y, 3, 12, '#c1965d');
    p(x + 1, box.y + 9, 12, 1, '#614b37');
    if (box.phase === 'warning') p(room.box.x - 1, box.y - 7, 2, 4, colors.amber);
  }
  if (room.lift && run?.result === 'success') {
    p(room.lift.x + 7, 145, room.lift.w - 14, 75, '#384c41');
    p(room.lift.x + 10, 146, room.lift.w - 20, 3, colors.mint);
  }
  const eatingTime = room.cake && run?.cakeTime != null && cakeTime < EAT_DURATION ? cakeTime : null;
  hero(ctx, run?.player ?? { x: 38, y: FLOOR, face: 1, mode: 'ground' }, run?.elapsed ?? 0, run?.fall, run?.recording, eatingTime);
}
