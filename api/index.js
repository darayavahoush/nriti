import { createApp } from '../server/app.js';

const { app, store } = createApp();
store.purgeExpiredChats();

export default app;
