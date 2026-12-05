# Person A handoff: Rapunzel 3D game engine

**Required experience:** the player stands inside a 3D tower room, walks with WASD or arrow keys, looks with the mouse, and aims the center reticle at a nearby prop before clicking to inspect. Person B should build the final scene toward that first-person experience. All required clues, puzzles, and the door remain on the main floor. The curved stairs and loft are now walkable, with a landing at the balcony's right end and a railing opening. The supplied cutaway tower and reference board are represented in `src/dev/TowerArchitecture.tsx` with a round room, dark arches, upper balcony, curved staircase, windows, curtains, plants, books, fireplace, round table, and patterned terracotta tile floor. `src/dev/TowerScene.tsx` adds a painted plaster mural texture. The architecture is recreated as editable Three.js geometry, not an imported 3D asset. Send the image attachment separately to a teammate in another workspace because its local path may not exist there.

The engine is a pure TypeScript state machine in `src/game/engine.ts`. The UI shares one session by wrapping its tree in `<GameProvider room={rapunzelRoom}>` and calling `useGame()` from any descendant. The public exports are in `src/game/index.ts`. Room data, including solutions, lives in `src/data/rapunzelRoom.ts`; replace its text and IDs together with the scene's hotspot mapping.

## Run it

From the project directory, run `npm install` once, then `npm run dev`. Open the local URL Vite prints (usually `http://localhost:5173/`). `npm test`, `npm run typecheck`, and `npm run build` run the checks. Refresh starts a new idle session.

On initial load, `src/dev/TowerIntro.tsx` shows the exterior tower before the escape room. Hold **Up** or **W** to walk toward Rapunzel's black braid and climb it; hold **Down** or **S** to back away or descend. Touch players can hold the on-screen arrows. At the window, advance five Rapunzel dialogue pages by click, Enter, or Space. Her ghost fades, and the playable room appears. **Skip introduction** enters the room immediately. The ten-minute timer begins only when the intro finishes or is skipped. Play Again restarts the room without replaying the intro. The dialogue portrait uses the user-supplied `public/rapunzel-pfp.png`; the window apparition uses the black-haired `public/rapunzel-portrait.svg`. Exterior geometry is authored in Three.js from the supplied tower image rather than imported as a model file.

## Public contract

`useGame()` returns `{ room, state, remainingSeconds, elapsedSeconds, availableHotspotIds, actions }`. `remainingSeconds` and `elapsedSeconds` are whole seconds. All action methods return `void`; read `state.feedback` after dispatch. `state.status` is `'idle' | 'playing' | 'won' | 'lost'`. Timestamps `startedAt`, `deadlineAt`, and `endedAt` are epoch milliseconds or `null`. `sessionId` increments on Start and Restart; use it to reset the camera and prop visuals. Progress is in `collectedClueIds`, `collectedItemIds`, `solvedPuzzleIds`, and `revealedHintIds` (all string arrays). `activeHotspotId` is the current inspection. `feedback` is `{ kind: 'info' | 'success' | 'error', message, hotspotId?, puzzleId? } | null`.

`actions` has `startGame()`, `restartGame()`, `interact(hotspotId)`, `closeInspection()`, `submitAnswer(puzzleId, answer)`, `requestHint(puzzleId)`, and `attemptEscape()`. `availableHotspotIds` lists hotspots whose inspection prerequisites are met, but you may render locked hotspots too and let `interact` explain the lock. The engine independently validates all action prerequisites. Exit inspection does not open the door; call `attemptEscape()` explicitly.

Room types are in `src/game/types.ts`: `RoomDefinition` contains `clues`, `items`, `puzzles`, `hotspots`, `exitRequirements`, and `durationSeconds`. A `Requirement` may list `solvedPuzzleIds` and `itemIds`. Each puzzle has an `answerKind` (`text` or `code`), `acceptedAnswers`, `requires`, optional rewards, and one authored `hint`. Hotspots have `kind` (`clue`, `puzzle`, or `exit`) and reference a clue or puzzle ID where applicable. No art or coordinates are in the schema.

