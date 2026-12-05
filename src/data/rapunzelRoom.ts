import type { RoomDefinition } from '../game/types';

export const rapunzelRoom: RoomDefinition = {
  id: 'rapunzels-clock-tower', title: "Rapunzel's Clock Tower",
  introduction: 'Rapunzel is trapped in an enchanted clock tower. Restore its mechanism and unlock the tower door before the final chime.',
  durationSeconds: 600,
  clues: [
    { id: 'mural-symbols', title: 'Painted mural', text: 'The painted symbols are labeled: Sun = 2, Flower = 7, Lantern = 4.' },
    { id: 'diary-page', title: 'Diary page', text: '“The tower wakes at eight in the morning: minute hand at twelve, hour hand at eight.”' },
  ],
  items: [
    { id: 'brass-gear', title: 'Brass gear', description: 'A small gear that fits the tower clock. It is fitted automatically when you solve the clock.' },
    { id: 'golden-key', title: 'Golden key', description: 'A warm golden key for the tower door.' },
  ],
  puzzles: [
    { id: 'chest-code', title: 'Dressing-table chest', prompt: '“From sunrise, to blossom, to lantern light.” Enter the three-digit code.',
      answerKind: 'code', acceptedAnswers: ['274'], rewardItemIds: ['brass-gear'], rewardClueIds: ['diary-page'],
      hint: { id: 'chest-hint', text: 'Read the mural in the order the inscription names: sun, flower, lantern.' },
      successMessage: 'The chest opens! Inside are a brass gear and a diary page.' },
    { id: 'clock-time', title: 'Tower clock', prompt: 'The gear fits into place. What waking time should the clock show?',
      answerKind: 'code', acceptedAnswers: ['08:00', '8:00', '0800'],
      requires: { solvedPuzzleIds: ['chest-code'], itemIds: ['brass-gear'] },
      hint: { id: 'clock-hint', text: 'The diary says eight in the morning, with the minute hand at twelve.' },
      successMessage: 'The clock begins to turn, and a lantern music box glows nearby.' },
    { id: 'music-box-riddle', title: 'Lantern music box',
      prompt: '“Three strands of Rapunzel’s hair, woven into one, form the rope her visitor climbs. What is this woven hair called?”',
      answerKind: 'text', acceptedAnswers: ['braid', 'a braid', 'braided hair'],
      requires: { solvedPuzzleIds: ['clock-time'] }, rewardItemIds: ['golden-key'],
      hint: { id: 'music-box-hint', text: 'Think of the name for hair woven from three strands.' },
      successMessage: 'A golden key tumbles out of the music box. The tower door awaits.' },
  ],
  hotspots: [
    { id: 'painted-mural', title: 'Painted mural', description: 'Sun, flower, and lantern symbols dance across the wall.', kind: 'clue', clueId: 'mural-symbols' },
    { id: 'dressing-table-chest', title: 'Dressing-table chest', description: 'Its inscription reads, “From sunrise, to blossom, to lantern light.”', kind: 'puzzle', puzzleId: 'chest-code' },
    { id: 'diary-page', title: 'Diary page', description: 'The page from the chest can be read again.', kind: 'clue', clueId: 'diary-page', requires: { solvedPuzzleIds: ['chest-code'] } },
    { id: 'tower-clock', title: 'Tower clock', description: 'A gear-shaped space waits in its mechanism.', kind: 'puzzle', puzzleId: 'clock-time', requires: { solvedPuzzleIds: ['chest-code'], itemIds: ['brass-gear'] } },
    { id: 'lantern-music-box', title: 'Lantern music box', description: 'A verse is carved around its little lantern.', kind: 'puzzle', puzzleId: 'music-box-riddle', requires: { solvedPuzzleIds: ['clock-time'] } },
    { id: 'tower-door', title: 'Tower door', description: 'An ornate lock guards the way out. Try the door when your work is done.', kind: 'exit' },
  ],
  exitRequirements: { solvedPuzzleIds: ['chest-code', 'clock-time', 'music-box-riddle'], itemIds: ['golden-key'] },
  winMessage: 'The golden key turns. Rapunzel steps into the morning light, free before the final chime!',
  loseMessage: 'The final chime sounds. The tower door stays sealed, and Rapunzel’s voice fades from the window. The story can begin again.',
};
