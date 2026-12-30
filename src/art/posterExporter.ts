import { getTierLabel } from '../core/tiers';
import type { EndingDef, EndingReport, GameState } from '../core/types';
import { getPlayerAppearance, PORTRAIT_SIZE, renderPixelPortrait } from './portraits';

/**
 * 渲染 720×1280 高清像素风格结局分享海报（PNG Data URL），适配手机长按保存和下载。
 */
export function renderEndingPosterDataUrl(
  state: GameState,
  report: EndingReport,
  primaryEnding: EndingDef,
  allEndings: readonly EndingDef[],
): string {
  const W = 720;
  const H = 1280;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // 暖黑纸纹底色
  ctx.fillStyle = '#141311';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#1b1916';
  for (let y = 0; y < H; y += 8) {
    if ((y / 8) % 2 === 0) ctx.fillRect(0, y, W, 1);
  }

  // 外框线
  ctx.strokeStyle = '#3f3930';
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 28, W - 56, H - 56);
  ctx.strokeStyle = '#c88a3d';
  ctx.lineWidth = 2;
  ctx.strokeRect(40, 40, W - 80, H - 80);

  // 顶部标题铭牌
  ctx.fillStyle = '#9e9689';
  ctx.font = 'bold 24px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('《您已通过面试》 · 职场人生结算档案', 68, 96);

  ctx.fillStyle = '#5c554b';
  ctx.font = '18px monospace';
  ctx.fillText(`NO.${String(state.initialSeed).slice(-6)}   ${report.finalYear}.${String(report.finalMonth).padStart(2, '0')}`, 68, 130);

  // 放大 4x 主角像素立绘
  const portraitCanvas = document.createElement('canvas');
  portraitCanvas.width = PORTRAIT_SIZE;
  portraitCanvas.height = PORTRAIT_SIZE;
  const pCtx = portraitCanvas.getContext('2d');
  if (pCtx) {
    renderPixelPortrait(pCtx, {
      appearance: getPlayerAppearance(state.profile.gender, state.counters.highestTier, report.finalAge),
      expression: report.boomerangRepeatCount >= 4 ? 'smug' : state.stats.health < 35 ? 'exhausted' : 'neutral',
      timeSec: 0,
      tired: state.stats.health < 40,
    });
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#24201b';
    ctx.fillRect(64, 168, 200, 200);
    ctx.drawImage(portraitCanvas, 68, 172, 192, 192);
    ctx.strokeStyle = '#c88a3d';
    ctx.lineWidth = 3;
    ctx.strokeRect(64, 168, 200, 200);
  }

  // 右侧姓名与主结局
  ctx.fillStyle = '#ebe5d8';
  ctx.font = 'bold 40px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(state.profile.name, 294, 222);

  ctx.fillStyle = '#9e9689';
  ctx.font = '24px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(`${report.finalAge} 岁 · ${report.highestTier} ${getTierLabel(report.highestTier)}`, 294, 266);

  // 朱砂方印章
  ctx.save();
  ctx.translate(580, 174);
  ctx.rotate(0.08);
  ctx.strokeStyle = '#b84838';
  ctx.lineWidth = 5;
  ctx.strokeRect(0, 0, 88, 88);
  ctx.fillStyle = 'rgba(184,72,56,0.14)';
  ctx.fillRect(0, 0, 88, 88);
  ctx.fillStyle = '#b84838';
  ctx.font = 'bold 26px "PingFang SC", "Microsoft YaHei", sans-serif';
  const st = primaryEnding.stampText.slice(0, 4);
  ctx.fillText(st.slice(0, 2), 18, 38);
  ctx.fillText(st.slice(2, 4), 18, 70);
  ctx.restore();

  // 主结局标题
  ctx.fillStyle = '#c88a3d';
  ctx.font = 'bold 54px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(primaryEnding.title, 68, 456);
  ctx.fillStyle = '#9e9689';
  ctx.font = '24px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(primaryEnding.subtitle, 68, 498);

  // 副结局标签
  let tagX = 68;
  let tagY = 532;
  ctx.font = '20px "PingFang SC", "Microsoft YaHei", sans-serif';
  for (const id of report.endingIds.slice(0, 5)) {
    const def = allEndings.find((e) => e.id === id);
    if (!def || def.id === primaryEnding.id) continue;
    const tw = ctx.measureText(def.title).width + 28;
    if (tagX + tw > W - 68) {
      tagX = 68;
      tagY += 44;
    }
    ctx.strokeStyle = '#5c554b';
    ctx.lineWidth = 2;
    ctx.strokeRect(tagX, tagY, tw, 34);
    ctx.fillStyle = '#ebe5d8';
    ctx.fillText(def.title, tagX + 14, tagY + 24);
    tagX += tw + 12;
  }

  // 数据网格
  const statsGrid = [
    ['工作年限', `${report.workYears} 年`],
    ['累计收入', `¥${Math.round(report.totalIncome / 10000)}万`],
    ['最终净资产', `¥${Math.round(report.netWorth / 10000)}万`],
    ['累计加班', `${report.overtimeHours} 小时`],
    ['换公司 / 被裁', `${report.companyChanges} 次 / ${report.layoffCount} 次`],
    ['回旋镖(重演/破局)', `${report.boomerangRepeatCount} / ${report.boomerangBreakCount}`],
  ];
  const gridTop = 626;
  ctx.strokeStyle = '#332f29';
  ctx.lineWidth = 2;
  ctx.strokeRect(64, gridTop, W - 128, 250);
  statsGrid.forEach(([label, value], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const gx = 88 + col * 296;
    const gy = gridTop + 48 + row * 78;
    ctx.fillStyle = '#9e9689';
    ctx.font = '20px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(label, gx, gy);
    ctx.fillStyle = '#ebe5d8';
    ctx.font = 'bold 30px monospace';
    ctx.fillText(value, gx, gy + 36);
  });

  // 黑色幽默评语自动换行
  const drawWrapped = (text: string, x: number, y: number, maxW: number, lineH: number, color: string, font: string) => {
    ctx.fillStyle = color;
    ctx.font = font;
    let line = '';
    let curY = y;
    for (const ch of text) {
      const test = line + ch;
      if (ctx.measureText(test).width > maxW) {
        ctx.fillText(line, x, curY);
        line = ch;
        curY += lineH;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, curY);
    return curY + lineH;
  };

  let curY = 934;
  ctx.fillStyle = '#5c8a72';
  ctx.fillRect(68, curY - 24, 6, 86);
  curY = drawWrapped(
    report.roastComment,
    88,
    curY,
    W - 156,
    34,
    '#ebe5d8',
    '24px "PingFang SC", "Microsoft YaHei", sans-serif',
  );

  curY = Math.max(curY + 24, 1068);
  curY = drawWrapped(`同事评：${report.peerQuote}`, 68, curY, W - 136, 30, '#9e9689', '20px "PingFang SC", "Microsoft YaHei", sans-serif');
  drawWrapped(`下属评：${report.subordinateQuote}`, 68, curY + 8, W - 136, 30, '#9e9689', '20px "PingFang SC", "Microsoft YaHei", sans-serif');

  // 底部印记
  ctx.fillStyle = '#5c554b';
  ctx.font = '20px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('恭喜你，苦日子开始了。', 68, 1214);
  ctx.fillText('workmoni v2', W - 196, 1214);

  return canvas.toDataURL('image/png');
}
