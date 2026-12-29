import { gsap } from "gsap";

let cleanupFireworks: (() => void) | null = null;

type BurstStyle = "classic" | "double-ring" | "willow" | "multicolor";

type TrailPoint = {
  x: number;
  y: number;
};

type Rocket = {
  x: number;
  y: number;
  targetY: number;
  speedY: number;
  driftX: number;
  color: string;
  secondaryColor: string;
  style: BurstStyle;
  trail: TrailPoint[];
};

type Spark = {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  decay: number;
  drag: number;
  gravity: number;
  color: string;
  twinkle: boolean;
};

const FIREWORK_COLORS = [
  "255, 215, 90", // dourado champagne
  "255, 77, 148", // magenta vibrante
  "45, 226, 230", // turquesa neon
  "255, 122, 89", // coral / laranja
  "188, 230, 52", // verde-lima (destaque do tema)
  "168, 85, 247", // violeta
  "255, 248, 225", // branco quente
] as const;

const BURST_STYLES: readonly BurstStyle[] = [
  "classic",
  "double-ring",
  "willow",
  "multicolor",
];

function isNewYearDay(date: Date = new Date()): boolean {
  if (import.meta.env.DEV) {
    const params = new URLSearchParams(window.location.search);
    if (params.get("__forceNewYear") === "1") return true;
  }

  return date.getMonth() === 0 && date.getDate() === 1;
}

