import React, { useEffect, useState } from 'react';
import { PixelIcon, type PixelIconName } from '../art/icons';
import { getPlayerAppearance } from '../art/portraits';
import { soundEngine } from '../audio/soundEngine';
import { ACTION_MAP, advanceAfterOutcome, chooseEventOption, dismissPayslipModal, performFreeTimeAction, rerollFreeTimeActions, skipActionsToEvent } from '../core/engine';
import { getVisibleChoices } from '../core/storyletScheduler';
import { getTierLabel, getTierRank } from '../core/tiers';
import { GAME_DATASET } from '../data/schema';
import type { GameSettings, GameState, MetaState } from '../core/types';
import { PayslipDialog } from './PayslipDialog';
import { PhoneModal } from './PhoneModal';
import { PixelPortrait } from './PixelPortrait';
import { PixelStage } from './PixelStage';

interface GameScreenProps {
  state: GameState;
  meta: MetaState;
  settings: GameSettings;
  onUpdateState: (next: GameState) => void;
  onUpdateSettings: (next: GameSettings) => void;
  onOpenSettings: () => void;
}

export const GameScreen: React.FC<GameScreenProps> = ({
  state,
  meta,
  settings,
  onUpdateState,
  onUpdateSettings,
  onOpenSettings,
}) => {
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [typedLen, setTypedLen] = useState(9999);

  const currentEvent = state.currentEventId
    ? GAME_DATASET.events.find((e) => e.id === state.currentEventId) ?? GAME_DATASET.events[0]
    : GAME_DATASET.events[0];

  const isMirrorGrayscale = Boolean(state.activeFlashback && state.activeFlashback.mode === 'repeat');
  const speakerNpc =
    currentEvent.speakerNpcId !== 'narrator' && currentEvent.speakerNpcId !== 'player'
      ? GAME_DATASET.npcs.find((n) => n.id === currentEvent.speakerNpcId)
      : null;

  const speakerAppearance = speakerNpc
    ? speakerNpc.appearance
    : getPlayerAppearance(state.profile.gender, state.tier, state.age);

  const speakerName = speakerNpc
    ? speakerNpc.name
    : currentEvent.speakerNpcId === 'player'
      ? state.profile.name
      : '旁白';

  const speakerRole = speakerNpc
    ? `${state.npcs[speakerNpc.id]?.currentCompanyName ?? ''} · ${state.npcs[speakerNpc.id]?.currentRole ?? speakerNpc.roleTitle}`
    : currentEvent.timeTag;

  const fullText = state.phase === 'outcome' && state.pendingOutcome ? state.pendingOutcome.resultText : currentEvent.body;
  const isReadAlready = meta.readEventIds.includes(currentEvent.id);

  useEffect(() => {
    if (state.phase === 'action') {
      setTypedLen(9999);
      return;
    }
    if (settings.textSpeed === 'instant' || (settings.skipReadEnabled && isReadAlready)) {
      setTypedLen(fullText.length);
      return;
    }
    const msPerChar = settings.textSpeed === 'slow' ? 38 : settings.textSpeed === 'fast' ? 10 : 20;
    setTypedLen(0);
    let idx = 0;
    const timer = window.setInterval(() => {
      idx += 1;
      setTypedLen(idx);
      if (idx % 3 === 0) {
        soundEngine.playTypeTick(speakerNpc?.appearance.voicePitch ?? 220);
      }
      if (idx >= fullText.length) {
        window.clearInterval(timer);
      }
    }, msPerChar);
    return () => window.clearInterval(timer);
  }, [currentEvent.id, state.phase, fullText, settings.textSpeed, settings.skipReadEnabled, isReadAlready, speakerNpc]);

  const unreadCount = state.chats.filter((c) => c.unread).length;
  const visibleChoices = getVisibleChoices(state, currentEvent);
  const shownText = fullText.slice(0, typedLen);
  const isTalking = state.phase !== 'action' && typedLen < fullText.length;

  const handleChoice = (choiceId: string) => {
    soundEngine.unlock();
    const next = chooseEventOption(state, choiceId, GAME_DATASET);
    if (next.lastSoundCue) {
      soundEngine.playCue(next.lastSoundCue as 'desk_slam' | 'message' | 'coin' | 'warning' | 'stamp' | 'boomerang');
    } else {
      soundEngine.playCue('click');
    }
    onUpdateState(next);
  };

  const handleContinue = () => {
    soundEngine.unlock();
    soundEngine.playCue('click');
    const next = advanceAfterOutcome(state, GAME_DATASET);
    if (next.pendingPayslipModal) {
      if (settings.payslipOnlyMajor && !next.pendingPayslipModal.hasMajorChange && next.pendingPayslipModal.yearEndBonus <= 0) {
        next.pendingPayslipModal = null;
      } else {
        soundEngine.playCue('coin');
      }
    }
    onUpdateState(next);
  };

  const sceneToShow = state.phase === 'action' ? (state.employed ? (state.economy.startup.active ? 'startup_office' : state.economy.housing === 'owned_apartment' ? 'family_living' : 'rental_room') : 'rental_room') : currentEvent.scene;
  const moodToShow = state.phase === 'action' ? 'night' : currentEvent.mood;

  return (
    <>
      <header className="top-bar">
        <div className="top-meta">
          <div className="top-line-1">
            <span>{state.age}岁</span>
            <span className="mono-num" style={{ color: 'var(--text-secondary)' }}>
              {state.year}.{String(state.month).padStart(2, '0')}
            </span>
            <span style={{ color: 'var(--amber)' }}>{state.tier}</span>
          </div>
          <div className="top-line-2">
            {state.employed ? state.companyName : '待业求职'} · {getTierLabel(state.tier)}
          </div>
        </div>
        <div className="top-actions">
          <button
            type="button"
            className="icon-btn"
            aria-label={`打开工作手机${unreadCount > 0 ? `，${unreadCount}条未读` : ''}`}
            onClick={() => {
              soundEngine.unlock();
              soundEngine.playCue('click');
              setPhoneOpen(true);
            }}
          >
            <PixelIcon name="phone" size={18} />
            <span style={{ fontSize: 12 }}>手机</span>
            {unreadCount > 0 && <span className="badge-dot">{unreadCount}</span>}
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label="设置与存档"
            onClick={() => {
              soundEngine.unlock();
              onOpenSettings();
            }}
          >
            <PixelIcon name="settings" size={18} />
          </button>
        </div>
      </header>

      <div className="vitals-row">
        <div className="vital-item">
          <div className="vital-label">
            <span>健康</span>
            <span className="mono-num">{state.stats.health}</span>
          </div>
          <div className="pixel-bar">
            <div
              className="pixel-bar-fill"
              style={{ width: `${state.stats.health}%`, background: state.stats.health < 35 ? 'var(--vermilion)' : 'var(--sage)' }}
            />
          </div>
        </div>
        <div className="vital-item">
          <div className="vital-label">
            <span>精神</span>
            <span className="mono-num">{state.stats.sanity}</span>
          </div>
          <div className="pixel-bar">
            <div
              className="pixel-bar-fill"
              style={{ width: `${state.stats.sanity}%`, background: state.stats.sanity < 35 ? 'var(--vermilion)' : 'var(--slate)' }}
            />
          </div>
        </div>
        <div className="cash-display" title="活期余额">
          ¥{state.economy.cash.toLocaleString()}
        </div>
      </div>

      <PixelStage
        scene={sceneToShow}
        mood={moodToShow}
        housing={state.economy.housing}
        tierRank={getTierRank(state.tier)}
        married={state.economy.married}
        hasChild={state.economy.hasChild}
        health={state.stats.health}
        sanity={state.stats.sanity}
        grayscale={isMirrorGrayscale}
        shake={state.lastShake}
        tag={state.phase === 'action' ? '下班后的自由时间' : currentEvent.timeTag}
      />

      <main className="main-panel">
        {state.phase === 'action' && (
          <>
            <div>
              <div className="action-header-row">
                <h1 style={{ margin: 0, fontSize: 16 }}>支配你的晚间与周末</h1>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span className="mono-num" style={{ color: 'var(--amber)', fontWeight: 700, fontSize: 12 }}>
                    行动点 {state.actionPointsLeft}/{state.actionPointsMax}
                  </span>
                  <button
                    type="button"
                    className="btn-ghost"
                    style={{ fontSize: 11, padding: '4px 8px', minBlockSize: 32 }}
                    disabled={state.rerollActionsLeft <= 0}
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.playCue('click');
                      onUpdateState(rerollFreeTimeActions(state));
                    }}
                  >
                    换一批 ({state.rerollActionsLeft})
                  </button>
                </div>
              </div>
              <p className="small-muted" style={{ margin: '4px 0 0' }}>
                本季可支配的 6 项安排随你的职级、家庭与处境实时刷新。
              </p>
            </div>

            {state.forcedOvertimePenalty && (
              <div className="notice-bar danger">
                当前公司推行强压大小周/996，你的 1 个周末行动点已被“义务加班”征用。
              </div>
            )}
            {state.lastActionFeedback && !state.forcedOvertimePenalty && (
              <div className="notice-bar sage">{state.lastActionFeedback}</div>
            )}

            <div className="action-grid">
              {state.availableActions.map((actId) => {
                const act = ACTION_MAP.get(actId);
                if (!act) return null;
                const alreadyDone = state.actionsTakenThisTurn.includes(act.id);
                const locked = alreadyDone || Boolean(act.requiresEmployed && !state.employed);
                return (
                  <button
                    key={act.id}
                    type="button"
                    className={`action-card ${alreadyDone ? 'done' : ''}`}
                    disabled={locked}
                    onClick={() => {
                      soundEngine.unlock();
                      soundEngine.playCue('click');
                      onUpdateState(performFreeTimeAction(state, act.id, GAME_DATASET));
                    }}
                  >
                    <div className="action-card-top">
                      <PixelIcon name={act.icon as PixelIconName} size={15} />
                      <span>{act.label}</span>
                    </div>
                    <div className="action-card-sub">{act.subtitle}</div>
                    <div className="action-card-meta">
                      <span className={`action-badge ${act.group}`}>{alreadyDone ? '本季已做' : act.badge}</span>
                      {act.moneyCost > 0 && <span className="action-cost">-¥{act.moneyCost}</span>}
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className="btn-ghost"
              style={{ marginTop: 'auto' }}
              onClick={() => {
                soundEngine.unlock();
                onUpdateState(skipActionsToEvent(state, GAME_DATASET));
              }}
            >
              跳过剩余行动点，直接进入本季事件 →
            </button>
          </>
        )}

        {(state.phase === 'event' || state.phase === 'outcome') && (
          <>
            {state.phase === 'outcome' && state.activeFlashback && (
              <section className="flashback-card" aria-label="记忆回响">
                <div className="flashback-year">
                  {state.activeFlashback.seedYear} 年 · 你 {state.activeFlashback.seedAge} 岁 · {state.activeFlashback.aggressorName}（{state.activeFlashback.aggressorRole}）
                </div>
                <div className="flashback-quote">{state.activeFlashback.seedQuote}</div>
                <div className="flashback-feeling">{state.activeFlashback.playerFeeling}</div>
              </section>
            )}

            <div className="speaker-box" onClick={() => setTypedLen(fullText.length)}>
              {currentEvent.speakerNpcId !== 'narrator' && (
                <PixelPortrait
                  appearance={speakerAppearance}
                  expression={currentEvent.speakerExpression}
                  size={64}
                  isTalking={isTalking}
                  tired={currentEvent.speakerNpcId === 'player' && (state.stats.health < 45 || state.stats.sanity < 45)}
                  alt={speakerName}
                />
              )}
              <div className="dialogue-box">
                <div className="speaker-name">
                  <span>{speakerName}</span>
                  <span className="speaker-role">{speakerRole}</span>
                </div>
                <h1 className="event-title">{currentEvent.title}</h1>
                <p className="event-body">{shownText}</p>
              </div>
            </div>

            {state.phase === 'event' && (
              <div className="choices-list">
                {visibleChoices.map((ch, idx) => (
                  <button
                    key={ch.id}
                    type="button"
                    className="choice-btn"
                    onClick={() => handleChoice(ch.id)}
                  >
                    <span className="choice-index">{idx + 1}.</span>
                    <span>{ch.text}</span>
                  </button>
                ))}
              </div>
            )}

            {state.phase === 'outcome' && state.pendingOutcome && (
              <div className="choices-list">
                {state.pendingOutcome.evidenceGained && (
                  <div className="notice-bar sage">
                    已存入手机「证据袋」：{state.pendingOutcome.evidenceGained}
                  </div>
                )}
                {state.pendingOutcome.specialNote && (
                  <div className="notice-bar">{state.pendingOutcome.specialNote}</div>
                )}
                <button type="button" className="btn-primary" onClick={handleContinue}>
                  继续
                </button>
              </div>
            )}
          </>
        )}
      </main>

      <PhoneModal
        open={phoneOpen}
        state={state}
        meta={meta}
        onUpdateState={onUpdateState}
        onClose={() => setPhoneOpen(false)}
      />

      <PayslipDialog
        payslip={state.pendingPayslipModal}
        onlyMajor={settings.payslipOnlyMajor}
        onToggleOnlyMajor={(val) => onUpdateSettings({ ...settings, payslipOnlyMajor: val })}
        onClose={() => onUpdateState(dismissPayslipModal(state))}
      />
    </>
  );
};
