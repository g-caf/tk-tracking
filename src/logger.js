let slackClient = null;

const LOG_CHANNEL_ID = process.env.LOG_CHANNEL_ID;

function init(client) {
  slackClient = client;
}

async function logMention({ text, user, channel, ts, matches }) {
  if (!slackClient) {
    console.error('Logger not initialized - call init() first');
    return;
  }

  if (!LOG_CHANNEL_ID) {
    console.error('LOG_CHANNEL_ID environment variable not set');
    return;
  }

  const truncatedText = text.length > 500 ? text.slice(0, 500) + '...' : text;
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

  const blocks = [
    {
      type: 'section',
      text: {
        type: 'mrkdwn',
        text: `*TK Mention Detected!*\n\n` +
          `*From:* <@${user}>\n` +
          `*Channel:* <#${channel}>\n` +
          `*Message:* ${truncatedText}\n\n` +
          `<${messageLink}|View Original Message>`,
      },
    },
    {
      type: 'context',
      elements: [
        {
          type: 'mrkdwn',
          text: `🕐 ${formattedTime} | 🎯 Matched: ${matches.join(', ')}`,
        },
      ],
    },
  ];

  try {
    await slackClient.chat.postMessage({
      channel: LOG_CHANNEL_ID,
      blocks,
      text: `Tarun mention from <@${user}> in <#${channel}>`,
    });
  } catch (error) {
    console.error('Failed to post log message:', error.message);
  }
}

module.exports = { init, logMention };
