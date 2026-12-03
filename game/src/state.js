// State: the game object and the screen machine — title, countdown, race,
// paused, results. One job: own the race rules (laps, places, rain, finish).
import { TUNING, TRACKS, CARS } from './config.js';
import { buildTrack } from './track.js';
import { hashSeed } from './random.js';
import { createField, stepRivals } from './rivals.js';
import { stepCar, autoInput, collideCars } from './physics.js';

export function createGame() {
  const game = {
    screen: 'title',
    carIndex: 1,       // GARUDA GT, the balanced pick
    trackIndex: 0,     // LEMBAH KABUT
    seed: 1,
    track: null,
    cars: [],
    player: null,
    raceTime: 0,
    countdownMs: 0,
    countdownShown: 4,
    rain: TUNING.rainByLap[0],
    lightning: 0,      // seconds left of a flash (0 = none)
    nextLightning: 9,
    results: null,
    bestLap: 0,
    muted: false,
    attract: true,     // title screen runs a demo race behind the panel
    skids: [],         // fading skid marks {x, y, heading, alpha}
    spray: [],         // rain / drift spray particles
    audio: null,
  };
  loadTrack(game, game.trackIndex);
  return game;
}

export function loadTrack(game, index) {
  game.trackIndex = index;
  const def = TRACKS[index];
  game.track = buildTrack(def, hashSeed(def.id) + game.seed * 131);
  game.rain = TUNING.rainByLap[0];
  game.skids = [];
  game.spray = [];
  createField(game);
}

export function resetRace(game) {
  game.raceTime = 0;
  game.countdownMs = TUNING.countdownMs;
  game.countdownShown = 4;
  game.results = null;
  game.bestLap = 0;
  game.rain = TUNING.rainByLap[0];
  game.lightning = 0;
  game.nextLightning = 8 + Math.random() * 10;
  game.skids = [];
  game.spray = [];
  loadTrack(game, game.trackIndex);
  for (const car of game.cars) {
    car.lapsDone = 0;
    car.lapStart = 0;
    car.lapTimes = [];
    car.finished = false;
    car.finishTime = 0;
  }
  game.screen = 'countdown';
}

export function startRace(game) {
  game.screen = 'race';
  for (const car of game.cars) car.lapStart = 0;
}

export function toTitle(game) {
  game.screen = 'title';
  game.attract = true;
  loadTrack(game, game.trackIndex);
}

export function placeOf(game, car) {
  let place = 1;
  for (const other of game.cars) {
    if (other === car) continue;
    if (other.finished && !car.finished) place += 1;
    else if (other.finished && car.finished) {
      if (other.finishTime < car.finishTime) place += 1;
    } else if (!other.finished && !car.finished) {
      if (other.totalDist > car.totalDist) place += 1;
    }
  }
  return place;
}

