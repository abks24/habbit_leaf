import { config } from './config';

const API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent';

export async function generateTasks() {
  try {
    const response = await fetch(`${API_URL}?key=${config.geminiApiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{
            text: "Generate 3 simple eco-friendly tasks for today"
          }]
        }]
      })
    });

    if (!response.ok) {
      throw new Error(`API request failed: ${response.status}`);
    }

    const data = await response.json();
    console.log('Gemini API response:', data); // Debug log
    return data.candidates[0].content.parts[0].text;
  } catch (error) {
    console.error('Error generating tasks:', error);
    throw error;
  }
}
