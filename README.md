# TarunTracker

Monitors all public Slack channels in endexai.slack.com for mentions of "Tarun" and logs them to a private channel.

## Setup Instructions

### Step 1: Create the Slack App

1. Go to [api.slack.com/apps](https://api.slack.com/apps)
2. Click **Create New App** → **From scratch**
3. Name: `TarunTracker`
4. Workspace: `endexai.slack.com`
5. Click **Create App**

### Step 2: Configure Bot Permissions

1. In the left sidebar, click **OAuth & Permissions**
2. Scroll to **Scopes** → **Bot Token Scopes**
3. Add these scopes:
   - `channels:history` — Read messages in public channels
   - `channels:read` — List public channels
   - `chat:write` — Post to the log channel
   - `users:read` — Look up user names

### Step 3: Enable Socket Mode

1. In the left sidebar, click **Socket Mode**
2. Toggle **Enable Socket Mode** to ON
3. When prompted, create an App-Level Token:
   - Name: `socket-token`
   - Scope: `connections:write`
4. Click **Generate**
5. **Copy the token** (starts with `xapp-`) — you'll need this

### Step 4: Enable Event Subscriptions

1. In the left sidebar, click **Event Subscriptions**
2. Toggle **Enable Events** to ON
3. Expand **Subscribe to bot events**
4. Add: `message.channels` (listens to messages in public channels)
5. Click **Save Changes**

### Step 5: Install the App

1. In the left sidebar, click **Install App**
2. Click **Install to Workspace**
3. Review permissions and click **Allow**
4. **Copy the Bot User OAuth Token** (starts with `xoxb-`)

### Step 6: Get Your Signing Secret

1. In the left sidebar, click **Basic Information**
2. Scroll to **App Credentials**
3. **Copy the Signing Secret**

### Step 7: Create the Log Channel

1. In Slack, create a private channel (e.g., `#tarun-mentions-log`)
2. Invite the bot: `/invite @TarunTracker`
3. Get the channel ID:
   - Right-click the channel → **View channel details**
   - Scroll down — the ID is at the bottom (starts with `C`)

### Step 8: Configure Environment

```bash
cd ~/Desktop/TarunTracker
cp .env.example .env
```

Edit `.env` with your values:

```
SLACK_BOT_TOKEN=xoxb-your-bot-token-here
SLACK_SIGNING_SECRET=your-signing-secret-here
SLACK_APP_TOKEN=xapp-your-app-token-here
LOG_CHANNEL_ID=C0123456789
TARGET_NAMES=Tarun,tarun
```

### Step 9: Install Dependencies & Run

```bash
npm install
npm start
```

You should see: `TarunTracker is running!`

## Testing

1. Go to any public channel in endexai.slack.com
2. Post a message containing "Tarun"
3. Check your log channel — the mention should appear

## Adding More Names to Track

Edit `TARGET_NAMES` in `.env`:

```
TARGET_NAMES=Tarun,tarun,Tarun S,@tarun
```

## Running in Background (Production)

For persistent running, use:

```bash
# Using pm2
npm install -g pm2
pm2 start src/app.js --name tarun-tracker
pm2 save

# Or using screen
screen -S tarun-tracker
npm start
# Ctrl+A, D to detach
```

## Troubleshooting

| Issue | Solution |
|-------|----------|
| "not_in_channel" error | Invite the bot to the log channel: `/invite @TarunTracker` |
| No events received | Make sure Socket Mode is ON and app is installed |
| Missing messages | Check that `message.channels` event is subscribed |
