import { ACTION, FLOOR, HEIGHT, ROOMS, TOTAL, WIDTH } from './level.js';

export const STEP = 1 / 120;
export const DURATION = 180_000;
const HALF_WIDTH = 5;
const GRAVITY = 690;
const MAX_SPEED = 122;
const TURN_RATE = 580;
const BRAKE_RATE = 430;
const CLIMB_SPEED = 69;

const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
const approach = (value, target, amount) =>
  value < target ? Math.min(value + amount, target) : Math.max(value - amount, target);

function playerAt(x) {
  return {
    x, y: FLOOR, vx: 0, vy: 0, face: 1, mode: 'ground',
    poseTime: 0, stun: 0, trip: 0, landing: 0, grabLock: 0,
    edge: null, climb: 0,
  };
}

export function newRun(now) {
  return {
    roomIndex: 0,
    player: playerAt(38),
    safeX: 38,
    found: new Set(),
    deadline: now + DURATION,
    seconds: DURATION / 1000,
    result: null,
    elapsed: 0,
    box: null,
  };
}

export function updateClock(run, now) {
  if (run.result) return;
  run.seconds = Math.ceil(Math.max(0, run.deadline - now) / 1000);
  if (now >= run.deadline) run.result = 'timeout';
}

function landingSurface(room, x, fromY, toY) {
  let match = null;
  for (const surface of room.platforms) {
    if (x + HALF_WIDTH <= surface.x || x - HALF_WIDTH >= surface.x + surface.w) continue;
    if (fromY > surface.y || toY < surface.y) continue;
    if (!match || surface.y < match.y) match = surface;
  }
  return match;
}

function grabEdge(player, room, oldX) {
  if (player.grabLock > 0 || !player.vx) return;
  const direction = Math.sign(player.vx);
  const hands = player.y - 17;
  for (const surface of room.platforms) {
    if (surface.kind === 'floor') continue;
    const edgeX = direction > 0 ? surface.x : surface.x + surface.w;
    const approachDistance = (edgeX - oldX) * direction;
    if (approachDistance < 0 || approachDistance > 13) continue;
    if (Math.abs(player.x - edgeX) > 8 || Math.abs(hands - surface.y) > 7) continue;
    player.edge = { x: edgeX, y: surface.y, direction };
    player.x = edgeX - direction * 7;
    player.y = surface.y + 17;
    player.vx = 0;
    player.vy = 0;
    player.face = direction;
    player.mode = 'hang';
    player.poseTime = 0;
    return;
  }
}

function movePlayer(player, room, input, dt) {
  player.poseTime += dt;
  player.grabLock = Math.max(0, player.grabLock - dt);
  player.trip = Math.max(0, player.trip - dt);
  player.landing = Math.max(0, player.landing - dt);
  if (player.stun > 0) {
    player.stun = Math.max(0, player.stun - dt);
    return;
  }

  if (player.mode === 'hang') {
    if (input.down) {
      player.mode = 'air';
      player.grabLock = 0.3;
    } else if (input.up) {
      player.mode = 'pull';
      player.climb = 0;
    }
    return;
  }

  if (player.mode === 'pull') {
    const edge = player.edge;
    player.climb = Math.min(1, player.climb + dt / 0.24);
    player.x = edge.x + edge.direction * (-7 + 17 * player.climb);
    player.y = edge.y + 17 * (1 - player.climb);
    if (player.climb === 1) player.mode = 'ground';
    return;
  }

  const cable = room.cable;
  if (player.mode === 'rope') {
    if (input.jump || input.horizontal) {
      player.mode = 'air';
      player.vx = (input.horizontal || player.face) * 55;
      player.vy = input.jump ? -125 : 0;
      player.grabLock = 0.25;
      return;
    }
    const direction = Number(input.down) - Number(input.up);
    player.y = clamp(player.y + direction * CLIMB_SPEED * dt, cable.top + 16, cable.bottom);
    if (direction > 0 && player.y === cable.bottom) player.mode = 'ground';
    return;
  }

  if (cable && player.grabLock === 0 && Math.abs(player.x - cable.x) <= 23 &&
    player.y >= cable.top + 12 && player.y <= cable.bottom &&
    (input.up || (input.down && player.y < cable.bottom - 5))) {
    player.mode = 'rope';
    player.x = cable.x;
    player.vx = 0;
    player.vy = 0;
    return;
  }

  const ground = player.mode === 'ground';
  const speed = player.trip > 0 ? 44 : MAX_SPEED;
  const target = input.horizontal * speed;
  if (input.horizontal) player.face = input.horizontal;
  if (ground) {
    player.vx = approach(player.vx, target, (input.horizontal ? TURN_RATE : BRAKE_RATE) * dt);
    if (input.jump) {
      player.mode = 'air';
      player.vy = Math.abs(player.vx) > 75 ? -244 : -232;
      player.vx = Math.abs(player.vx) > 75 ? player.vx : input.horizontal * 62;
      player.poseTime = 0;
    }
  } else if (input.horizontal) {
    player.vx = approach(player.vx, target, 65 * dt);
  }

  const oldX = player.x;
  const oldY = player.y;
  player.x += player.vx * dt;
  if (player.mode === 'ground' && landingSurface(room, player.x, oldY, oldY)) return;
  player.mode = 'air';
  player.vy += GRAVITY * dt;
  player.y += player.vy * dt;

  if (player.vy >= 0) {
    const surface = landingSurface(room, player.x, oldY, player.y);
    if (surface) {
      player.y = surface.y;
      player.vy = 0;
      player.mode = 'ground';
      if (!ground) player.landing = 0.11;
      return;
    }
  }
  grabEdge(player, room, oldX);
}

