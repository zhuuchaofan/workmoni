import React, { useEffect, useRef } from 'react';
import { renderPixelScene, STAGE_HEIGHT, STAGE_WIDTH } from '../art/scenes';
import type { HousingLevel, LightingMood, SceneId } from '../core/types';

interface PixelStageProps {
  scene: SceneId;
  mood: LightingMood;
  housing: HousingLevel;
  tierRank: number;
  married: boolean;
  hasChild: boolean;
  health: number;
  sanity: number;
  grayscale?: boolean;
  shake?: number;
  tag?: string;
}

export const PixelStage: React.FC<PixelStageProps> = ({
  scene,
  mood,
  housing,
  tierRank,
  married,
  hasChild,
  health,
  sanity,
  grayscale = false,
  shake = 0,
  tag,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shakeRef = useRef<number>(0);

  useEffect(() => {
    if (shake > 0) {
      shakeRef.current = Math.max(shakeRef.current, shake);
    }
  }, [shake, scene, mood]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();
    let lastRender = 0;

    const frame = (now: number) => {
      // 约 15fps 复古独立像素演出节奏，省电且质感更稳
      if (now - lastRender >= 66) {
        lastRender = now;
        const timeSec = (now - start) / 1000;
        if (shakeRef.current > 0.05) {
          shakeRef.current *= 0.82;
        } else {
          shakeRef.current = 0;
        }
        renderPixelScene(ctx, {
          scene,
          mood,
          timeSec,
          housing,
          tierRank,
          married,
          hasChild,
          health,
          sanity,
          grayscale,
          shakeIntensity: shakeRef.current,
        });
      }
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [scene, mood, housing, tierRank, married, hasChild, health, sanity, grayscale]);

  return (
    <div className="stage-wrap">
      <canvas
        ref={canvasRef}
        width={STAGE_WIDTH}
        height={STAGE_HEIGHT}
        className="pixel-canvas stage-fade"
        aria-label={`当前场景：${tag ?? scene}`}
      />
      {tag && <div className="stage-tag">{tag}</div>}
    </div>
  );
};
