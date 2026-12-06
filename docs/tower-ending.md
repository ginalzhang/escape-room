# Rapunzel’s celebration ending

Solving the powered oak door’s final code reveals the basement beneath the sunflower rug. Winning the Rat Gothel fight starts this celebration. The **I’m stuck, let me out** button reaches the same ending from the fight, its pause menu, or a boss defeat.

- Rapunzel returns to the tower’s upper terrace, waves, and congratulates the player in a dialogue card. Confetti falls around her.
- **Yes! Let’s fly** starts a first-person parachute escape. The player’s canopy opens overhead, and Rapunzel glides alongside under her own parachute. After the 14-second descent, the landing screen offers **Play Again**.
- **No, I’ll stay** fades to black, then offers **Play Again**. This is still a completed game, not a loss.
- **Play Again** starts a fresh ten-minute room, with cleared clues, keys, puzzle answers, and hints.
- **Skip to landing** can finish the cinematic early. With reduced motion enabled in the operating system or browser, the flight uses a stationary view for four seconds and the confetti stays still.

## Try it

1. From the project folder, run `npm install` on first setup, then `npm run dev`.
2. Open the address printed in Terminal with `/?previewEnding=1` added, for example `http://localhost:5173/?previewEnding=1`.
3. Choose **Yes! Let’s fly**. Expect the parachute scene, a landing, and **Play Again**. Click it and expect a fresh room with `10:00` on the clock.
4. Reload the preview address and choose **No, I’ll stay**. Expect a fade to black and **Play Again**.
5. The preview is development-only. The normal game reaches the same ending after completing all puzzles, entering `3146` on the powered door keypad, and finishing the basement fight (or using its story shortcut).

## Where to edit

- All new dialogue and labels: `src/data/rapunzelRoom.ts`, under `towerEnding`.
- Choice and replay screens: `src/dev/ending/TowerEnding.tsx`.
- Flight camera, Rapunzel, and terrace: `src/dev/ending/EndingScene.tsx`.
- Parachutes, landscape, confetti, and styling: the other files in `src/dev/ending/`.
- Shared exterior tower: `src/dev/TowerExterior.tsx`, reused by both the introduction and ending.

The ending receives the completed result from `src/game/`. The boss scene unmounts when the celebration starts. The landing and stay screens include team detonations, remaining hearts, and puzzle progress; a skipped fight is identified as a story shortcut. Restart clears the encounter along with the room progress.

Run `npm test` for the game and ending tests, and `npm run build` for TypeScript and the production build.
