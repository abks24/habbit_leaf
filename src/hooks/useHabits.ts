import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface Habit {
  id: string;
  title: string;
  description: string;
  category: string;
  points: number;
  generated_date: string;
  isCompleted?: boolean;
  is_bonus?: boolean;
}

export interface UserStats {
  total_eco_points: number;
  current_overall_streak: number;
  total_habits_completed: number;
}

export const useHabits = () => {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [userStats, setUserStats] = useState<UserStats>({
    total_eco_points: 0,
    current_overall_streak: 0,
    total_habits_completed: 0
  });
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const fetchTodaysHabits = async () => {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) {
        console.log('No authenticated user');
        return;
      }

      const today = new Date().toISOString().split('T')[0];

      // First try to get existing habits for today
      const { data: existingHabits, error: habitsError } = await supabase
        .from('habits')
        .select('*')
        .eq('user_id', user.user.id)
        .eq('generated_date', today);

      if (habitsError) {
        throw new Error(`Error fetching habits: ${habitsError.message}`);
      }

      if (existingHabits && existingHabits.length > 0) {
        // Check which habits are completed
        const { data: completions } = await supabase
          .from('habit_completions')
          .select('habit_id')
          .eq('user_id', user.user.id)
          .gte('completed_at', `${today}T00:00:00.000Z`)
          .lt('completed_at', `${today}T23:59:59.999Z`);

        const completedHabitIds = new Set(completions?.map(c => c.habit_id) || []);
        
        const habitsWithCompletion = existingHabits.map(habit => ({
          ...habit,
          isCompleted: completedHabitIds.has(habit.id)
        }));

        setHabits(habitsWithCompletion);
      } else {
        // Generate new habits using edge function
        const { data, error } = await supabase.functions.invoke('generate-habits');
        
        if (error) {
          throw new Error(`Error generating habits: ${error.message}`);
        }

        const generatedHabits = data.habits.map((habit: any) => ({
          ...habit,
          isCompleted: false
        }));

        setHabits(generatedHabits);
        toast({
          title: "New habits generated! 🌱",
          description: "Fresh eco-friendly challenges for today!",
        });
      }
    } catch (error) {
      console.error('Error fetching habits:', error);
      toast({
        title: "Error loading habits",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive"
      });
    }
  };

  const fetchUserStats = async () => {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) return;

      const { data: stats } = await supabase
        .from('user_stats')
        .select('*')
        .eq('user_id', user.user.id)
        .single();

      if (stats) {
        setUserStats(stats);
      }
    } catch (error) {
      console.error('Error fetching user stats:', error);
    }
  };

  const completeHabit = async (
    habitId: string, 
    withPhoto?: boolean, 
    photoUrl?: string, 
    reflection?: string,
    validationScore?: number,
    reflectionScore?: number
  ) => {
    try {
      const { data, error } = await supabase.functions.invoke('complete-habit', {
        body: {
          habitId,
          withPhoto: withPhoto || false,
          photoUrl,
          reflection,
          validationScore,
          reflectionScore
        }
      });

      if (error) {
        throw new Error(error.message);
      }

      // Update local state
      setHabits(prev => 
        prev.map(habit => 
          habit.id === habitId 
            ? { ...habit, isCompleted: true }
            : habit
        )
      );

      // Update user stats
      setUserStats(prev => ({
        ...prev,
        total_eco_points: prev.total_eco_points + data.pointsEarned,
        current_overall_streak: data.newStreak,
        total_habits_completed: prev.total_habits_completed + 1
      }));

      return {
        success: true,
        pointsEarned: data.pointsEarned,
        newStreak: data.newStreak
      };
    } catch (error) {
      console.error('Error completing habit:', error);
      toast({
        title: "Error completing habit",
        description: error instanceof Error ? error.message : "Please try again",
        variant: "destructive"
      });
      return { success: false };
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchTodaysHabits(), fetchUserStats()]);
      setLoading(false);
    };

    loadData();
  }, []);

  return {
    habits,
    userStats,
    loading,
    completeHabit,
    refreshHabits: fetchTodaysHabits,
    refreshStats: fetchUserStats
  };
};