```ts
type GameStatus = 'idle' | 'playing' | 'won' | 'lost';
type AnswerKind = 'text' | 'code';
interface Requirement { solvedPuzzleIds?: string[]; itemIds?: string[] }
interface ClueDefinition { id: string; title: string; text: string }
interface ItemDefinition { id: string; title: string; description: string }
interface PuzzleDefinition {
  id: string; title: string; prompt: string; answerKind: AnswerKind;
  acceptedAnswers: string[]; requires?: Requirement;
  rewardClueIds?: string[]; rewardItemIds?: string[];
  hint: { id: string; text: string }; successMessage: string;
}
interface HotspotDefinition {
  id: string; title: string; description: string; kind: 'clue' | 'puzzle' | 'exit';
  clueId?: string; puzzleId?: string; requires?: Requirement;
}
interface RoomDefinition {
  id: string; title: string; introduction: string; durationSeconds: number;
  clues: ClueDefinition[]; items: ItemDefinition[]; puzzles: PuzzleDefinition[];
  hotspots: HotspotDefinition[]; exitRequirements: Requirement;
  winMessage: string; loseMessage: string;
}
interface GameState {
  status: GameStatus; sessionId: number;
  startedAt: number | null; deadlineAt: number | null; endedAt: number | null;
  collectedClueIds: string[]; collectedItemIds: string[]; solvedPuzzleIds: string[];
  revealedHintIds: string[]; activeHotspotId: string | null;
  feedback: { kind: 'info' | 'success' | 'error'; message: string; hotspotId?: string; puzzleId?: string } | null;
}
```

The pure API is `createInitialState()`, `transition(room, state, event, now)`, `getRemainingSeconds(state, now)`, `getElapsedSeconds(state, now)`, and `getAvailableHotspotIds(room, state)`. `now` is epoch milliseconds. The event union in `types.ts` contains `START`, `RESTART`, `TICK`, `INTERACT`, `CLOSE_INSPECTION`, `SUBMIT_ANSWER`, `REQUEST_HINT`, and `ATTEMPT_ESCAPE` with IDs and answer strings where needed.

## Sample IDs and chain

| Step | Hotspot ID | Puzzle ID | Other IDs |
| --- | --- | --- | --- |
| Mural | `painted-mural` | — | clue `mural-symbols` |
| Chest | `dressing-table-chest` | `chest-code` | item `brass-gear`, clue `diary-page`, hint `chest-hint` |
| Diary revisit | `diary-page` | — | clue `diary-page` |
| Clock | `tower-clock` | `clock-time` | hint `clock-hint` |
| Music box | `lantern-music-box` | `music-box-riddle` | item `golden-key`, hint `music-box-hint` |
| Door | `tower-door` | — | exit |

Walkthrough: inspect mural (Sun 2, Flower 7, Lantern 4); enter `274` at chest; revisit the diary; enter `08:00` (also `8:00` or `0800`) at clock; enter `braid` (also `a braid` or `braided hair`) at music box; inspect the door and press the exit button before the ten-minute deadline. The key alone does not win. Hints and wrong answers do not change the timer. Refreshing starts at idle.

## 3D scene integration

The current room is split into `src/dev/TowerArchitecture.tsx` (reference-inspired geometry) and `src/dev/TowerScene.tsx` (interactive puzzle props and controls), mounted alongside HTML controls by `src/dev/EngineDemo.tsx` under **one** `GameProvider` in `src/App.tsx`. React Three Fiber v9 works with React 19; its scene components can call `useGame()` and see the same state as sibling HTML. Do not add a second provider inside `<Canvas>`. Map a 3D prop to the `hotspotId` from the table above. The scene's reticle raycaster picks the first unobstructed mesh within 3.2 world units, then calls `actions.interact(id)`. The HTML inspection reads `state.activeHotspotId` and `state.feedback`. `solvedPuzzleIds` changes the chest lid, clock color, and lantern appearance; `collectedItemIds` drives inventory. The exit prop opens its inspection, and the HTML exit button calls `actions.attemptEscape()`. Only `state.status === 'won'` should trigger a final door animation.

