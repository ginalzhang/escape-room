import { useEffect, useMemo } from 'react';
import { CanvasTexture, SRGBColorSpace } from 'three';
import { towerCalendar } from '../data/rapunzelRoom';
import { useGame } from '../game/useGame';
import { CALENDAR_STAND_RADIUS } from './movement';

function drawCalendar(showClue: boolean) {
  const page = document.createElement('canvas');
  page.width = 640;
  page.height = 448;
  const pen = page.getContext('2d');
  if (!pen) return undefined;

  pen.fillStyle = '#fff0cd';
  pen.fillRect(0, 0, page.width, page.height);
  pen.fillStyle = '#a33e39';
  pen.fillRect(0, 0, page.width, 100);
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.font = 'bold 56px Georgia';
  pen.fillStyle = '#fff8e5';
  pen.fillText(towerCalendar.month, 320, 58);

  const left = 26;
  const top = 151;
  const cellWidth = 84;
  const cellHeight = 53;
  pen.fillStyle = '#64443a';
  pen.font = 'bold 25px sans-serif';
  ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].forEach((weekday, column) => {
    pen.fillText(weekday, left + (column + 0.5) * cellWidth, 126);
  });

  pen.strokeStyle = '#bba68a';
  pen.lineWidth = 2;
  pen.font = 'bold 34px Georgia';
  for (let index = 0; index < 35; index += 1) {
    const x = left + (index % 7) * cellWidth;
    const y = top + Math.floor(index / 7) * cellHeight;
    pen.strokeRect(x, y, cellWidth, cellHeight);
    const day = index + 1;
    if (day > towerCalendar.days) continue;
    if (showClue && day === towerCalendar.clueDay) {
      pen.strokeStyle = '#ad302a';
      pen.lineWidth = 5;
      pen.beginPath();
      pen.ellipse(x + cellWidth / 2, y + cellHeight / 2, 29, 21, -0.12, 0, Math.PI * 2);
      pen.stroke();
      pen.strokeStyle = '#bba68a';
      pen.lineWidth = 2;
    }
    pen.fillText(String(day), x + cellWidth / 2, y + cellHeight / 2);
  }

  const texture = new CanvasTexture(page);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export function CalendarProp() {
  const { state } = useGame();
  const showClue = state.collectedClueIds.includes('clock-hour');
  const lifted = state.collectedItemIds.includes('brass-drawer-key');
  const texture = useMemo(() => drawCalendar(showClue), [showClue]);
  useEffect(() => () => texture?.dispose(), [texture]);

  return <group userData={{ hotspotId: 'desk-calendar' }}>
    <mesh position={[0, 0.07, 0]}>
      <cylinderGeometry args={[0.2, CALENDAR_STAND_RADIUS, 0.14, 10]} />
      <meshStandardMaterial color="#76503d" />
    </mesh>
    <mesh position={[0, 0.52, 0]}>
      <cylinderGeometry args={[0.085, 0.13, 0.9, 10]} />
      <meshStandardMaterial color="#593e34" />
    </mesh>
    <mesh position={[0, 0.97, 0]}>
      <boxGeometry args={[0.6, 0.08, 0.34]} />
      <meshStandardMaterial color="#76503d" />
    </mesh>
    <group position={[0, 1.23, 0]} rotation={[-0.22, 0, 0]}>
      <mesh>
        <boxGeometry args={[0.58, 0.42, 0.08]} />
        <meshStandardMaterial color="#553a30" />
      </mesh>
      <group position={[0, 0.196, 0.046]} rotation={[lifted ? -0.7 : 0, 0, 0]}>
        <mesh position={[0, -0.196, 0]}>
          <planeGeometry args={[0.56, 0.392]} />
          <meshBasicMaterial map={texture} color={texture ? '#ffffff' : '#fff0cd'} />
        </mesh>
      </group>
      {[-0.19, 0, 0.19].map(x => <mesh key={x} position={[x, 0.203, 0.038]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.024, 0.007, 6, 12]} />
        <meshStandardMaterial color="#ceab65" metalness={0.45} />
      </mesh>)}
    </group>
  </group>;
}
