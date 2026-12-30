import type { HousingLevel, LightingMood, SceneId } from '../core/types';

export const STAGE_WIDTH = 320;
export const STAGE_HEIGHT = 180;

export interface SceneRenderOptions {
  scene: SceneId;
  mood: LightingMood;
  timeSec: number;
  housing: HousingLevel;
  tierRank: number;
  married: boolean;
  hasChild: boolean;
  health: number;
  sanity: number;
  grayscale?: boolean;
  shakeIntensity?: number;
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

function getSkyPalette(mood: LightingMood): { top: string; mid: string; bottom: string; tint: string } {
  switch (mood) {
    case 'morning':
      return { top: '#2b3d54', mid: '#567089', bottom: '#b7c2c4', tint: 'rgba(180,210,235,0.08)' };
    case 'noon':
      return { top: '#4d7396', mid: '#84a5bc', bottom: '#d2cfc0', tint: 'rgba(255,248,225,0.06)' };
    case 'dusk':
      return { top: '#2a2230', mid: '#7b4338', bottom: '#d88b4c', tint: 'rgba(235,140,70,0.12)' };
    case 'rain_night':
      return { top: '#0e131c', mid: '#182230', bottom: '#233040', tint: 'rgba(85,120,155,0.14)' };
    case 'hospital':
      return { top: '#182624', mid: '#233834', bottom: '#37524c', tint: 'rgba(125,205,175,0.1)' };
    case 'projection':
      return { top: '#101622', mid: '#172234', bottom: '#213047', tint: 'rgba(110,165,220,0.1)' };
    case 'night':
    default:
      return { top: '#111422', mid: '#1b2036', bottom: '#2b2a42', tint: 'rgba(70,80,140,0.12)' };
  }
}

function drawCitySkyline(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  mood: LightingMood,
  timeSec: number,
  parallaxOffset = 0,
): void {
  const sky = getSkyPalette(mood);
  px(ctx, x, y, w, h, sky.top);
  px(ctx, x, y + h * 0.35, w, h * 0.35, sky.mid);
  px(ctx, x, y + h * 0.68, w, h * 0.32, sky.bottom);

  const buildings = [
    { bx: 0, bw: 18, bh: 44 },
    { bx: 16, bw: 14, bh: 62 },
    { bx: 30, bw: 24, bh: 38 },
    { bx: 52, bw: 16, bh: 72 },
    { bx: 68, bw: 22, bh: 50 },
    { bx: 88, bw: 18, bh: 80 },
    { bx: 105, bw: 26, bh: 46 },
    { bx: 130, bw: 15, bh: 65 },
    { bx: 145, bw: 22, bh: 55 },
  ];
  const isNight = mood === 'night' || mood === 'rain_night' || mood === 'projection';
  const bColor = isNight ? '#111521' : mood === 'dusk' ? '#362326' : '#4a5a6a';

  for (const b of buildings) {
    for (let rep = -1; rep <= 2; rep++) {
      const rx = x + b.bx + rep * 165 + ((parallaxOffset % 165) | 0);
      if (rx + b.bw < x || rx > x + w) continue;
      const drawX = Math.max(x, rx);
      const drawW = Math.min(x + w, rx + b.bw) - drawX;
      if (drawW <= 0) continue;
      const topY = y + h - b.bh * (h / 100);
      px(ctx, drawX, topY, drawW, y + h - topY, bColor);
      // 稀疏闪烁窗灯
      for (let wy = Math.floor(topY + 4); wy < y + h - 4; wy += 6) {
        for (let wx = Math.floor(drawX + 2); wx < drawX + drawW - 2; wx += 5) {
          const hash = (wx * 31 + wy * 17) % 11;
          if (isNight && hash < 3) {
            const twinkle = hash === 0 && Math.sin(timeSec * 1.4 + wx) > 0.7 ? '#ffd68a' : '#d69c4e';
            px(ctx, wx, wy, 2, 2, twinkle);
          } else if (!isNight && hash === 0) {
            px(ctx, wx, wy, 2, 2, mood === 'dusk' ? '#f2b86d' : '#c6d6df');
          }
        }
      }
    }
  }
}

function drawRainOverlay(ctx: CanvasRenderingContext2D, timeSec: number, winX: number, winY: number, winW: number, winH: number): void {
  // 窗外斜雨丝
  ctx.fillStyle = 'rgba(180,210,235,0.45)';
  for (let i = 0; i < 42; i++) {
    const rx = winX + ((i * 37 + timeSec * 48) % winW);
    const ry = winY + ((i * 23 + timeSec * 130) % winH);
    ctx.fillRect(Math.floor(rx), Math.floor(ry), 1, 5);
  }
  // 玻璃滑落水痕
  ctx.fillStyle = 'rgba(210,230,248,0.35)';
  for (let i = 0; i < 10; i++) {
    const dx = winX + 6 + ((i * 29) % Math.max(10, winW - 12));
    const dy = winY + ((i * 19 + timeSec * (10 + (i % 4) * 5)) % Math.max(10, winH - 6));
    ctx.fillRect(Math.floor(dx), Math.floor(dy), 1, 3);
    ctx.fillRect(Math.floor(dx), Math.floor(dy - 5), 1, 2);
  }
}

function drawWarmCone(ctx: CanvasRenderingContext2D, cx: number, topY: number, bottomY: number, halfWidth: number, color = 'rgba(244,185,95,0.16)'): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(Math.floor(cx - 5), Math.floor(topY));
  ctx.lineTo(Math.floor(cx + 5), Math.floor(topY));
  ctx.lineTo(Math.floor(cx + halfWidth), Math.floor(bottomY));
  ctx.lineTo(Math.floor(cx - halfWidth), Math.floor(bottomY));
  ctx.closePath();
  ctx.fill();
}

