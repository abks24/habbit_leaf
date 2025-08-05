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

    const { imageUrl, habitDescription, habitTitle } = await req.json();

    if (!imageUrl || !habitDescription) {
      throw new Error('Missing required parameters');
    }

    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
    if (!geminiApiKey) {
      throw new Error('Gemini API key not configured');
    }

    // Fetch the image to convert to base64
    const imageResponse = await fetch(imageUrl);
    const imageArrayBuffer = await imageResponse.arrayBuffer();
    const imageBase64 = btoa(String.fromCharCode(...new Uint8Array(imageArrayBuffer)));

    // Use Gemini Vision API to validate image relevance
    const geminiResponse = await fetch(`https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${geminiApiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `Analyze this image and determine how well it relates to the habit: "${habitTitle} - ${habitDescription}". 
                
                Rate the relevance on a scale of 1-10 where:
                - 1-3: Not relevant at all (no bonus points)
                - 4-6: Somewhat relevant (partial bonus)
                - 7-8: Good relevance (good bonus)
                - 9-10: Perfect relevance (maximum bonus)
                
                Consider:
                - Does the image directly show the habit being performed?
                - Does it show the result or outcome of the habit?
                - Is it contextually related to the habit's purpose?
                - Is the image quality good enough to verify the activity?
                
                Respond with ONLY a JSON object in this format: {"score": number, "reasoning": "brief explanation"}`
              },
              {
                inlineData: {
                  mimeType: "image/jpeg",
                  data: imageBase64
                }
              }
            ]
          }
        ]
      })
    });

    if (!geminiResponse.ok) {
      console.error('Gemini API error:', await geminiResponse.text());
      throw new Error('Failed to validate image with Gemini');
    }

    const geminiData = await geminiResponse.json();
    const responseText = geminiData.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!responseText) {
      throw new Error('Invalid response from Gemini API');
    }

    // Parse the JSON response from Gemini
    let validationResult;
    try {
      validationResult = JSON.parse(responseText);
    } catch (e) {
      console.error('Failed to parse Gemini response:', responseText);
      // Fallback: if we can't parse the response, give a neutral score
      validationResult = { score: 5, reasoning: "Unable to analyze image properly" };
    }

    const score = Math.max(1, Math.min(10, validationResult.score || 5));
    
    // Calculate bonus points based on score
    let bonusPoints = 0;
    if (score >= 7) bonusPoints = 10;
    else if (score >= 4) bonusPoints = 5;
    else bonusPoints = 1;

    console.log(`Image validation complete. Score: ${score}, Bonus points: ${bonusPoints}`);

    return new Response(
      JSON.stringify({
        score,
        bonusPoints,
        reasoning: validationResult.reasoning || "Image analyzed successfully"
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in validate-image function:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});