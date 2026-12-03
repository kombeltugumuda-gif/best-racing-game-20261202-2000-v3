// Physics: one arcade car model shared by the player, the rivals and the
// autopilot. Forward/lateral velocity split, so a drift is a real slide:
// the handbrake kills lateral grip, the car yaws, and the FLOW meter fills.
// One job: move cars believably — no rendering, no race rules.
import { TUNING } from './config.js';
import { nearestOnTrack, pointAtProgress, curvatureAhead } from './track.js';

export function createCar(track, carDef, opts) {
  const start = pointAtProgress(track, opts.startProgress);
  const lateral = opts.lateral || 0;
  const nx = Math.cos(start.heading + Math.PI / 2);
  const ny = Math.sin(start.heading + Math.PI / 2);
  return {
    name: opts.name,
    color: opts.color,
    isPlayer: !!opts.isPlayer,
    carDef,
    x: start.x + nx * lateral,
    y: start.y + ny * lateral,
    heading: start.heading,
    vx: 0, vy: 0,
    fwd: 0, lat: 0,
    segIndex: start.index,
    progress: start.dist,
    totalDist: opts.startProgress,
    lap: 0,
    lapStart: 0,
    lapTimes: [],
    finished: false,
    finishTime: 0,
    flow: 0,
    surge: 0,
    surgeTime: 0,
    drifting: false,
    offroad: false,
    inPuddle: false,
    speed: 0,
    targetOffset: opts.targetOffset || 0,
    skill: opts.skill || 1,
    wobble: Math.random() * Math.PI * 2,
  };
}

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// Drive one car one step. input: {throttle 0..1, brake 0..1, steer -1..1,
// handbrake bool, surge bool}. rain: 0..1 this lap.
export function stepCar(car, input, dt, track, rain) {
  const def = car.carDef;
  const gripWet = TUNING.gripDry + (TUNING.gripWet - TUNING.gripDry) * rain;

  // Where are we? (windowed search around the last known sample)
  const near = nearestOnTrack(track, car.x, car.y, car.segIndex);
  car.segIndex = near.index;
  const onRoad = Math.abs(near.lateral) <= TUNING.roadWidth / 2;
  car.offroad = !onRoad;
  const prevProgress = car.progress;
  car.progress = near.progress;
  let dProgress = car.progress - prevProgress;
  if (dProgress < -track.length / 2) dProgress += track.length;
  if (dProgress > track.length / 2) dProgress -= track.length;
  if (Math.abs(dProgress) < 400) car.totalDist += dProgress;

  // Puddles slow the car and throw spray.
  car.inPuddle = false;
  for (const p of track.puddles) {
    const dx = car.x - p.x;
    const dy = car.y - p.y;
    if (dx * dx + dy * dy < p.r * p.r) { car.inPuddle = true; break; }
  }

  // Steering: less authority the faster you go; the handbrake adds yaw.
  const speedAbs = Math.abs(car.fwd);
  const steerAuthority = TUNING.steerRate / (1 + TUNING.steerFalloff * speedAbs);
  const yaw = input.steer * steerAuthority * (car.fwd >= 0 ? 1 : -1)
    + (input.handbrake ? input.steer * TUNING.driftYaw * Math.min(1, speedAbs / 300) : 0);
  car.heading += yaw * dt;

  // FLOW surge: SPACE spends a charged meter for a burst of speed.
  if (input.surge && car.flow >= 30 && car.surgeTime <= 0) {
    car.surge = TUNING.flowSurge * (car.flow / 100);
    car.surgeTime = TUNING.surgeTime;
    car.flow = 0;
  }
  if (car.surgeTime > 0) {
    car.surgeTime -= dt;
    if (car.surgeTime <= 0) car.surge = 0;
  }

  // Forward force: engine, drag, brakes, surface.
  let accel = def.accel * input.throttle;
  accel -= TUNING.drag * car.fwd * Math.abs(car.fwd) * 0.0011;
  accel -= TUNING.rollingDrag * Math.sign(car.fwd);
  if (input.brake) {
    accel -= TUNING.brakeForce * (car.fwd > 0 ? 1 : -0.4);
  }
  if (car.offroad) accel -= TUNING.offroadDrag * Math.sign(car.fwd);
  if (car.inPuddle) accel -= TUNING.puddleDrag * Math.sign(car.fwd);
  car.fwd += accel * dt + car.surge * dt;
  const top = def.topSpeed * (car.offroad ? 0.55 : 1) * (car.inPuddle ? 0.72 : 1);
  if (car.fwd > top) car.fwd = top;
  if (car.fwd < -TUNING.reverseTop) car.fwd = -TUNING.reverseTop;
  if (input.throttle === 0 && input.brake === 0 && Math.abs(car.fwd) < 12) car.fwd = 0;

  // Lateral velocity decays by grip; the handbrake lets it live (drift).
  let grip = onRoad ? gripWet * def.grip / 7.5 : TUNING.gripOffroad;
  if (input.handbrake) grip = TUNING.gripHandbrake;
  car.lat *= Math.exp(-grip * dt);
  // Steering at speed feeds a little lateral velocity — the slide.
  car.lat += input.steer * speedAbs * 0.35 * dt * (input.handbrake ? 2.2 : 1);

  // Drift state: sliding sideways fast enough to see it.
  car.drifting = Math.abs(car.lat) > 130 && speedAbs > 260;
  if (car.drifting) {
    car.flow = Math.min(100, car.flow + TUNING.flowGain * dt * Math.min(1.6, Math.abs(car.lat) / 260));
  }

  // Recompose velocity from forward + lateral.
  const hx = Math.cos(car.heading);
  const hy = Math.sin(car.heading);
  const px = -hy;
  const py = hx;
  car.vx = hx * car.fwd + px * car.lat;
  car.vy = hy * car.fwd + py * car.lat;
  car.x += car.vx * dt;
  car.y += car.vy * dt;
  car.speed = Math.hypot(car.vx, car.vy);
}