function drawMonitor(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, active: boolean, timeSec: number): void {
  px(ctx, x, y, w, h, '#222120');
  px(ctx, x + 2, y + 2, w - 4, h - 4, active ? '#2b4754' : '#14171d');
  if (active) {
    const pulse = Math.sin(timeSec * 3 + x) > 0;
    px(ctx, x + 4, y + 4, w - 10, 2, '#6ba4b8');
    px(ctx, x + 4, y + 8, w - 14, 1, '#9cc4b4');
    px(ctx, x + 4, y + 11, pulse ? w - 8 : w - 16, 1, '#ebe5d8');
  }
  px(ctx, x + w / 2 - 2, y + h, 4, 4, '#2a2826');
  px(ctx, x + w / 2 - 6, y + h + 4, 12, 2, '#1f1d1b');
}

function drawSteam(ctx: CanvasRenderingContext2D, x: number, y: number, timeSec: number): void {
  for (let i = 0; i < 4; i++) {
    const phase = (timeSec * 1.6 + i * 0.45) % 2;
    const sy = y - phase * 9;
    const sx = x + Math.sin(timeSec * 2 + i * 1.8) * 2 + i - 1.5;
    const alpha = Math.max(0, 0.5 - phase * 0.25);
    ctx.fillStyle = `rgba(235,229,216,${alpha.toFixed(2)})`;
    ctx.fillRect(Math.floor(sx), Math.floor(sy), 2, 2);
  }
}

function drawPlayerSilhouette(ctx: CanvasRenderingContext2D, x: number, y: number, color = '#2c2925', slumped = false): void {
  const headY = slumped ? y + 2 : y;
  px(ctx, x + 4, headY, 8, 8, '#d9b595');
  px(ctx, x + 3, headY - 1, 10, 3, '#1f1b18');
  px(ctx, x, headY + 8, 16, 14, color);
  px(ctx, x + 6, headY + 9, 4, 4, '#ebe5d8');
}

