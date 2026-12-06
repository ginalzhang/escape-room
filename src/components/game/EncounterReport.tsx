import { useGame } from '../../game/useGame';

export function EncounterReport() {
  const { room, state } = useGame();
  const encounter = state.encounter, text = room.finalEncounter?.ui;
  if (!encounter || !text) return null;
  return <div className="ending-combat-report">
    {encounter.assisted && <p>{text.assistedLabel}</p>}
    <dl aria-label={text.winReport}>
      <div><dt>{text.reportLabels[1]}</dt><dd>{encounter.stats.combos}</dd></div>
      <div><dt>{text.reportLabels[2]}</dt><dd>{encounter.players[0].health} + {encounter.players[1].health}</dd></div>
      <div><dt>{text.reportLabels[3]}</dt><dd>{state.solvedPuzzleIds.length} / {room.puzzles.length}</dd></div>
    </dl>
  </div>;
}