function fmtTime(t) {
  if (!t || t <= 0) return '--:--.---';
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(3).padStart(6, '0')}`;
}

function finishRace(game) {
  const player = game.player;
  const rows = game.cars.map((car) => {
    let time;
    if (car.finished) time = car.finishTime;
    else {
      // Projected finish: remaining metres at the car's recent pace.
      const remaining = TUNING.laps * game.track.length - car.totalDist;
      const pace = Math.max(240, car.speed);
      time = game.raceTime + remaining / pace;
    }
    return {
      name: car.name,
      color: car.color,
      isPlayer: car.isPlayer,
      time,
      bestLap: car.lapTimes.length ? Math.min(...car.lapTimes) : 0,
      finished: car.finished,
    };
  });
  rows.sort((a, b) => a.time - b.time);
  const winner = rows[0];
  game.results = {
    rows,
    playerPlace: rows.findIndex((r) => r.isPlayer) + 1,
    playerTime: rows.find((r) => r.isPlayer).time,
    win: winner.isPlayer,
    fmtTime,
  };
  game.screen = 'results';
  if (game.audio) game.audio.finish(winner.isPlayer);
}

// One fixed step of the race simulation (dt in seconds).
export function stepGame(game, dt, playerInput) {
  if (game.screen === 'title') {
    // Attract mode: every car drives itself behind the title panel.
    for (const car of game.cars) {
      const input = autoInput(car, game.track, game, car.skill);
      stepCar(car, input, dt, game.track, game.rain);
    }
    collideCars(game.cars);
    stepWeather(game, dt);
    return;
  }
  if (game.screen === 'countdown') {
    const before = game.countdownMs;
    game.countdownMs -= dt * 1000;
    const shown = Math.ceil(game.countdownMs / 1000);
    if (shown !== game.countdownShown) {
      game.countdownShown = shown;
      if (game.audio) game.audio.countBeep(shown <= 0);
    }
    if (before > 0 && game.countdownMs <= 0) startRace(game);
    return;
  }
  if (game.screen !== 'race') return;

  game.raceTime += dt;
  const player = game.player;
  if (player && !player.finished) {
    stepCar(player, playerInput, dt, game.track, game.rain);
  }
  stepRivals(game, dt);
  stepWeather(game, dt);
  recordSkids(game, dt);

  // Lap bookkeeping: a lap completes each time totalDist passes a multiple
  // of the track length (the grid sits a few metres behind the line).
  for (const car of game.cars) {
    if (car.finished) continue;
    const done = Math.max(0, Math.floor(car.totalDist / game.track.length));
    if (done > car.lapsDone) {
      const lapTime = game.raceTime - car.lapStart;
      car.lapTimes.push(lapTime);
      car.lapStart = game.raceTime;
      car.lapsDone = done;
      if (car.isPlayer) {
        if (!game.bestLap || lapTime < game.bestLap) game.bestLap = lapTime;
        game.rain = TUNING.rainByLap[Math.min(done, TUNING.rainByLap.length - 1)];
      }
      if (done >= TUNING.laps) {
        car.finished = true;
        car.finishTime = game.raceTime;
        if (car.isPlayer) finishRace(game);
      }
    }
  }
}

function stepWeather(game, dt) {
  // Lightning: a rare, brief flash so the storm reads without sound.
  game.nextLightning -= dt;
  if (game.nextLightning <= 0) {
    game.lightning = 0.14;
    game.nextLightning = 11 + Math.random() * 14;
  }
  if (game.lightning > 0) game.lightning -= dt;
  // Spray particles age out.
  for (let i = game.spray.length - 1; i >= 0; i -= 1) {
    const p = game.spray[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.life <= 0) game.spray.splice(i, 1);
  }
  for (let i = game.skids.length - 1; i >= 0; i -= 1) {
    game.skids[i].alpha -= dt * 0.05;
    if (game.skids[i].alpha <= 0) game.skids.splice(i, 1);
  }
}

function recordSkids(game, dt) {
  const player = game.player;
  if (!player) return;
  // Skid marks where the player (or a rival) is sliding.
  for (const car of game.cars) {
    if (!car.drifting && !car.offroad) continue;
    if (game.skids.length > 420) game.skids.shift();
    game.skids.push({ x: car.x, y: car.y, heading: car.heading, alpha: 0.55 });
    // Spray behind the rear wheels in the rain.
    if (game.spray.length < 260 && Math.random() < 0.6) {
      const bx = Math.cos(car.heading + Math.PI);
      const by = Math.sin(car.heading + Math.PI);
      game.spray.push({
        x: car.x + bx * 26 + (Math.random() - 0.5) * 20,
        y: car.y + by * 26 + (Math.random() - 0.5) * 20,
        vx: bx * 90 + (Math.random() - 0.5) * 120,
        vy: by * 90 + (Math.random() - 0.5) * 120,
        life: 0.4 + Math.random() * 0.35,
      });
    }
  }
  // Puddle splashes.
  if (player.inPuddle && game.spray.length < 260 && Math.random() < 0.7) {
    game.spray.push({
      x: player.x + (Math.random() - 0.5) * 40,
      y: player.y + (Math.random() - 0.5) * 40,
      vx: (Math.random() - 0.5) * 160,
      vy: (Math.random() - 0.5) * 160,
      life: 0.3 + Math.random() * 0.3,
    });
    if (game.audio && Math.random() < 0.1) game.audio.splash();
  }
  void dt;
}

export { CARS, fmtTime };
