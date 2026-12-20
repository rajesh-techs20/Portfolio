// Small, seeded ambient texture. No video downloads or full-screen render pass.
export function illuminate(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = (canvas.width = innerWidth < 760 ? 760 : 1480),
    h = (canvas.height = w);
  let seed = 742;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const haze = ctx.createRadialGradient(
    w * 0.48,
    h * 0.5,
    0,
    w * 0.48,
    h * 0.5,
    w * 0.48,
  );
  haze.addColorStop(0, "#e6b67728");
  haze.addColorStop(1, "#dfa66300");
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, w, h);
  const horizon = 0.786;
  for (let i = 0; i < 46000; i++) {
    const v = random(),
      x = (random() + random() + random() - 1.5) * (0.42 + v * 0.4);
    const power = (1 - v) ** 3 * Math.exp(-x * x * 14);
    const y = h * (horizon + v * 0.11 + 0.014 * x * x);
    ctx.fillStyle = "rgba(219,174,120," + random() * power * 0.16 + ")";
    ctx.fillRect(
      w * (x + 0.5),
      y,
      (0.35 + random() * 4) * v + 0.45,
      0.32 + v * 1.1,
    );
  }
  for (let j = 0; j < 240; j++) {
    const x = 0.5 + (random() - 0.5) * 0.85,
      y = 0.12 + random() * 0.68;
    const weight = Math.max(0, 1 - Math.hypot((x - 0.52) * 2, y - 0.5) * 1.16);
    ctx.fillStyle =
      "rgba(248,202,140," + weight * (0.15 + random() * 0.7) + ")";
    ctx.beginPath();
    ctx.arc(
      x * w,
      y * h,
      ((random() ** 3 * 1.62 + 0.44) * w) / 1200,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
}
