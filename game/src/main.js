// Main: boot the game, run the frame loop, and wire the screens together.
// One job: own the loop — read input, step the race, draw the frame.
import { CARS, TRACKS } from './config.js';
import { createGame, loadTrack, resetRace, toTitle, stepGame } from './state.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
const game = createGame();
window.__game = game; // debug handle: lets a playtest read live race state
const renderer = createRenderer(canvas);
const input = createInput();
const audio = createAudio();
game.audio = audio;

// Seed from the URL so staged screenshots reproduce exactly.
const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed') || 1);
if (seedParam !== 1) {
  game.seed = seedParam;
  loadTrack(game, game.trackIndex);
}

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function playerInput() {
  return {
    throttle: input.throttle(),
    brake: input.brake(),
    steer: input.steer(),
    handbrake: input.handbrake(),
    surge: input.flowBoost(),
  };
}

function handleKeys() {
  audio.unlock();
  if (input.mute()) {
    game.muted = audio.toggleMute();
    announce(game.muted ? 'Sound muted' : 'Sound on');
  }
  if (game.screen === 'title') {
    const carFwd = input.nextCar(1);
    const carBack = input.nextCar(-1);
    if (carFwd || carBack) {
      game.carIndex = (game.carIndex + (carFwd ? 1 : CARS.length - 1)) % CARS.length;
      loadTrack(game, game.trackIndex);
    }
    const trackFwd = input.nextTrack(1);
    const trackBack = input.nextTrack(-1);
    if (trackFwd || trackBack) {
      const next = (game.trackIndex + (trackFwd ? 1 : TRACKS.length - 1)) % TRACKS.length;
      loadTrack(game, next);
    }
    if (input.confirm()) {
      announce('Race starting');
      resetRace(game);
    }
  } else if (game.screen === 'countdown') {
    if (input.title()) {
      toTitle(game);
    } else if (input.restart()) {
      resetRace(game);
    }
  } else if (game.screen === 'race') {
    if (input.pause()) {
      game.screen = 'paused';
      audio.quiet();
      announce('Paused');
    } else if (input.restart()) {
      resetRace(game);
    } else if (input.title()) {
      toTitle(game);
    }
  } else if (game.screen === 'paused') {
    if (input.pause()) {
      game.screen = 'race';
      announce('Resumed');
    } else if (input.restart()) {
      resetRace(game);
    } else if (input.title()) {
      toTitle(game);
    }
  } else if (game.screen === 'results') {
    if (input.confirm()) {
      resetRace(game);
    } else if (input.title()) {
      toTitle(game);
    }
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  handleKeys();
  if (game.screen === 'race') {
    stepGame(game, dt, playerInput());
    const player = game.player;
    audio.update(
      player.carDef.topSpeed ? player.speed / player.carDef.topSpeed : 0,
      player.drifting,
      game.rain,
    );
  } else if (game.screen === 'title' || game.screen === 'countdown') {
    stepGame(game, dt, playerInput());
    if (game.screen === 'countdown') audio.update(0, false, game.rain);
  }
  renderer.draw(game, now);
  input.endFrame();
  requestAnimationFrame(frame);
}

// Staged screenshot? Run the staging, draw one frame, report readiness.
const staged = stageShot(game);
if (staged) {
  renderer.draw(game, 4000);
} else {
  announce('Monsoon Ridge Rally. Press Enter to race.');
  requestAnimationFrame(frame);
}
