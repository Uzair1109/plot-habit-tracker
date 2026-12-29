'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';

type TimeMode = 'morning' | 'day' | 'sunset' | 'night';
export type PondHabit = {
  id: string;
  title: string;
  current_streak: number;
  growth_stage: number;
  completed: boolean;
};

type KoiPondSceneProps = {
  habits: PondHabit[];
  onToggleHabit: (habitId: string) => void;
  pending?: Record<string, boolean>;
};

type Point = { x: number; y: number };
type Ripple = { x: number; y: number; age: number; max: number };
type Petal = { x: number; y: number; vx: number; vy: number; rotation: number; spin: number; life: number };

type Palette = {
  water: string; waterLight: string; waterDark: string; edge: string;
  reflection: string; reflectionSoft: string; pad: string; padLight: string;
  flower: string; flowerLight: string; glow: string; lantern: string; sky: string;
};

const palettes: Record<TimeMode, Palette> = {
  morning: { water: '#789F9A', waterLight: '#A9C4B7', waterDark: '#426F70', edge: '#D5D8C4', reflection: 'rgba(246,224,177,.42)', reflectionSoft: 'rgba(246,224,177,.14)', pad: '#4F755E', padLight: '#77977A', flower: '#E6D8C3', flowerLight: '#F5EBDD', glow: 'rgba(250,224,177,.22)', lantern: '#F6DDAA', sky: '#D8D9C7' },
  day: { water: '#719C91', waterLight: '#A6C5B4', waterDark: '#426E68', edge: '#D6DCCB', reflection: 'rgba(238,241,218,.25)', reflectionSoft: 'rgba(238,241,218,.10)', pad: '#4C765A', padLight: '#86A17A', flower: '#E7E1D2', flowerLight: '#FAF7EF', glow: 'rgba(226,236,208,.12)', lantern: '#F5DDA9', sky: '#D9E0D2' },
  sunset: { water: '#486B68', waterLight: '#78918A', waterDark: '#304E55', edge: '#C7B9A1', reflection: 'rgba(235,174,119,.48)', reflectionSoft: 'rgba(235,174,119,.16)', pad: '#496C56', padLight: '#789176', flower: '#E7BFA6', flowerLight: '#F3DCC8', glow: 'rgba(239,177,123,.24)', lantern: '#F5C987', sky: '#D7A887' },
  night: { water: '#263F4D', waterLight: '#45666A', waterDark: '#172D3B', edge: '#68766D', reflection: 'rgba(174,194,177,.22)', reflectionSoft: 'rgba(174,194,177,.08)', pad: '#385B4D', padLight: '#668270', flower: '#B9C5B8', flowerLight: '#E0E5D8', glow: 'rgba(169,201,179,.16)', lantern: '#E5C88F', sky: '#344653' },
};

const modes: TimeMode[] = ['morning', 'day', 'sunset', 'night'];
const modeLabel: Record<TimeMode, string> = { morning: 'Morning', day: 'Day', sunset: 'Sunset', night: 'Night' };

function localTimeMode(): TimeMode {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 10) return 'morning';
  if (hour >= 10 && hour < 16) return 'day';
  if (hour >= 16 && hour < 20) return 'sunset';
  return 'night';
}

function hash(value: string) {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) h = Math.imul(h ^ value.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967295;
}

function padPositions(habits: PondHabit[], width: number, height: number) {
  const usable = Math.max(1, habits.length);
  return habits.map((habit, index) => {
    const columns = Math.min(5, Math.max(1, Math.ceil(Math.sqrt(usable * 1.5))));
    const rows = Math.ceil(usable / columns);
    const col = index % columns;
    const row = Math.floor(index / columns);
    const cellW = width / (columns + 1);
    const cellH = height / (rows + 1.15);
    const jitterX = (hash(habit.id) - .5) * cellW * .28;
    const jitterY = (hash(`${habit.id}-y`) - .5) * cellH * .24;
    return { habit, x: cellW * (col + 1) + jitterX, y: cellH * (row + 1) + jitterY + height * .10, radius: Math.max(24, Math.min(39, cellW * .25)) };
  });
}

