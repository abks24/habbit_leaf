import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface StreakDay {
  date: string;
  completed: boolean;
  isToday?: boolean;
}

export const useStreakData = () => {
  const [streakDays, setStreakDays] = useState<StreakDay[]>([]);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchStreakData = async () => {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) return;

      // Get last 7 days of completions
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(endDate.getDate() - 6);

      const { data: completions } = await supabase
        .from('habit_completions')
        .select('completed_at')
        .eq('user_id', user.user.id)
        .gte('completed_at', startDate.toISOString())
        .lte('completed_at', endDate.toISOString());

      // Create streak data for last 7 days
      const streakData: StreakDay[] = [];
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // Group completions by date
      const completionDates = new Set();
      completions?.forEach(completion => {
        const date = new Date(completion.completed_at);
        date.setHours(0, 0, 0, 0);
        completionDates.add(date.toISOString().split('T')[0]);
      });

      for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        date.setHours(0, 0, 0, 0);
        
        const dateString = date.toISOString().split('T')[0];
        const isToday = date.getTime() === today.getTime();
        
        streakData.push({
          date: dateString,
          completed: completionDates.has(dateString),
          isToday
        });
      }

      setStreakDays(streakData);

      // Get current streak from user stats
      const { data: stats } = await supabase
        .from('user_stats')
        .select('current_overall_streak')
        .eq('user_id', user.user.id)
        .single();

      setCurrentStreak(stats?.current_overall_streak || 0);
    } catch (error) {
      console.error('Error fetching streak data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStreakData();
  }, []);

  return {
    streakDays,
    currentStreak,
    loading,
    refreshStreakData: fetchStreakData
  };
};