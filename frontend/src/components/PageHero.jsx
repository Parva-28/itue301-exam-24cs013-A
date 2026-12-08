import { useCanvas } from '../utils/useCanvas.js';

const CELL = 14;

// A grid of short dashes whose angle follows two slow waves
function drawFlow(ctx, width, height, time) {
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.beginPath();
  for (let x = CELL / 2; x < width; x += CELL) {
    for (let y = CELL / 2; y < height; y += CELL) {
      const angle = 1.6 * (Math.sin(x * 0.008 + time * 0.0004) + Math.cos(y * 0.021 - time * 0.0003));
      const dx = Math.cos(angle) * 5;
      const dy = Math.sin(angle) * 5;
      ctx.moveTo(x - dx, y - dy);
      ctx.lineTo(x + dx, y + dy);
    }
  }
  ctx.stroke();
}

export default function PageHero({ kicker, meta, title, description }) {
  const ref = useCanvas(drawFlow);

  return (
    <header className="hero">
      <canvas ref={ref} className="hero-field" aria-hidden="true" />
      <div className="container">
        <div className="hero-block">
          <div className="hero-labels mono">
            <span>{kicker}</span>
            <span>{meta}</span>
          </div>
          <div className="hero-main">
            <h1>{title}</h1>
            <p>{description}</p>
          </div>
        </div>
      </div>
    </header>
  );
}
