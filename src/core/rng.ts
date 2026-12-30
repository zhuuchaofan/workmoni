/**
 * 可序列化种子 PRNG (Mulberry32)
 * 状态本身只是一个 uint32，可直接随 GameState 存入 JSON，保证回放与测试 100% 可复现。
 */
export interface RngStep<T> {
  state: number;
  value: T;
}

export function normalizeSeed(seed: number): number {
  return (seed >>> 0) || 0x9e3779b9;
}

export function nextFloat(rngState: number): RngStep<number> {
  let t = (rngState + 0x6d2b79f5) | 0;
  const nextState = t >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { state: nextState, value };
}

export function nextInt(rngState: number, min: number, max: number): RngStep<number> {
  if (max <= min) return { state: rngState, value: min };
  const step = nextFloat(rngState);
  return {
    state: step.state,
    value: min + Math.floor(step.value * (max - min + 1)),
  };
}

export function chance(rngState: number, probability: number): RngStep<boolean> {
  if (probability <= 0) return { state: rngState, value: false };
  if (probability >= 1) return { state: rngState, value: true };
  const step = nextFloat(rngState);
  return { state: step.state, value: step.value < probability };
}

export function pick<T>(rngState: number, items: readonly T[]): RngStep<T> {
  if (items.length === 0) {
    throw new Error('Cannot pick from an empty array');
  }
  if (items.length === 1) {
    return { state: rngState, value: items[0] };
  }
  const step = nextInt(rngState, 0, items.length - 1);
  return { state: step.state, value: items[step.value] };
}

export function weightedPick<T>(
  rngState: number,
  items: readonly T[],
  weightFn: (item: T) => number,
): RngStep<T> {
  if (items.length === 0) {
    throw new Error('Cannot weightedPick from an empty array');
  }
  let total = 0;
  const weights = items.map((item) => {
    const w = Math.max(0, weightFn(item));
    total += w;
    return w;
  });
  if (total <= 0) {
    return pick(rngState, items);
  }
  const step = nextFloat(rngState);
  let cursor = step.value * total;
  for (let i = 0; i < items.length; i++) {
    cursor -= weights[i];
    if (cursor <= 0) {
      return { state: step.state, value: items[i] };
    }
  }
  return { state: step.state, value: items[items.length - 1] };
}

export function createRng(seed: number) {
  let state = normalizeSeed(seed);
  return {
    getState: () => state,
    float: () => {
      const s = nextFloat(state);
      state = s.state;
      return s.value;
    },
    int: (min: number, max: number) => {
      const s = nextInt(state, min, max);
      state = s.state;
      return s.value;
    },
    chance: (p: number) => {
      const s = chance(state, p);
      state = s.state;
      return s.value;
    },
    pick: <T>(items: readonly T[]) => {
      const s = pick(state, items);
      state = s.state;
      return s.value;
    },
    weightedPick: <T>(items: readonly T[], weightFn: (item: T) => number) => {
      const s = weightedPick(state, items, weightFn);
      state = s.state;
      return s.value;
    },
  };
}
