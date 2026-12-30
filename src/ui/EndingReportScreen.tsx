import React, { useMemo } from 'react';
import { PixelIcon } from '../art/icons';
import { renderEndingPosterDataUrl } from '../art/posterExporter';
import { getTierLabel } from '../core/tiers';
import { GAME_DATASET } from '../data/schema';
import type { GameState } from '../core/types';

interface EndingReportScreenProps {
  state: GameState;
  onRestart: () => void;
  onBackToMenu: () => void;
}

export const EndingReportScreen: React.FC<EndingReportScreenProps> = ({
  state,
  onRestart,
  onBackToMenu,
}) => {
  const report = state.endingReport!;
  const primary = GAME_DATASET.endings.find((e) => e.id === report.primaryEndingId) ?? GAME_DATASET.endings[0];

  const posterUrl = useMemo(() => {
    try {
      return renderEndingPosterDataUrl(state, report, primary, GAME_DATASET.endings);
    } catch {
      return '';
    }
  }, [state, report, primary]);

  const downloadPoster = () => {
    if (!posterUrl) return;
    const a = document.createElement('a');
    a.href = posterUrl;
    a.download = `您已通过面试-${state.profile.name}-${primary.title}.png`;
    a.click();
  };

  return (
    <div className="main-panel" style={{ gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
        <div>
          <div className="small-muted">人生结算报告 · {report.finalYear}.{String(report.finalMonth).padStart(2, '0')}</div>
          <h1 style={{ margin: '4px 0', fontSize: 22, color: 'var(--amber)' }}>{primary.title}</h1>
          <div className="small-muted">{primary.subtitle}</div>
        </div>
        <span className="ending-stamp">{primary.stampText}</span>
      </div>

      <div className="chip-grid">
        {report.endingIds.map((id) => {
          const def = GAME_DATASET.endings.find((e) => e.id === id);
          if (!def) return null;
          return (
            <span key={id} style={{ border: '1px solid var(--border-subtle)', padding: '3px 8px', fontSize: 11, background: 'var(--bg-panel)' }}>
              {def.title}
            </span>
          );
        })}
      </div>

      <div className="notice-bar">{report.roastComment}</div>

      <div className="stats-2col">
        <div className="stat-cell">
          <div className="stat-cell-label">最终年龄 / 最高职位</div>
          <div className="stat-cell-val">{report.finalAge}岁 · {report.highestTier} {getTierLabel(report.highestTier)}</div>
        </div>
        <div className="stat-cell">
          <div className="stat-cell-label">工作年限</div>
          <div className="stat-cell-val">{report.workYears} 年</div>
        </div>
        <div className="stat-cell">
          <div className="stat-cell-label">累计收入</div>
          <div className="stat-cell-val">¥{Math.round(report.totalIncome / 10000)}万</div>
        </div>
        <div className="stat-cell">
          <div className="stat-cell-label">最终净资产</div>
          <div className="stat-cell-val">¥{Math.round(report.netWorth / 10000)}万</div>
        </div>
        <div className="stat-cell">
          <div className="stat-cell-label">累计加班</div>
          <div className="stat-cell-val">{report.overtimeHours} 小时</div>
        </div>
        <div className="stat-cell">
          <div className="stat-cell-label">换公司 / 被裁</div>
          <div className="stat-cell-val">{report.companyChanges} 次 / {report.layoffCount} 次</div>
        </div>
        <div className="stat-cell">
          <div className="stat-cell-label">帮过 / 辜负</div>
          <div className="stat-cell-val">{report.helpedCount} 人 / {report.betrayedCount} 人</div>
        </div>
        <div className="stat-cell">
          <div className="stat-cell-label">回旋镖（重演/破局）</div>
          <div className="stat-cell-val">{report.boomerangRepeatCount} / {report.boomerangBreakCount}</div>
        </div>
      </div>

      <div className="list-card">
        <div className="small-muted">同事评价：{report.peerQuote}</div>
        <div className="small-muted">下属评价：{report.subordinateQuote}</div>
        <div className="small-muted">错过家庭重要时刻：{report.missedFamilyMoments} 次</div>
      </div>

      {posterUrl && (
        <div className="list-card" style={{ alignItems: 'center' }}>
          <div className="small-muted" style={{ alignSelf: 'flex-start' }}>结局分享海报（手机可长按保存）</div>
          <img src={posterUrl} alt="结局结算海报" style={{ width: '100%', maxWidth: 260, border: '1px solid var(--border-subtle)' }} />
          <button type="button" className="btn-primary" style={{ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }} onClick={downloadPoster}>
            <PixelIcon name="download" size={16} />
            下载 PNG 结局海报
          </button>
        </div>
      )}

      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" className="btn-ghost" style={{ flex: 1 }} onClick={onBackToMenu}>
          返回主菜单
        </button>
        <button type="button" className="btn-primary" style={{ flex: 1 }} onClick={onRestart}>
          重新上班
        </button>
      </div>
    </div>
  );
};
