import "./style.css";

const canvas = document.querySelector<HTMLCanvasElement>("#game-canvas");

if (!canvas) {
  throw new Error("Game canvas not found");
}

const ctx = canvas.getContext("2d");

if (!ctx) {
  throw new Error("2D canvas context not supported");
}

// Game initialization will be implemented here.