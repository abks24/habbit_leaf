import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle2, Camera, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

interface HabitCardProps {
  id: string;
  name: string;
  description?: string;
  isCompleted: boolean;
  onComplete: (id: string, withPhoto?: boolean) => void;
  onPhotoUpload?: (id: string, photo: File) => void;
}

export const HabitCard = ({ 
  id, 
  name, 
  description, 
  isCompleted, 
  onComplete, 
  onPhotoUpload 
}: HabitCardProps) => {
  const [isAnimating, setIsAnimating] = useState(false);
  const [showPhotoOption, setShowPhotoOption] = useState(false);

  const handleComplete = () => {
    if (isCompleted) return;
    
    setIsAnimating(true);
    onComplete(id);
    
    setTimeout(() => {
      setIsAnimating(false);
      setShowPhotoOption(true);
    }, 800);
  };

  const handlePhotoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && onPhotoUpload) {
      onPhotoUpload(id, file);
      setShowPhotoOption(false);
    }
  };

  return (
    <Card className={cn(
      "relative overflow-hidden transition-all duration-300 hover:shadow-eco",
      isCompleted ? "bg-gradient-success shadow-glow" : "bg-card hover:scale-[1.02]",
      isAnimating && "animate-bounce-in"
    )}>
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex-1 space-y-2">
            <h3 className={cn(
              "text-lg font-semibold transition-colors",
              isCompleted ? "text-success-foreground" : "text-card-foreground"
            )}>
              {name}
            </h3>
            {description && (
              <p className={cn(
                "text-sm",
                isCompleted ? "text-success-foreground/80" : "text-muted-foreground"
              )}>
                {description}
              </p>
            )}
          </div>
          
          <Button
            onClick={handleComplete}
            disabled={isCompleted}
            size="lg"
            variant={isCompleted ? "secondary" : "default"}
            className={cn(
              "ml-4 transition-all duration-300",
              isCompleted ? "bg-success text-success-foreground" : "hover:scale-110",
              isAnimating && "animate-pulse-glow"
            )}
          >
            <CheckCircle2 className={cn(
              "h-6 w-6",
              isCompleted && "text-success-foreground"
            )} />
          </Button>
        </div>

        {/* Photo upload option appears after completion */}
        {showPhotoOption && isCompleted && (
          <div className="mt-4 p-3 bg-accent/20 rounded-lg border border-accent animate-slide-up">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Sparkles className="h-4 w-4 text-bonus" />
                <span className="text-sm font-medium text-accent-foreground">
                  Earn +5 bonus points with a photo!
                </span>
              </div>
              <label className="cursor-pointer">
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handlePhotoUpload}
                />
                <Button size="sm" variant="outline" className="hover:bg-accent">
                  <Camera className="h-4 w-4 mr-1" />
                  Photo
                </Button>
              </label>
            </div>
          </div>
        )}

        {/* Celebration confetti overlay */}
        {isAnimating && (
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-2 left-2 w-3 h-3 bg-celebration rounded-full animate-confetti" />
            <div className="absolute top-4 right-4 w-2 h-2 bg-bonus rounded-full animate-confetti" style={{ animationDelay: '0.1s' }} />
            <div className="absolute bottom-3 left-1/2 w-2 h-2 bg-primary rounded-full animate-confetti" style={{ animationDelay: '0.2s' }} />
          </div>
        )}
      </CardContent>
    </Card>
  );
};