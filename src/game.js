import { FLOOR, ROOMS, TOTAL, WIDTH } from './level.js';

export const STEP = 1 / 120;
export const DURATION = 180_000;
const HALF_WIDTH = 5;
const PLAYER_HEIGHT = 24;
const GRAVITY = 690;
const MAX_SPEED = 122;
const TURN_RATE = 580;
const BRAKE_RATE = 430;
const CLIMB_SPEED = 69;
const AIR_JUMP_SPEED = 194;
const FALL_DURATION = 0.62;
export const RECORD_WRITE = 0.19;
export const RECORD_MARK = 0.64;
export const RECORD_STOW = 0.74;
export const RECORD_DURATION = 0.94;
export const EAT_DURATION = 3;

const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
const approach = (value, target, amount) =>
  value < target ? Math.min(value + amount, target) : Math.max(value - amount, target);

function playerAt(x) {
  return {
    x, y: FLOOR, vx: 0, vy: 0, face: 1, mode: 'ground',
    poseTime: 0, landing: 0, grabLock: 0,
    walkDistance: 0,
    edge: null, climb: 0,
    airJump: false, braking: null, cable: null,
  };
}

export function newRun(now) {
  return {
    roomIndex: 0,
    player: playerAt(38),
    found: new Set(),
    deadline: now + DURATION,
    seconds: DURATION / 1000,
    result: null,
    elapsed: 0,
    box: null,
    fall: null,
    recording: null,
    cakeTime: null,
  };
}

export function updateClock(run, now) {
  if (run.result || run.fall) return;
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
  player.landing = Math.max(0, player.landing - dt);
  const brake = player.braking;
  player.braking = null;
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
    const lift = Math.min(1, player.climb * 2);
    const step = Math.max(0, player.climb * 2 - 1);
    player.x = edge.x + edge.direction * (-7 + 17 * step);
    player.y = edge.y + 17 * (1 - lift);
    if (player.climb === 1) {
      player.mode = 'ground';
      player.airJump = false;
    }
    return;
  }

  if (player.mode === 'rope') {
    const cable = player.cable;
    if (input.jump || (input.horizontal && !input.up && !input.down)) {
      player.mode = 'air';
      player.cable = null;
      player.vx = (input.horizontal || player.face) * 55;
      player.vy = input.jump ? -125 : 0;
      player.grabLock = 0.25;
      return;
    }
    const direction = Number(input.down) - Number(input.up);
    player.y = clamp(player.y + direction * CLIMB_SPEED * dt, cable.top + 16, cable.bottom);
    if (direction > 0 && player.y === cable.bottom) {
      player.mode = 'ground';
      player.cable = null;
      player.airJump = false;
    }
    return;
  }

  const cable = room.cables?.find(line =>
    Math.abs(player.x - line.x) <= 15 && player.y >= line.top + 16 && player.y <= line.bottom &&
    (input.up || (input.down && player.y < line.bottom - 5)));
  if (cable && player.grabLock === 0) {
    player.mode = 'rope';
    player.cable = cable;
    player.x = cable.x;
    player.vx = 0;
    player.vy = 0;
    return;
  }

  const ground = player.mode === 'ground';
  const target = input.horizontal * MAX_SPEED;
  const previousVx = player.vx;
  if (input.horizontal) player.face = input.horizontal;
  if (ground) {
    player.vx = approach(player.vx, target, (input.horizontal ? TURN_RATE : BRAKE_RATE) * dt);
    const direction = Math.sign(previousVx);
    if (input.horizontal !== direction && Math.sign(player.vx) === direction &&
      Math.abs(previousVx) >= (brake ? 4 : 32) && Math.abs(player.vx) < Math.abs(previousVx)) {
      player.braking = brake ?? Math.abs(previousVx);
      player.face = direction;
    }
    if (input.jump) {
      player.mode = 'air';
      player.vy = Math.abs(player.vx) > 75 ? -244 : -232;
      player.vx = Math.abs(player.vx) > 75 ? player.vx : input.horizontal * 62;
      player.airJump = true;
      player.braking = null;
      player.poseTime = 0;
    }
  } else {
    if (input.horizontal) player.vx = approach(player.vx, target, 65 * dt);
    if (input.jump && player.airJump) {
      player.airJump = false;
      player.vy = -AIR_JUMP_SPEED;
      player.poseTime = 0;
    }
  }

  const oldX = player.x;
  const oldY = player.y;
  player.x += player.vx * dt;
  for (const surface of room.platforms) {
    if ((!surface.solid && surface.kind !== 'rack') || oldY <= surface.y || oldY - PLAYER_HEIGHT >= FLOOR) continue;
    const left = surface.x - HALF_WIDTH;
    const right = surface.x + surface.w + HALF_WIDTH;
    if (oldX <= left && player.x > left) {
      player.x = left;
      player.vx = 0;
    } else if (oldX >= right && player.x < right) {
      player.x = right;
      player.vx = 0;
    }
  }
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
      player.airJump = false;
      if (!ground) player.landing = 0.11;
      return;
    }
  }
  grabEdge(player, room, oldX);
}

