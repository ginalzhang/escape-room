# Escape room project rules

- This is a browser-based, first-person 3D escape room game. Use the existing TypeScript, React, Three.js, React Three Fiber, and Vite setup.
- To preview the game, run `npm install` from the project folder on first setup, then run `npm run dev`. Open the local address printed in Terminal.
- Keep the tower's room content in `src/data/rapunzelRoom.ts`, including object descriptions, clues, puzzle prompts, answers, hints, and player-facing room text. Keep the engine independent of any particular room. Keep 3D props in the scene and connect interactive props to room data using matching hotspot IDs.
- Person A owns game state, inventory, the timer, win and loss behavior, puzzle logic, and engine tests. The engine lives in `src/game/`.
- Person B owns room themes, puzzle and riddle writing, visuals, sound, and UI polish. The current tower scene and props live in `src/dev/TowerArchitecture.tsx` and `src/dev/TowerScene.tsx`. Keep added media assets in `assets/`.
- Use one branch per person for game development, make small commits, and merge to `main` at the end of each phase. Coordinate changes that touch both engine and room or UI files.
- Keep files small and simple. The project owner is new to coding, so explain every change in plain English. Give exact steps to test it and say what to expect.
