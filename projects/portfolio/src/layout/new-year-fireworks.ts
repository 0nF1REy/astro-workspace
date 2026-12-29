import { gsap } from "gsap";

let cleanupFireworks: (() => void) | null = null;

type Rocket = {
  x: number;
  y: number;
  targetY: number;
  speedY: number;
  driftX: number;
  color: string;
};

type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  decay: number;
  color: string;
};

const FIREWORK_COLORS = [
  "30, 113, 183", // --primary-clr-400 (#1e71b7)
  "168, 183, 30", // --accent-clr-400 (#a8b71e)
  "255, 224, 102", // dourado festivo
  "56, 189, 248", // azul claro
  "255, 255, 255", // branco
];

function isNewYearDay(date: Date = new Date()): boolean {
  if (import.meta.env.DEV) {
    const params = new URLSearchParams(window.location.search);
    if (params.get("__forceNewYear") === "1") return true;
  }

  return date.getMonth() === 0 && date.getDate() === 1;
}

function randomColor(): string {
  return FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
}

function createRocket(width: number, height: number): Rocket {
  return {
    x: width * (0.15 + Math.random() * 0.7),
    y: height + 10,
    targetY: height * (0.15 + Math.random() * 0.35),
    speedY: 4.5 + Math.random() * 2.5,
    driftX: (Math.random() - 0.5) * 1.2,
    color: randomColor(),
  };
}

function createBurst(x: number, y: number, color: string): Spark[] {
  const count = 26 + Math.floor(Math.random() * 14);
  const sparks: Spark[] = [];

  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
    const speed = 1.2 + Math.random() * 3.2;

    sparks.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 1.2 + Math.random() * 1.6,
      alpha: 0.75 + Math.random() * 0.25,
      decay: 0.012 + Math.random() * 0.012,
      color,
    });
  }

  return sparks;
}

export function initNewYearFireworks() {
  cleanupFireworks?.();

  const canvasElement = document.getElementById("fireworks-canvas");
  if (!(canvasElement instanceof HTMLCanvasElement)) return;
  const canvasEl = canvasElement;

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  if (!isNewYearDay() || prefersReducedMotion) {
    canvasEl.hidden = true;
    return;
  }

  const ctx = canvasEl.getContext("2d");
  if (!ctx) return;
  const context = ctx;

  canvasEl.hidden = false;

  let width = 0;
  let height = 0;
  let rockets: Rocket[] = [];
  let sparks: Spark[] = [];
  let spawnTimer = 0;

  function resize() {
    const nextWidth = window.innerWidth;
    const nextHeight = window.innerHeight;

    if (nextWidth === 0 || nextHeight === 0) return;
    if (nextWidth === width && nextHeight === height) return;

    width = nextWidth;
    height = nextHeight;
    canvasEl.width = width;
    canvasEl.height = height;
  }

  function animate() {
    const delta = Math.min(gsap.ticker.deltaRatio(60), 3);
    context.clearRect(0, 0, width, height);

    spawnTimer += delta;
    if (spawnTimer >= 48 && rockets.length < 3) {
      rockets.push(createRocket(width, height));
      spawnTimer = 0;
    }

    for (let i = rockets.length - 1; i >= 0; i--) {
      const rocket = rockets[i];
      rocket.x += rocket.driftX * delta;
      rocket.y -= rocket.speedY * delta;

      context.beginPath();
      context.arc(rocket.x, rocket.y, 2, 0, Math.PI * 2);
      context.fillStyle = `rgba(${rocket.color}, 0.85)`;
      context.fill();

      if (rocket.y <= rocket.targetY) {
        sparks.push(...createBurst(rocket.x, rocket.y, rocket.color));
        rockets.splice(i, 1);
      }
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const spark = sparks[i];
      spark.vx *= Math.pow(0.97, delta);
      spark.vy = spark.vy * Math.pow(0.97, delta) + 0.045 * delta;
      spark.x += spark.vx * delta;
      spark.y += spark.vy * delta;
      spark.alpha -= spark.decay * delta;

      if (spark.alpha <= 0) {
        sparks.splice(i, 1);
        continue;
      }

      context.beginPath();
      context.arc(spark.x, spark.y, spark.radius, 0, Math.PI * 2);
      context.fillStyle = `rgba(${spark.color}, ${spark.alpha})`;
      context.fill();
    }
  }

  resize();
  rockets.push(createRocket(width, height));
  window.addEventListener("resize", resize);
  gsap.ticker.add(animate);

  cleanupFireworks = () => {
    window.removeEventListener("resize", resize);
    gsap.ticker.remove(animate);
    rockets = [];
    sparks = [];
    context.clearRect(0, 0, canvasEl.width, canvasEl.height);
  };
}

export function destroyNewYearFireworks() {
  cleanupFireworks?.();
  cleanupFireworks = null;
}