function drawDorm(ctx: CanvasRenderingContext2D, mood: LightingMood, t: number): void {
  px(ctx, 0, 0, 320, 126, '#3a342e');
  px(ctx, 0, 126, 320, 54, '#25211d');
  // 窗户
  drawCitySkyline(ctx, 118, 22, 92, 66, mood, t);
  px(ctx, 116, 20, 96, 2, '#5c5247');
  px(ctx, 116, 88, 96, 3, '#5c5247');
  px(ctx, 163, 20, 2, 70, '#4f463c');
  // 上下铺
  px(ctx, 14, 34, 88, 4, '#594b3e');
  px(ctx, 14, 84, 88, 4, '#594b3e');
  px(ctx, 14, 24, 3, 104, '#41372d');
  px(ctx, 99, 24, 3, 104, '#41372d');
  px(ctx, 18, 72, 78, 12, '#62736d');
  px(ctx, 18, 24, 78, 10, '#74625a');
  // 打包纸箱
  px(ctx, 224, 96, 34, 30, '#8d6e4a');
  px(ctx, 224, 96, 34, 4, '#a6855b');
  px(ctx, 238, 96, 6, 30, '#6e5235');
  px(ctx, 260, 106, 28, 20, '#7c6040');
  // 吊扇旋转
  const fanSpan = Math.abs(Math.sin(t * 6)) * 22 + 8;
  px(ctx, 159, 0, 2, 12, '#4a433d');
  px(ctx, 160 - fanSpan, 12, fanSpan * 2, 3, '#2d2824');
  // 书桌与旧电脑
  px(ctx, 110, 108, 104, 6, '#5c4938');
  px(ctx, 114, 114, 4, 28, '#3f3227');
  px(ctx, 206, 114, 4, 28, '#3f3227');
  drawMonitor(ctx, 140, 86, 30, 18, true, t);
  if (mood === 'rain_night') drawRainOverlay(ctx, t, 118, 22, 92, 66);
}

function drawRentalRoom(ctx: CanvasRenderingContext2D, opts: SceneRenderOptions): void {
  const { mood, timeSec: t, housing } = opts;
  const wallColor = housing === 'owned_apartment' ? '#2c2925' : housing === 'studio' ? '#332e29' : '#262320';
  px(ctx, 0, 0, 320, 122, wallColor);
  px(ctx, 0, 122, 320, 58, housing === 'owned_apartment' ? '#3c3026' : '#1e1b18');

  // 窗户尺寸随居住等级可视化升级
  const winX = housing === 'owned_apartment' ? 78 : housing === 'studio' ? 105 : 132;
  const winW = housing === 'owned_apartment' ? 176 : housing === 'studio' ? 120 : 88;
  const winH = housing === 'owned_apartment' ? 86 : 68;
  drawCitySkyline(ctx, winX, 18, winW, winH, mood, t);
  px(ctx, winX - 2, 16, winW + 4, 2, '#4a433c');
  px(ctx, winX - 2, 18 + winH, winW + 4, 4, '#4a433c');
  px(ctx, winX + winW / 2, 18, 2, winH, '#39332d');
  if (mood === 'rain_night') {
    drawRainOverlay(ctx, t, winX, 18, winW, winH);
  }

  // 书桌与暖光台灯
  px(ctx, 36, 112, 138, 7, housing === 'owned_apartment' ? '#634935' : '#4a3b2e');
  px(ctx, 40, 119, 5, 42, '#2d251e');
  px(ctx, 164, 119, 5, 42, '#2d251e');
  // 笔记本屏幕微光
  px(ctx, 64, 92, 36, 20, '#1e2022');
  px(ctx, 66, 94, 32, 16, '#43697a');
  px(ctx, 69, 98, 22, 2, '#ebe5d8');
  px(ctx, 69, 102, 14, 2, '#9bc4b6');
  px(ctx, 56, 110, 52, 3, '#333130');
  // 台灯 + 暖锥
  px(ctx, 148, 88, 3, 24, '#4d463e');
  px(ctx, 140, 82, 18, 7, '#b57c35');
  drawWarmCone(ctx, 149, 89, 135, 58, 'rgba(244,185,95,0.22)');

  // 泡面与简历（城中村隔断间标志细节）
  if (housing === 'partition') {
    px(ctx, 116, 100, 14, 12, '#c84b31');
    px(ctx, 115, 99, 16, 2, '#ebe5d8');
    drawSteam(ctx, 123, 98, t);
    // 打印简历
    px(ctx, 44, 109, 16, 3, '#ebe5d8');
    // 裂痕墙面与电表箱
    px(ctx, 256, 44, 24, 20, '#3a3632');
    px(ctx, 260, 48, 16, 12, '#22211e');
    // 简易单人床
    px(ctx, 212, 106, 98, 28, '#3f3630');
    px(ctx, 214, 98, 26, 10, '#8d8376');
    px(ctx, 238, 102, 70, 18, '#536267');
  } else if (housing === 'studio') {
    px(ctx, 114, 100, 10, 12, '#ebe5d8');
    drawSteam(ctx, 119, 98, t);
    // 绿植与书架
    px(ctx, 246, 54, 48, 68, '#4a3d31');
    px(ctx, 250, 62, 40, 4, '#7a634b');
    px(ctx, 254, 56, 6, 6, '#5c8a72');
    px(ctx, 262, 55, 5, 7, '#b84838');
    px(ctx, 272, 56, 7, 6, '#c88a3d');
  } else {
    // 商品房落地窗与皮质书椅 + 装饰画
    px(ctx, 16, 36, 42, 34, '#ebe5d8');
    px(ctx, 19, 39, 36, 28, '#3a4a44');
    px(ctx, 25, 49, 24, 12, '#c88a3d');
    px(ctx, 268, 92, 16, 30, '#5a3d2b');
    px(ctx, 264, 70, 24, 24, '#3d6e52');
    px(ctx, 270, 62, 14, 12, '#508966');
  }

  // 震动手机闪烁提醒（夜间）
  if (Math.sin(t * 7) > 0.45 && housing === 'partition') {
    px(ctx, 105, 108, 6, 4, '#88d4ab');
  }
}

