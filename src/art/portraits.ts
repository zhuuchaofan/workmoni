import type { CareerTier, Expression, Gender, NpcAppearance } from '../core/types';
import { getTierRank } from '../core/tiers';

export const PORTRAIT_SIZE = 48;

export interface PortraitOptions {
  appearance: NpcAppearance;
  expression: Expression;
  timeSec: number;
  isTalking?: boolean;
  tired?: boolean;
  age?: number;
}

function r(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

export function getPlayerAppearance(gender: Gender, tier: CareerTier, age: number): NpcAppearance {
  const rank = getTierRank(tier);
  let outfit = '#4f5a63'; // 毕业卫衣/衬衫
  let accent = '#ebe5d8';
  let glasses: NpcAppearance['glasses'] = rank >= 4 ? 'round' : 'none';
  if (rank === 1) { outfit = '#475766'; accent = '#ebe5d8'; }
  else if (rank === 2 || rank === 3) { outfit = '#3c4b59'; accent = '#9e9689'; }
  else if (tier === 'S') { outfit = '#222120'; accent = '#c88a3d'; }
  else if (rank >= 4 && rank < 6) { outfit = '#2b333d'; accent = '#c88a3d'; }
  else if (rank >= 6) { outfit = '#1d1e22'; accent = '#b84838'; }

  return {
    skin: '#e0bc9b',
    hair: age >= 42 ? '#363432' : '#1f1b18',
    hairStyle: gender === 'female' ? (rank >= 5 ? 'bob' : 'long') : rank >= 5 ? 'parted' : 'short',
    outfit,
    accent,
    glasses,
    ageLines: age >= 34,
    voicePitch: gender === 'female' ? 320 : 210,
  };
}

export function renderPixelPortrait(ctx: CanvasRenderingContext2D, opts: PortraitOptions): void {
  const { appearance: a, expression, timeSec, isTalking = false, tired = false } = opts;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, PORTRAIT_SIZE, PORTRAIT_SIZE);

  // 背景底板
  r(ctx, 0, 0, 48, 48, '#23201c');
  r(ctx, 1, 1, 46, 46, '#2b2722');

  // 呼吸起伏 (1px)
  const breath = Math.sin(timeSec * 3.4) > 0.45 ? 1 : 0;
  // 自然眨眼
  const blinkCycle = timeSec % 3.6;
  const isBlinking = blinkCycle > 3.44;
  // 说话口型
  const mouthOpen = isTalking && Math.sin(timeSec * 22) > 0;

  // 肩膀与服装
  r(ctx, 8, 34 + breath, 32, 14, a.outfit);
  r(ctx, 12, 32 + breath, 24, 4, a.outfit);
  // 领口与领带/装饰
  r(ctx, 18, 32 + breath, 12, 8, '#ebe5d8');
  r(ctx, 22, 34 + breath, 4, 12, a.accent);
  // 脖子
  r(ctx, 19, 28 + breath, 10, 6, a.skin);
  r(ctx, 19, 29 + breath, 10, 2, 'rgba(0,0,0,0.14)');

  // 脸型
  r(ctx, 14, 11 + breath, 20, 19, a.skin);
  r(ctx, 15, 29 + breath, 18, 2, a.skin);
  // 耳朵
  r(ctx, 12, 19 + breath, 2, 5, a.skin);
  r(ctx, 34, 19 + breath, 2, 5, a.skin);

  // 头发后层
  if (a.hairStyle === 'long') {
    r(ctx, 11, 10 + breath, 4, 24, a.hair);
    r(ctx, 33, 10 + breath, 4, 24, a.hair);
  } else if (a.hairStyle === 'bob') {
    r(ctx, 11, 10 + breath, 4, 19, a.hair);
    r(ctx, 33, 10 + breath, 4, 19, a.hair);
  } else if (a.hairStyle === 'bun') {
    r(ctx, 19, 4 + breath, 10, 6, a.hair);
  }

  // 头发顶层
  if (a.hairStyle === 'balding') {
    r(ctx, 12, 11 + breath, 4, 8, a.hair);
    r(ctx, 32, 11 + breath, 4, 8, a.hair);
    r(ctx, 16, 9 + breath, 16, 2, '#d5b293');
  } else if (a.hairStyle === 'buzz') {
    r(ctx, 14, 9 + breath, 20, 5, a.hair);
  } else if (a.hairStyle === 'parted') {
    r(ctx, 13, 8 + breath, 22, 6, a.hair);
    r(ctx, 13, 14 + breath, 5, 3, a.hair);
    r(ctx, 21, 10 + breath, 2, 4, a.skin);
  } else if (a.hairStyle === 'curly') {
    r(ctx, 12, 7 + breath, 24, 7, a.hair);
    r(ctx, 11, 13 + breath, 4, 5, a.hair);
    r(ctx, 33, 13 + breath, 4, 5, a.hair);
  } else {
    r(ctx, 13, 8 + breath, 22, 6, a.hair);
    r(ctx, 13, 13 + breath, 3, 5, a.hair);
    r(ctx, 32, 13 + breath, 3, 5, a.hair);
  }

  // 眉毛（按 7 种表情区分）
  const eyeY = 19 + breath;
  const browColor = a.hair;
  if (expression === 'angry') {
    r(ctx, 17, eyeY - 3, 4, 1, browColor);
    r(ctx, 19, eyeY - 2, 2, 1, browColor);
    r(ctx, 27, eyeY - 3, 4, 1, browColor);
    r(ctx, 27, eyeY - 2, 2, 1, browColor);
  } else if (expression === 'anxious' || expression === 'exhausted') {
    r(ctx, 17, eyeY - 2, 3, 1, browColor);
    r(ctx, 19, eyeY - 3, 2, 1, browColor);
    r(ctx, 28, eyeY - 2, 3, 1, browColor);
    r(ctx, 27, eyeY - 3, 2, 1, browColor);
  } else if (expression === 'shocked') {
    r(ctx, 17, eyeY - 4, 4, 1, browColor);
    r(ctx, 27, eyeY - 4, 4, 1, browColor);
  } else if (expression === 'smug') {
    r(ctx, 17, eyeY - 3, 4, 1, browColor);
    r(ctx, 27, eyeY - 2, 4, 1, browColor);
  } else {
    r(ctx, 17, eyeY - 2, 4, 1, browColor);
    r(ctx, 27, eyeY - 2, 4, 1, browColor);
  }

  // 黑眼圈 / 疲惫细节
  if (tired || expression === 'exhausted') {
    r(ctx, 17, eyeY + 2, 4, 1, 'rgba(62,48,68,0.55)');
    r(ctx, 27, eyeY + 2, 4, 1, 'rgba(62,48,68,0.55)');
  }

  // 眼睛（含眨眼）
  if (isBlinking || expression === 'exhausted') {
    r(ctx, 17, eyeY + 1, 4, 1, '#1c1816');
    r(ctx, 27, eyeY + 1, 4, 1, '#1c1816');
  } else if (expression === 'shocked') {
    r(ctx, 17, eyeY - 1, 4, 3, '#ebe5d8');
    r(ctx, 18, eyeY, 2, 2, '#1c1816');
    r(ctx, 27, eyeY - 1, 4, 3, '#ebe5d8');
    r(ctx, 28, eyeY, 2, 2, '#1c1816');
  } else if (expression === 'smile') {
    r(ctx, 17, eyeY, 4, 1, '#1c1816');
    r(ctx, 18, eyeY - 1, 2, 1, '#1c1816');
    r(ctx, 27, eyeY, 4, 1, '#1c1816');
    r(ctx, 28, eyeY - 1, 2, 1, '#1c1816');
  } else {
    r(ctx, 18, eyeY, 2, 2, '#1c1816');
    r(ctx, 28, eyeY, 2, 2, '#1c1816');
    r(ctx, 17, eyeY, 1, 1, '#ebe5d8');
    r(ctx, 27, eyeY, 1, 1, '#ebe5d8');
  }

  // 眼镜
  if (a.glasses && a.glasses !== 'none') {
    const gc = a.glasses === 'round' ? '#c88a3d' : '#2a2622';
    r(ctx, 16, eyeY - 1, 6, 1, gc);
    r(ctx, 26, eyeY - 1, 6, 1, gc);
    r(ctx, 22, eyeY, 4, 1, gc);
    if (a.glasses !== 'half') {
      r(ctx, 16, eyeY + 2, 6, 1, gc);
      r(ctx, 26, eyeY + 2, 6, 1, gc);
      r(ctx, 16, eyeY, 1, 2, gc);
      r(ctx, 21, eyeY, 1, 2, gc);
      r(ctx, 26, eyeY, 1, 2, gc);
      r(ctx, 31, eyeY, 1, 2, gc);
    }
  }

  // 鼻子
  r(ctx, 23, 21 + breath, 2, 2, 'rgba(0,0,0,0.12)');

  // 法令纹
  if (a.ageLines) {
    r(ctx, 18, 24 + breath, 1, 2, 'rgba(0,0,0,0.16)');
    r(ctx, 29, 24 + breath, 1, 2, 'rgba(0,0,0,0.16)');
  }

  // 胡茬/胡须
  if (a.facialHair === 'stubble') {
    r(ctx, 16, 26 + breath, 16, 3, 'rgba(30,26,22,0.18)');
  } else if (a.facialHair === 'mustache') {
    r(ctx, 20, 24 + breath, 8, 2, a.hair);
  }

  // 嘴巴（随表情 + 口型微动）
  const my = 26 + breath;
  if (mouthOpen) {
    r(ctx, 21, my - 1, 6, 3, '#6e2e29');
    r(ctx, 22, my - 1, 4, 1, '#ebe5d8');
  } else if (expression === 'smile') {
    r(ctx, 20, my - 1, 1, 1, '#7a3f34');
    r(ctx, 21, my, 6, 1, '#7a3f34');
    r(ctx, 27, my - 1, 1, 1, '#7a3f34');
  } else if (expression === 'smug') {
    r(ctx, 21, my, 5, 1, '#7a3f34');
    r(ctx, 26, my - 1, 2, 1, '#7a3f34');
  } else if (expression === 'angry') {
    r(ctx, 21, my, 6, 1, '#6e2e29');
    r(ctx, 20, my + 1, 1, 1, '#6e2e29');
    r(ctx, 27, my + 1, 1, 1, '#6e2e29');
  } else if (expression === 'shocked') {
    r(ctx, 22, my - 1, 4, 3, '#6e2e29');
  } else if (expression === 'anxious') {
    r(ctx, 20, my, 8, 1, '#7a3f34');
    r(ctx, 22, my - 1, 4, 1, '#7a3f34');
  } else {
    r(ctx, 21, my, 6, 1, '#7a3f34');
  }

  // 表情符号化像素小细节（汗滴 / 青筋）
  if (expression === 'anxious') {
    r(ctx, 32, 14 + breath, 2, 4, '#88b9cf');
  } else if (expression === 'angry') {
    r(ctx, 31, 12 + breath, 3, 1, '#b84838');
    r(ctx, 32, 11 + breath, 1, 3, '#b84838');
  }

  // 像素内边框
  ctx.strokeStyle = 'rgba(200,138,61,0.28)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, 47, 47);
}
