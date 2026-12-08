import { config } from './config.js';
import { createApp } from './app.js';

const { app, store } = createApp();

// Purge any chats older than 90 days on startup and every 12 hours
store.purgeExpiredChats();
setInterval(() => store.purgeExpiredChats(), 12 * 60 * 60 * 1000).unref();

app.listen(config.port, () => {
  console.log(`Nriti API listening on http://localhost:${config.port}`);
});
