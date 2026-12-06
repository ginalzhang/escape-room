import type { CSSProperties } from 'react';

const colors = ['#f3c84e', '#f48cae', '#a88bdb', '#7cc9b1', '#fff1c6', '#e69b63'];
const pieces = Array.from({ length: 150 }, (_, index) => ({
  left: `${(index * 61.803) % 100}%`,
  backgroundColor: colors[index % colors.length],
  width: `${6 + index % 5}px`,
  height: `${8 + index % 9}px`,
  animationDuration: `${4 + index % 6 * 0.53}s`,
  animationDelay: `${-(index % 31) * 0.23}s`,
  '--drift': `${(index % 7 - 3) * 32}px`,
  '--spin': `${index % 2 ? 740 : -610}deg`,
  '--confetti-position': (index * 0.61803) % 1,
}) as CSSProperties);

export function Confetti() {
  return <div className="ending-confetti" aria-hidden="true">
    {pieces.map((style, index) => <i key={index} style={style} />)}
  </div>;
}
