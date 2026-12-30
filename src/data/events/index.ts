import type { StoryEvent } from '../../core/types';
import { ONBOARDING_EVENTS } from './onboarding';
import { JUNIOR_EVENTS } from './junior';
import { MID_MGMT_EXPERT_EVENTS } from './midMgmtExpert';
import { EXECUTIVE_EVENTS } from './executive';
import { STARTUP_EVENTS } from './startup';
import { LIFE_EVENTS } from './life';
import { BOOMERANG_MIRROR_EVENTS } from './boomerangMirrors';

export const ALL_EVENTS: readonly StoryEvent[] = [
  ...ONBOARDING_EVENTS,
  ...JUNIOR_EVENTS,
  ...MID_MGMT_EXPERT_EVENTS,
  ...EXECUTIVE_EVENTS,
  ...STARTUP_EVENTS,
  ...LIFE_EVENTS,
  ...BOOMERANG_MIRROR_EVENTS,
];
