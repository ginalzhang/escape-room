import type { RoomDefinition } from '../game/types';

export const towerCalendar = { month: 'JANUARY', days: 31, clueDay: 4 };

export const rapunzelRoom: RoomDefinition = {
  id: 'rapunzels-clock-tower', title: "Rapunzel's Clock Tower",
  introduction: 'Rapunzel is trapped in an enchanted clock tower. Start with the stopped wall clock and follow the clues before the final chime.',
  durationSeconds: 600,
  hintPenaltySeconds: 30,
  clues: [
    { id: 'clock-hour', title: 'Wall Clock', text: 'The hands are frozen at three o’clock. An engraving beside the 3 reads “FIRST”.' },
    { id: 'calendar-date', title: 'Desk Calendar', text: `The page reads “${towerCalendar.month} — SECOND”. The ${towerCalendar.clueDay} is circled and marked “THIRD”.` },
    { id: 'cipher-note', title: 'Cipher Note', text: 'Shift every letter BACK by 1 (B → A): D B O E M F.' },
    { id: 'exit-formula', title: 'Typewriter Slip', text: 'Hour • Month • Day • Word Length.' },
  ],
  items: [
    { id: 'brass-drawer-key', title: 'Small Brass Drawer Key', description: 'A tiny brass key that fits the top desk drawer.' },
    { id: 'oak-door-key', title: 'Heavy Oak Door Key', description: 'A heavy key that activates the door’s keypad.' },
  ],
  puzzles: [
    {
      id: 'clock-code', title: 'Wall Clock', answerKind: 'code', acceptedAnswers: ['3'],
      rewardClueIds: ['clock-hour'],
      hint: { id: 'clock-hint', text: 'The short hand tells you the hour. Count clockwise from the top of the clock.' },
      successMessage: 'A latch clicks. A tiny engraving reads “Check the calendar on the stand in the center of the room.”',
    },
    {
      id: 'lockbox-code', title: 'Bookshelf Iron Lockbox', answerKind: 'code', acceptedAnswers: ['314', '3-1-4'],
      prompt: 'A 3-dial lock holds the iron box shut. “Time starts the sequence; the calendar finishes it.”',
      rewardClueIds: ['cipher-note'],
      hint: { id: 'lockbox-hint', text: 'Start with the clock’s hour. January is the first month, and the circled day comes last.' },
      successMessage: 'The lockbox opens. Inside is a cipher note.',
    },
    {
      id: 'typewriter-word', title: 'Vintage Typewriter', answerKind: 'text',
      acceptedAnswers: ['candle', 'a candle', 'the candle'],
      requires: { solvedPuzzleIds: ['lockbox-code'] },
      prompt: 'Type the decoded 6-letter word from the lockbox to release the platen.',
      rewardItemIds: ['oak-door-key'], rewardClueIds: ['exit-formula'],
      hint: { id: 'typewriter-hint', text: 'Move each letter one step back in the alphabet. D becomes C and B becomes A.' },
      successMessage: 'The typewriter releases the Heavy Oak Door Key and prints a slip.',
    },
    {
      id: 'door-code', title: 'Heavy Oak Door', answerKind: 'code', acceptedAnswers: ['3146'],
      prompt: 'The keypad lights up. Enter the four digits from the typewriter’s formula.',
      hint: { id: 'door-hint', text: 'Use the key from the typewriter to power the keypad. Add the length of the decoded word to the lockbox sequence.' },
      successMessage: 'The keypad accepts the code and the door swings open.',
    },
  ],
  hotspots: [
    {
      id: 'wall-clock', title: 'Wall Clock', kind: 'puzzle', puzzleId: 'clock-code',
      description: 'The clock has stopped. Its short hand points at the third mark clockwise from the top.',
    },
    {
      id: 'desk-calendar', title: 'Desk Calendar', kind: 'clue', clueId: 'calendar-date',
      description: 'The paper has a loose edge beside January 4th.',
      requires: { clueIds: ['clock-hour'] },
      lockedDescription: 'Start with the wall clock.',
      hiddenItem: {
        itemId: 'brass-drawer-key', actionLabel: 'Inspect Closer',
        foundMessage: 'You lift the page and find a Small Brass Drawer Key taped underneath January 4th.',
      },
    },
    {
      id: 'desk-drawer', title: 'Locked Desk Drawer', kind: 'object',
      description: 'The top drawer is locked with a small keyhole.',
      requires: { itemIds: ['brass-drawer-key'] },
      lockedDescription: 'The top drawer is locked with a small keyhole.',
      requiredItemId: 'brass-drawer-key',
      unlockedDescription: 'The drawer slides open. A scribbled note points to the iron lockbox on the bookshelf.',
      hint: { id: 'drawer-hint', text: 'Select the Small Brass Drawer Key in your inventory, then click the drawer or use the key inside its inspection.' },
    },
    {
      id: 'iron-lockbox', title: 'Bookshelf Iron Lockbox', kind: 'puzzle', puzzleId: 'lockbox-code',
      description: 'Three brass dials sit beneath the iron lid.',
      requires: { unlockedHotspotIds: ['desk-drawer'] },
      lockedDescription: 'Search the desk drawer for a clue before trying the lockbox.',
    },
    {
      id: 'vintage-typewriter', title: 'Vintage Typewriter', kind: 'puzzle', puzzleId: 'typewriter-word',
      description: 'A brass latch holds the paper roller in place.',
      requires: { solvedPuzzleIds: ['lockbox-code'] },
      lockedDescription: 'The platen is locked. Follow the current clue first.',
    },
    {
      id: 'tower-door', title: 'Heavy Oak Door', kind: 'exit', puzzleId: 'door-code',
      referenceClueIds: ['exit-formula'],
      description: 'The keypad is dark. A heavy keyhole sits beside it.',
      requires: { solvedPuzzleIds: ['typewriter-word'] },
      lockedDescription: 'The keypad is dark. Follow the current clue first.',
      requiredItemId: 'oak-door-key',
      unlockedDescription: 'The key turns and the keypad lights up.',
    },
  ],
  exitRequirements: { solvedPuzzleIds: ['clock-code', 'lockbox-code', 'typewriter-word'], itemIds: ['oak-door-key'] },
  winMessage: 'The oak door opens. Rapunzel steps into the morning light before the final chime!',
  loseMessage: 'The final chime sounds. The tower door stays sealed, and Rapunzel’s voice fades from the window. The story can begin again.',
};