function drawInterviewRoom(ctx: CanvasRenderingContext2D, mood: LightingMood, t: number): void {
  px(ctx, 0, 0, 320, 120, '#363532');
  px(ctx, 0, 120, 320, 60, '#23211e');
  // 磨砂玻璃墙
  px(ctx, 36, 18, 248, 76, mood === 'dusk' ? '#584b44' : '#4a5458');
  for (let gx = 60; gx < 280; gx += 42) {
    px(ctx, gx, 18, 2, 76, '#32302d');
  }
  px(ctx, 36, 52, 248, 12, 'rgba(235,229,216,0.18)');
  // 滴答挂钟
  px(ctx, 148, 26, 24, 24, '#ebe5d8');
  px(ctx, 150, 28, 20, 20, '#1e1c1a');
  px(ctx, 159, 32, 2, 7, '#c88a3d');
  const secHand = Math.floor(t) % 4;
  px(ctx, 160 + (secHand === 1 ? 4 : secHand === 3 ? -4 : 0), 38 + (secHand === 2 ? 4 : secHand === 0 ? -4 : 0), 2, 2, '#b84838');
  // 面试官剪影
  drawPlayerSilhouette(ctx, 198, 76, '#1f242c', false);
  drawPlayerSilhouette(ctx, 104, 78, '#2d2822', false);
  // 会议长桌、简历与矿泉水
  px(ctx, 52, 104, 216, 12, '#69533e');
  px(ctx, 64, 116, 8, 42, '#3d3024');
  px(ctx, 248, 116, 8, 42, '#3d3024');
  px(ctx, 124, 102, 24, 3, '#ebe5d8');
  px(ctx, 178, 102, 20, 3, '#ebe5d8');
  px(ctx, 162, 92, 5, 11, '#79a8c4');
  px(ctx, 224, 92, 5, 11, '#79a8c4');
}

function drawSubway(ctx: CanvasRenderingContext2D, mood: LightingMood, t: number): void {
  px(ctx, 0, 0, 320, 180, '#2a2d30');
  // 车厢顶灯
  for (let lx = 24; lx < 300; lx += 72) {
    px(ctx, lx, 8, 44, 6, '#dbe2df');
  }
  // 高速滚动窗外隧道灯带
  for (const wx of [22, 116, 210]) {
    px(ctx, wx, 28, 86, 56, '#0d0f14');
    const stripeOffset = (t * 240) % 44;
    for (let sx = -44; sx < 100; sx += 44) {
      const lx = wx + sx + stripeOffset;
      if (lx >= wx && lx + 14 <= wx + 86) {
        px(ctx, lx, 44, 14, 4, mood === 'dusk' ? '#c88a3d' : '#6b8599');
      }
    }
    // 玻璃微反射
    px(ctx, wx + 8, 30, 4, 52, 'rgba(255,255,255,0.06)');
  }
  // 扶手横杆与正弦摇晃拉环
  px(ctx, 0, 22, 320, 3, '#9ea3a6');
  for (let hx = 40; hx < 300; hx += 48) {
    const sway = Math.sin(t * 2.8 + hx * 0.05) * 3;
    px(ctx, hx + sway * 0.5, 25, 1, 14, '#707478');
    px(ctx, hx - 4 + sway, 39, 9, 8, '#ebe5d8');
    px(ctx, hx - 2 + sway, 41, 5, 4, '#2a2d30');
  }
  // 通勤人群剪影 + 低头手机荧光
  const commuters = [46, 98, 152, 206, 258];
  commuters.forEach((cx, i) => {
    const bob = Math.sin(t * 6 + i) * 1;
    px(ctx, cx, 78 + bob, 14, 14, '#222426');
    px(ctx, cx - 5, 92 + bob, 24, 56, i % 2 === 0 ? '#1e2229' : '#2f2924');
    if (i !== 2) {
      px(ctx, cx + 1, 114 + bob, 7, 5, '#6ec1e4');
    }
  });
  // 地板
  px(ctx, 0, 148, 320, 32, '#1f2123');
}

