import { FLOOR, HEIGHT, ROOMS, WIDTH } from './level.js';

const colors = {
  ink: '#101614', wall: '#263b32', mint: '#80cd9a', amber: '#efb665',
};

const scenes = new WeakMap();

function painter(ctx) {
  return (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  };
}

function city(p, x, y, w, h, phase) {
  p(x - 3, y - 3, w + 6, h + 6, '#14221d');
  p(x - 2, y - 2, w + 4, h + 4, '#607363');
  p(x, y, w, h, '#263c40');
  p(x, y + h - 24, w, 24, '#4d5446');
  p(x + w - 24, y + 9, 6, 6, '#bcb891');
  p(x + w - 25, y + 10, 8, 4, '#bcb891');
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
    p(298, 153, 111, 28, '#1e3128');
    p(300, 155, 107, 24, '#325846');
    p(308, 161, 17, 13, '#78c799');
    p(311, 161, 14, 5, '#325846');
    p(310, 165, 8, 5, '#325846');
    p(318, 165, 7, 3, '#325846');
    ctx.fillStyle = '#b5d7bd';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('СБЕР', 332, 171);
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

  if (room.hatch) {
    const { x, w } = room.hatch;
    p(x, FLOOR - 2, w, 34, '#101713');
    p(x + 4, FLOOR + 14, w - 8, 2, '#292d23');
    p(x + 1, FLOOR + 1, 4, 15, '#4d3e2d');
    p(x + w - 5, FLOOR + 1, 4, 15, '#4d3e2d');
  }
  room.platforms.forEach(surface => platform(p, surface));
  if (room.hatch) {
    p(room.hatch.x - 8, FLOOR, 8, 2, colors.amber);
    p(room.hatch.x + room.hatch.w, FLOOR, 8, 2, colors.amber);
  }
  if (room.trip) {
    const { x, w } = room.trip;
    p(x, FLOOR - 2, w, 2, '#b0824b');
    p(x + 4, FLOOR - 5, w - 9, 3, '#171b17');
    p(x + 5, FLOOR - 5, w - 11, 1, '#d8a85f');
  }
  if (room.cable) {
    const { x, top, bottom } = room.cable;
    p(x - 5, top - 2, 12, 4, '#738171');
    p(x - 1, top, 3, bottom - top, '#9a7950');
    for (let y = top + 3; y < bottom; y += 5) p(x - 1, y, 3, 1, '#ccb078');
  }
  p(0, 0, WIDTH, 2, '#5d745e');
  p(0, HEIGHT - 3, WIDTH, 3, colors.ink);
}

function drawItem(p, item, found) {
  const { x, y, kind } = item;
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

const strides = [
  [-3, 6, 5, 5, 3, 4],
  [-1, 7, 3, 7, 1, 5],
  [2, 7, -2, 5, -3, 4],
  [5, 5, -3, 6, -4, 2],
  [3, 7, -1, 7, -2, 5],
  [-2, 5, 2, 7, 3, 5],
];

function hero(ctx, actor, elapsed) {
  const { x, y, face, mode, stun, vx, trip, landing, poseTime } = actor;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(face, 1);
  const p = painter(ctx);
  const running = Math.abs(vx) > 24;
  const hanging = mode === 'hang' || mode === 'pull';
  const onRope = mode === 'rope';
  const midair = mode === 'air';
  const cycle = Math.floor(elapsed * (trip ? 9 : 15)) % strides.length;
  let [front, frontLength, back, backLength, handX, handY] = running
    ? strides[cycle]
    : [2, 7, -3, 7, 4, 6];
  if (midair) [front, frontLength, back, backLength, handX, handY] = [5, 4, -4, 6, 7, 2];
  if (hanging) [front, frontLength, back, backLength, handX, handY] = [3, 7, -1, 6, 7, -4];
  if (onRope) [front, frontLength, back, backLength, handX, handY] =
    cycle % 2 ? [2, 4, -2, 7, 4, -4] : [1, 7, -3, 5, 3, -2];

  p(-8, -1, 16, 2, '#1d2a23');
  const hoodie = '#202629';
  const rim = '#58625c';
  if (stun) {
    p(-10, -5, 17, 5, hoodie);
    p(5, -7, 6, 6, '#b88261');
    p(-12, -5, 7, 4, '#446780');
    p(-14, -3, 3, 3, '#d6dacc');
    p(-4, -6, 8, 1, rim);
    ctx.restore();
    return;
  }
  const lean = running ? 2 : 0;
  const crouch = landing > 0 ? 2 : mode === 'pull' ? Math.round((1 - actor.climb) * 2) : 0;
  const bob = running && cycle % 3 === 0 ? 1 : 0;
  const torsoY = -17 + crouch + bob;
  if (!running && !midair && !hanging && !onRope && poseTime % 2 > 1.7) p(-4, torsoY, 8, 2, '#34423e');
  p(back - 2, -backLength - 1, 4, backLength, '#304858');
  p(back - 2, -1, 6, 2, '#879b9c');
  p(-4, -9, 9, 4, '#44667c');
  p(front - 1, -frontLength - 1, 4, frontLength, '#466886');
  p(front, -frontLength, 1, Math.max(2, frontLength - 2), '#65869a');
  p(front - 1, -2, 6, 2, '#d5ddcf');
  p(front - 1, 0, 7, 1, '#819d89');
  p(-6, torsoY + 1, 11, 8, hoodie);
  p(-5, torsoY, 7, 2, rim);
  p(-6, torsoY + 3, 2, 5, '#3a4440');
  p(lean - 5, torsoY - 7, 11, 7, '#1e2625');
  p(lean - 4, torsoY - 8, 8, 1, '#62695c');
  p(lean + 1, torsoY - 5, 5, 5, '#b98666');
  p(lean + 3, torsoY - 4, 2, 1, '#e2ab7c');
  p(lean + 4, torsoY - 4, 1, 1, '#372d25');
  p(handX - 2, torsoY + handY, 3, 4, '#414b46');
  p(handX, torsoY + handY + (hanging || onRope ? 0 : 3), 3, 2, '#c38c69');
  if (trip) p(8, -5, 3, 1, colors.amber);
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
  hero(ctx, run?.player ?? { x: 38, y: FLOOR, face: 1, mode: 'ground' }, run?.elapsed ?? 0);
}
