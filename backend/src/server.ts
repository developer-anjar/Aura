import { createApp } from './app.js';
import { getEnv } from './config/env.js';

const env = getEnv();
const app = createApp();
app.listen(env.PORT, () => {
  console.log(`AURA API listening on http://localhost:${env.PORT} (CORS origin: ${env.FRONTEND_URL})`);
});
