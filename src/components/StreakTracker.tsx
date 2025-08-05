import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Flame, Award, Leaf } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StreakDay {
  date: string;
  completed: boolean;
  isToday?: boolean;
}

interface StreakTrackerProps {
  currentStreak: number;
  streakDays: StreakDay[];
  milestoneReached?: number;
}

export const StreakTracker = ({ 
  currentStreak, 
  streakDays, 
  milestoneReached 
}: StreakTrackerProps) => {
  const getMilestoneIcon = (streak: number) => {
    if (streak >= 7) return <Award className="h-4 w-4" />;
    if (streak >= 3) return <Leaf className="h-4 w-4" />;
    return null;
  };

  const getMilestoneBadge = (milestone: number) => {
    if (milestone >= 7) return { text: "Week Champion!", color: "bg-bonus text-white" };
    if (milestone >= 3) return { text: "Eco Warrior!", color: "bg-success text-success-foreground" };
    return null;
  };

  return (
    <Card className="bg-gradient-nature shadow-eco">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <Flame className={cn(
            "h-5 w-5",
            currentStreak > 0 ? "text-primary animate-pulse-glow" : "text-muted-foreground"
          )} />
          Streak Tracker
        </CardTitle>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Current streak display */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl font-bold text-primary">{currentStreak}</span>
            <span className="text-muted-foreground">day{currentStreak !== 1 ? 's' : ''}</span>
            {getMilestoneIcon(currentStreak)}
          </div>
          
          {milestoneReached && (
            <Badge 
              className={cn(
                "animate-bounce-in",
                getMilestoneBadge(milestoneReached)?.color
              )}
            >
              {getMilestoneBadge(milestoneReached)?.text}
            </Badge>
          )}
        </div>

        {/* Visual streak calendar */}
        <div className="flex gap-1 overflow-x-auto pb-2">
          {streakDays.map((day, index) => {
            const dayNumber = new Date(day.date).getDate();
            
            return (
              <div
                key={day.date}
                className={cn(
                  "flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium transition-all duration-300",
                  day.completed 
                    ? "bg-gradient-success text-success-foreground shadow-glow animate-grow" 
                    : day.isToday 
                      ? "bg-primary/20 text-primary border-2 border-primary animate-pulse" 
                      : "bg-muted text-muted-foreground",
                  day.completed && "hover:scale-110"
                )}
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                {day.completed ? (
                  <Leaf className="h-3 w-3" />
                ) : (
                  dayNumber
                )}
              </div>
            );
          })}
        </div>

        {/* Motivational message */}
        <div className="text-center pt-2">
          {currentStreak === 0 ? (
            <p className="text-sm text-muted-foreground">Start your eco-journey today! 🌱</p>
          ) : currentStreak < 3 ? (
            <p className="text-sm text-muted-foreground">Keep going! You're building a great habit 💪</p>
          ) : currentStreak < 7 ? (
            <p className="text-sm text-primary font-medium">Amazing streak! Eco-warrior in the making! 🌿</p>
          ) : (
            <p className="text-sm text-bonus font-medium">Incredible! You're a sustainability champion! 🏆</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
};