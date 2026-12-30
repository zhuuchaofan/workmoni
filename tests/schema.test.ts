import { describe, expect, it } from 'vitest';
import { GAME_DATASET, validateAllGameData } from '../src/data/schema';

describe('Schema 与内容库强校验', () => {
  it('全部事件、NPC、flag、回旋镖配对、结局均通过 Zod 校验且零断链', () => {
    const report = validateAllGameData(GAME_DATASET);
    if (!report.ok) {
      console.error('Schema 校验失败详情:\n' + report.errors.join('\n'));
    }
    expect(report.errors).toEqual([]);
    expect(report.ok).toBe(true);
    expect(report.counts.npcs).toBeGreaterThanOrEqual(22);
    expect(report.counts.boomerangs).toBeGreaterThanOrEqual(24);
    expect(report.counts.events).toBeGreaterThanOrEqual(180);
    expect(report.counts.endings).toBeGreaterThanOrEqual(35);
    console.log('内容库规模:', report.counts);
  });
});
