"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "./icons";
import { Toggle } from "./ui";

export interface PondHabit { id: string; title: string; completedToday: boolean; currentStreak: number; }
interface Koi { x: number; y: number; angle: number; speed: number; target: number; turn: number; phase: number; scale: number; body: string; spot: string; }
type RGB = [number, number, number];

function hexToRgb(value: string): RGB {
  const clean = value.replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const n = parseInt(full.padEnd(6, "0").slice(0, 6), 16);
  if (Number.isNaN(n)) return [71, 98, 92];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c: RGB, a = 1) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`;

function pondPalette(baseHex: string, dark: boolean, night: boolean, rain: boolean) {
  let base = hexToRgb(baseHex);
  if (rain) base = mix(base, [104, 112, 108], 0.24);
  if (night) {
    return {
      outer: css(mix(base, [10, 17, 15], 0.62)), inner: css(mix(base, [96, 122, 113], 0.2)),
      light: css(mix(base, [232, 228, 211], 0.55)), glint: css(mix(base, [232, 228, 211], 0.7)), mist: css(mix(base, [205, 213, 204], 0.35), 0.12),
      pad: css(mix(base, [16, 28, 23], 0.42)), padDone: css(mix(base, [132, 155, 122], 0.48)), edge: css(mix(base, [220, 222, 204], 0.45), 0.35),
      koi: [[232, 224, 208], [198, 126, 92], [226, 211, 182]], rain: css(mix(base, [220, 228, 220], 0.62), 0.42),
    };
  }
  return {
    outer: css(mix(base, [18, 30, 26], dark ? 0.46 : 0.34)), inner: css(mix(base, [196, 202, 176], dark ? 0.16 : 0.25)),
    light: css(mix(base, [240, 234, 213], 0.62)), glint: css(mix(base, [244, 241, 234], 0.82)), mist: css(mix(base, [226, 220, 198], 0.5), 0.14),
    pad: css(mix(base, [34, 58, 43], 0.42)), padDone: css(mix(base, [111, 144, 94], 0.55)), edge: css(mix(base, [235, 231, 213], 0.5), 0.38),
    koi: [[240, 233, 217], [205, 133, 94], [228, 182, 125]], rain: css(mix(base, [228, 236, 226], 0.65), 0.46),
  };
}

export default function KoiPondBanner({
  habits, pondColor, dark, onToggleDark,
}: { habits: PondHabit[]; pondColor: string; dark: boolean; onToggleDark: () => void }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const habitsRef = useRef(habits);
  const colorRef = useRef(pondColor);
  const darkRef = useRef(dark);
  const nightRef = useRef(false);
  const rainRef = useRef(false);
  const [night, setNight] = useState(false);
  const [rain, setRain] = useState(false);

  useEffect(() => { habitsRef.current = habits; }, [habits]);
  useEffect(() => { colorRef.current = pondColor; darkRef.current = dark; }, [pondColor, dark]);
  useEffect(() => { nightRef.current = night; }, [night]);
  useEffect(() => { rainRef.current = rain; }, [rain]);

  useEffect(() => {
    const hour = new Date().getHours();
    setNight(hour < 6 || hour >= 19);
  }, []);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let width = 0, height = 0, raf = 0, last = performance.now(), elapsed = 0;
    const kois: Koi[] = [0, 1, 2].map((i) => ({
      x: 0.25 + i * 0.24, y: 0.36 + (i % 2) * 0.28, angle: 0.4 + i * 1.7, speed: 20 + i * 5,
      target: 0.4 + i * 1.7, turn: 1.5 + i, phase: i * 1.9, scale: 0.86 + i * 0.1, body: "#F0E9D9", spot: "#CD855E",
    }));
    const drops = Array.from({ length: 70 }, (_, i) => ({ x: ((i * 0.618) % 1), y: ((i * 0.377) % 1), len: 10 + (i % 5) * 3, speed: 0.55 + (i % 7) * 0.07 }));
    const ripples: Array<{ x: number; y: number; r: number; a: number }> = [];

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      width = Math.max(300, rect.width); height = Math.max(200, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`; canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now; elapsed += dt;
      const pal = pondPalette(colorRef.current, darkRef.current, nightRef.current, rainRef.current);
      const bg = ctx.createRadialGradient(width * 0.46, height * 0.42, 20, width * 0.5, height * 0.5, Math.max(width, height) * 0.72);
      bg.addColorStop(0, pal.inner); bg.addColorStop(0.62, pal.outer); bg.addColorStop(1, css(mix(hexToRgb(colorRef.current), [10, 18, 15], nightRef.current ? 0.7 : 0.5)));
      ctx.fillStyle = bg; ctx.fillRect(0, 0, width, height);

      ctx.save(); ctx.strokeStyle = pal.light; ctx.globalAlpha = nightRef.current ? 0.11 : 0.16; ctx.lineWidth = 1.3;
      for (let i = 0; i < 7; i++) {
        const cx = width * (0.1 + i * 0.14) + Math.sin(elapsed * 0.25 + i) * 20;
        const cy = height * 0.5 + Math.cos(elapsed * 0.2 + i * 1.6) * height * 0.24;
        ctx.beginPath(); ctx.ellipse(cx, cy, 42 + Math.sin(elapsed * 0.5 + i) * 12, 17, elapsed * 0.05 + i, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();

      const list = habitsRef.current;
      list.forEach((habit, i) => {
        const px = width * (0.12 + ((i * 0.618 + 0.08) % 0.78));
        const py = height * (0.3 + ((i * 0.381 + 0.1) % 0.48));
        const r = 18 + Math.min(habit.currentStreak, 12) * 0.45;
        ctx.save(); ctx.translate(px + Math.sin(elapsed * 0.8 + i) * 2, py + Math.cos(elapsed * 0.6 + i) * 1.6); ctx.rotate(i * 1.3 + Math.sin(elapsed * 0.3 + i) * 0.05);
        ctx.fillStyle = "rgba(10,20,16,0.22)"; ctx.beginPath(); ctx.ellipse(3, 5, r, r * 0.9, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = habit.completedToday ? pal.padDone : pal.pad;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, 0.24, Math.PI * 2 - 0.24); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = pal.edge; ctx.lineWidth = 0.8; ctx.globalAlpha = 0.35;
        for (let v = 0; v < 6; v++) { const a = 0.6 + (v / 5) * (Math.PI * 2 - 1.2); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86); ctx.stroke(); }
        ctx.globalAlpha = 1;
        if (habit.completedToday) {
          ctx.fillStyle = "#E6C3B8";
          for (let k = 0; k < 7; k++) { ctx.save(); ctx.rotate((Math.PI * 2 * k) / 7); ctx.beginPath(); ctx.ellipse(8, 0, 7.2, 3, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
          ctx.fillStyle = "#F1E1D6";
          for (let k = 0; k < 5; k++) { ctx.save(); ctx.rotate((Math.PI * 2 * k) / 5 + 0.3); ctx.beginPath(); ctx.ellipse(4.5, 0, 4.6, 2.3, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
          ctx.fillStyle = "#D9B36C"; ctx.beginPath(); ctx.arc(0, 0, 2.8, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.fillStyle = "rgba(228,212,202,0.72)"; ctx.beginPath(); ctx.ellipse(0, 0, 4.6, 2.8, -0.4, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      });

      kois.forEach((k, i) => {
        k.turn -= dt;
        if (k.turn <= 0) { k.turn = 2 + ((i * 1.7) % 3); k.target = k.angle + (Math.sin(elapsed * 0.7 + i * 2.1)) * 1.3; }
        const sx = k.x * width, sy = k.y * height;
        if (sx < 50 || sx > width - 50 || sy < 45 || sy > height - 45) k.target = Math.atan2(height * 0.5 - sy, width * 0.5 - sx);
        let diff = k.target - k.angle; while (diff > Math.PI) diff -= Math.PI * 2; while (diff < -Math.PI) diff += Math.PI * 2;
        k.angle += diff * dt * (reduce ? 0 : 1.1);
        k.x += Math.cos(k.angle) * k.speed * dt / width; k.y += Math.sin(k.angle) * k.speed * dt / height;
        const wag = Math.sin(elapsed * 4.2 + k.phase) * 0.28, s = k.scale;
        ctx.save(); ctx.translate(k.x * width, k.y * height + 5); ctx.rotate(k.angle); ctx.scale(s, s);
        ctx.fillStyle = "rgba(8,16,13,0.2)";
        ctx.beginPath(); ctx.ellipse(0, 0, 25, 9, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = css(pal.koi[1] as RGB, 0.66);
        ctx.beginPath(); ctx.moveTo(-18, 0); ctx.quadraticCurveTo(-29, -8 + wag * 16, -38, -10 + wag * 20); ctx.quadraticCurveTo(-31, wag * 12, -38, 10 + wag * 20); ctx.quadraticCurveTo(-29, 8 + wag * 16, -18, 0); ctx.fill();
        ctx.fillStyle = css(pal.koi[0] as RGB, 0.92); ctx.beginPath(); ctx.ellipse(0, 0, 24, 8.6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = css(pal.koi[i % 2 === 0 ? 1 : 2] as RGB, 0.88);
        ctx.beginPath(); ctx.ellipse(7, 1, 7, 4.6, 0.1, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(-8, -2, 4.6, 3.4, -0.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(34,38,32,0.85)"; ctx.beginPath(); ctx.arc(17, -3, 1.25, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });

      if (rainRef.current) {
        ctx.save(); ctx.strokeStyle = pal.rain; ctx.lineWidth = 1.2; ctx.lineCap = "round";
        drops.forEach((d) => {
          d.y += d.speed * dt; if (d.y > 1.04) { d.y = -0.08; if (ripples.length < 16) ripples.push({ x: d.x * width, y: (0.3 + d.x * 0.5) * height, r: 2, a: 0.36 }); }
          ctx.beginPath(); ctx.moveTo(d.x * width, d.y * height); ctx.lineTo(d.x * width - 4, d.y * height - d.len); ctx.stroke();
        });
        ctx.restore();
      }
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i]; rp.r += 24 * dt; rp.a -= 0.16 * dt;
        if (rp.a <= 0) { ripples.splice(i, 1); continue; }
        ctx.strokeStyle = pal.glint; ctx.globalAlpha = rp.a; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      const mist = ctx.createLinearGradient(0, 0, 0, height); mist.addColorStop(0, pal.mist); mist.addColorStop(0.45, "rgba(0,0,0,0)"); mist.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = mist; ctx.fillRect(0, 0, width, height);
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);

  const done = habits.filter((h) => h.completedToday).length;
  const segmentStyle = useMemo(() => ({ background: "color-mix(in srgb, var(--surface) 18%, transparent)" }), []);
  return (
    <section ref={wrapRef} aria-label="Animated koi pond banner" className="ambient-sheen relative h-[252px] w-full overflow-hidden rounded-[26px] border border-line shadow-[var(--shadow-card)] sm:h-[292px]">
      <canvas ref={canvasRef} className="absolute inset-0 block h-full w-full" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(to top, rgba(14,22,18,0.68) 0%, rgba(14,22,18,0.08) 48%, rgba(14,22,18,0.18) 100%)" }} />
      <div className="absolute right-3 top-3 flex max-w-[calc(100%-24px)] flex-wrap items-center justify-end gap-1.5 sm:right-4 sm:top-4 sm:gap-2">
        <div className="flex items-center gap-2 rounded-full border border-[#F4F1EA]/15 px-3 py-1.5 text-[11.5px] font-semibold text-[#F4F1EA] backdrop-blur-md" style={segmentStyle}>
          <span className="whitespace-nowrap">Dark mode</span><Toggle checked={dark} onChange={onToggleDark} label="Dark mode" />
        </div>
        <div className="flex items-center gap-2 rounded-full border border-[#F4F1EA]/15 px-3 py-1.5 text-[11.5px] font-semibold text-[#F4F1EA] backdrop-blur-md" style={segmentStyle}>
          <Icon name="cloudRain" className="h-3.5 w-3.5" /><span className="whitespace-nowrap">Rain</span><Toggle checked={rain} onChange={setRain} label="Rain" />
        </div>
        <div className="flex items-center gap-0.5 rounded-full border border-[#F4F1EA]/15 p-1 backdrop-blur-md" style={segmentStyle} role="group" aria-label="Pond time of day">
          {(["day", "night"] as const).map((mode) => (
            <button key={mode} type="button" onClick={() => setNight(mode === "night")} aria-pressed={night === (mode === "night")}
              className="flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11.5px] font-semibold capitalize transition-colors duration-200"
              style={night === (mode === "night") ? { background: "#F4F1EA", color: "#262925" } : { color: "#F4F1EA" }}>
              <Icon name={mode === "day" ? "sun" : "moon"} className="h-3.5 w-3.5" />{mode}
            </button>
          ))}
        </div>
      </div>
      <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex flex-col gap-2 sm:bottom-5 sm:left-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#E2DED4]">The koi pond</p>
          <h2 className="mt-1 max-w-xl font-serif text-[clamp(1.5rem,3.2vw,2.25rem)] leading-[1.05] tracking-[-0.025em] text-[#F4F1EA]">Still water, steady habits.</h2>
        </div>
        <p className="whitespace-nowrap rounded-full border border-[#F4F1EA]/15 bg-[#181A17]/15 px-3 py-1.5 text-[11.5px] font-semibold text-[#F4F1EA] backdrop-blur-sm">
          <span className="nums">{done}</span> of <span className="nums">{habits.length}</span> lotus blooms open
        </p>
      </div>
    </section>
  );
}
