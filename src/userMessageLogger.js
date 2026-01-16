let slackClient = null;

const TRACKED_USERS = [];

function init(client) {
  slackClient = client;
  
  if (process.env.TARUN_USER_ID && process.env.TARUN_CHANNEL_ID) {
    TRACKED_USERS.push({
      userId: process.env.TARUN_USER_ID,
      channelId: process.env.TARUN_CHANNEL_ID,
      name: 'Tarun',
    });
  }
  
  if (process.env.KAELA_USER_ID && process.env.KAELA_CHANNEL_ID) {
    TRACKED_USERS.push({
      userId: process.env.KAELA_USER_ID,
      channelId: process.env.KAELA_CHANNEL_ID,
      name: 'Kaela',
    });
  }
}

async function checkAndLogUserMessage({ user, channel, text, ts }) {
  if (!slackClient || !text) return;
  
  const trackedUser = TRACKED_USERS.find(t => t.userId === user);
  if (!trackedUser) return;
  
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
        text: `*${trackedUser.name} posted in <#${channel}>*\n\n${truncatedText}\n\n<${messageLink}|View Message>`,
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
  
  try {
    await slackClient.chat.postMessage({
      channel: trackedUser.channelId,
      blocks,
      text: `${trackedUser.name} posted in a channel`,
    });
  } catch (error) {
    console.error(`Failed to log ${trackedUser.name}'s message:`, error.message);
  }
}

module.exports = { init, checkAndLogUserMessage };
