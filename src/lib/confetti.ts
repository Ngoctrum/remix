import confetti from 'canvas-confetti';

export function fireConfetti() {
  const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 9999 };

  confetti({ ...defaults, particleCount: 50, origin: { x: 0.3, y: 0.6 } });
  confetti({ ...defaults, particleCount: 50, origin: { x: 0.7, y: 0.6 } });

  setTimeout(() => {
    confetti({
      particleCount: 30,
      angle: 60,
      spread: 55,
      origin: { x: 0 },
      colors: ['#f472b6', '#a78bfa', '#2dd4bf', '#fbbf24'],
      zIndex: 9999,
    });
    confetti({
      particleCount: 30,
      angle: 120,
      spread: 55,
      origin: { x: 1 },
      colors: ['#f472b6', '#a78bfa', '#2dd4bf', '#fbbf24'],
      zIndex: 9999,
    });
  }, 200);
}

export function fireSakuraConfetti() {
  confetti({
    particleCount: 80,
    spread: 100,
    origin: { y: 0.5 },
    colors: ['#f9a8d4', '#f472b6', '#e879f9', '#c084fc'],
    shapes: ['circle'],
    ticks: 80,
    zIndex: 9999,
  });
}
