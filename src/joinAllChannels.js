require('dotenv').config();
const { WebClient } = require('@slack/web-api');

const client = new WebClient(process.env.SLACK_BOT_TOKEN);

async function joinAllPublicChannels() {
  try {
    let cursor;
    let joined = 0;
    let alreadyIn = 0;

    do {
      const result = await client.conversations.list({
        types: 'public_channel',
        exclude_archived: true,
        limit: 200,
        cursor,
      });

      for (const channel of result.channels) {
        if (channel.is_member) {
          alreadyIn++;
          continue;
        }

        try {
          await client.conversations.join({ channel: channel.id });
          console.log(`✓ Joined #${channel.name}`);
          joined++;
        } catch (err) {
          console.error(`✗ Failed to join #${channel.name}: ${err.message}`);
        }
      }

      cursor = result.response_metadata?.next_cursor;
    } while (cursor);

    console.log(`\nDone! Joined ${joined} new channels. Already in ${alreadyIn} channels.`);
  } catch (error) {
    console.error('Error:', error.message);
  }
}

joinAllPublicChannels();
