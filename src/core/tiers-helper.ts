import { getTierLabel, getTierRank, pickHigherTier } from './tiers';
import type { CareerTier, MacroCycle } from './types';

export { getTierLabel, getTierRank, pickHigherTier };

export function getTierBaseSalaryRaise(targetTier: CareerTier, macro: MacroCycle): number {
  const rank = getTierRank(targetTier);
  const macroMult = macro === 'boom' ? 1.25 : macro === 'stable' ? 1.0 : 0.7;
  let base = 0.16;
  if (targetTier === 'P2') base = 0.12;
  else if (rank === 3) base = 0.22;
  else if (rank === 4) base = 0.24;
  else if (rank === 5) base = 0.28;
  else if (rank === 6) base = 0.34;
  else if (rank === 7) base = 0.42;
  else if (rank >= 8) base = 0.48;
  return base * macroMult;
}
