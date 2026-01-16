const { GoogleGenerativeAI } = require('@google/generative-ai');

let slackClient = null;
let genAI = null;
let model = null;

const ACTION_ITEMS_CHANNEL_ID = process.env.ACTION_ITEMS_CHANNEL_ID;

const SYSTEM_PROMPT = `You analyze Slack messages to detect action items for Tarun or Kaela.

Be LIBERAL in what you consider an action item. Include:
- Direct requests or asks ("can you...", "please...", "would you mind...")
- Questions that need answers
- Tasks or assignments
- Follow-ups needed
- Reminders (especially the word "bump" means they need to remind themselves or someone else)
- Commitments they made ("I'll...", "I will...", "Let me...")
- Deadlines or time-sensitive items
- Anything that requires future action or response

Respond in JSON format:
{
  "isActionItem": true/false,
  "summary": "Brief 1-line summary of the action item (or null if not an action item)",
  "assignedTo": "Tarun" or "Kaela" or "Both" or null,
  "urgency": "high" or "medium" or "low"
}

Only respond with the JSON, nothing else.`;

function init(client) {
  slackClient = client;
  
  if (process.env.GEMINI_API_KEY) {
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
  }
}

async function analyzeAndLog({ text, user, channel, ts, context }) {
  if (!slackClient || !model || !text || !ACTION_ITEMS_CHANNEL_ID) return;
  
  try {
    const prompt = `${SYSTEM_PROMPT}

Context: ${context}

Message: "${text}"`;

    const result = await model.generateContent(prompt);
    const response = result.response.text().trim();
    
    // Parse JSON from response
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return;
    
    const analysis = JSON.parse(jsonMatch[0]);
    
    if (!analysis.isActionItem) return;
    
    const timestamp = new Date(parseFloat(ts) * 1000);
    const formattedTime = timestamp.toLocaleString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
    
    const messageLink = `https://slack.com/archives/${channel}/p${ts.replace('.', '')}`;
    
    const urgencyEmoji = {
      high: '🔴',
      medium: '🟡',
      low: '🟢',
    }[analysis.urgency] || '⚪';
    
    const truncatedText = text.length > 300 ? text.slice(0, 300) + '...' : text;
    
    const blocks = [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `${urgencyEmoji} *${analysis.summary}*\n\n` +
            `*For:* ${analysis.assignedTo || 'Unknown'}\n` +
            `*From:* <@${user}> in <#${channel}>\n` +
            `*Message:* ${truncatedText}\n\n` +
            `<${messageLink}|View Original>`,
        },
      },
      {
        type: 'context',
        elements: [
          {
            type: 'mrkdwn',
            text: `🕐 ${formattedTime}`,
          },
        ],
      },
    ];
    
    await slackClient.chat.postMessage({
      channel: ACTION_ITEMS_CHANNEL_ID,
      blocks,
      text: `Action item: ${analysis.summary}`,
    });
    
  } catch (error) {
    console.error('Action item detection failed:', error.message);
  }
}

module.exports = { init, analyzeAndLog };
