// Rivals: build the starting grid and drive the five AI cars each frame.
// One job: the field — who lines up where, and how the rivals race.
import { CARS, RIVAL_NAMES, RIVAL_COLORS, TUNING } from './config.js';
import { createCar, stepCar, autoInput, collideCars } from './physics.js';
import { mulberry32 } from './random.js';

export function createField(game) {
  const track = game.track;
  const rng = mulberry32(game.seed + 77);
  const cars = [];
  // Grid: two columns behind the start line, player at the back.
  const slots = [
    { row: 0, off: -52 }, { row: 0, off: 52 },
    { row: 1, off: -52 }, { row: 1, off: 52 },
    { row: 2, off: -52 }, { row: 2, off: 52 },
  ];
  for (let i = 0; i < TUNING.rivalCount; i += 1) {
    const slot = slots[i];
    const startProgress = -(slot.row + 1) * 95; // metres behind the line
    const rivalCarDef = CARS[Math.floor(rng() * CARS.length)];
    cars.push(createCar(track, rivalCarDef, {
      name: RIVAL_NAMES[i],
      color: RIVAL_COLORS[i],
      startProgress,
      lateral: slot.off,
      targetOffset: (rng() - 0.5) * 130,
      skill: 0.94 + rng() * 0.09,
    }));
  }
  const playerSlot = slots[TUNING.rivalCount];
  const player = createCar(track, CARS[game.carIndex], {
    name: 'YOU',
    color: CARS[game.carIndex].color,
    isPlayer: true,
    startProgress: -(playerSlot.row + 1) * 95,
    lateral: playerSlot.off,
    targetOffset: 0,
    skill: 1,
  });
  cars.push(player);
  game.cars = cars;
  game.player = player;
  return cars;
}

// Step every rival with the autopilot; the player is stepped by main.js.
export function stepRivals(game, dt) {
  for (const car of game.cars) {
    if (car.isPlayer || car.finished) continue;
    const input = autoInput(car, game.track, game, car.skill);
    stepCar(car, input, dt, game.track, game.rain);
  }
  collideCars(game.cars);
}
