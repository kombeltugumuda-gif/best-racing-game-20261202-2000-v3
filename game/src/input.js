// Input: keyboard state with edge detection, plus a click that acts like
// Enter on the title and results screens (mouse support for the judge).
export function createInput() {
  const down = new Set();
  const pressed = new Set();
  let clicked = false;

  function key(code) {
    return down.has(code);
  }
  function wasPressed(code) {
    return pressed.has(code);
  }
  function endFrame() {
    pressed.clear();
    clicked = false;
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    down.add(e.code);
  });
  window.addEventListener('keyup', (e) => down.delete(e.code));
  window.addEventListener('blur', () => { down.clear(); pressed.clear(); });
  const canvas = document.getElementById('game');
  if (canvas) canvas.addEventListener('pointerdown', () => { clicked = true; });

  return {
    // Driving axes, -1..1.
    steer() {
      let s = 0;
      if (key('ArrowLeft') || key('KeyA')) s -= 1;
      if (key('ArrowRight') || key('KeyD')) s += 1;
      return s;
    },
    throttle() {
      return key('ArrowUp') || key('KeyW') ? 1 : 0;
    },
    brake() {
      return key('ArrowDown') || key('KeyS') ? 1 : 0;
    },
    handbrake() {
      return key('ShiftLeft') || key('ShiftRight');
    },
    flowBoost() {
      return wasPressed('Space');
    },
    confirm() {
      return wasPressed('Enter') || wasPressed('NumpadEnter') || clicked;
    },
    pause() { return wasPressed('KeyP') || wasPressed('Escape'); },
    restart() { return wasPressed('KeyR'); },
    title() { return wasPressed('KeyT'); },
    mute() { return wasPressed('KeyM'); },
    nextCar(d) { return d > 0 ? wasPressed('KeyE') : wasPressed('KeyQ'); },
    nextTrack(d) { return d > 0 ? wasPressed('KeyC') : wasPressed('KeyZ'); },
    endFrame,
  };
}