function drawLotus(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, stage: number, palette: Palette, time: number) {
  const layers = Math.min(4, Math.max(1, stage + 1));
  const glow = ctx.createRadialGradient(x, y - 5, 2, x, y - 5, radius * 2.2);
  glow.addColorStop(0, palette.glow); glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y - 5, radius * 2.2, 0, Math.PI * 2); ctx.fill();
  for (let layer = layers - 1; layer >= 0; layer--) {
    const count = 5 + layer * 2;
    const scale = .44 + layer * .19;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + layer * .23 + time * .00008;
      const px = x + Math.cos(angle) * radius * .20 * layer;
      const py = y - 4 + Math.sin(angle) * radius * .12 * layer;
      ctx.save(); ctx.translate(px, py); ctx.rotate(angle + Math.PI / 2);
      ctx.beginPath(); ctx.moveTo(0, radius * .13); ctx.bezierCurveTo(-radius * scale * .62, -radius * .10, -radius * scale * .38, -radius * scale, 0, -radius * scale * 1.10); ctx.bezierCurveTo(radius * scale * .38, -radius * scale, radius * scale * .62, -radius * .10, 0, radius * .13);
      ctx.fillStyle = layer % 2 ? palette.flowerLight : palette.flower; ctx.fill();
      ctx.strokeStyle = 'rgba(78,91,76,.20)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
    }
  }
  ctx.beginPath(); ctx.arc(x, y - 5, Math.max(3, radius * .12), 0, Math.PI * 2); ctx.fillStyle = '#C5A66F'; ctx.fill();
}

function drawPad(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, palette: Palette, time: number, completed: boolean, stage: number) {
  const sway = Math.sin(time * .00075 + x * .03) * 2.4;
  ctx.save(); ctx.translate(x + sway, y);
  ctx.beginPath(); ctx.ellipse(0, 0, radius * 1.12, radius * .62, -.12, .12, Math.PI * 2 - .12);
  ctx.lineTo(0, 0); ctx.closePath(); ctx.fillStyle = palette.pad; ctx.fill();
  ctx.strokeStyle = 'rgba(226,235,213,.35)'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-radius * .18, radius * .16, -radius * .58, radius * .32); ctx.strokeStyle = palette.padLight; ctx.lineWidth = 1; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(-radius * .25, -radius * .12, radius * .48, radius * .13, -.35, 0, Math.PI * 2); ctx.fillStyle = 'rgba(209,226,194,.12)'; ctx.fill();
  if (completed) drawLotus(ctx, 0, -radius * .22, radius * (.47 + Math.min(stage, 3) * .055), stage, palette, time);
  else {
    ctx.beginPath(); ctx.moveTo(0, -radius * .12); ctx.quadraticCurveTo(-radius * .06, -radius * .55, radius * .10, -radius * .72); ctx.quadraticCurveTo(radius * .38, -radius * .48, 0, -radius * .12); ctx.fillStyle = palette.padLight; ctx.fill();
    ctx.beginPath(); ctx.ellipse(radius * .08, -radius * .54, radius * .12, radius * .21, .3, 0, Math.PI * 2); ctx.fillStyle = '#B6B99A'; ctx.fill();
  }
  ctx.restore();
}

function drawKoi(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, phase: number, time: number, color: string, reverse: boolean) {
  const wiggle = Math.sin(time * .0011 + phase) * 5;
  const direction = reverse ? -1 : 1;
  ctx.save(); ctx.translate(x, y + Math.sin(time * .00055 + phase) * 7); ctx.scale(direction * scale, scale);
  ctx.fillStyle = color; ctx.strokeStyle = 'rgba(28,49,48,.34)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(-27, 0); ctx.quadraticCurveTo(-13, -13, 13, -8); ctx.quadraticCurveTo(31, -3, 29, 0); ctx.quadraticCurveTo(22, 12, -7, 9); ctx.quadraticCurveTo(-20, 7, -27, 0); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-24, 0); ctx.quadraticCurveTo(-39, -12 + wiggle, -49, -8 + wiggle); ctx.quadraticCurveTo(-43, 0, -49, 9 + wiggle); ctx.quadraticCurveTo(-35, 12 + wiggle, -24, 0); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(3, -6); ctx.quadraticCurveTo(10, -22, 18, -10); ctx.quadraticCurveTo(11, -4, 3, -6); ctx.fillStyle = 'rgba(255,255,255,.32)'; ctx.fill();
  ctx.beginPath(); ctx.arc(19, -2, 1.8, 0, Math.PI * 2); ctx.fillStyle = '#263B38'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(-2, -8); ctx.quadraticCurveTo(7, 0, -1, 8); ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}

