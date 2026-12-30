import React, { useEffect, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { createInitialGameState } from './core/engine';
import { loadAuto, loadMeta, recordCompletedLife, saveAuto, saveMeta } from './core/storage';
import { GAME_DATASET } from './data/schema';
import type { GameSettings, GameState, MetaState, PlayerProfile } from './core/types';
import { CharacterCreator } from './ui/CharacterCreator';
import { CompendiumDialog } from './ui/CompendiumDialog';
import { EndingReportScreen } from './ui/EndingReportScreen';
import { GameScreen } from './ui/GameScreen';
import { MainMenu } from './ui/MainMenu';
import { OpeningSequence } from './ui/OpeningSequence';
import { SaveSettingsDialog } from './ui/SaveSettingsDialog';

type Screen = 'opening' | 'menu' | 'creator' | 'playing' | 'ending';

function unlockAchievementsForState(meta: MetaState, state: GameState): MetaState {
  const got = new Set(meta.unlockedAchievements);
  if (state.employed) got.add('ach_first_job');
  if (state.economy.payslips.length >= 1) got.add('ach_first_payslip');
  if (state.flags.includes('flag_passed_probation')) got.add('ach_probation_pass');
  if (state.evidence.length >= 1) got.add('ach_first_evidence');
  if (state.counters.arbitrationWins >= 1) got.add('ach_evidence_win');
  if (state.counters.boomerangRepeatCount >= 1) got.add('ach_first_boomerang_repeat');
  if (state.counters.boomerangBreakCount >= 1) got.add('ach_first_boomerang_break');
  if (state.economy.housing === 'owned_apartment') got.add('ach_house_buyer');
  if (state.economy.married) got.add('ach_married');
  if (state.economy.hasChild) got.add('ach_parent');
  if (state.tier === 'M1' || state.counters.highestTier.startsWith('M')) got.add('ach_mgmt_track');
  if (state.tier === 'T3' || state.counters.highestTier.startsWith('T')) got.add('ach_expert_track');
  if (state.counters.highestTier === 'M5') got.add('ach_ceo');
  if (state.counters.highestTier === 'T5') got.add('ach_t5');
  if (state.economy.startup.active || state.counters.highestTier === 'S') got.add('ach_startup_launch');
  if (state.economy.startup.stage === 'acquired' || state.economy.startup.stage === 'ipo') got.add('ach_startup_exit');
  if (state.seenEvents.includes('ev_mid_01_xiaoyu_reunion')) got.add('ach_xiaoyu_reunion');
  if (state.age >= 35) got.add('ach_survived_35');
  if (state.counters.peakNetWorth >= 1_000_000) got.add('ach_networth_1m');
  if (state.counters.peakNetWorth >= 5_000_000) got.add('ach_networth_5m');
  if (state.endingReport?.endingIds.includes('end_hidden_awake')) got.add('ach_hidden_awake');
  if (meta.unlockedEndings.length >= 10) got.add('ach_collector_10');

  if (got.size === meta.unlockedAchievements.length) return meta;
  const next: MetaState = { ...meta, unlockedAchievements: Array.from(got) };
  saveMeta(next);
  return next;
}

export const App: React.FC = () => {
  const [meta, setMeta] = useState<MetaState>(() => loadMeta());
  const [gameState, setGameState] = useState<GameState | null>(() => loadAuto());
  const [screen, setScreen] = useState<Screen>(() => (loadAuto() ? 'menu' : 'opening'));
  const [compendiumOpen, setCompendiumOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    soundEngine.configure(meta.settings.sfxEnabled, meta.settings.rainEnabled);
  }, [meta.settings.sfxEnabled, meta.settings.rainEnabled]);

  const handleUpdateState = (next: GameState) => {
    setGameState(next);
    saveAuto(next);

    let updatedMeta = meta;
    if (next.currentEventId && !updatedMeta.readEventIds.includes(next.currentEventId)) {
      updatedMeta = {
        ...updatedMeta,
        readEventIds: [...updatedMeta.readEventIds, next.currentEventId].slice(-500),
      };
      saveMeta(updatedMeta);
    }

    updatedMeta = unlockAchievementsForState(updatedMeta, next);

    if (next.phase === 'ended' && next.endingReport) {
      const primaryDef = GAME_DATASET.endings.find((e) => e.id === next.endingReport!.primaryEndingId) ?? GAME_DATASET.endings[0];
      updatedMeta = recordCompletedLife(updatedMeta, next, next.endingReport, primaryDef.title);
      updatedMeta = unlockAchievementsForState(updatedMeta, next);
      setScreen('ending');
    }

    if (updatedMeta !== meta) setMeta(updatedMeta);
  };

  const handleUpdateSettings = (nextSettings: GameSettings) => {
    const nextMeta = { ...meta, settings: nextSettings };
    setMeta(nextMeta);
    saveMeta(nextMeta);
  };

  const handleStartProfile = (profile: PlayerProfile) => {
    soundEngine.unlock();
    const fresh = createInitialGameState(profile, GAME_DATASET);
    setGameState(fresh);
    saveAuto(fresh);
    setScreen('playing');
  };

  return (
    <div className="app-shell">
      {screen === 'opening' && (
        <OpeningSequence onFinish={() => setScreen('menu')} />
      )}

      {screen === 'menu' && (
        <MainMenu
          hasAutoSave={Boolean(gameState && gameState.phase !== 'ended')}
          onStartNew={() => { soundEngine.unlock(); setScreen('creator'); }}
          onContinue={() => {
            soundEngine.unlock();
            const latest = gameState ?? loadAuto();
            if (latest) {
              setGameState(latest);
              setScreen(latest.phase === 'ended' ? 'ending' : 'playing');
            }
          }}
          onOpenCompendium={() => setCompendiumOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onReplayOpening={() => setScreen('opening')}
        />
      )}

      {screen === 'creator' && (
        <CharacterCreator
          onConfirm={handleStartProfile}
          onCancel={() => setScreen('menu')}
        />
      )}

      {screen === 'playing' && gameState && (
        <GameScreen
          state={gameState}
          meta={meta}
          settings={meta.settings}
          onUpdateState={handleUpdateState}
          onUpdateSettings={handleUpdateSettings}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {screen === 'ending' && gameState && gameState.endingReport && (
        <EndingReportScreen
          state={gameState}
          onRestart={() => setScreen('creator')}
          onBackToMenu={() => setScreen('menu')}
        />
      )}

      <CompendiumDialog open={compendiumOpen} meta={meta} onClose={() => setCompendiumOpen(false)} />

      <SaveSettingsDialog
        open={settingsOpen}
        currentState={gameState}
        settings={meta.settings}
        onUpdateSettings={handleUpdateSettings}
        onLoadState={(loaded) => {
          setGameState(loaded);
          saveAuto(loaded);
          setScreen(loaded.phase === 'ended' ? 'ending' : 'playing');
        }}
        onDataCleared={() => {
          setGameState(null);
          setMeta(loadMeta());
          setScreen('menu');
        }}
        onReturnToMenu={screen === 'playing' || screen === 'ending' ? () => setScreen('menu') : undefined}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
};