function drawOpenOffice(ctx: CanvasRenderingContext2D, opts: SceneRenderOptions): void {
  const { mood, timeSec: t, tierRank } = opts;
  px(ctx, 0, 0, 320, 116, '#383430');
  px(ctx, 0, 116, 320, 64, '#262320');
  // 写字楼横排大窗
  drawCitySkyline(ctx, 18, 14, 284, 50, mood, t);
  px(ctx, 18, 14, 284, 2, '#5c554c');
  // 公司墙面口号牌匾
  px(ctx, 108, 68, 104, 16, '#ebe5d8');
  px(ctx, 110, 70, 100, 12, '#2a2520');
  px(ctx, 118, 75, 22, 2, '#c88a3d');
  px(ctx, 146, 75, 28, 2, '#ebe5d8');
  px(ctx, 180, 75, 22, 2, '#b84838');
  // 工位排布
  for (let row = 0; row < 2; row++) {
    const dy = row === 0 ? 104 : 132;
    px(ctx, 16, dy, 288, 7, '#645240');
    for (let dx = 28; dx < 280; dx += 64) {
      px(ctx, dx + 22, dy - 18, 2, 18, '#4f4c48'); // 隔板
      drawMonitor(ctx, dx, dy - 22, 26, 16, true, t);
      if (row === 1 && dx === 156 && tierRank >= 2) {
        // 升职后双屏工位
        drawMonitor(ctx, dx + 28, dy - 22, 22, 16, true, t + 1);
      }
    }
  }
  // 饮水机绿植点缀
  px(ctx, 294, 88, 14, 34, '#d6d2c8');
  px(ctx, 296, 76, 10, 12, '#6c98b5');
  if (mood === 'rain_night') drawRainOverlay(ctx, t, 18, 14, 284, 50);
}

function drawPantry(ctx: CanvasRenderingContext2D, mood: LightingMood, t: number): void {
  px(ctx, 0, 0, 320, 118, '#3b3732');
  px(ctx, 0, 118, 320, 62, '#292521');
  drawCitySkyline(ctx, 20, 18, 106, 62, mood, t);
  // 冰箱与便利贴
  px(ctx, 240, 36, 56, 86, '#cfd1cb');
  px(ctx, 240, 74, 56, 2, '#9fa19b');
  px(ctx, 248, 48, 6, 6, '#c88a3d');
  px(ctx, 258, 52, 6, 6, '#b84838');
  px(ctx, 268, 46, 6, 6, '#5c8a72');
  // 吧台与咖啡机
  px(ctx, 112, 92, 120, 34, '#5e4b3a');
  px(ctx, 110, 88, 124, 5, '#826b54');
  px(ctx, 134, 62, 28, 26, '#2a2826');
  px(ctx, 140, 68, 16, 10, '#4a433d');
  px(ctx, 144, 82, 8, 6, '#ebe5d8');
  drawSteam(ctx, 148, 80, t);
  // 两个工位杯子
  px(ctx, 184, 80, 7, 8, '#5c8a72');
  px(ctx, 196, 80, 7, 8, '#c88a3d');
  // 饮水机气泡
  px(ctx, 64, 82, 24, 42, '#d9d5cc');
  px(ctx, 66, 62, 20, 20, '#5a8ea8');
  const bubbleY = 78 - ((t * 12) % 14);
  px(ctx, 75, bubbleY, 2, 2, '#d9f0fa');
  if (mood === 'rain_night') drawRainOverlay(ctx, t, 20, 18, 106, 62);
}

