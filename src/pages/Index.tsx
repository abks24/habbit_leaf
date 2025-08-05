import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { HabitCard } from '@/components/HabitCard';
import { StreakTracker } from '@/components/StreakTracker';
import { EcoPointsDisplay } from '@/components/EcoPointsDisplay';
import { EnhancedCompletionModal } from '@/components/EnhancedCompletionModal';
import { CelebrationOverlay } from '@/components/CelebrationOverlay';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useHabits } from '@/hooks/useHabits';
import { useStreakData } from '@/hooks/useStreakData';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { LogOut, Star, Gift } from 'lucide-react';

const Index = () => {
  const { user, loading: authLoading, signOut } = useAuth();
  const { habits, userStats, loading, completeHabit, refreshHabits } = useHabits();
  const { streakDays, currentStreak } = useStreakData();
  const navigate = useNavigate();
  
  const [pointsEarned, setPointsEarned] = useState(0);
  const [showPointsAnimation, setShowPointsAnimation] = useState(false);
  const [showCompletionModal, setShowCompletionModal] = useState(false);
  const [completedHabitId, setCompletedHabitId] = useState<string | null>(null);
  const [selectedHabit, setSelectedHabit] = useState<any>(null);
  const [showCelebration, setShowCelebration] = useState(false);
  const [celebrationMessage, setCelebrationMessage] = useState('');
  const [bonusHabitsAvailable, setBonusHabitsAvailable] = useState(false);
  
  const { toast } = useToast();

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  const handleSignOut = async () => {
    const { error } = await signOut();
    if (error) {
      toast({
        title: "Error signing out",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleHabitComplete = async (habitId: string, withPhoto?: boolean) => {
    const habit = habits.find(h => h.id === habitId);
    if (!habit) return;

    setCompletedHabitId(habitId);
    setSelectedHabit(habit);
    setShowCompletionModal(true);
  };

  const handlePhotoUpload = (habitId: string, photo: File) => {
    // Photo upload functionality handled by the completion flow
    console.log('Photo uploaded for habit:', habitId, photo);
  };

  const handleCompletionSubmit = async (data: {
    photoUrl?: string;
    reflection?: string;
    validationScore?: number;
    reflectionScore?: number;
  }) => {
    if (!selectedHabit) return;

    const result = await completeHabit(
      selectedHabit.id, 
      !!data.photoUrl, 
      data.photoUrl, 
      data.reflection,
      data.validationScore,
      data.reflectionScore
    );
    
    if (result.success) {
      setPointsEarned(result.pointsEarned || 0);
      setShowPointsAnimation(true);
      
      // Show celebration
      setCelebrationMessage("Excellent work! You're making a real difference! 🌱");
      setShowCelebration(true);

      setTimeout(() => {
        setShowCelebration(false);
        setShowPointsAnimation(false);
        setPointsEarned(0);
      }, 3000);
      
      toast({
        title: "Habit completed! 🎉",
        description: `You earned ${result.pointsEarned} eco-points! Current streak: ${result.newStreak}`,
      });

      // Check if bonus habits should become available after this completion
      setTimeout(() => {
        checkBonusHabitsAvailability();
      }, 1000);
    }
    
    setShowCompletionModal(false);
    setCompletedHabitId(null);
    setSelectedHabit(null);
  };

  const checkBonusHabitsAvailability = async () => {
    try {
      // Check if all daily habits are completed
      const dailyHabits = habits.filter(h => !h.is_bonus);
      const completedDaily = dailyHabits.filter(h => h.isCompleted);
      
      if (dailyHabits.length > 0 && completedDaily.length === dailyHabits.length) {
        // Check if bonus habits already exist for today
        const bonusHabits = habits.filter(h => h.is_bonus);
        const shouldShowButton = bonusHabits.length === 0;
        
        setBonusHabitsAvailable(shouldShowButton);
        
        if (shouldShowButton) {
          toast({
            title: "🌟 Bonus Habits Available!",
            description: "You've completed all daily habits! Unlock bonus challenges for extra points.",
            duration: 5000,
          });
        }
      } else {
        setBonusHabitsAvailable(false);
      }
    } catch (error) {
      console.error('Error checking bonus habits:', error);
      setBonusHabitsAvailable(false);
    }
  };

  const generateBonusHabits = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('generate-bonus-habits');
      
      if (error) {
        throw new Error(error.message);
      }

      toast({
        title: "🎉 Bonus Habits Unlocked!",
        description: "Great job completing all your daily habits! New challenges await.",
      });

      // Refresh habits to show the new bonus ones
      await refreshHabits();
      setBonusHabitsAvailable(false);
    } catch (error) {
      console.error('Error generating bonus habits:', error);
      toast({
        title: "Error generating bonus habits",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive"
      });
    }
  };

  if (authLoading || loading || !user) {
    return (
      <div className="min-h-screen bg-gradient-nature flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading your eco-habits...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-nature">
      <div className="container mx-auto px-4 py-6 max-w-md space-y-6">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div className="text-center flex-1 space-y-2">
            <h1 className="text-3xl font-bold text-foreground">SustainaBuddy</h1>
            <p className="text-muted-foreground">Your daily eco-habit companion</p>
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={handleSignOut}
            className="mt-2"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>

        {/* Eco Points Display */}
        <EcoPointsDisplay 
          currentPoints={userStats.total_eco_points}
          pointsEarned={pointsEarned}
          showAnimation={showPointsAnimation}
        />

        {/* Streak Tracker */}
        <StreakTracker 
          currentStreak={currentStreak}
          streakDays={streakDays}
          milestoneReached={currentStreak >= 3 ? 3 : undefined}
        />

        {/* Bonus Habits Button */}
        {bonusHabitsAvailable && (
          <div className="text-center">
            <Button
              onClick={generateBonusHabits}
              className="bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600 text-white"
            >
              <Gift className="w-4 h-4 mr-2" />
              Unlock Bonus Habits
            </Button>
          </div>
        )}

        {/* Today's Habits */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-foreground">Today's Habits</h2>
            {habits.filter(h => h.is_bonus).length > 0 && (
              <div className="flex items-center gap-1 text-yellow-600">
                <Star className="w-4 h-4" />
                <span className="text-sm font-medium">Bonus Available</span>
              </div>
            )}
          </div>
          
          {/* Daily Habits */}
          {habits.filter(h => !h.is_bonus).map(habit => (
            <HabitCard
              key={habit.id}
              id={habit.id}
              name={habit.title}
              description={habit.description}
              isCompleted={habit.isCompleted || false}
              onComplete={handleHabitComplete}
              onPhotoUpload={handlePhotoUpload}
            />
          ))}

          {/* Bonus Habits */}
          {habits.filter(h => h.is_bonus).length > 0 && (
            <div className="space-y-4 mt-6">
              <div className="flex items-center gap-2">
                <Star className="w-5 h-5 text-yellow-500" />
                <h3 className="text-lg font-semibold text-foreground">Bonus Challenges</h3>
              </div>
              {habits.filter(h => h.is_bonus).map(habit => (
                <div key={habit.id} className="relative">
                  <div className="absolute -top-2 -right-2 z-10">
                    <div className="bg-yellow-500 text-white text-xs px-2 py-1 rounded-full font-bold">
                      BONUS
                    </div>
                  </div>
                  <HabitCard
                    id={habit.id}
                    name={habit.title}
                    description={habit.description}
                    isCompleted={habit.isCompleted || false}
                    onComplete={handleHabitComplete}
                    onPhotoUpload={handlePhotoUpload}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Daily motivation */}
        <div className="text-center p-4 bg-primary/10 rounded-lg border border-primary/20">
          <p className="text-sm text-primary font-medium">
            Every small action creates a ripple effect for our planet! 🌍
          </p>
        </div>
      </div>

      {/* Modals and Overlays */}
      <EnhancedCompletionModal
        isOpen={showCompletionModal}
        onClose={() => {
          setShowCompletionModal(false);
          setCompletedHabitId(null);
          setSelectedHabit(null);
        }}
        onSubmit={handleCompletionSubmit}
        habitTitle={selectedHabit?.title || ''}
        habitDescription={selectedHabit?.description || ''}
        isBonus={selectedHabit?.is_bonus || false}
      />

      <CelebrationOverlay
        show={showCelebration}
        message={celebrationMessage}
        duration={2000}
      />
    </div>
  );
};

export default Index;