// Cars that touch shove apart sideways; nobody's speed is ratcheted down.
export function collideCars(cars) {
  for (let i = 0; i < cars.length; i += 1) {
    for (let j = i + 1; j < cars.length; j += 1) {
      const a = cars[i];
      const b = cars[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = 46;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const ux = dx / d;
        const uy = dy / d;
        a.x -= ux * push; a.y -= uy * push;
        b.x += ux * push; b.y += uy * push;
        // A gentle nudge to lateral velocity so the bump reads.
        a.lat -= 26; b.lat += 26;
      }
    }
  }
}

// Autopilot: follow the racing line, brake for corners, drift the hairpins.
// `edge` 0..1 makes this driver a touch faster or slower than the field.
export function autoInput(car, track, game, edge) {
  const lookAhead = 260 + car.speed * 0.42;
  const target = pointAtProgress(track, car.totalDist + lookAhead);
  // Each driver holds their own line across the road.
  const nx = Math.cos(target.heading + Math.PI / 2);
  const ny = Math.sin(target.heading + Math.PI / 2);
  const tx = target.x + nx * car.targetOffset;
  const ty = target.y + ny * car.targetOffset;
  const wantHeading = Math.atan2(ty - car.y, tx - car.x);
  const steer = Math.max(-1, Math.min(1, angleDiff(wantHeading, car.heading) * 2.4));

  // Target speed from how much the road turns ahead.
  const turn = Math.abs(curvatureAhead(track, car.segIndex, 420));
  let targetSpeed = car.carDef.topSpeed * 0.96;
  if (turn > 0.5) targetSpeed = 400;
  else if (turn > 0.28) targetSpeed = 540;
  else if (turn > 0.12) targetSpeed = 680;
  targetSpeed *= edge;
  // Rubber band: the field stays close for a whole race.
  const player = game.player;
  if (player && car !== player) {
    const gap = (player.totalDist - car.totalDist) / track.length;
    targetSpeed *= 1 + Math.max(-0.1, Math.min(0.14, gap * 0.9));
  }
  const throttle = car.fwd < targetSpeed ? 1 : 0;
  const brake = car.fwd > targetSpeed + 60 ? 1 : 0;
  // Handbrake the sharpest corners, like a rally driver.
  const handbrake = turn > 0.62 && car.fwd > 380 && Math.abs(steer) > 0.55;
  const surge = car.flow >= 85 && turn < 0.1 && car.fwd > 300;
  return { throttle, brake, steer, handbrake, surge };
}
