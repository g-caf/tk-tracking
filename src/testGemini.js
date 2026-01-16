require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

async function test() {
  console.log('API Key present:', !!process.env.GEMINI_API_KEY);
  console.log('Action items channel:', process.env.ACTION_ITEMS_CHANNEL_ID);
  
  try {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
    
    const result = await model.generateContent('Say "hello" if you can hear me');
    console.log('Gemini response:', result.response.text());
  } catch (error) {
    console.error('Gemini error:', error.message);
  }
}

test();