The scene uses a circular walk boundary, simple furniture collision, and level-aware stair/loft movement in `src/dev/movement.ts`. The player can approach the lower step from the main floor, follow the curved stair, walk across the loft, and descend without jumping between levels. WASD and arrow keys share the same camera-relative directions; holding both keys for one direction does not double the speed, and opposite keys cancel. Movement is frame-rate independent, diagonal-normalized, and clamps frame delta to 50 ms. Person B can replace the geometry and collision map without changing the engine. Walking and picking are enabled only while playing, pointer locked, and no inspection is open. Start/Resume explicitly requests pointer lock. Opening an inspection, Escape, losing focus, hiding the tab, or reaching an outcome releases pointer lock and clears held keys. Answer input gets focus; movement keys typed there do not move the player. Closing an inspection leaves the pointer free until the player clicks Resume. The timer continues throughout.

### Small integration example

```tsx
import { GameProvider, useGame } from '../game';
import { rapunzelRoom } from '../data/rapunzelRoom';
import { Canvas } from '@react-three/fiber';

function ChestMesh() {
  const { state, actions } = useGame();
  const open = state.solvedPuzzleIds.includes('chest-code');
  return <mesh position={[-2, 1, -2]} onClick={e => {
    e.stopPropagation();
    actions.interact('dressing-table-chest');
    document.exitPointerLock();
  }}><boxGeometry args={[1, open ? 0.5 : 1, 1]} /><meshStandardMaterial color={open ? 'goldenrod' : 'saddlebrown'} /></mesh>;
}

function Overlay() {
  const { room, state, remainingSeconds, actions } = useGame();
  const active = room.hotspots.find(h => h.id === state.activeHotspotId);
  const puzzle = room.puzzles.find(p => p.id === active?.puzzleId);
  return <aside>
    <button onClick={actions.startGame}>Start</button>
    <p>Time: {remainingSeconds}s</p>
    {active && <section>
      <h2>{active.title}</h2><p>{active.description}</p>
      {puzzle && <form onSubmit={e => {
        e.preventDefault();
        actions.submitAnswer(puzzle.id, String(new FormData(e.currentTarget).get('answer') ?? ''));
      }}><input name="answer" aria-label="Answer" /><button>Submit</button></form>}
      {active.kind === 'exit' && <button onClick={actions.attemptEscape}>Open door</button>}
      <button onClick={actions.closeInspection}>Close</button>
    </section>}
    <h2>Inventory</h2>{state.collectedItemIds.map(id => <p key={id}>{room.items.find(i => i.id === id)?.title}</p>)}
    <h2>Clues</h2>{state.collectedClueIds.map(id => <p key={id}>{room.clues.find(c => c.id === id)?.text}</p>)}
    <p role="status">{state.feedback?.message}</p>
  </aside>;
}

export function App() {
  return <GameProvider room={rapunzelRoom}>
    <Canvas><ambientLight /><ChestMesh />{/* Map the other hotspot IDs to meshes too. */}</Canvas>
    <Overlay />
  </GameProvider>;
}
```

This example shows the shared state path. The working `TowerScene` adds first-person controls, center-reticle picking, reach and occlusion checks, all six hotspot meshes, and the HTML overlay. Preserve Person B's scene if it exists when integrating; the placeholder can remain as a separate development view.

If the ten-minute timer reaches zero before the player escapes, `src/components/game/GameOutcome.tsx` displays a full-screen **You lost** ending with Rapunzel's closing story line, puzzle progress, elapsed time, and **Try again**. That button starts a fresh timed room and resets the camera and progress.

For a quick loss-screen check in the Vite development server, open `/?demoSeconds=3`, click **Skip introduction**, and wait about three seconds. Expect the loss ending, then click **Try again** to see the clock reset to `00:03`. Open `/?debug=1` for development-only object shortcut buttons in the journal; they call the same `interact` action and remain subject to engine locks. The override and shortcuts are development-only; the production room stays at 600 seconds and uses scene interactions.
