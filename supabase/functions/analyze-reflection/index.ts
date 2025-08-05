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

    // Get the current user from the request
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('No authorization header');
    }

    const { data: { user }, error: userError } = await supabaseClient.auth.getUser(authHeader.replace('Bearer ', ''));
    
    if (userError || !user) {
      throw new Error('Unauthorized');
    }

    const { reflection, habitTitle, habitDescription } = await req.json();

    if (!reflection || !habitTitle) {
      throw new Error('Missing required parameters');
    }

    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
    if (!geminiApiKey) {
      throw new Error('Gemini API key not configured');
    }

    // Use Gemini to analyze reflection quality
    const prompt = `Analyze this user reflection for the eco-habit "${habitTitle}: ${habitDescription}".

User's reflection: "${reflection}"

Evaluate the reflection quality on a scale of 1-5 based on:
- Depth of thought and self-awareness (1-5)
- Specific details about their experience (1-5)
- Learning or insights gained (1-5)
- Future commitment or plans mentioned (1-5)
- Overall thoughtfulness and engagement (1-5)

Scoring guide:
- 1: Very basic, no detail or thought
- 2: Basic response with minimal detail
- 3: Good response with some insight
- 4: Thoughtful response with good detail
- 5: Excellent, insightful reflection with specific details

Calculate bonus points:
- Score 1-2: 1 bonus point
- Score 3: 3 bonus points  
- Score 4: 5 bonus points
- Score 5: 8 bonus points

Respond ONLY with a JSON object: {"score": number, "bonusPoints": number, "feedback": "encouraging message about their reflection"}`;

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
      console.error('Gemini API error:', await response.text());
      throw new Error('Failed to analyze reflection with Gemini');
    }

    const data = await response.json();
    const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!responseText) {
      throw new Error('Invalid response from Gemini API');
    }

    // Parse the JSON response from Gemini
    let analysisResult;
    try {
      analysisResult = JSON.parse(responseText);
    } catch (e) {
      console.error('Failed to parse Gemini response:', responseText);
      // Fallback: if we can't parse the response, give a neutral score
      analysisResult = { 
        score: 3, 
        bonusPoints: 3, 
        feedback: "Thank you for sharing your reflection!" 
      };
    }

    const score = Math.max(1, Math.min(5, analysisResult.score || 3));
    const bonusPoints = Math.max(1, Math.min(8, analysisResult.bonusPoints || 3));

    console.log(`Reflection analysis complete. Score: ${score}, Bonus points: ${bonusPoints}`);

    return new Response(
      JSON.stringify({
        score,
        bonusPoints,
        feedback: analysisResult.feedback || "Great reflection! Keep up the thoughtful engagement."
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in analyze-reflection function:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});