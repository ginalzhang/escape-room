# Rat Gothel’s basement

The final door code now opens the oak door a crack, slides the sunflower rug aside, opens a hidden hatch, and drops the players into the basement. The rug sits directly in front of the exit in the existing tower room.

## Preview

1. Open Terminal in this project folder. On first setup, run `npm install`.
2. Run `npm run dev` and open the local address it prints. Vite picks another port if its usual port is busy.
3. For a quick fight preview, add `/?boss` to that address, for example `http://localhost:5173/?boss`. This includes the rug reveal. **Skip reveal** goes straight to the controls card.
4. Click **We’re ready**. Player 1 moves with **WASD** and holds **F** to coat targets. Player 2 moves with the **arrow keys** and holds **Enter** or **/** to spark them. Tools aim at the glowing target. Both people share one keyboard; each has a separate camera.
5. For the complete game, open the address without a query string and play through the tower’s puzzles. The fight begins after the final door code.

The `?boss`, `?debug`, `?demoSeconds=4`, and `?previewEnding=1` shortcuts are available only in development. A fight preview starts with zero puzzles solved; the report keeps that real count.

## What to expect

- The walkable arena is 21.6 units wide and 12.3 units deep, twice its original floor area. Both cameras sit farther back with a wider view, and scenery stays outside the movement space. Tools reach the boss from the rear corners; warned rat formations cross the full room at their original running speed.
- **Swarm shield:** coat and spark the rats, then coat and spark Gothel’s exposed pendant. Her guard returns between hits. Repeat three times.
- **Rat hunt:** Gothel moves while rat waves cross the floor, scissor formations close, and books land on marked spots. Move out of the red warnings. After each attack, the pendant opens briefly for another combined hit.
- **Chandelier:** Gothel retreats under the chandelier. Coat its glowing chain, then spark it. Watch the chandelier fall and the basement exit open before the celebration begins.
- Each player starts with four hearts. An attack takes one heart, followed by a short protection period. Either player reaching zero ends the fight. Shooting without dodging cannot win it.
- **Escape** or **Pause** freezes combat and the tower clock. **Resume fight** continues them. Losing browser focus also pauses a running fight. Sound and camera shake can be switched off in the controls card or pause menu.
- **I’m stuck, let me out** immediately opens the original Rapunzel confetti ending. It is available before fighting, during the fight, in the pause menu, and after a boss defeat. It does not invent hits or puzzle progress.
- Winning and using the shortcut both preserve the original **Yes! Let’s fly**, **No, I’ll stay**, and **Play Again** choices. The final report includes team detonations, hearts, and puzzles. Replay clears everything and starts a fresh room.

## Check the complete flow

Use `/?debug` for development-only object buttons while testing the actual puzzle rules:

1. Solve **Wall Clock** with `3`.
2. Inspect **Desk Calendar** and choose **Inspect Closer** to find the small key.
3. Select the small key from the inventory, then inspect **Locked Desk Drawer**.
4. Open **Bookshelf Iron Lockbox** with `314`.
5. Answer **Vintage Typewriter** with `candle`.
6. Select the heavy key, inspect **Heavy Oak Door**, and enter `3146`.
7. Expect the rug/hatch reveal, all three fight phases, the falling chandelier, then the original confetti celebration.

To check health loss, start a fight and stand still. To check timer loss quickly, use `/?boss&demoSeconds=4`, skip the reveal, and start immediately. Pausing must keep that short clock still; resuming lets it expire. Both loss screens offer the story shortcut.

Run `npm test`, `npm run typecheck`, and `npm run build` before shipping.

## Where to edit

- Room dialogue, guides, labels, rug location, and fight configuration: `src/data/rapunzelRoom.ts`.
- Combat state, projectiles, damage, attack timing, and collisions: `src/game/encounter*.ts`.
- Timer, puzzle-to-fight transition, loss, win, and story shortcut: `src/game/engine.ts`.
- Rug and hatch: `src/dev/CellarEntrance.tsx`, `cellarReveal.ts`, and `BasementTransition.tsx`. The reveal reuses the real tower architecture and oak door.
- Split-screen cameras: `src/dev/BossArena.tsx`. Boss, players, rats, effects, audio, and cellar props: `src/dev/boss/`.
- Fight controls and health display: `src/dev/RatBossFight.tsx`.
- Existing celebration and parachutes: `src/dev/ending/`. Combat report: `src/components/game/EncounterReport.tsx`.

The art, textures, effects, sound synthesis, characters, room, and UI are original to this project. The two cameras share one WebGL scene. This is a local two-player keyboard game, not online multiplayer.
