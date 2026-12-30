"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";

export type TimeOfDay = "morning" | "day" | "sunset" | "night";

export interface PondHabit {
  id: string;
  title: string;
  completedToday: boolean;
  currentStreak: number;
  plantType?: string;
}

interface KoiPondSceneProps {
  habits: PondHabit[];
  onToggleHabit: (habitId: string) => void;
  pending: Record<string, boolean>;
}

interface SpineNode {
  x: number;
  y: number;
}

interface KoiEntity {
  id: number;
  x: number;
  y: number;
  angle: number;
  speed: number;
  baseSpeed: number;
  targetAngle: number;
  turnTimer: number;
  phase: number;
  scale: number;
  bodyColor: string;
  spotColor: string;
  finColor: string;
  segments: SpineNode[];
}

interface PadLayout {
  habitId: string;
  title: string;
  completedToday: boolean;
  currentStreak: number;
  x: number;
  y: number;
  radius: number;
  rotation: number;
  swayPhase: number;
  bloomScale: number;
}

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  speed: number;
}

interface PetalParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  alpha: number;
  color: string;
  life: number;
  maxLife: number;
}

interface InstancedPebble {
  nx: number;
  ny: number;
  rx: number;
  ry: number;
  rot: number;
  shade: number;
}

interface InstancedReed {
  nx: number;
  ny: number;
  height: number;
  angle: number;
  phase: number;
  side: "left" | "right" | "top" | "bottom";
}

interface InstancedDuckweed {
  nx: number;
  ny: number;
  r: number;
  alpha: number;
}

interface InstancedStone {
  nx: number;
  ny: number;
  rx: number;
  ry: number;
  rot: number;
  tone: number;
}

interface Firefly {
  nx: number;
  ny: number;
  phase: number;
  speed: number;
}

interface Palette {
  bgOuter: string;
  bgInner: string;
  caustic: string;
  fog: string;
  stoneBase: string;
  stoneHighlight: string;
  reedColor: string;
  lanternGlow: string;
  textMuted: string;
  pillBg: string;
  pillBorder: string;
  pillText: string;
  pillActiveBg: string;
  pillActiveText: string;
}

const PALETTES: Record<TimeOfDay, Palette> = {
  morning: {
    bgOuter: "#2f4e52",
    bgInner: "#4e7c80",
    caustic: "rgba(255, 245, 224, 0.14)",
    fog: "rgba(235, 241, 240, 0.22)",
    stoneBase: "#5a605d",
    stoneHighlight: "rgba(255, 248, 232, 0.32)",
    reedColor: "#466353",
    lanternGlow: "rgba(255, 220, 150, 0)",
    textMuted: "#e6eceb",
    pillBg: "rgba(247, 246, 242, 0.72)",
    pillBorder: "rgba(255, 255, 255, 0.45)",
    pillText: "#1f2926",
    pillActiveBg: "#1f2926",
    pillActiveText: "#f7f6f2",
  },
  day: {
    bgOuter: "#2c504b",
    bgInner: "#53857c",
    caustic: "rgba(240, 252, 248, 0.16)",
    fog: "rgba(245, 248, 246, 0.12)",
    stoneBase: "#636863",
    stoneHighlight: "rgba(255, 255, 255, 0.3)",
    reedColor: "#45684f",
    lanternGlow: "rgba(255, 220, 150, 0)",
    textMuted: "#eaf0ee",
    pillBg: "rgba(247, 246, 242, 0.78)",
    pillBorder: "rgba(255, 255, 255, 0.5)",
    pillText: "#1c2422",
    pillActiveBg: "#1c2422",
    pillActiveText: "#f7f6f2",
  },
  sunset: {
    bgOuter: "#263842",
    bgInner: "#4e646c",
    caustic: "rgba(245, 186, 134, 0.16)",
    fog: "rgba(240, 198, 165, 0.18)",
    stoneBase: "#4f4a48",
    stoneHighlight: "rgba(255, 204, 153, 0.34)",
    reedColor: "#3b473d",
    lanternGlow: "rgba(255, 194, 117, 0.32)",
    textMuted: "#f2e5d9",
    pillBg: "rgba(247, 244, 238, 0.76)",
    pillBorder: "rgba(255, 228, 200, 0.45)",
    pillText: "#231d19",
    pillActiveBg: "#231d19",
    pillActiveText: "#f7f4ee",
  },
  night: {
    bgOuter: "#101b24",
    bgInner: "#1e373a",
    caustic: "rgba(130, 178, 176, 0.08)",
    fog: "rgba(26, 46, 56, 0.22)",
    stoneBase: "#2b3236",
    stoneHighlight: "rgba(180, 208, 214, 0.18)",
    reedColor: "#1d312c",
    lanternGlow: "rgba(255, 204, 128, 0.55)",
    textMuted: "#c8d5d6",
    pillBg: "rgba(24, 34, 40, 0.75)",
    pillBorder: "rgba(255, 255, 255, 0.16)",
    pillText: "#e5eceb",
    pillActiveBg: "#f2efe9",
    pillActiveText: "#161d20",
  },
};

