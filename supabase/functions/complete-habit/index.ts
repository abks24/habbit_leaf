import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.53.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    // Get user from auth header
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      throw new Error('No authorization header')
    }

    const token = authHeader.replace('Bearer ', '')
    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    if (authError || !user) {
      throw new Error('Authentication failed')
    }

    const { habitId, withPhoto, photoUrl, reflection, validationScore, reflectionScore } = await req.json()

    if (!habitId) {
      throw new Error('Habit ID is required')
    }

    // Get habit details
    const { data: habit, error: habitError } = await supabase
      .from('habits')
      .select('*')
      .eq('id', habitId)
      .eq('user_id', user.id)
      .single()

    if (habitError || !habit) {
      throw new Error('Habit not found')
    }

    // Check if already completed today
    const today = new Date().toISOString().split('T')[0]
    const { data: existingCompletion } = await supabase
      .from('habit_completions')
      .select('*')
      .eq('habit_id', habitId)
      .eq('user_id', user.id)
      .gte('completed_at', `${today}T00:00:00.000Z`)
      .lt('completed_at', `${today}T23:59:59.999Z`)
      .single()

    if (existingCompletion) {
      throw new Error('Habit already completed today')
    }

    // Calculate points based on validation scores
    const basePoints = habit.points || (habit.is_bonus ? 20 : 10)
    const photoBonus = validationScore ? Math.floor(validationScore) : (withPhoto ? 5 : 0)
    const reflectionBonus = reflectionScore ? Math.floor(reflectionScore) : (reflection ? 2 : 0)
    const totalPoints = basePoints + photoBonus + reflectionBonus

    // Create completion record
    const { data: completion, error: completionError } = await supabase
      .from('habit_completions')
      .insert({
        user_id: user.id,
        habit_id: habitId,
        with_photo: withPhoto || false,
        photo_url: photoUrl || null,
        reflection: reflection || null,
        points_earned: totalPoints,
        validation_score: validationScore || 0
      })
      .select()
      .single()

    if (completionError) {
      throw new Error(`Error creating completion: ${completionError.message}`)
    }

    // Update user stats
    const { data: stats, error: statsError } = await supabase
      .from('user_stats')
      .select('*')
      .eq('user_id', user.id)
      .single()

    const newStats = {
      user_id: user.id,
      total_eco_points: (stats?.total_eco_points || 0) + totalPoints,
      total_habits_completed: (stats?.total_habits_completed || 0) + 1,
      current_overall_streak: await calculateStreak(supabase, user.id),
      longest_overall_streak: Math.max(
        stats?.longest_overall_streak || 0,
        await calculateStreak(supabase, user.id)
      )
    }

    if (stats) {
      await supabase
        .from('user_stats')
        .update(newStats)
        .eq('user_id', user.id)
    } else {
      await supabase
        .from('user_stats')
        .insert(newStats)
    }

    return new Response(
      JSON.stringify({ 
        success: true,
        completion,
        pointsEarned: totalPoints,
        newStreak: newStats.current_overall_streak
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Error in complete-habit function:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})

async function calculateStreak(supabase: any, userId: string): Promise<number> {
  const { data: completions } = await supabase
    .from('habit_completions')
    .select('completed_at')
    .eq('user_id', userId)
    .order('completed_at', { ascending: false })

  if (!completions || completions.length === 0) return 1

  let streak = 1
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  // Group completions by date
  const completionDates = new Set()
  completions.forEach(completion => {
    const date = new Date(completion.completed_at)
    date.setHours(0, 0, 0, 0)
    completionDates.add(date.getTime())
  })

  const sortedDates = Array.from(completionDates).sort((a, b) => b - a)
  
  for (let i = 1; i < sortedDates.length; i++) {
    const currentDate = new Date(sortedDates[i])
    const previousDate = new Date(sortedDates[i - 1])
    const dayDiff = (previousDate.getTime() - currentDate.getTime()) / (1000 * 60 * 60 * 24)
    
    if (dayDiff === 1) {
      streak++
    } else {
      break
    }
  }

  return streak
}