function drawLateOffice(ctx: CanvasRenderingContext2D, t: number): void {
  // 深夜蓝紫基调 + 远方天际线
  drawCitySkyline(ctx, 0, 10, 320, 78, 'night', t);
  px(ctx, 0, 84, 320, 96, '#141520');
  // 熄灯工位剪影排布
  for (let gx = 16; gx < 280; gx += 62) {
    px(ctx, gx, 110, 50, 5, '#1e202c');
    drawMonitor(ctx, gx + 10, 90, 24, 15, gx === 140, t);
  }
  // 唯一亮着台灯暖锥的主角工位
  px(ctx, 128, 128, 92, 6, '#3b3027');
  px(ctx, 198, 94, 3, 34, '#4d463e');
  px(ctx, 186, 88, 22, 7, '#c88a3d');
  drawWarmCone(ctx, 197, 95, 165, 76, 'rgba(244,185,95,0.22)');
  drawMonitor(ctx, 146, 104, 34, 20, true, t);
  // 冷外卖盒 + 凉咖啡
  px(ctx, 130, 122, 12, 6, '#d9d3c7');
  px(ctx, 186, 120, 6, 8, '#ebe5d8');
  px(ctx, 186, 119, 6, 2, '#5e4633');
  // 墙角红光打卡机
  px(ctx, 290, 92, 16, 20, '#222120');
  px(ctx, 294, 96, 8, 6, Math.sin(t * 2.5) > 0 ? '#b84838' : '#5e2820');
}

function drawManagerOffice(ctx: CanvasRenderingContext2D, mood: LightingMood, t: number): void {
  px(ctx, 0, 0, 320, 120, '#2d2925');
  px(ctx, 0, 120, 320, 60, '#3a2d23');
  drawCitySkyline(ctx, 26, 18, 154, 72, mood, t);
  // 百叶窗光栅
  for (let by = 18; by < 90; by += 6) {
    px(ctx, 26, by, 154, 2, 'rgba(45,40,35,0.55)');
  }
  // 奖牌墙与书柜
  px(ctx, 212, 24, 82, 86, '#463628');
  px(ctx, 224, 34, 16, 12, '#c88a3d');
  px(ctx, 248, 34, 16, 12, '#ebe5d8');
  px(ctx, 272, 34, 14, 12, '#9e9689');
  // 独立红木大桌
  px(ctx, 56, 110, 198, 14, '#593b29');
  px(ctx, 64, 124, 182, 34, '#432d1f');
  drawMonitor(ctx, 134, 86, 36, 20, true, t);
  // 茶具
  px(ctx, 84, 102, 12, 8, '#ebe5d8');
  px(ctx, 100, 104, 6, 6, '#5c8a72');
  drawSteam(ctx, 90, 100, t);
}

function drawBoardroom(ctx: CanvasRenderingContext2D, t: number): void {
  px(ctx, 0, 0, 320, 114, '#1b1d24');
  px(ctx, 0, 114, 320, 66, '#14151a');
  // 高层窗外夜景
  drawCitySkyline(ctx, 12, 18, 66, 68, 'night', t);
  drawCitySkyline(ctx, 242, 18, 66, 68, 'night', t);
  // 呼吸投影幕布折线图
  const glow = 0.85 + Math.sin(t * 2) * 0.15;
  px(ctx, 90, 18, 140, 74, '#242b38');
  px(ctx, 94, 22, 132, 66, `rgba(180,210,235,${(0.18 * glow).toFixed(2)})`);
  ctx.strokeStyle = '#b84838';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(104, 68);
  ctx.lineTo(132, 56);
  ctx.lineTo(156, 62);
  ctx.lineTo(186, 40);
  ctx.lineTo(214, 48 + Math.sin(t * 1.5) * 4);
  ctx.stroke();
  // 长会议桌与高管剪影
  px(ctx, 30, 112, 260, 14, '#3d332c');
  px(ctx, 48, 126, 224, 28, '#26201c');
  for (const hx of [56, 108, 198, 248]) {
    drawPlayerSilhouette(ctx, hx, 88, '#1b1c20', false);
  }
}