function detectTimeOfDay(): TimeOfDay {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 10) return "morning";
  if (hour >= 10 && hour < 17) return "day";
  if (hour >= 17 && hour < 20) return "sunset";
  return "night";
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export default function KoiPondScene({
  habits,
  onToggleHabit,
  pending,
}: KoiPondSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>(() => detectTimeOfDay());
  const [hoveredPad, setHoveredPad] = useState<{
    x: number;
    y: number;
    title: string;
    currentStreak: number;
    completedToday: boolean;
  } | null>(null);

  const habitsRef = useRef<PondHabit[]>(habits);
  const timeOfDayRef = useRef<TimeOfDay>(timeOfDay);
  const sizeRef = useRef<{ width: number; height: number }>({
    width: 900,
    height: 360,
  });

  const koiRef = useRef<KoiEntity[]>([]);
  const padsRef = useRef<PadLayout[]>([]);
  const ripplesRef = useRef<Ripple[]>([]);
  const petalsRef = useRef<PetalParticle[]>([]);
  const hitStopUntilRef = useRef<number>(0);
  const hoveredIdRef = useRef<string | null>(null);

  const pebblesRef = useRef<InstancedPebble[]>([]);
  const reedsRef = useRef<InstancedReed[]>([]);
  const duckweedRef = useRef<InstancedDuckweed[]>([]);
  const stonesRef = useRef<InstancedStone[]>([]);
  const firefliesRef = useRef<Firefly[]>([]);

  useEffect(() => {
    timeOfDayRef.current = timeOfDay;
  }, [timeOfDay]);

  const computePadLayouts = useCallback(
    (list: PondHabit[], width: number, height: number): PadLayout[] => {
      const marginX = Math.max(76, width * 0.12);
      const marginY = Math.max(62, height * 0.19);
      const usableW = Math.max(120, width - marginX * 2);
      const usableH = Math.max(100, height - marginY * 2);

      const placed: PadLayout[] = [];
      const rand = seededRandom(4219 + list.length * 131);

      list.forEach((habit, idx) => {
        const radius = 24 + Math.min(habit.currentStreak, 14) * 0.45;
        let chosenX = width / 2;
        let chosenY = height / 2;

        // Deterministic golden-angle spread + collision relaxation
        const ratio = (idx + 0.5) / Math.max(1, list.length);
        const baseAngle = idx * 2.39996;
        const ring = 0.25 + 0.65 * Math.sqrt(ratio);
        chosenX =
          marginX +
          usableW * (0.5 + Math.cos(baseAngle) * ring * 0.44 + (rand() - 0.5) * 0.08);
        chosenY =
          marginY +
          usableH * (0.5 + Math.sin(baseAngle) * ring * 0.44 + (rand() - 0.5) * 0.08);

        for (let attempt = 0; attempt < 40; attempt++) {
          let overlapping = false;
          for (const other of placed) {
            const dx = chosenX - other.x;
            const dy = chosenY - other.y;
            const dist = Math.hypot(dx, dy);
            const minDist = radius + other.radius + 22;
            if (dist < minDist) {
              overlapping = true;
              const pushAngle = dist > 0.01 ? Math.atan2(dy, dx) : rand() * Math.PI * 2;
              chosenX += Math.cos(pushAngle) * (minDist - dist + 2) * 0.5;
              chosenY += Math.sin(pushAngle) * (minDist - dist + 2) * 0.5;
            }
          }
          chosenX = Math.max(marginX, Math.min(width - marginX, chosenX));
          chosenY = Math.max(marginY, Math.min(height - marginY, chosenY));
          if (!overlapping) break;
        }

        const existing = padsRef.current.find((p) => p.habitId === habit.id);
        placed.push({
          habitId: habit.id,
          title: habit.title,
          completedToday: habit.completedToday,
          currentStreak: habit.currentStreak,
          x: chosenX,
          y: chosenY,
          radius,
          rotation: existing ? existing.rotation : rand() * Math.PI * 2,
          swayPhase: existing ? existing.swayPhase : rand() * Math.PI * 2,
          bloomScale: existing ? existing.bloomScale : habit.completedToday ? 1 : 0.25,
        });
      });

      return placed;
    },
    []
  );

  // Sync habit updates cleanly without resetting positions
  useEffect(() => {
    habitsRef.current = habits;
    const { width, height } = sizeRef.current;
    padsRef.current = computePadLayouts(habits, width, height);
  }, [habits, computePadLayouts]);

  // Initialize instanced environment + koi entities once
  useEffect(() => {
    const rand = seededRandom(20261230);

    pebblesRef.current = Array.from({ length: 58 }, () => ({
      nx: 0.04 + rand() * 0.92,
      ny: 0.06 + rand() * 0.88,
      rx: 6 + rand() * 16,
      ry: 4 + rand() * 11,
      rot: rand() * Math.PI,
      shade: 0.1 + rand() * 0.18,
    }));

    reedsRef.current = Array.from({ length: 28 }, (_, i) => {
      const sides: Array<"left" | "right" | "top" | "bottom"> = [
        "left",
        "right",
        "top",
        "bottom",
      ];
      const side = sides[i % 4];
      const pos = rand();
      if (side === "left") {
        return { nx: 0.01 + rand() * 0.04, ny: 0.1 + pos * 0.8, height: 22 + rand() * 18, angle: -0.25 + rand() * 0.5, phase: rand() * Math.PI * 2, side };
      }
      if (side === "right") {
        return { nx: 0.95 + rand() * 0.04, ny: 0.1 + pos * 0.8, height: 22 + rand() * 18, angle: -0.25 + rand() * 0.5, phase: rand() * Math.PI * 2, side };
      }
      if (side === "top") {
        return { nx: 0.08 + pos * 0.84, ny: 0.02 + rand() * 0.05, height: 18 + rand() * 14, angle: -0.4 + rand() * 0.8, phase: rand() * Math.PI * 2, side };
      }
      return { nx: 0.08 + pos * 0.84, ny: 0.93 + rand() * 0.05, height: 18 + rand() * 14, angle: -0.4 + rand() * 0.8, phase: rand() * Math.PI * 2, side };
    });

    duckweedRef.current = Array.from({ length: 42 }, () => ({
      nx: 0.06 + rand() * 0.88,
      ny: 0.08 + rand() * 0.84,
      r: 1.8 + rand() * 2.6,
      alpha: 0.22 + rand() * 0.3,
    }));

    stonesRef.current = [];
    for (let i = 0; i < 36; i++) {
      const t = i / 36;
      const isHorizontal = i % 2 === 0;
      const nx = isHorizontal ? 0.02 + t * 0.96 : rand() > 0.5 ? 0.008 + rand() * 0.025 : 0.967 + rand() * 0.025;
      const ny = isHorizontal ? (rand() > 0.5 ? 0.015 + rand() * 0.04 : 0.945 + rand() * 0.04) : 0.05 + t * 0.9;
      stonesRef.current.push({
        nx,
        ny,
        rx: 12 + rand() * 16,
        ry: 8 + rand() * 10,
        rot: rand() * Math.PI,
        tone: 0.85 + rand() * 0.3,
      });
    }

    firefliesRef.current = Array.from({ length: 14 }, () => ({
      nx: 0.1 + rand() * 0.8,
      ny: 0.12 + rand() * 0.76,
      phase: rand() * Math.PI * 2,
      speed: 0.6 + rand() * 0.8,
    }));

    const koiPalettes = [
      { bodyColor: "#f3eee4", spotColor: "#c95b38", finColor: "rgba(243, 238, 228, 0.55)" },
      { bodyColor: "#d97a41", spotColor: "#262321", finColor: "rgba(245, 226, 204, 0.52)" },
      { bodyColor: "#ebe6da", spotColor: "#2b2b29", finColor: "rgba(235, 230, 218, 0.5)" },
      { bodyColor: "#e6b86e", spotColor: "#f5f1e8", finColor: "rgba(246, 228, 190, 0.5)" },
    ];

    const w = sizeRef.current.width;
    const h = sizeRef.current.height;
    koiRef.current = koiPalettes.map((pal, idx) => {
      const startX = w * (0.2 + idx * 0.2);
      const startY = h * (0.3 + (idx % 2) * 0.38);
      const angle = rand() * Math.PI * 2;
      const segments: SpineNode[] = Array.from({ length: 10 }, (_, s) => ({
        x: startX - Math.cos(angle) * s * 5.2,
        y: startY - Math.sin(angle) * s * 5.2,
      }));
      return {
        id: idx,
        x: startX,
        y: startY,
        angle,
        speed: 26 + rand() * 14,
        baseSpeed: 26 + rand() * 14,
        targetAngle: angle,
        turnTimer: 1.5 + rand() * 2.5,
        phase: rand() * Math.PI * 2,
        scale: 0.92 + rand() * 0.24,
        ...pal,
        segments,
      };
    });
  }, []);

  const spawnRipple = useCallback((x: number, y: number, maxRadius = 62) => {
    ripplesRef.current.push({
      x,
      y,
      radius: 4,
      maxRadius,
      alpha: 0.55,
      speed: 38,
    });
  }, []);

  const spawnPetalBurst = useCallback((x: number, y: number) => {
    const colors = ["#f2d8d5", "#e8c2be", "#f7ecea", "#e4b2ac"];
    for (let i = 0; i < 12; i++) {
      const angle = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.4;
      const spd = 20 + Math.random() * 44;
      petalsRef.current.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        size: 3.5 + Math.random() * 3.5,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 2.4,
        alpha: 0.9,
        color: colors[i % colors.length],
        life: 0,
        maxLife: 1.2 + Math.random() * 0.9,
      });
    }
  }, []);

  // Main animation loop + ResizeObserver
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(300, Math.floor(rect.width));
      const height = Math.max(300, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      sizeRef.current = { width, height };
      padsRef.current = computePadLayouts(habitsRef.current, width, height);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const drawKoi = (koi: KoiEntity, time: number, shadowOnly: boolean) => {
      const segs = koi.segments;
      if (segs.length < 4) return;
      const widths = [6.2, 8.2, 9.0, 8.2, 6.8, 5.2, 3.8, 2.6, 1.6, 0.9];

      ctx.save();
      if (shadowOnly) {
        ctx.translate(6, 10);
      }

      // Flowing pectoral fins (cloth-like sinusoidal wave)
      const pNode = segs[2];
      const pNext = segs[1];
      const heading = Math.atan2(pNext.y - pNode.y, pNext.x - pNode.x);
      const finWave = Math.sin(time * 5.2 + koi.phase) * 0.24;

      if (!shadowOnly) {
        ctx.fillStyle = koi.finColor;
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.translate(pNode.x, pNode.y);
          ctx.rotate(heading + side * (1.1 + finWave));
          ctx.beginPath();
          ctx.ellipse(7 * koi.scale, 0, 9.5 * koi.scale, 4 * koi.scale, 0.25 * side, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Tail fin (caudal)
      const tail = segs[segs.length - 1];
      const tailPrev = segs[segs.length - 2];
      const tailAngle = Math.atan2(tail.y - tailPrev.y, tail.x - tailPrev.x);
      const tailFlutter = Math.sin(time * 7.5 + koi.phase) * 0.16;

      ctx.save();
      ctx.translate(tail.x, tail.y);
      ctx.rotate(tailAngle + tailFlutter);
      ctx.fillStyle = shadowOnly ? "rgba(0, 12, 14, 0.18)" : koi.finColor;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(9 * koi.scale, -7 * koi.scale, 15 * koi.scale, -4 * koi.scale);
      ctx.quadraticCurveTo(11 * koi.scale, 0, 15 * koi.scale, 4 * koi.scale);
      ctx.quadraticCurveTo(9 * koi.scale, 7 * koi.scale, 0, 0);
      ctx.fill();
      ctx.restore();

      // Articulated spine body
      ctx.fillStyle = shadowOnly ? "rgba(0, 12, 14, 0.22)" : koi.bodyColor;
      const leftPts: SpineNode[] = [];
      const rightPts: SpineNode[] = [];

      for (let i = 0; i < segs.length; i++) {
        const curr = segs[i];
        const prev = i === 0 ? segs[0] : segs[i - 1];
        const next = i === segs.length - 1 ? segs[i] : segs[i + 1];
        const ang = Math.atan2(next.y - prev.y, next.x - prev.x);
        const w = widths[i] * koi.scale;
        const perp = ang + Math.PI / 2;
        leftPts.push({ x: curr.x + Math.cos(perp) * w, y: curr.y + Math.sin(perp) * w });
        rightPts.push({ x: curr.x - Math.cos(perp) * w, y: curr.y - Math.sin(perp) * w });
      }

      ctx.beginPath();
      ctx.moveTo(leftPts[0].x, leftPts[0].y);
      for (let i = 1; i < leftPts.length; i++) {
        ctx.lineTo(leftPts[i].x, leftPts[i].y);
      }
      for (let i = rightPts.length - 1; i >= 0; i--) {
        ctx.lineTo(rightPts[i].x, rightPts[i].y);
      }
      ctx.closePath();
      ctx.fill();

      if (!shadowOnly) {
        // Dorsal pattern markings
        ctx.fillStyle = koi.spotColor;
        ctx.beginPath();
        ctx.ellipse(segs[1].x, segs[1].y, 5.2 * koi.scale, 3.6 * koi.scale, heading, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(segs[4].x, segs[4].y, 4.6 * koi.scale, 3.1 * koi.scale, heading, 0, Math.PI * 2);
        ctx.fill();

        // Subtle eyes
        const head = segs[0];
        ctx.fillStyle = "#1f201e";
        for (const side of [-1, 1]) {
          const ex = head.x + Math.cos(heading + side * 0.9) * 4.5 * koi.scale;
          const ey = head.y + Math.sin(heading + side * 0.9) * 4.5 * koi.scale;
          ctx.beginPath();
          ctx.arc(ex, ey, 1.15 * koi.scale, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    };

    const drawLilyPad = (pad: PadLayout, time: number, isHovered: boolean, tod: TimeOfDay) => {
      const swayX = Math.sin(time * 0.9 + pad.swayPhase) * 2.2;
      const swayY = Math.cos(time * 0.7 + pad.swayPhase) * 1.6;
      const px = pad.x + swayX;
      const py = pad.y + swayY;
      const r = pad.radius * (isHovered ? 1.07 : 1);

      ctx.save();
      ctx.translate(px, py);

      // Soft cast shadow under lily pad
      ctx.fillStyle = "rgba(0, 12, 12, 0.25)";
      ctx.beginPath();
      ctx.arc(4, 6, r * 0.98, 0, Math.PI * 2);
      ctx.fill();

      // Notched lily pad geometry
      ctx.rotate(pad.rotation + Math.sin(time * 0.4 + pad.swayPhase) * 0.04);
      const padGrad = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r);
      if (pad.completedToday) {
        padGrad.addColorStop(0, "#75996e");
        padGrad.addColorStop(0.75, "#4d704a");
        padGrad.addColorStop(1, "#395436");
      } else {
        padGrad.addColorStop(0, "#5e755c");
        padGrad.addColorStop(0.8, "#415440");
        padGrad.addColorStop(1, "#2f3f2f");
      }

      ctx.fillStyle = padGrad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, 0.22, Math.PI * 2 - 0.22);
      ctx.closePath();
      ctx.fill();

      // Radial vein shading
      ctx.strokeStyle = "rgba(218, 236, 206, 0.18)";
      ctx.lineWidth = 0.9;
      for (let i = 0; i < 8; i++) {
        const va = 0.45 + (i / 7) * (Math.PI * 2 - 0.9);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(va) * r * 0.88, Math.sin(va) * r * 0.88);
        ctx.stroke();
      }

      // Lotus flower / closed bud based on completion & streak
      const bScale = pad.bloomScale;
      if (pad.completedToday) {
        if (tod === "night" || tod === "sunset") {
          const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 0.95);
          glow.addColorStop(0, tod === "night" ? "rgba(255, 212, 160, 0.34)" : "rgba(255, 198, 148, 0.22)");
          glow.addColorStop(1, "rgba(255, 212, 160, 0)");
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.95, 0, Math.PI * 2);
          ctx.fill();
        }

        const outerPetals = 8 + Math.min(4, Math.floor(pad.currentStreak / 5));
        const petalLen = (11 + Math.min(7, pad.currentStreak * 0.5)) * bScale;
        ctx.fillStyle = "#e6beb9";
        for (let i = 0; i < outerPetals; i++) {
          ctx.save();
          ctx.rotate((Math.PI * 2 * i) / outerPetals);
          ctx.beginPath();
          ctx.ellipse(petalLen * 0.62, 0, petalLen * 0.56, 3.6 * bScale, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.fillStyle = "#f5e3e0";
        for (let i = 0; i < 6; i++) {
          ctx.save();
          ctx.rotate((Math.PI * 2 * i) / 6 + 0.28);
          ctx.beginPath();
          ctx.ellipse(petalLen * 0.38, 0, petalLen * 0.38, 2.8 * bScale, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.fillStyle = "#dfb569";
        ctx.beginPath();
        ctx.arc(0, 0, 3.4 * bScale, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Resting closed bud
        ctx.fillStyle = "#c9b3ae";
        ctx.beginPath();
        ctx.ellipse(0, 0, 5.2, 3.4, -0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#dfd2ce";
        ctx.beginPath();
        ctx.ellipse(-0.5, -0.5, 3, 2, -0.4, 0, Math.PI * 2);
        ctx.fill();
      }

      if (isHovered) {
        ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      // Clamped deltaTime prevents teleporting when returning to a background tab
      const dt = Math.min(rawDt, 0.05);
      const isHitStopped = now < hitStopUntilRef.current;
      const simDt = isHitStopped ? dt * 0.12 : dt;
      elapsed += simDt;

      const { width, height } = sizeRef.current;
      const tod = timeOfDayRef.current;
      const pal = PALETTES[tod];

      // 1. Depth-based water gradient
      const bgGrad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.45,
        width * 0.06,
        width * 0.5,
        height * 0.5,
        width * 0.65
      );
      bgGrad.addColorStop(0, pal.bgInner);
      bgGrad.addColorStop(1, pal.bgOuter);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. Subtle animated caustics
      ctx.save();
      ctx.strokeStyle = pal.caustic;
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 6; i++) {
        const cx = width * (0.15 + i * 0.14) + Math.sin(elapsed * 0.35 + i) * 18;
        const cy = height * 0.5 + Math.cos(elapsed * 0.28 + i * 1.4) * (height * 0.22);
        ctx.beginPath();
        ctx.ellipse(cx, cy, 48 + Math.sin(elapsed + i) * 8, 22, elapsed * 0.08 + i, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // 3. Instanced submerged river pebbles
      for (const p of pebblesRef.current) {
        ctx.save();
        ctx.translate(p.nx * width, p.ny * height);
        ctx.rotate(p.rot);
        ctx.fillStyle = `rgba(18, 28, 28, ${p.shade})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 4. Update & draw koi (shadows first for depth, then articulated bodies)
      for (const koi of koiRef.current) {
        koi.turnTimer -= simDt;
        if (koi.turnTimer <= 0) {
          koi.turnTimer = 1.8 + Math.random() * 2.8;
          koi.targetAngle = koi.angle + (Math.random() - 0.5) * 1.6;
        }

        // Gentle boundary steering
        const pad = 54;
        if (koi.x < pad || koi.x > width - pad || koi.y < pad || koi.y > height - pad) {
          koi.targetAngle = Math.atan2(height * 0.5 - koi.y, width * 0.5 - koi.x);
        }

        let diff = koi.targetAngle - koi.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        koi.angle += diff * simDt * 1.15;

        const swimWave = Math.sin(elapsed * 3.8 + koi.phase) * 0.25;
        koi.x += Math.cos(koi.angle + swimWave * 0.1) * koi.speed * simDt;
        koi.y += Math.sin(koi.angle + swimWave * 0.1) * koi.speed * simDt;

        // Follow kinematics for spine segments
        const segLen = 5.2 * koi.scale;
        koi.segments[0].x = koi.x;
        koi.segments[0].y = koi.y;
        for (let i = 1; i < koi.segments.length; i++) {
          const prev = koi.segments[i - 1];
          const curr = koi.segments[i];
          const dx = curr.x - prev.x;
          const dy = curr.y - prev.y;
          const ang = Math.atan2(dy, dx) + Math.sin(elapsed * 5.6 + koi.phase - i * 0.45) * 0.03;
          curr.x = prev.x + Math.cos(ang) * segLen;
          curr.y = prev.y + Math.sin(ang) * segLen;
        }

        drawKoi(koi, elapsed, true);
      }
      for (const koi of koiRef.current) {
        drawKoi(koi, elapsed, false);
      }

      // 5. Duckweed clusters
      for (const d of duckweedRef.current) {
        const dx = d.nx * width + Math.sin(elapsed * 0.25 + d.nx * 10) * 3;
        const dy = d.ny * height + Math.cos(elapsed * 0.2 + d.ny * 10) * 2;
        ctx.fillStyle = `rgba(118, 150, 108, ${d.alpha})`;
        ctx.beginPath();
        ctx.arc(dx, dy, d.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 6. Expanding ripples
      for (let i = ripplesRef.current.length - 1; i >= 0; i--) {
        const r = ripplesRef.current[i];
        r.radius += r.speed * dt;
        r.alpha = Math.max(0, 0.52 * (1 - r.radius / r.maxRadius));
        if (r.radius >= r.maxRadius) {
          ripplesRef.current.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(255, 255, 255, ${r.alpha})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 7. Lily pads & blooming lotus flowers
      for (const pad of padsRef.current) {
        const targetBloom = pad.completedToday ? 1 : 0.25;
        pad.bloomScale += (targetBloom - pad.bloomScale) * Math.min(1, dt * 6);
        drawLilyPad(pad, elapsed, hoveredIdRef.current === pad.habitId, tod);
      }

      // 8. Drifting petal burst particles
      for (let i = petalsRef.current.length - 1; i >= 0; i--) {
        const pt = petalsRef.current[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          petalsRef.current.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.96;
        pt.vy *= 0.96;
        pt.rotation += pt.vRot * dt;
        pt.alpha = 1 - pt.life / pt.maxLife;

        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rotation);
        ctx.globalAlpha = pt.alpha;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.size, pt.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 9. Atmospheric height fog / mist layer
      const fogShift = Math.sin(elapsed * 0.14) * 35;
      const fogGrad = ctx.createLinearGradient(0, 0, 0, height);
      fogGrad.addColorStop(0, pal.fog);
      fogGrad.addColorStop(0.5, "rgba(0,0,0,0)");
      fogGrad.addColorStop(1, pal.fog);
      ctx.fillStyle = fogGrad;
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = pal.fog;
      ctx.globalAlpha = 0.28;
      ctx.beginPath();
      ctx.ellipse(width * 0.28 + fogShift, height * 0.22, width * 0.3, 44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // 10. Night fireflies
      if (tod === "night" || tod === "sunset") {
        for (const f of firefliesRef.current) {
          const fx = f.nx * width + Math.sin(elapsed * f.speed + f.phase) * 14;
          const fy = f.ny * height + Math.cos(elapsed * f.speed * 0.8 + f.phase) * 10;
          const pulse = 0.25 + 0.75 * Math.abs(Math.sin(elapsed * 1.8 + f.phase));
          ctx.fillStyle = tod === "night"
            ? `rgba(255, 224, 150, ${pulse * 0.85})`
            : `rgba(255, 200, 140, ${pulse * 0.45})`;
          ctx.beginPath();
          ctx.arc(fx, fy, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 11. Wet bank stones + swaying shoreline reeds
      for (const s of stonesRef.current) {
        ctx.save();
        ctx.translate(s.nx * width, s.ny * height);
        ctx.rotate(s.rot);
        ctx.fillStyle = pal.stoneBase;
        ctx.beginPath();
        ctx.ellipse(0, 0, s.rx, s.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = pal.stoneHighlight;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(-s.rx * 0.14, -s.ry * 0.18, s.rx * 0.65, s.ry * 0.45, 0, Math.PI, Math.PI * 1.9);
        ctx.stroke();
        ctx.restore();
      }

      ctx.strokeStyle = pal.reedColor;
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      for (const rd of reedsRef.current) {
        const bx = rd.nx * width;
        const by = rd.ny * height;
        const sway = Math.sin(elapsed * 1.2 + rd.phase) * 6;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.quadraticCurveTo(bx + sway * 0.5, by - rd.height * 0.5, bx + sway, by - rd.height);
        ctx.stroke();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [computePadLayouts]);

  const findPadAt = (clientX: number, clientY: number): PadLayout | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    for (let i = padsRef.current.length - 1; i >= 0; i--) {
      const p = padsRef.current[i];
      if (Math.hypot(x - p.x, y - p.y) <= p.radius + 8) {
        return p;
      }
    }
    return null;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const pad = findPadAt(e.clientX, e.clientY);

    if (pad) {
      hoveredIdRef.current = pad.habitId;
      canvas.style.cursor = "pointer";
      setHoveredPad({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        title: pad.title,
        currentStreak: pad.currentStreak,
        completedToday: pad.completedToday,
      });
    } else {
      hoveredIdRef.current = null;
      canvas.style.cursor = "default";
      setHoveredPad(null);
    }
  };

  const handlePointerLeave = () => {
    hoveredIdRef.current = null;
    setHoveredPad(null);
  };

  const handleClick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const pad = findPadAt(e.clientX, e.clientY);

    if (pad) {
      hitStopUntilRef.current = performance.now() + 60;
      spawnRipple(pad.x, pad.y, pad.radius + 54);
      spawnRipple(pad.x, pad.y, pad.radius + 86);
      if (!pad.completedToday) {
        spawnPetalBurst(pad.x, pad.y);
      }
      onToggleHabit(pad.habitId);
    } else {
      spawnRipple(x, y, 52);
    }
  };

  const pal = PALETTES[timeOfDay];
  const modes: TimeOfDay[] = ["morning", "day", "sunset", "night"];

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[360px] rounded-2xl overflow-hidden border border-stone-200 bg-stone-900 select-none"
    >
      <canvas
        ref={canvasRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onClick={handleClick}
        className="block w-full h-full"
      />

      {/* Minimal Time-of-Day toggle */}
      <div
        className="absolute top-3.5 right-3.5 flex items-center gap-0.5 rounded-full p-1 backdrop-blur-md"
        style={{
          backgroundColor: pal.pillBg,
          border: `1px solid ${pal.pillBorder}`,
        }}
      >
        {modes.map((mode) => {
          const active = timeOfDay === mode;
          return (
            <button
              key={mode}
              type="button"
              onClick={() => setTimeOfDay(mode)}
              className="px-2.5 py-1 text-[11px] font-medium capitalize rounded-full transition-colors"
              style={{
                backgroundColor: active ? pal.pillActiveBg : "transparent",
                color: active ? pal.pillActiveText : pal.pillText,
              }}
            >
              {mode}
            </button>
          );
        })}
      </div>

      {/* Subtle caption bottom-left */}
      <div
        className="pointer-events-none absolute bottom-3 left-4 text-[11px] tracking-wide"
        style={{ color: pal.textMuted }}
      >
        Click a lily pad to check off today&apos;s habit
      </div>

      {/* Minimal hover tooltip */}
      {hoveredPad && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg border border-stone-200 bg-[#faf9f6]/95 px-2.5 py-1.5 shadow-sm backdrop-blur-sm"
          style={{ left: hoveredPad.x, top: Math.max(12, hoveredPad.y - 14) }}
        >
          <p className="text-xs font-medium text-stone-900 whitespace-nowrap">
            {hoveredPad.title}
          </p>
          <p className="text-[11px] text-stone-500 whitespace-nowrap">
            {hoveredPad.currentStreak} day streak ·{" "}
            {hoveredPad.completedToday ? "Done today" : "Pending"}
          </p>
        </div>
      )}
    </div>
  );
}