export function candidate(run) {
  const player = run.player;
  if (run.result || run.fall || run.recording || eatingCake(run) ||
    player.mode !== 'ground' || Math.abs(player.vx) > 32) return null;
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

function eatingCake(run) {
  return run.cakeTime !== null && run.cakeTime < EAT_DURATION;
}

function tryCake(run, cake) {
  if (!cake || run.cakeTime !== null) return false;
  const player = run.player;
  const reach = cake.w / 2 + HALF_WIDTH;
  if (Math.abs(player.x - cake.x) >= reach || player.y <= cake.y - cake.h ||
    player.y - PLAYER_HEIGHT >= cake.y) return false;

  player.face = Math.sign(cake.x - player.x) || player.face;
  player.x = cake.x - reach * player.face;
  player.y = cake.y;
  player.vx = 0;
  player.vy = 0;
  player.mode = 'ground';
  player.braking = null;
  player.landing = 0;
  player.airJump = false;
  run.cakeTime = 0;
  return true;
}

function enter(run, index, x, face) {
  run.roomIndex = index;
  run.player = playerAt(x);
  run.player.face = face;
  run.box = ROOMS[index].box ? { phase: 'ready', time: 0, y: ROOMS[index].box.y } : null;
}

function startFall(run, cause) {
  const player = run.player;
  run.fall = { cause, time: 0, vx: player.vx };
  run.recording = null;
  player.braking = null;
  player.vx = 0;
}

function hazards(run, room, dt) {
  const player = run.player;
  const puddle = room.puddle;
  if (puddle && player.mode === 'ground' && player.y === FLOOR &&
    player.x + HALF_WIDTH > puddle.x && player.x - HALF_WIDTH < puddle.x + puddle.w) {
    startFall(run, 'slip');
    return;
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
    if (gap < 7 + HALF_WIDTH && box.y + 12 > player.y - PLAYER_HEIGHT && box.y < player.y) {
      startFall(run, 'box');
      box.phase = 'spent';
    } else if (box.y >= FLOOR - 12) {
      box.phase = 'spent';
    }
  }
}

export function stepRun(run, input, dt = STEP) {
  if (run.result) return;
  run.elapsed += dt;
  if (run.fall) {
    const fall = run.fall;
    fall.time += dt;
    if (fall.cause === 'slip' && fall.time < 0.31) {
      run.player.x += fall.vx * (1 - fall.time / 0.31) * dt;
    } else if (fall.cause === 'channel') {
      run.player.y += 124 * dt;
    }
    return fall.time >= FALL_DURATION ? 'restart' : undefined;
  }
  const room = ROOMS[run.roomIndex];
  if (eatingCake(run)) {
    const time = run.cakeTime + dt;
    run.cakeTime = time >= EAT_DURATION - 1e-9 ? EAT_DURATION : time;
    return;
  }
  if (run.recording) {
    hazards(run, room, dt);
    if (run.fall) return;
    const record = run.recording;
    const before = record.time;
    record.time += dt;
    if (before < RECORD_MARK && record.time >= RECORD_MARK) run.found.add(record.id);
    if (record.time >= RECORD_DURATION) run.recording = null;
    return;
  }
  const player = run.player;
  const oldX = player.x;
  const wasGrounded = player.mode === 'ground';
  movePlayer(player, room, input, dt);
  if (tryCake(run, room.cake)) return;
  hazards(run, room, dt);
  if (run.fall) return;

  if (player.y > FLOOR + 8) {
    startFall(run, 'channel');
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
  if (wasGrounded && player.mode === 'ground') player.walkDistance += Math.abs(player.x - oldX);

  if (input.action) {
    const item = candidate(run);
    if (item) {
      run.recording = { id: item.id, time: 0 };
      player.vx = 0;
      player.braking = null;
      player.face = Math.sign(item.x - player.x) || player.face;
      return;
    }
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
  if (item) message = 'Зафиксировать нарушение';
  if (eatingCake(run)) message = `Ест торт · ${Math.ceil(EAT_DURATION - run.cakeTime - 1e-9)} с`;
  if (room.lift && run.player.x >= room.lift.x - 26 && run.found.size < TOTAL) {
    message = `Проверка продолжается. Осталось находок: ${TOTAL - run.found.size}`;
  }
  return {
    roomIndex: run.roomIndex,
    seconds: run.seconds,
    count: run.found.size,
    result: run.result,
    message,
    action: Boolean(item),
  };
}