function drawHospitalWard(ctx: CanvasRenderingContext2D, t: number): void {
  px(ctx, 0, 0, 320, 118, '#263834');
  px(ctx, 0, 118, 320, 62, '#1c2b27');
  // 病床隔帘
  px(ctx, 18, 10, 44, 106, '#5c726d');
  px(ctx, 258, 10, 44, 106, '#5c726d');
  // 输液架与下落药滴
  px(ctx, 102, 22, 3, 108, '#9aa6a3');
  px(ctx, 92, 34, 12, 18, '#b5d6ce');
  const dropY = 54 + ((t * 36) % 24);
  px(ctx, 97, dropY, 2, 3, '#d7f2ec');
  // 病床
  px(ctx, 112, 102, 118, 24, '#cbd4d1');
  px(ctx, 116, 94, 24, 10, '#ebe5d8');
  px(ctx, 140, 102, 86, 14, '#6e8c84');
  // 实时心电监护仪绿波
  px(ctx, 222, 46, 34, 26, '#141c1a');
  ctx.strokeStyle = '#6ad49b';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let gx = 0; gx < 30; gx++) {
    const phase = (gx + t * 18) % 30;
    const spike = phase > 12 && phase < 15 ? -7 : phase >= 15 && phase < 17 ? 5 : 0;
    if (gx === 0) ctx.moveTo(224 + gx, 59 + spike);
    else ctx.lineTo(224 + gx, 59 + spike);
  }
  ctx.stroke();
}

function drawFamilyLiving(ctx: CanvasRenderingContext2D, opts: SceneRenderOptions): void {
  const { mood, timeSec: t, married, hasChild } = opts;
  px(ctx, 0, 0, 320, 118, '#3d332a');
  px(ctx, 0, 118, 320, 62, '#2b221b');
  drawCitySkyline(ctx, 180, 18, 106, 62, mood, t);
  // 落地灯暖光
  px(ctx, 36, 42, 4, 86, '#594838');
  px(ctx, 24, 32, 28, 14, '#d1984a');
  drawWarmCone(ctx, 38, 46, 138, 66, 'rgba(244,185,95,0.2)');
  // 沙发
  px(ctx, 64, 98, 114, 28, '#5f4f42');
  px(ctx, 64, 86, 114, 16, '#756151');
  // 墙上合照（婚后显现）
  if (married) {
    px(ctx, 96, 36, 40, 28, '#ebe5d8');
    px(ctx, 100, 40, 32, 20, '#80644e');
    px(ctx, 107, 45, 7, 7, '#d9b595');
    px(ctx, 118, 45, 7, 7, '#d9b595');
  }
  // 餐桌
  px(ctx, 198, 108, 86, 8, '#6e523a');
  px(ctx, 204, 116, 5, 36, '#4a3626');
  px(ctx, 272, 116, 5, 36, '#4a3626');
  px(ctx, 224, 100, 14, 8, '#ebe5d8');
  drawSteam(ctx, 231, 98, t);
  // 玩具（生子后显现）
  if (hasChild) {
    px(ctx, 128, 138, 14, 14, '#c88a3d');
    px(ctx, 146, 142, 12, 10, '#5c8a72');
    px(ctx, 110, 142, 12, 10, '#b84838');
  }
}

function drawStartupOffice(ctx: CanvasRenderingContext2D, t: number): void {
  px(ctx, 0, 0, 320, 118, '#2f2d2a');
  px(ctx, 0, 118, 320, 62, '#22201d');
  // 白板（便签+红色现金流折线）
  px(ctx, 42, 20, 142, 68, '#e3ded3');
  px(ctx, 48, 28, 14, 12, '#e6b85c');
  px(ctx, 68, 28, 14, 12, '#80b59c');
  px(ctx, 88, 28, 14, 12, '#d16d5e');
  ctx.strokeStyle = '#b84838';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(52, 74);
  ctx.lineTo(94, 62);
  ctx.lineTo(132, 70);
  ctx.lineTo(170, 52);
  ctx.stroke();
  // 堆叠纸箱与红牛盒
  px(ctx, 224, 88, 36, 30, '#8d6e4a');
  px(ctx, 264, 98, 26, 20, '#3a4a5e');
  // 熬夜小团队工位
  px(ctx, 24, 114, 272, 7, '#5c4b3a');
  drawMonitor(ctx, 48, 92, 28, 18, true, t);
  drawMonitor(ctx, 118, 92, 28, 18, true, t + 1);
  drawMonitor(ctx, 188, 92, 28, 18, true, t + 2);
}

