import { gsap } from "gsap";

let cleanupSnow: (() => void) | null = null;

type Snowflake = {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftAmplitude: number;
  driftSpeed: number;
  angle: number;
  alpha: number;
};

function isChristmasDay(date: Date = new Date()): boolean {
  return date.getMonth() === 11 && date.getDate() === 25;
}

function createFlake(
  width: number,
  height: number,
  startAtTop = false,
): Snowflake {
  const radius = 1 + Math.random() * 2.8;
  return {
    x: Math.random() * width,
    y: startAtTop ? -radius * 2 : Math.random() * height,
    radius,
    speedY: 0.45 + radius * 0.45,
    driftAmplitude: 0.25 + Math.random() * 0.65,
    driftSpeed: 0.01 + Math.random() * 0.02,
    angle: Math.random() * Math.PI * 2,
    alpha: 0.25 + Math.random() * 0.55,
  };
}

export function initChristmasSnow() {
  cleanupSnow?.();

  const canvasElement = document.getElementById("snow-canvas");
  if (!(canvasElement instanceof HTMLCanvasElement)) return;
  const canvasEl = canvasElement;

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  if (!isChristmasDay() || prefersReducedMotion) {
    canvasEl.hidden = true;
    return;
  }

  const ctx = canvasEl.getContext("2d");
  if (!ctx) return;
  const context = ctx;

  canvasEl.hidden = false;

  let flakes: Snowflake[] = [];
  let width = 0;
  let height = 0;

  function resize() {
    const nextWidth = window.innerWidth;
    const nextHeight = window.innerHeight;

    if (nextWidth === 0 || nextHeight === 0) return;
    if (nextWidth === width && nextHeight === height) return;

    const prevWidth = width;
    const prevHeight = height;

    width = nextWidth;
    height = nextHeight;
    canvasEl.width = width;
    canvasEl.height = height;

    const targetCount = Math.min(90, Math.max(40, Math.floor(width / 18)));

    if (flakes.length === 0) {
      flakes = Array.from({ length: targetCount }, () =>
        createFlake(width, height, false),
      );
      return;
    }

    if (prevWidth > 0 && prevHeight > 0) {
      const scaleX = width / prevWidth;
      const scaleY = height / prevHeight;

      for (let i = 0; i < flakes.length; i++) {
        flakes[i].x *= scaleX;
        flakes[i].y *= scaleY;
      }
    }

    if (flakes.length < targetCount) {
      const missing = targetCount - flakes.length;
      for (let i = 0; i < missing; i++) {
        flakes.push(createFlake(width, height, false));
      }
    } else if (flakes.length > targetCount) {
      flakes.length = targetCount;
    }
  }

  function animate() {
    const delta = Math.min(gsap.ticker.deltaRatio(60), 3);
    context.clearRect(0, 0, width, height);

    for (let i = 0; i < flakes.length; i++) {
      const flake = flakes[i];
      flake.angle += flake.driftSpeed * delta;
      flake.y += flake.speedY * delta;
      flake.x += Math.sin(flake.angle) * flake.driftAmplitude * delta;

      if (flake.y - flake.radius > height) {
        flakes[i] = createFlake(width, height, true);
      } else if (flake.x - flake.radius > width) {
        flake.x = -flake.radius;
      } else if (flake.x + flake.radius < 0) {
        flake.x = width + flake.radius;
      }

      context.beginPath();
      context.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
      context.fillStyle = `rgba(255, 255, 255, ${flake.alpha})`;
      context.fill();
    }
  }

  resize();
  window.addEventListener("resize", resize);
  gsap.ticker.add(animate);

  cleanupSnow = () => {
    window.removeEventListener("resize", resize);
    gsap.ticker.remove(animate);
    context.clearRect(0, 0, canvasEl.width, canvasEl.height);
  };
}

export function destroyChristmasSnow() {
  cleanupSnow?.();
  cleanupSnow = null;
}
