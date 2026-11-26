import { useMemo } from 'react';

export default function SakuraPetals() {
  const petals = useMemo(() => 
    Array.from({ length: 12 }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * 10,
      duration: 8 + Math.random() * 12,
      size: 8 + Math.random() * 12,
    })), []);

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      {petals.map(p => (
        <div
          key={p.id}
          className="absolute animate-sakura opacity-60"
          style={{
            left: `${p.left}%`,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
            width: p.size,
            height: p.size,
          }}
        >
          <svg viewBox="0 0 20 20" fill="none">
            <path d="M10 0C10 0 13 7 10 10C7 13 0 10 0 10C0 10 7 7 10 0Z" fill="hsl(330, 80%, 75%)" fillOpacity="0.6" />
            <path d="M10 0C10 0 7 7 10 10C13 13 20 10 20 10C20 10 13 7 10 0Z" fill="hsl(330, 80%, 80%)" fillOpacity="0.4" />
          </svg>
        </div>
      ))}
    </div>
  );
}
