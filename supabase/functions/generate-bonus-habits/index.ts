import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    );

    // Get the current user
    const { data: { user } } = await supabaseClient.auth.getUser();
    
    if (!user) {
      throw new Error('Unauthorized');
    }

    // Check if user has completed all daily habits
    const today = new Date().toISOString().split('T')[0];
    
    const { data: todayHabits } = await supabaseClient
      .from('habits')
      .select('id')
      .eq('user_id', user.id)
      .eq('generated_date', today)
      .eq('is_bonus', false);

    const { data: completedHabits } = await supabaseClient
      .from('habit_completions')
      .select('habit_id')
      .eq('user_id', user.id)
      .gte('completed_at', `${today}T00:00:00`)
      .lte('completed_at', `${today}T23:59:59`);

    const completedHabitIds = new Set(completedHabits?.map(c => c.habit_id) || []);
    const allDailyCompleted = todayHabits?.every(h => completedHabitIds.has(h.id)) || false;

    if (!allDailyCompleted) {
      return new Response(
        JSON.stringify({ error: 'Complete all daily habits first to unlock bonus habits' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if bonus habits already generated today
    const { data: existingBonus } = await supabaseClient
      .from('habits')
      .select('id')
      .eq('user_id', user.id)
      .eq('generated_date', today)
      .eq('is_bonus', true);

    if (existingBonus && existingBonus.length > 0) {
      return new Response(
        JSON.stringify({ message: 'Bonus habits already generated for today', habits: existingBonus }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
    if (!geminiApiKey) {
      throw new Error('Gemini API key not configured');
    }

    // Get user's previous habits for context
    const { data: recentHabits } = await supabaseClient
      .from('habits')
      .select('title, description, category')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(10);

    const habitContext = recentHabits?.map(h => `${h.title}: ${h.description}`).join('\n') || '';

    // Generate bonus habits using Gemini
    const prompt = `Based on the user's recent eco-habits, generate 3 challenging bonus eco-habits for today that are:

1. More advanced or challenging than typical daily habits
2. Build upon their existing sustainable practices
3. Require more effort but offer greater environmental impact
4. Can be completed in a single day
5. Are specific and measurable

Recent user habits for context:
${habitContext}

Categories to consider: Energy Conservation, Water Conservation, Waste Reduction, Sustainable Transportation, Sustainable Eating, Green Purchasing, Nature Connection

For each habit, provide:
- A clear, actionable title (max 50 characters)
- A detailed description explaining how to complete it (max 200 characters)
- Appropriate category from the list above
- Point value (15-25 points based on difficulty)

Format as JSON array:
[
  {
    "title": "habit title",
    "description": "detailed description",
    "category": "category name",
    "points": number
  }
]`;

    const response = await fetch(`https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${geminiApiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }]
      })
    });

    if (!response.ok) {
      throw new Error('Failed to generate bonus habits');
    }

    const data = await response.json();
    const generatedText = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!generatedText) {
      throw new Error('No content generated');
    }

    // Parse the generated habits
    let bonusHabits;
    try {
      const jsonMatch = generatedText.match(/\[[\s\S]*\]/);
      bonusHabits = JSON.parse(jsonMatch[0]);
    } catch (e) {
      console.error('Failed to parse generated habits:', generatedText);
      throw new Error('Failed to parse generated bonus habits');
    }

    // Insert bonus habits into database
    const habitsToInsert = bonusHabits.map((habit: any) => ({
      user_id: user.id,
      title: habit.title,
      description: habit.description,
      category: habit.category,
      points: habit.points,
      generated_date: today,
      is_bonus: true
    }));

    const { data: insertedHabits, error } = await supabaseClient
      .from('habits')
      .insert(habitsToInsert)
      .select();

    if (error) {
      console.error('Error inserting bonus habits:', error);
      throw new Error('Failed to save bonus habits');
    }

    // Award achievement for unlocking bonus habits
    await supabaseClient
      .from('user_achievements')
      .insert({
        user_id: user.id,
        achievement_type: 'bonus_unlock',
        achievement_name: 'Bonus Habits Unlocked',
        description: 'Completed all daily habits and unlocked bonus challenges',
        points_awarded: 25
      });

    console.log(`Generated ${insertedHabits.length} bonus habits for user ${user.id}`);

    return new Response(
      JSON.stringify({ 
        message: 'Bonus habits generated successfully!',
        habits: insertedHabits,
        achievement: 'Bonus Habits Unlocked - 25 bonus points!'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in generate-bonus-habits function:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});