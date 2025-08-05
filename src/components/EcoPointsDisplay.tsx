import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Coins, TrendingUp, Star } from 'lucide-react';
import { cn } from '@/lib/utils';

interface EcoPointsDisplayProps {
  currentPoints: number;
  pointsEarned?: number;
  showAnimation?: boolean;
}

export const EcoPointsDisplay = ({ 
  currentPoints, 
  pointsEarned = 0, 
  showAnimation = false 
}: EcoPointsDisplayProps) => {
  const [displayPoints, setDisplayPoints] = useState(currentPoints);
  const [animatingPoints, setAnimatingPoints] = useState<number[]>([]);

  useEffect(() => {
    if (showAnimation && pointsEarned > 0) {
      // Animate points earned
      setAnimatingPoints([pointsEarned]);
      
      // Count up animation
      const startPoints = currentPoints - pointsEarned;
      const duration = 1000;
      const steps = 30;
      const increment = pointsEarned / steps;
      
      let currentStep = 0;
      const timer = setInterval(() => {
        currentStep++;
        setDisplayPoints(Math.round(startPoints + (increment * currentStep)));
        
        if (currentStep >= steps) {
          clearInterval(timer);
          setDisplayPoints(currentPoints);
          setAnimatingPoints([]);
        }
      }, duration / steps);

      return () => clearInterval(timer);
    } else {
      setDisplayPoints(currentPoints);
    }
  }, [currentPoints, pointsEarned, showAnimation]);

  const getPointsTier = (points: number) => {
    if (points >= 1000) return { name: "Eco Legend", color: "text-bonus", icon: Star };
    if (points >= 500) return { name: "Green Guardian", color: "text-primary", icon: TrendingUp };
    if (points >= 100) return { name: "Eco Friend", color: "text-success", icon: Coins };
    return { name: "New Sprout", color: "text-muted-foreground", icon: Coins };
  };

  const tier = getPointsTier(currentPoints);
  const TierIcon = tier.icon;

  return (
    <Card className="bg-gradient-primary shadow-glow">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative">
              <Coins className="h-8 w-8 text-primary-foreground" />
              {showAnimation && (
                <div className="absolute -top-1 -right-1 animate-pulse-glow">
                  <div className="w-3 h-3 bg-celebration rounded-full" />
                </div>
              )}
            </div>
            
            <div>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold text-primary-foreground">
                  {displayPoints.toLocaleString()}
                </span>
                <span className="text-primary-foreground/80 text-sm">Eco Points</span>
              </div>
              
              <div className="flex items-center gap-1 mt-1">
                <TierIcon className={cn("h-3 w-3", tier.color)} />
                <span className={cn("text-xs font-medium", tier.color)}>
                  {tier.name}
                </span>
              </div>
            </div>
          </div>

          {/* Animated points earned */}
          {animatingPoints.map((points, index) => (
            <div
              key={index}
              className="absolute right-4 top-4 animate-slide-up text-celebration font-bold text-lg"
              style={{ animationDelay: `${index * 0.2}s` }}
            >
              +{points}
            </div>
          ))}
        </div>

        {/* Progress to next tier */}
        <div className="mt-3 space-y-1">
          <div className="flex justify-between text-xs text-primary-foreground/70">
            <span>Progress to next tier</span>
            <span>
              {currentPoints >= 1000 ? "Max tier!" : 
               currentPoints >= 500 ? `${1000 - currentPoints} to Eco Legend` :
               currentPoints >= 100 ? `${500 - currentPoints} to Green Guardian` :
               `${100 - currentPoints} to Eco Friend`}
            </span>
          </div>
          <div className="w-full bg-primary-foreground/20 rounded-full h-2">
            <div 
              className="bg-primary-foreground h-2 rounded-full transition-all duration-1000 ease-out"
              style={{ 
                width: currentPoints >= 1000 ? "100%" :
                       currentPoints >= 500 ? `${((currentPoints - 500) / 500) * 100}%` :
                       currentPoints >= 100 ? `${((currentPoints - 100) / 400) * 100}%` :
                       `${(currentPoints / 100) * 100}%`
              }}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};