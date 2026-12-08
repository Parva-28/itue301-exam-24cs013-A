import { useEffect, useRef } from 'react';

// Runs draw(ctx, width, height, time) on a canvas every frame and cleans up on unmount.
// Pass a function defined outside the component so the effect runs only once.
export function useCanvas(draw) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    // Users who ask their OS for less motion get a single still frame
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame;

    const render = (time) => {
      const { clientWidth: width, clientHeight: height } = canvas;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      ctx.clearRect(0, 0, width, height);
      draw(ctx, width, height, time);
      if (!still) frame = requestAnimationFrame(render);
    };

    frame = requestAnimationFrame(render);
    return () => cancelAnimationFrame(frame);
  }, [draw]);

  return ref;
}
