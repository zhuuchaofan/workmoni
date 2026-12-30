import React from 'react';
import { PixelIcon } from '../art/icons';
import { PixelStage } from './PixelStage';

interface MainMenuProps {
  hasAutoSave: boolean;
  onStartNew: () => void;
  onContinue: () => void;
  onOpenCompendium: () => void;
  onOpenSettings: () => void;
  onReplayOpening: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  hasAutoSave,
  onStartNew,
  onContinue,
  onOpenCompendium,
  onOpenSettings,
  onReplayOpening,
}) => {
  return (
    <div className="menu-screen">
      <PixelStage
        scene="late_office"
        mood="rain_night"
        housing="partition"
        tierRank={1}
        married={false}
        hasChild={false}
        health={82}
        sanity={78}
        tag="22 岁 · 32 岁 · 42 岁"
      />
      <div className="title-block">
        <h1 className="game-title">您已通过面试</h1>
        <p className="game-subtitle">恭喜你，苦日子开始了。</p>
      </div>
      <div className="menu-btns">
        <button type="button" className="btn-primary" onClick={onStartNew}>
          开始上班
        </button>
        <button type="button" disabled={!hasAutoSave} onClick={onContinue}>
          继续上班{hasAutoSave ? '' : '（暂无存档）'}
        </button>
        <button type="button" onClick={onOpenCompendium}>
          查看前世与图鉴
        </button>
        <button type="button" onClick={onOpenSettings}>
          游戏设置与存档
        </button>
        <button
          type="button"
          className="btn-ghost small-muted"
          style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 6 }}
          onClick={onReplayOpening}
        >
          <PixelIcon name="rain" size={14} />
          重看雨夜开场
        </button>
      </div>
      <p className="small-muted" style={{ textAlign: 'center', padding: '12px 18px 0', marginTop: 'auto' }}>
        22 岁觉得领导是个傻子，32 岁开始理解领导，42 岁发现自己说出来的话怎么这么耳熟。
      </p>
    </div>
  );
};
