export const config = {
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL,
  supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY,
  geminiApiKey: import.meta.env.VITE_GEMINI_API_KEY
};

// Validate required environment variables
const validateConfig = () => {
  const required = ['supabaseUrl', 'supabaseAnonKey', 'geminiApiKey'];
  for (const key of required) {
    if (!config[key]) {
      console.error(`Missing required environment variable: ${key}`);
    }
  }
};

validateConfig();
