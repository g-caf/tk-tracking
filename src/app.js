require('dotenv').config();
const http = require('http');
const { App } = require('@slack/bolt');
const mentionDetector = require('./mentionDetector');
const logger = require('./logger');
const userMessageLogger = require('./userMessageLogger');
const actionItemDetector = require('./actionItemDetector');

const PORT = process.env.PORT || 3000;
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('TK Tracking is running');
}).listen(PORT, () => console.log(`Health check server on port ${PORT}`));

const app = new App({
  token: process.env.SLACK_BOT_TOKEN,
  signingSecret: process.env.SLACK_SIGNING_SECRET,
  socketMode: true,
  appToken: process.env.SLACK_APP_TOKEN,
});

const targetNames = process.env.TARGET_NAMES
  ? process.env.TARGET_NAMES.split(',').map(name => name.trim())
  : [];

app.message(async ({ message }) => {
  if (message.bot_id || message.subtype === 'bot_message') {
    return;
  }

  const result = mentionDetector.detectMentions(message.text, targetNames);

  if (result.found) {
    await logger.logMention({
      user: message.user,
      channel: message.channel,
      text: message.text,
      matches: result.matches,
      ts: message.ts,
    });
    
    // Analyze mentions for action items
    await actionItemDetector.analyzeAndLog({
      text: message.text,
      user: message.user,
      channel: message.channel,
      ts: message.ts,
      context: `Someone mentioned ${result.matches.join(' or ')} in a message`,
    });
  }

  // Check if message is from Tarun or Kaela
  const isFromTarun = message.user === process.env.TARUN_USER_ID;
  const isFromKaela = message.user === process.env.KAELA_USER_ID;
  
  if (isFromTarun || isFromKaela) {
    await userMessageLogger.checkAndLogUserMessage({
      user: message.user,
      channel: message.channel,
      text: message.text,
      ts: message.ts,
    });
    
    // Analyze their messages for action items (commitments, follow-ups)
    await actionItemDetector.analyzeAndLog({
      text: message.text,
      user: message.user,
      channel: message.channel,
      ts: message.ts,
      context: `${isFromTarun ? 'Tarun' : 'Kaela'} posted this message`,
    });
  }
});

(async () => {
  logger.init(app.client);
  userMessageLogger.init(app.client);
  actionItemDetector.init(app.client);
  await app.start();
  console.log('TK Tracking is running!');
})();
