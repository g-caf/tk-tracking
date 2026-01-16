const { GoogleGenerativeAI } = require('@google/generative-ai');

let slackClient = null;
let genAI = null;
let model = null;

const ACTION_ITEMS_CHANNEL_ID = process.env.ACTION_ITEMS_CHANNEL_ID;

const DETECTION_PROMPT = `You analyze Slack messages to detect action items for Tarun or Kaela.

Be LIBERAL in what you consider an action item. Include:
- Direct requests or asks ("can you...", "please...", "would you mind...")
- Questions that need answers
- Tasks or assignments
- Follow-ups needed
- Reminders (especially the word "bump" means they need to remind themselves or someone else)
- Commitments they made ("I'll...", "I will...", "Let me...")
- Deadlines or time-sensitive items
- Anything that requires future action or response

Respond with ONLY "yes" or "no".`;

const SUMMARY_PROMPT = `You summarize action items from Slack conversations for Tarun or Kaela.

Given a thread of messages, write a brief, contextually helpful recap of the action item. Be concise but include enough context that someone can understand what's needed without reading the original thread.

Respond in JSON format:
{
  "summary": "A helpful 1-2 sentence recap with context",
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

async function getThreadContext(channel, ts) {
  try {
    const result = await slackClient.conversations.replies({
      channel,
      ts,
      limit: 10,
    });
    
    if (!result.messages || result.messages.length === 0) {
      return null;
    }
    
    return result.messages.map((msg, i) => `[${i + 1}] ${msg.text}`).join('\n\n');
  } catch (error) {
    return null;
  }
}

async function analyzeAndLog({ text, user, channel, ts, context }) {
  if (!slackClient || !model || !text || !ACTION_ITEMS_CHANNEL_ID) return;
  
  try {
    const detectionPrompt = `${DETECTION_PROMPT}\n\nContext: ${context}\n\nMessage: "${text}"`;
    const detectionResult = await model.generateContent(detectionPrompt);
    const isActionItem = detectionResult.response.text().trim().toLowerCase() === 'yes';
    
    if (!isActionItem) return;
    
    const threadContext = await getThreadContext(channel, ts);
    const messagesForSummary = threadContext || `[1] ${text}`;
    
    const summaryPrompt = `${SUMMARY_PROMPT}\n\nContext: ${context}\n\nThread messages:\n${messagesForSummary}`;
    const summaryResult = await model.generateContent(summaryPrompt);
    const response = summaryResult.response.text().trim();
    
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return;
    
    const analysis = JSON.parse(jsonMatch[0]);
    
    const messageLink = `https://slack.com/archives/${channel}/p${ts.replace('.', '')}`;
    
    const urgencyEmoji = {
      high: '🔴',
      medium: '🟡',
      low: '🟢',
    }[analysis.urgency] || '⚪';
    
    const blocks = [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `${urgencyEmoji} *${analysis.summary}*\n\n` +
            `*For:* ${analysis.assignedTo || 'Unknown'} · <@${user}> in <#${channel}> · <${messageLink}|View>`,
        },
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
