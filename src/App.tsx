import { rapunzelRoom } from './data/rapunzelRoom';
import { EngineDemo } from './dev/EngineDemo';
import { GameProvider } from './game/GameProvider';

const testSeconds = import.meta.env.DEV ? Number(new URLSearchParams(window.location.search).get('demoSeconds')) : NaN;
const demoRoom = Number.isInteger(testSeconds) && testSeconds > 0 && testSeconds <= 60
  ? { ...rapunzelRoom, durationSeconds: testSeconds }
  : rapunzelRoom;

export default function App() {
  const previewBoss = import.meta.env.DEV && new URLSearchParams(window.location.search).has('boss');
  return <GameProvider room={demoRoom} previewBoss={previewBoss}><EngineDemo /></GameProvider>;
}
