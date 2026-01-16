let userIdMap = {};

function setUserIdMap(map) {
  userIdMap = map;
}

function detectMentions(text, targetNames) {
  const matches = [];
  const lowerText = text.toLowerCase();

  for (const name of targetNames) {
    const regex = new RegExp(`\\b${escapeRegex(name)}\\b`, 'i');
    if (regex.test(text)) {
      matches.push(name);
    }
  }

  const slackMentionRegex = /<@(U[A-Z0-9]+)>/g;
  let match;
  while ((match = slackMentionRegex.exec(text)) !== null) {
    const userId = match[1];
    const mappedName = userIdMap[userId];
    if (mappedName && targetNames.some(t => t.toLowerCase() === mappedName.toLowerCase())) {
      if (!matches.includes(mappedName)) {
        matches.push(mappedName);
      }
    }
  }

  return {
    found: matches.length > 0,
    matches
  };
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = { detectMentions, setUserIdMap };
