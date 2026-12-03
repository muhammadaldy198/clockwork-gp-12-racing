// input-keys-mouse.js — keyboard and mouse: arrows/WASD drive, SPACE or
// SHIFT drifts, P calls the pit, mouse steers while held, clicks pick menus.
export function makeInput(canvas) {
  const input = {
    left: false, right: false, up: false, down: false, drift: false,
    pit: false, confirm: false, mouseX: null, mouseDown: false, clicked: null,
  };
  const keys = {
    ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
    ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down",
    Space: "drift", ShiftLeft: "drift", ShiftRight: "drift", KeyP: "pit",
    Enter: "confirm",
  };
  addEventListener("keydown", (e) => {
    const k = keys[e.code];
    if (k) { input[k] = true; e.preventDefault(); }
    input.lastKey = e.code;
  });
  addEventListener("keyup", (e) => {
    const k = keys[e.code];
    if (k) input[k] = false;
  });
  canvas.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - r.left) / r.width;
  });
  canvas.addEventListener("pointerdown", (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseDown = true;
    input.clicked = {
      x: (e.clientX - r.left) / r.width * canvas.width,
      y: (e.clientY - r.top) / r.height * canvas.height,
    };
  });
  addEventListener("pointerup", () => { input.mouseDown = false; });
  return input;
}
export function steerAxis(input) {
  let axis = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (input.mouseDown && input.mouseX !== null) {
    axis += Math.max(-1, Math.min(1, (input.mouseX - 0.5) * 2.4));
  }
  return Math.max(-1, Math.min(1, axis));
}
