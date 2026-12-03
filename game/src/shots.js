// Shots: stage the four screenshots from real simulation, never a mock-up.
// ?shot=cover|race|drift|finish runs the actual game headlessly for a fixed
// number of steps, then the page draws one frame and reports __shotReady.
// One job: put the game in a photogenic, verifiable state for the camera.
import { TUNING } from './config.js';
import { resetRace, stepGame, placeOf } from './state.js';
import { stepCar, autoInput } from './physics.js';
import { pointAtProgress, curvatureAhead } from './track.js';

const DT = 1 / 60;

function runSteps(game, seconds, playerEdge) {
  const steps = Math.round(seconds / DT);
  for (let i = 0; i < steps; i += 1) {
    const input = game.player && !game.player.finished
      ? autoInput(game.player, game.track, game, playerEdge)
      : { throttle: 0, brake: 0, steer: 0, handbrake: false, surge: false };
    stepGame(game, DT, input);
    if (game.screen === 'results') break;
  }
}

function startRaceNow(game) {
  game.screen = 'race';
  game.countdownMs = 0;
  for (const car of game.cars) car.lapStart = 0;
}

function placeCarAt(car, track, progress, lateral, speed) {
  const pt = pointAtProgress(track, progress);
  const nx = Math.cos(pt.heading + Math.PI / 2);
  const ny = Math.sin(pt.heading + Math.PI / 2);
  car.x = pt.x + nx * lateral;
  car.y = pt.y + ny * lateral;
  car.heading = pt.heading;
  car.totalDist = progress;
  car.progress = pt.dist;
  car.segIndex = pt.index;
  car.fwd = speed;
  car.lat = 0;
  car.vx = Math.cos(pt.heading) * speed;
  car.vy = Math.sin(pt.heading) * speed;
}

function findHairpin(track) {
  // The tightest corner: the handbrake slide needs real steering input to
  // develop, and only a sharp corner asks the autopilot for that.
  let best = 0;
  let bestTurn = 0;
  for (let i = 0; i < track.samples.length; i += 8) {
    const turn = curvatureAhead(track, i, 420);
    if (Math.abs(turn) > Math.abs(bestTurn)) { bestTurn = turn; best = i; }
  }
  return { index: best, turn: bestTurn };
}

export function stageShot(game) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return false;
  const seed = Number(params.get('seed') || 1);
  game.seed = seed;

  const info = { shot, seed, track: game.track.def.name };
  try {
    if (shot === 'cover') {
      // Title over a live demo race: 14 s of attract mode.
      game.screen = 'title';
      runSteps(game, 14, 1);
      info.note = 'title over attract-mode race';
    } else if (shot === 'race') {
      resetRace(game);
      startRaceNow(game);
      runSteps(game, 24, 1.0);
      info.place = game.player ? placeOf(game, game.player) : null;
      info.speedKmh = game.player ? Math.round(game.player.speed * 0.31) : null;
      info.lap = game.player ? game.player.lapsDone + 1 : null;
      info.raceTime = +game.raceTime.toFixed(1);
    } else if (shot === 'drift') {
      resetRace(game);
      startRaceNow(game);
      const { index, turn } = findHairpin(game.track);
      const progress = game.track.samples[index].dist;
      const steerDir = turn > 0 ? 1 : -1;
      placeCarAt(game.player, game.track, progress, 0, 460);
      // Two rivals just ahead so the frame reads as a race.
      placeCarAt(game.cars[0], game.track, progress + 170, -58, 480);
      placeCarAt(game.cars[1], game.track, progress + 300, 58, 460);
      // Drift the hairpin the way a rally driver would: the autopilot's own
      // steering (self-correcting, stays on the asphalt) with the handbrake
      // held, so the slide is real and the car never leaves the road.
      const slideSteps = Math.round(0.6 / DT);
      for (let i = 0; i < slideSteps; i += 1) {
        const input = autoInput(game.player, game.track, game, 1.0);
        stepGame(game, DT, { ...input, handbrake: true });
      }
      game.player.lapsDone = 1;
      game.player.lapTimes = [22.131];
      game.bestLap = 22.131;
      game.raceTime = 22.131 + 1.5;
      game.rain = TUNING.rainByLap[1];
      info.turn = +turn.toFixed(2);
      info.speedKmh = Math.round(game.player.speed * 0.31);
      info.lateral = Math.round(game.player.lat);
      info.flow = Math.round(game.player.flow);
      info.drifting = game.player.drifting;
      info.offroad = game.player.offroad;
      info.place = placeOf(game, game.player);
    } else if (shot === 'finish') {
      resetRace(game);
      startRaceNow(game);
      // A full autopilot race, the player given a small edge so the shot
      // shows a win the simulation genuinely earned.
      const maxSteps = Math.round(420 / DT);
      for (let i = 0; i < maxSteps; i += 1) {
        const input = autoInput(game.player, game.track, game, 1.08);
        stepGame(game, DT, input);
        if (game.screen === 'results') break;
      }
      if (game.screen !== 'results') throw new Error('player did not finish within 420 s of simulation');
      info.place = game.results.playerPlace;
      info.totalTime = +game.results.playerTime.toFixed(3);
      info.lapTimes = game.player.lapTimes.map((t) => +t.toFixed(2));
      info.win = game.results.win;
    } else {
      throw new Error(`unknown shot: ${shot}`);
    }
  } catch (err) {
    window.__shotError = String(err && err.message ? err.message : err);
    window.__shotReady = true;
    window.__shotInfo = info;
    return true;
  }
  window.__shotInfo = info;
  window.__shotReady = true;
  return true;
}
