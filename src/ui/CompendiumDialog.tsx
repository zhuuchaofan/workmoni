import React, { useEffect, useRef, useState } from 'react';
import { PixelIcon } from '../art/icons';
import { getTierLabel } from '../core/tiers';
import { GAME_DATASET } from '../data/schema';
import type { MetaState } from '../core/types';

interface CompendiumDialogProps {
  open: boolean;
  meta: MetaState;
  onClose: () => void;
}

export const CompendiumDialog: React.FC<CompendiumDialogProps> = ({ open, meta, onClose }) => {
  const ref = useRef<HTMLDialogElement | null>(null);
  const [tab, setTab] = useState<'past' | 'endings' | 'achievements'>('past');

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  const handleClose = () => {
    if (ref.current) ref.current.returnValue = '';
    onClose();
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby="compendium-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
      }}
    >
      <div className="dlg-header">
        <h1 id="compendium-dialog-title" className="dlg-title">
          <PixelIcon name="trophy" size={16} />
          前世档案与图鉴
        </h1>
        <button type="button" className="icon-btn btn-ghost" aria-label="关闭图鉴" onClick={handleClose}>
          <PixelIcon name="close" size={16} />
        </button>
      </div>
      <div className="dlg-body" style={{ maxHeight: '78dvh', overflowY: 'auto' }}>
        <div className="chip-grid">
          <button type="button" className={`chip-btn ${tab === 'past' ? 'active' : ''}`} onClick={() => setTab('past')}>
            前世履历 ({meta.pastLives.length})
          </button>
          <button type="button" className={`chip-btn ${tab === 'endings' ? 'active' : ''}`} onClick={() => setTab('endings')}>
            结局 ({meta.unlockedEndings.length}/{GAME_DATASET.endings.length})
          </button>
          <button type="button" className={`chip-btn ${tab === 'achievements' ? 'active' : ''}`} onClick={() => setTab('achievements')}>
            成就 ({meta.unlockedAchievements.length}/{GAME_DATASET.achievements.length})
          </button>
        </div>

        {tab === 'past' && (
          meta.pastLives.length === 0 ? (
            <p className="small-muted">还没有完成过一世职场生涯。你的第一份前世记录很快就会写进来。</p>
          ) : (
            meta.pastLives.map((p) => (
              <div key={p.id} className="list-card">
                <div className="notif-head">
                  <strong>{p.name} · 《{p.endingTitle}》</strong>
                  <span className="mono-num">{p.finalAge} 岁</span>
                </div>
                <div className="small-muted mono-num">
                  最高 {p.highestTier} {getTierLabel(p.highestTier)} · 净资产 ¥{Math.round(p.netWorth / 10000)}万 · 回旋镖 {p.boomerangRepeatCount}重/{p.boomerangBreakCount}破
                </div>
              </div>
            ))
          )
        )}

        {tab === 'endings' && (
          GAME_DATASET.endings.map((ed) => {
            const unlocked = meta.unlockedEndings.includes(ed.id);
            return (
              <div key={ed.id} className="list-card" style={{ opacity: unlocked ? 1 : 0.6 }}>
                <div className="notif-head">
                  <strong>
                    {unlocked ? ed.title : ed.hidden ? '？？？' : ed.title}
                  </strong>
                  <span className="small-muted">{unlocked ? '已解锁' : ed.hidden ? '隐藏' : '未解锁'}</span>
                </div>
                <div className="small-muted">{unlocked ? ed.epilogueTemplate : ed.unlockHint}</div>
              </div>
            );
          })
        )}

        {tab === 'achievements' && (
          GAME_DATASET.achievements.map((ach) => {
            const unlocked = meta.unlockedAchievements.includes(ach.id);
            return (
              <div key={ach.id} className="list-card" style={{ opacity: unlocked ? 1 : 0.6 }}>
                <div className="notif-head">
                  <strong>{unlocked ? ach.title : ach.hidden ? '隐藏成就' : ach.title}</strong>
                  <span>{unlocked ? <PixelIcon name="check" size={14} /> : <PixelIcon name="lock" size={14} />}</span>
                </div>
                <div className="small-muted">{ach.description}</div>
              </div>
            );
          })
        )}
      </div>
    </dialog>
  );
};