export const towerIntroDialogue = [
  'You made it inside. There’s still time. I can show you where to start.',
  'Walk with WASD or the arrow keys. Use the mouse to look and click objects to inspect them. Press Esc to free the mouse.',
  'Start with the stopped wall clock. Follow the clues and open the heavy oak door before the final chime.',
];

export const towerEnding = {
  chapter: 'The happily-ever-after',
  title: 'OMG, CONGRATS!',
  subtitle: 'YOU COMPLETED IT!',
  speaker: 'Rapunzel',
  greeting: 'You did it! Every puzzle, every clue — you found the way out! I knew you could.',
  invitation: 'Would you like to get out of the tower with me?',
  invitationNote: 'Two parachutes. One last adventure.',
  yes: 'Yes! Let’s fly',
  no: 'No, I’ll stay',
  flightChapter: 'The great escape',
  flightTitle: 'And away we go!',
  flightMessage: '“Look! The whole world is waiting for us!” — Rapunzel',
  flightDescription: 'You leap from the top of the tower. Your purple parachute opens, and Rapunzel floats beside you down to the meadow.',
  skipFlight: 'Skip to landing',
  landedTitle: 'We made it!',
  landedMessage: 'A soft landing, a new friend, and a whole world to explore. You and Rapunzel are finally free.',
  stayedTitle: 'Your story can begin again.',
  stayedMessage: 'You stay in the quiet tower as the lights fade. Your victory is still yours. Another adventure is only a click away.',
  replayQuestion: 'Ready for another adventure?',
  playAgain: 'Play Again',
  timeLabel: 'Your escape time',
  sceneDescription: 'Rapunzel returns to the top of the tower to celebrate with you as colorful confetti falls.',
};
