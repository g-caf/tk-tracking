require('dotenv').config();
const { WebClient } = require('@slack/web-api');

const client = new WebClient(process.env.SLACK_BOT_TOKEN);

async function findUsers(names) {
  const result = await client.users.list();
  
  for (const member of result.members) {
    const realName = (member.real_name || '').toLowerCase();
    const displayName = (member.profile?.display_name || '').toLowerCase();
    
    for (const name of names) {
      if (realName.includes(name.toLowerCase()) || displayName.includes(name.toLowerCase())) {
        console.log(`${member.real_name || member.name}: ${member.id}`);
      }
    }
  }
}

findUsers(['tarun', 'kaela']);