function drawArbitrationHall(ctx: CanvasRenderingContext2D, mood: LightingMood, t: number): void {
  px(ctx, 0, 0, 320, 116, '#2b2926');
  px(ctx, 0, 116, 320, 64, '#1c1a18');
  drawCitySkyline(ctx, 200, 16, 98, 60, mood, t);
  // 严肃国徽/法槌抽象像素标牌
  px(ctx, 90, 22, 76, 48, '#3f3831');
  px(ctx, 116, 32, 24, 24, '#b84838');
  px(ctx, 122, 38, 12, 12, '#c88a3d');
  // 调解长桌
  px(ctx, 28, 102, 264, 14, '#5e4938');
  px(ctx, 36, 116, 248, 34, '#3d2e22');
  // 证据袋叠放
  px(ctx, 74, 94, 26, 8, '#c88a3d');
  px(ctx, 76, 92, 22, 3, '#ebe5d8');
}

export function renderPixelScene(ctx: CanvasRenderingContext2D, opts: SceneRenderOptions): void {
  ctx.imageSmoothingEnabled = false;
  ctx.save();

  if (opts.shakeIntensity && opts.shakeIntensity > 0.05) {
    const ox = (Math.sin(opts.timeSec * 67) * opts.shakeIntensity) | 0;
    const oy = (Math.cos(opts.timeSec * 53) * opts.shakeIntensity) | 0;
    ctx.translate(ox, oy);
  }

  switch (opts.scene) {
    case 'dorm':
      drawDorm(ctx, opts.mood, opts.timeSec);
      break;
    case 'rental_room':
      drawRentalRoom(ctx, opts);
      break;
    case 'interview_room':
      drawInterviewRoom(ctx, opts.mood, opts.timeSec);
      break;
    case 'subway':
      drawSubway(ctx, opts.mood, opts.timeSec);
      break;
    case 'open_office':
      drawOpenOffice(ctx, opts);
      break;
    case 'pantry':
      drawPantry(ctx, opts.mood, opts.timeSec);
      break;
    case 'late_office':
      drawLateOffice(ctx, opts.timeSec);
      break;
    case 'manager_office':
      drawManagerOffice(ctx, opts.mood, opts.timeSec);
      break;
    case 'boardroom':
      drawBoardroom(ctx, opts.timeSec);
      break;
    case 'hospital_ward':
      drawHospitalWard(ctx, opts.timeSec);
      break;
    case 'family_living':
      drawFamilyLiving(ctx, opts);
      break;
    case 'startup_office':
      drawStartupOffice(ctx, opts.timeSec);
      break;
    case 'arbitration_hall':
      drawArbitrationHall(ctx, opts.mood, opts.timeSec);
      break;
  }

  // 全局光影氛围层
  const sky = getSkyPalette(opts.mood);
  ctx.fillStyle = sky.tint;
  ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);

  // 克制的暗角（增强独立游戏镜头感）
  ctx.fillStyle = 'rgba(12,10,8,0.22)';
  ctx.fillRect(0, 0, STAGE_WIDTH, 10);
  ctx.fillRect(0, STAGE_HEIGHT - 12, STAGE_WIDTH, 12);

  ctx.restore();

  // 回旋镖闪回：灰度胶片质感 + 轻微扫描线
  if (opts.grayscale) {
    const img = ctx.getImageData(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const lum = Math.round(d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114);
      const grain = ((i * 13 + Math.floor(opts.timeSec * 30) * 7) % 15) - 7;
      const v = Math.max(0, Math.min(255, lum + grain));
      d[i] = v;
      d[i + 1] = Math.max(0, v - 2);
      d[i + 2] = Math.max(0, v - 8);
    }
    ctx.putImageData(img, 0, 0);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    for (let sy = 0; sy < STAGE_HEIGHT; sy += 4) {
      ctx.fillRect(0, sy, STAGE_WIDTH, 1);
    }
  }
}