export function candidate(run) {
  const player = run.player;
  if (player.mode !== 'ground' || player.stun || Math.abs(player.vx) > 32) return null;
  let nearest = null;
  let distance = 25;
  for (const item of ROOMS[run.roomIndex].items) {
    const offset = Math.abs(player.x - item.x);
    if (!run.found.has(item.id) && Math.abs(player.y - item.y) <= 3 && offset < distance) {
      nearest = item;
      distance = offset;
    }
  }
  return nearest;
}

function enter(run, index, x, face) {
  run.roomIndex = index;
  run.safeX = x;
  run.player = playerAt(x);
  run.player.face = face;
  run.box = ROOMS[index].box ? { phase: 'ready', time: 0, y: ROOMS[index].box.y } : null;
}

function hazards(run, room, dt) {
  const player = run.player;
  const trip = room.trip;
  if (trip && player.mode === 'ground' && player.y === FLOOR &&
    Math.abs(player.x - (trip.x + trip.w / 2)) < trip.w / 2 && player.trip === 0) {
    player.trip = 0.58;
    player.vx *= 0.34;
  }

  const box = run.box;
  if (!box) return;
  const gap = Math.abs(player.x - room.box.x);
  if (box.phase === 'ready' && gap < 51) {
    box.phase = 'warning';
    box.time = 0;
  }
  box.time += dt;
  if (box.phase === 'warning' && box.time >= 0.54) {
    box.phase = 'fall';
    box.time = 0;
  }
  if (box.phase === 'fall') {
    box.y = Math.min(FLOOR - 12, room.box.y + 580 * box.time ** 2);
    if (gap < 14 && box.y + 12 > player.y - 21 && box.y < player.y) {
      player.stun = 0.67;
      player.vx = 0;
      box.phase = 'spent';
    } else if (box.y >= FLOOR - 12) {
      box.phase = 'spent';
    }
  }
}

export function stepRun(run, input, dt = STEP) {
  if (run.result) return;
  run.elapsed += dt;
  const room = ROOMS[run.roomIndex];
  movePlayer(run.player, room, input, dt);
  hazards(run, room, dt);

  const player = run.player;
  if (player.y > HEIGHT + 18) {
    run.player = playerAt(run.safeX);
    return;
  }
  if (player.x < 5 && room.left !== null && player.y >= FLOOR - 51) {
    enter(run, room.left, WIDTH - 20, -1);
    return;
  }
  if (player.x > WIDTH - 5 && room.right !== null && player.y >= FLOOR - 51) {
    enter(run, room.right, 20, 1);
    return;
  }
  player.x = clamp(player.x, HALF_WIDTH - 1, WIDTH - HALF_WIDTH + 1);

  if (input.action) {
    const item = candidate(run);
    if (item) run.found.add(item.id);
  }
  if (room.lift && player.x > room.lift.x + 12 && player.x < room.lift.x + room.lift.w - 12 &&
    player.y === FLOOR && run.found.size === TOTAL) {
    run.result = 'success';
  }
}

export function snapshot(run) {
  const room = ROOMS[run.roomIndex];
  const item = candidate(run);
  let message = '';
  if (item) message = ACTION[item.kind];
  if (room.lift && run.player.x >= room.lift.x - 26 && run.found.size < TOTAL) {
    message = `Аудит продолжается. Осталось находок: ${TOTAL - run.found.size}`;
  }
  return {
    roomIndex: run.roomIndex,
    seconds: run.seconds,
    count: run.found.size,
    result: run.result,
    message,
    action: Boolean(item),
    missed: run.result
      ? ROOMS.filter(level => level.items.some(violation => !run.found.has(violation.id))).map(level => level.name)
      : [],
  };
}
