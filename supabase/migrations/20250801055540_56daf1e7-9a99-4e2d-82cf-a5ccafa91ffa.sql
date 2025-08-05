-- Create storage bucket for habit photos
INSERT INTO storage.buckets (id, name, public) VALUES ('habit-photos', 'habit-photos', true);

-- Create storage policies for habit photos
CREATE POLICY "Users can view all habit photos" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'habit-photos');

CREATE POLICY "Users can upload their own habit photos" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'habit-photos' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update their own habit photos" 
ON storage.objects 
FOR UPDATE 
USING (bucket_id = 'habit-photos' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own habit photos" 
ON storage.objects 
FOR DELETE 
USING (bucket_id = 'habit-photos' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Add new fields to existing tables
ALTER TABLE habits ADD COLUMN is_bonus BOOLEAN DEFAULT false;
ALTER TABLE habit_completions ADD COLUMN validation_score INTEGER DEFAULT 0;

-- Create user_achievements table
CREATE TABLE public.user_achievements (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  achievement_type TEXT NOT NULL,
  achievement_name TEXT NOT NULL,
  description TEXT,
  earned_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  points_awarded INTEGER DEFAULT 0
);

-- Enable RLS on user_achievements
ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;

-- Create policies for user_achievements
CREATE POLICY "Users can view their own achievements" 
ON public.user_achievements 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own achievements" 
ON public.user_achievements 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Add streak_type to user_streaks
ALTER TABLE user_streaks ADD COLUMN streak_type TEXT DEFAULT 'basic';