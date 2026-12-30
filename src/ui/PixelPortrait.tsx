import React, { useEffect, useRef } from 'react';
import { PORTRAIT_SIZE, renderPixelPortrait } from '../art/portraits';
import type { Expression, NpcAppearance } from '../core/types';

interface PixelPortraitProps {
  appearance: NpcAppearance;
  expression: Expression;
  size?: number;
  isTalking?: boolean;
  tired?: boolean;
  alt?: string;
}

export const PixelPortrait: React.FC<PixelPortraitProps> = ({
  appearance,
  expression,
  size = 64,
  isTalking = false,
  tired = false,
  alt = '角色头像',
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();
    let last = 0;

    const tick = (now: number) => {
      if (now - last >= 90) {
        last = now;
        renderPixelPortrait(ctx, {
          appearance,
          expression,
          timeSec: (now - start) / 1000,
          isTalking,
          tired,
        });
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [appearance, expression, isTalking, tired]);

  return (
    <canvas
      ref={ref}
      width={PORTRAIT_SIZE}
      height={PORTRAIT_SIZE}
      className="portrait-canvas"
      style={{ width: `${size}px`, height: `${size}px` }}
      aria-label={alt}
    />
  );
};
