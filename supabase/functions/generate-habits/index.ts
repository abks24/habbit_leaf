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
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY')
    if (!geminiApiKey) {
      throw new Error('GEMINI_API_KEY is not configured')
    }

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

    const today = new Date().toISOString().split('T')[0]

    // Check if habits already exist for today
    const { data: existingHabits, error: checkError } = await supabase
      .from('habits')
      .select('*')
      .eq('user_id', user.id)
      .eq('generated_date', today)

    if (checkError) {
      throw new Error(`Error checking existing habits: ${checkError.message}`)
    }

    if (existingHabits && existingHabits.length > 0) {
      return new Response(
        JSON.stringify({ habits: existingHabits, message: 'Habits already generated for today' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Generate new habits using Gemini API
    const prompt = `Generate 4 unique, actionable eco-friendly habits for today. Each habit should be specific, achievable in a day, and environmentally beneficial. Return ONLY a JSON array with this exact format:
[
  {
    "title": "Use reusable water bottle",
    "description": "Bring your own water bottle instead of buying plastic ones",
    "category": "waste-reduction",
    "points": 10
  }
]

Categories should be one of: waste-reduction, energy-saving, transportation, water-conservation, sustainable-consumption, nature-connection.
Points should be 10-15 based on difficulty.`

    const geminiResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiApiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: prompt
          }]
        }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 1000,
        }
      })
    })

    if (!geminiResponse.ok) {
      throw new Error(`Gemini API error: ${geminiResponse.statusText}`)
    }

    const geminiData = await geminiResponse.json()
    const generatedText = geminiData.candidates[0].content.parts[0].text

    // Parse the JSON response
    let habits
    try {
      // Extract JSON from the response (remove any markdown formatting)
      const jsonMatch = generatedText.match(/\[[\s\S]*\]/)
      if (!jsonMatch) {
        throw new Error('No valid JSON found in response')
      }
      habits = JSON.parse(jsonMatch[0])
    } catch (parseError) {
      console.error('Failed to parse Gemini response:', generatedText)
      throw new Error('Failed to parse AI response')
    }

    // Save habits to database
    const habitsToInsert = habits.map((habit: any) => ({
      user_id: user.id,
      title: habit.title,
      description: habit.description,
      category: habit.category,
      points: habit.points || 10,
      generated_date: today
    }))

    const { data: savedHabits, error: insertError } = await supabase
      .from('habits')
      .insert(habitsToInsert)
      .select()

    if (insertError) {
      throw new Error(`Error saving habits: ${insertError.message}`)
    }

    return new Response(
      JSON.stringify({ habits: savedHabits, message: 'New habits generated successfully' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Error in generate-habits function:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})