export default function KoiPondScene({ habits, onToggleHabit, pending = {} }: KoiPondSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<number>(0);
  const ripplesRef = useRef<Ripple[]>([]);
  const petalsRef = useRef<Petal[]>([]);
  const hitTargetsRef = useRef<Array<{ habit: PondHabit; x: number; y: number; radius: number }>>([]);
  const [previewMode, setPreviewMode] = useState<TimeMode | null>(null);
  const [clockMode, setClockMode] = useState<TimeMode>(() => localTimeMode());
  const [hovered, setHovered] = useState<{ habit: PondHabit; x: number; y: number } | null>(null);
  const mode = previewMode ?? clockMode;
  const palette = palettes[mode];
  const completedIds = useMemo(() => new Set(habits.filter(h => h.completed).map(h => h.id)), [habits]);

  const spawnRipple = useCallback((x: number, y: number) => {
    ripplesRef.current.push({ x, y, age: 0, max: 72 });
  }, []);

  useEffect(() => {
    const updateClock = () => setClockMode(localTimeMode());
    const interval = window.setInterval(updateClock, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let width = 0; let height = 0; let dpr = 1; let lastTime = 0;
    const resize = () => {
      const rect = canvas.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width; height = rect.height; canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize(); const observer = new ResizeObserver(resize); observer.observe(canvas);
    const fish = [
      { x: .12, y: .28, speed: .000018, scale: .82, phase: .2, color: '#E7E0CF', reverse: false },
      { x: .82, y: .44, speed: .000014, scale: .65, phase: 1.7, color: '#C77C60', reverse: true },
      { x: .38, y: .72, speed: .000012, scale: .72, phase: 3.1, color: '#E6D9C2', reverse: false },
      { x: .64, y: .20, speed: .000016, scale: .54, phase: 4.2, color: '#D58E69', reverse: true },
    ];
    const draw = (time: number) => {
      const dt = Math.min(40, time - (lastTime || time)); lastTime = time;
      ctx.clearRect(0, 0, width, height);
      const p = palettes[mode];
      ctx.fillStyle = p.water; ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = p.waterLight; ctx.globalAlpha = .38; ctx.beginPath(); ctx.ellipse(width * .48, height * .10, width * .58, height * .52, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      const glow = ctx.createRadialGradient(width * .22, height * .05, 4, width * .22, height * .05, width * .7);
      glow.addColorStop(0, p.glow); glow.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = glow; ctx.fillRect(0, 0, width, height);
      // Broken, low-contrast reflections keep the scene atmospheric without obscuring the pond.
      for (let i = 0; i < 18; i++) {
        const x = (i * 83 + Math.sin(time * .00018 + i) * 25) % (width + 50) - 25;
        const y = height * (.08 + ((i * 37) % 83) / 100);
        ctx.strokeStyle = i % 3 ? p.reflectionSoft : p.reflection; ctx.lineWidth = i % 3 ? 1 : 2;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 12, y + 2, x + 35 + (i % 4) * 9, y + Math.sin(time * .0004 + i) * 2); ctx.stroke();
      }
      // Shoreline stones and reeds are deliberately restrained and remain behind the interactive plants.
      ctx.fillStyle = p.edge; ctx.globalAlpha = .8; ctx.beginPath(); ctx.ellipse(width * .5, height * 1.04, width * .64, height * .18, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      for (let i = 0; i < 13; i++) {
        const x = width * (i / 12); const h = 10 + (i % 4) * 5;
        ctx.strokeStyle = 'rgba(48,78,63,.46)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x, height - 1); ctx.quadraticCurveTo(x + Math.sin(time * .0007 + i) * 5, height - h * .7, x + 2, height - h); ctx.stroke();
      }
      // Lanterns and fireflies become visible as the light falls.
      if (mode === 'night' || mode === 'sunset') {
        for (let i = 0; i < (mode === 'night' ? 5 : 2); i++) {
          const x = width * (.12 + i * .19); const y = height * (.12 + (i % 2) * .08) + Math.sin(time * .0005 + i) * 4;
          const alpha = mode === 'night' ? .8 : .35;
          const halo = ctx.createRadialGradient(x, y, 1, x, y, 24); halo.addColorStop(0, `rgba(245,211,151,${alpha * .36})`); halo.addColorStop(1, 'rgba(245,211,151,0)'); ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(x, y, 24, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = p.lantern; ctx.globalAlpha = alpha; ctx.beginPath(); ctx.ellipse(x, y, 5, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
        }
      }
      const pads = padPositions(habits, width, height);
      hitTargetsRef.current = pads.map(pad => ({ habit: pad.habit, x: pad.x, y: pad.y, radius: pad.radius * 1.35 }));
      // Fish travel in slow horizontal loops with a small vertical drift.
      fish.forEach((f, i) => {
        const travel = (time * f.speed + f.x) % 1.2;
        const x = (travel < 0 ? travel + 1.2 : travel) / 1.2 * (width + 110) - 55;
        const y = height * f.y + Math.sin(time * .0003 + f.phase) * height * .035;
        drawKoi(ctx, x, y, f.scale, f.phase, time, f.color, f.reverse);
      });
      pads.forEach(pad => drawPad(ctx, pad.x, pad.y + Math.sin(time * .0008 + pad.x) * 1.5, pad.radius, p, time, completedIds.has(pad.habit.id), pad.habit.growth_stage));
      ripplesRef.current = ripplesRef.current.filter(r => r.age < r.max);
      ripplesRef.current.forEach(r => { r.age += dt * .055; const t = r.age / r.max; ctx.beginPath(); ctx.ellipse(r.x, r.y, 5 + t * 55, 2 + t * 19, 0, 0, Math.PI * 2); ctx.strokeStyle = `rgba(236,244,225,${(1 - t) * .5})`; ctx.lineWidth = 1.2; ctx.stroke(); });
      petalsRef.current = petalsRef.current.filter(petal => petal.life > 0);
      petalsRef.current.forEach(petal => { petal.x += petal.vx; petal.y += petal.vy; petal.vy += .018; petal.rotation += petal.spin; petal.life -= .012; ctx.save(); ctx.translate(petal.x, petal.y); ctx.rotate(petal.rotation); ctx.globalAlpha = Math.max(0, petal.life); ctx.fillStyle = p.flowerLight; ctx.beginPath(); ctx.ellipse(0, 0, 3, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); });
      frameRef.current = requestAnimationFrame(draw);
    };
    frameRef.current = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frameRef.current); observer.disconnect(); };
  }, [habits, completedIds, mode]);

  function canvasPoint(event: PointerEvent<HTMLCanvasElement>): Point {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function handlePointerMove(event: PointerEvent<HTMLCanvasElement>) {
    const point = canvasPoint(event); const target = hitTargetsRef.current.find(item => Math.hypot(item.x - point.x, item.y - point.y) < item.radius);
    setHovered(target ? { habit: target.habit, x: point.x, y: point.y } : null);
    event.currentTarget.style.cursor = target ? 'pointer' : 'default';
  }

  function handlePointerDown(event: PointerEvent<HTMLCanvasElement>) {
    const point = canvasPoint(event); spawnRipple(point.x, point.y);
    const target = hitTargetsRef.current.find(item => Math.hypot(item.x - point.x, item.y - point.y) < item.radius);
    if (!target || pending[target.habit.id]) return;
    for (let i = 0; i < 9; i++) {
      const angle = (Math.PI * 2 * i) / 9; const speed = 1 + (i % 3) * .45;
      petalsRef.current.push({ x: target.x, y: target.y - 12, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - .7, rotation: angle, spin: .06 * (i % 2 ? 1 : -1), life: 1 });
    }
    onToggleHabit(target.habit.id);
  }

  function cycleMode() {
    const current = previewMode ?? clockMode;
    const next = modes[(modes.indexOf(current) + 1) % modes.length];
    setPreviewMode(next);
  }

  return <section className="relative mt-7 h-[330px] overflow-hidden rounded-2xl border border-[#E5E5E0] bg-[#426E68] sm:h-[360px]" aria-label="Interactive koi pond garden">
    <canvas ref={canvasRef} className="absolute inset-0 h-full w-full touch-manipulation" onPointerMove={handlePointerMove} onPointerLeave={() => setHovered(null)} onPointerDown={handlePointerDown} aria-label="Koi pond. Click a lily pad to toggle its habit." />
    <div className="pointer-events-none absolute left-5 top-5 z-10 text-white/80">
      <p className="text-[9px] uppercase tracking-[.2em]">Plot / Living garden</p>
      <p className="mt-1 text-xs text-white/65">{habits.length} {habits.length === 1 ? 'plant' : 'plants'} in the pond</p>
    </div>
    <button type="button" onClick={cycleMode} className="absolute right-4 top-4 z-20 border border-white/35 bg-[#203C3A] px-3 py-2 text-[10px] uppercase tracking-[.13em] text-white transition-colors hover:bg-[#203C3A]/55" aria-label={`Preview ${modeLabel[modes[(modes.indexOf(mode) + 1) % modes.length]]} lighting`}>
      {modeLabel[mode]} <span className="ml-2 text-white/65">↻</span>
    </button>
    {hovered && <div className="pointer-events-none absolute z-20 max-w-[190px] border border-[#E5E5E0] bg-[#F9F9F7] px-3 py-2 text-[#1A1A1A] shadow-sm" style={{ left: hovered.x > 190 ? hovered.x - 190 : hovered.x + 12, top: Math.max(12, hovered.y - 48) }}>
      <p className="truncate text-xs font-medium">{hovered.habit.title}</p>
      <p className="mt-1 text-[10px] text-[#6B6B66]"><span className="tabular-nums">{hovered.habit.current_streak}</span> day streak · {hovered.habit.completed ? 'Completed today' : 'Not completed'}</p>
    </div>}
    <div className="pointer-events-none absolute bottom-4 left-5 z-10 text-[9px] uppercase tracking-[.14em] text-white/60">Select a lily pad to check in</div>
  </section>;
}
