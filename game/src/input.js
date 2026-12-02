// Keyboard and mouse mapped into view-space actions.

import { TOOL, VIEW } from "./config.js";

export function bindInput(canvas, handlers) {
  const keys = new Set();

  function viewPos(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * VIEW.width;
    const y = ((event.clientY - rect.top) / rect.height) * VIEW.height;
    return { x, y };
  }

  const onMove = (event) => {
    const pos = viewPos(event);
    handlers.move?.(pos.x, pos.y);
  };
  const onDown = (event) => {
    event.preventDefault();
    const pos = viewPos(event);
    handlers.down?.(pos.x, pos.y, event.button);
  };
  const onKey = (event) => {
    keys.add(event.code);
    const handled = handlers.key?.(event.code, event.key);
    if (handled) event.preventDefault();
  };
  const onUp = (event) => {
    keys.delete(event.code);
  };
  canvas.addEventListener("mousemove", onMove);
  canvas.addEventListener("mousedown", onDown);
  window.addEventListener("keydown", onKey);
  window.addEventListener("keyup", onUp);
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());
  return {
    keys,
    dispose() {
      canvas.removeEventListener("mousemove", onMove);
      canvas.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onUp);
    },
  };
}

export function toolFromKey(code) {
  if (code === "Digit1" || code === "Numpad1") return TOOL.seed;
  if (code === "Digit2" || code === "Numpad2") return TOOL.water;
  if (code === "Digit3" || code === "Numpad3") return TOOL.harvest;
  if (code === "Digit4" || code === "Numpad4" || code === "KeyE") return TOOL.rest;
  return null;
}

export function moveFromKeys(keys) {
  let x = 0;
  let y = 0;
  if (keys.has("KeyA") || keys.has("ArrowLeft")) x -= 1;
  if (keys.has("KeyD") || keys.has("ArrowRight")) x += 1;
  if (keys.has("KeyW") || keys.has("ArrowUp")) y -= 1;
  if (keys.has("KeyS") || keys.has("ArrowDown")) y += 1;
  return { x, y };
}
