import type { RefObject } from 'react';
import type { EncounterDefinition, EncounterState } from '../../game/encounterTypes';

export type CombatRef = RefObject<EncounterState>;
export interface ArenaProps {
  combat: CombatRef;
  config: EncounterDefinition;
  shake: boolean;
}
