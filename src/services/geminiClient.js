import axios from 'axios';

const GEMINI_MODEL = 'gemini-2.0-flash-lite';

export async function generateChatResponse(prompt, context = '') {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('Missing GEMINI_API_KEY');
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`;
  const payload = {
    contents: [
      {
        parts: [
          { text: context ? `Context: ${context}\n\nUser: ${prompt}` : prompt }
        ]
      }
    ]
  };
  try {
    const { data } = await axios.post(url, payload, { timeout: 15000 });
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || 'No response';
    return text;
  } catch (error) {
    console.error('Gemini API error:', error.response?.data || error.message);
    throw new Error(`Gemini API failed: ${error.response?.data?.error?.message || error.message}`);
  }
}