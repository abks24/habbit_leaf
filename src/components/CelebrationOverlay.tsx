import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

interface ConfettiPiece {
  id: number;
  x: number;
  y: number;
  color: string;
  delay: number;
}

interface CelebrationOverlayProps {
  show: boolean;
  duration?: number;
  message?: string;
}

export const CelebrationOverlay = ({ 
  show, 
  duration = 2000, 
  message = "Great job!" 
}: CelebrationOverlayProps) => {
  const [confetti, setConfetti] = useState<ConfettiPiece[]>([]);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (show) {
      setVisible(true);
      
      // Generate confetti pieces
      const pieces: ConfettiPiece[] = [];
      const colors = ['hsl(var(--celebration))', 'hsl(var(--bonus))', 'hsl(var(--primary))', 'hsl(var(--success))'];
      
      for (let i = 0; i < 20; i++) {
        pieces.push({
          id: i,
          x: Math.random() * 100,
          y: Math.random() * 100,
          color: colors[Math.floor(Math.random() * colors.length)],
          delay: Math.random() * 0.5
        });
      }
      
      setConfetti(pieces);

      // Hide after duration
      const timer = setTimeout(() => {
        setVisible(false);
        setConfetti([]);
      }, duration);

      return () => clearTimeout(timer);
    }
  }, [show, duration]);

  if (!visible) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-50 flex items-center justify-center">
      {/* Confetti pieces */}
      {confetti.map((piece) => (
        <div
          key={piece.id}
          className="absolute w-3 h-3 rounded-full animate-confetti"
          style={{
            left: `${piece.x}%`,
            top: `${piece.y}%`,
            backgroundColor: piece.color,
            animationDelay: `${piece.delay}s`
          }}
        />
      ))}

      {/* Celebration message */}
      <div className="bg-gradient-success text-success-foreground px-6 py-3 rounded-full shadow-glow animate-bounce-in">
        <span className="font-bold text-lg">{message}</span>
      </div>

      {/* Additional sparkle effects */}
      <div className="absolute top-1/4 left-1/4 w-4 h-4 bg-celebration rounded-full animate-pulse-glow" />
      <div className="absolute top-1/3 right-1/4 w-3 h-3 bg-bonus rounded-full animate-pulse-glow" style={{ animationDelay: '0.3s' }} />
      <div className="absolute bottom-1/3 left-1/3 w-2 h-2 bg-primary rounded-full animate-pulse-glow" style={{ animationDelay: '0.6s' }} />
    </div>
  );
};