function randomColor(exclude?: string): string {
  const candidates = exclude
    ? FIREWORK_COLORS.filter((color) => color !== exclude)
    : FIREWORK_COLORS;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

function randomStyle(): BurstStyle {
  return BURST_STYLES[Math.floor(Math.random() * BURST_STYLES.length)];
}

function createRocket(width: number, height: number): Rocket {
  const color = randomColor();
  return {
    x: width * (0.12 + Math.random() * 0.76),
    y: height + 12,
    targetY: height * (0.14 + Math.random() * 0.34),
    speedY: 5.8 + Math.random() * 3.2,
    driftX: (Math.random() - 0.5) * 1.6,
    color,
    secondaryColor: randomColor(color),
    style: randomStyle(),
    trail: [],
  };
}

function createBurst(
  x: number,
  y: number,
  color: string,
  secondaryColor: string,
  style: BurstStyle,
): Spark[] {
  const sparks: Spark[] = [];

  if (style === "double-ring") {
    const outerCount = 46;
    const innerCount = 24;

    for (let i = 0; i < outerCount; i++) {
      const angle =
        (Math.PI * 2 * i) / outerCount + (Math.random() - 0.5) * 0.12;
      const speed = 3.2 + Math.random() * 2.2;
      sparks.push({
        x,
        y,
        prevX: x,
        prevY: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 1.8 + Math.random() * 1.3,
        alpha: 1,
        decay: 0.011 + Math.random() * 0.009,
        drag: 0.968,
        gravity: 0.05,
        color,
        twinkle: true,
      });
    }

    for (let i = 0; i < innerCount; i++) {
      const angle =
        (Math.PI * 2 * i) / innerCount + (Math.random() - 0.5) * 0.2;
      const speed = 1.4 + Math.random() * 1.4;
      sparks.push({
        x,
        y,
        prevX: x,
        prevY: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: 1.4 + Math.random() * 1.1,
        alpha: 1,
        decay: 0.013 + Math.random() * 0.009,
        drag: 0.965,
        gravity: 0.045,
        color: secondaryColor,
        twinkle: false,
      });
    }

    return sparks;
  }

  if (style === "willow") {
    const count = 52;
    const willowGold = "255, 215, 90";

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.2 + Math.random() * 4.2;
      sparks.push({
        x,
        y,
        prevX: x,
        prevY: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.4,
        radius: 1.5 + Math.random() * 1.4,
        alpha: 1,
        decay: 0.0075 + Math.random() * 0.006,
        drag: 0.955,
        gravity: 0.075,
        color: i % 4 === 0 ? "255, 248, 225" : willowGold,
        twinkle: true,
      });
    }

    return sparks;
  }

  const count = style === "multicolor" ? 64 : 52;
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
    const speed = 1.5 + Math.random() * 4.2;
    const sparkColor =
      style === "multicolor"
        ? randomColor()
        : i % 3 === 0
          ? secondaryColor
          : color;

    sparks.push({
      x,
      y,
      prevX: x,
      prevY: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 1.5 + Math.random() * 1.7,
      alpha: 0.9 + Math.random() * 0.1,
      decay: 0.01 + Math.random() * 0.01,
      drag: 0.968,
      gravity: 0.055,
      color: sparkColor,
      twinkle: Math.random() > 0.45,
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

  function launchSalvo() {
    const salvoSize = Math.random() < 0.35 ? 2 : 1;
    for (let i = 0; i < salvoSize; i++) {
      if (rockets.length < 5) {
        rockets.push(createRocket(width, height));
      }
    }
  }

  function animate() {
    const delta = Math.min(gsap.ticker.deltaRatio(60), 3);
    context.clearRect(0, 0, width, height);

    context.save();
    context.globalCompositeOperation = "lighter";

    spawnTimer += delta;
    if (spawnTimer >= 34 && rockets.length < 5) {
      launchSalvo();
      spawnTimer = 0;
    }

    for (let i = rockets.length - 1; i >= 0; i--) {
      const rocket = rockets[i];
      rocket.trail.push({ x: rocket.x, y: rocket.y });
      if (rocket.trail.length > 10) {
        rocket.trail.shift();
      }

      rocket.x += rocket.driftX * delta;
      rocket.y -= rocket.speedY * delta;

      for (let t = 0; t < rocket.trail.length; t++) {
        const point = rocket.trail[t];
        const progress = (t + 1) / rocket.trail.length;
        context.beginPath();
        context.arc(point.x, point.y, 1.2 + progress * 1.4, 0, Math.PI * 2);
        context.fillStyle = `rgba(${rocket.color}, ${progress * 0.55})`;
        context.fill();
      }

      context.beginPath();
      context.arc(rocket.x, rocket.y, 2.6, 0, Math.PI * 2);
      context.fillStyle = "rgba(255, 250, 235, 0.95)";
      context.fill();

      if (rocket.y <= rocket.targetY) {
        sparks.push(
          ...createBurst(
            rocket.x,
            rocket.y,
            rocket.color,
            rocket.secondaryColor,
            rocket.style,
          ),
        );
        rockets.splice(i, 1);
      }
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const spark = sparks[i];
      spark.prevX = spark.x;
      spark.prevY = spark.y;

      const dragFactor = Math.pow(spark.drag, delta);
      spark.vx *= dragFactor;
      spark.vy = spark.vy * dragFactor + spark.gravity * delta;
      spark.x += spark.vx * delta;
      spark.y += spark.vy * delta;
      spark.alpha -= spark.decay * delta;

      if (spark.alpha <= 0) {
        sparks.splice(i, 1);
        continue;
      }

      const flicker =
        spark.twinkle && spark.alpha < 0.55
          ? 0.4 + 0.6 * Math.abs(Math.sin(spark.alpha * 30))
          : 1;
      const renderAlpha = Math.min(1, spark.alpha * flicker);

      context.beginPath();
      context.moveTo(spark.prevX, spark.prevY);
      context.lineTo(spark.x, spark.y);
      context.lineWidth = spark.radius * 1.4;
      context.lineCap = "round";
      context.strokeStyle = `rgba(${spark.color}, ${renderAlpha * 0.85})`;
      context.stroke();

      context.beginPath();
      context.arc(spark.x, spark.y, spark.radius * 1.8, 0, Math.PI * 2);
      context.fillStyle = `rgba(${spark.color}, ${renderAlpha * 0.22})`;
      context.fill();

      context.beginPath();
      context.arc(spark.x, spark.y, spark.radius * 0.75, 0, Math.PI * 2);
      context.fillStyle = `rgba(255, 255, 255, ${renderAlpha * 0.9})`;
      context.fill();
    }

    context.restore();
  }

  resize();
  launchSalvo();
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
