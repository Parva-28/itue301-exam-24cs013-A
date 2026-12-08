import { useCanvas } from '../utils/useCanvas.js';

const COUNT = 2600;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

// Points spread evenly over a unit sphere (Fibonacci sphere)
const POINTS = Array.from({ length: COUNT }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / COUNT;
  const radius = Math.sqrt(1 - y * y);
  return { x: Math.cos(i * GOLDEN_ANGLE) * radius, y, z: Math.sin(i * GOLDEN_ANGLE) * radius };
});

function drawGlobe(ctx, width, height, time) {
  const size = Math.min(width, height) * 0.46;
  const spin = time * 0.00012;
  const cos = Math.cos(spin);
  const sin = Math.sin(spin);

  for (const point of POINTS) {
    const x = point.x * cos - point.z * sin; // rotate around the vertical axis
    const z = point.x * sin + point.z * cos;
    const rim = (1 - Math.abs(z)) ** 2; // brightest at the edge of the globe
    ctx.fillStyle = x < -0.3 ? '#ecebe4' : '#4fd08f';
    ctx.globalAlpha = 0.12 + rim * 0.85;
    ctx.fillRect(width / 2 + x * size, height / 2 + point.y * size, 1.7, 1.7);
  }
  ctx.globalAlpha = 1;
}

export default function ParticleGlobe() {
  const ref = useCanvas(drawGlobe);
  return <canvas ref={ref} className="globe" aria-hidden="true" />;
}
