require('dotenv').config();
const { WebClient } = require('@slack/web-api');

const client = new WebClient(process.env.SLACK_BOT_TOKEN);

async function findChannels(names) {
  const result = await client.conversations.list({
    types: 'private_channel',
    limit: 1000
  });
  
  for (const channel of result.channels) {
    for (const name of names) {
      if (channel.name.includes(name)) {
        console.log(`#${channel.name}: ${channel.id}`);
      }
    }
  }
}

findChannels(['tarun-messages', 'kaela-messages']);
