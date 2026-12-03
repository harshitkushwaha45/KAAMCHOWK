import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';

async function startServer() {
  try {
    await connectDB();
    console.log(`[DB] Connected to MongoDB`);

    const app = createApp();
    app.listen(env.port, () => {
      console.log(`[Server] KAAMCHOWK API running on http://localhost:${env.port} (${env.nodeEnv})`);
      console.log(`[OTP] Mode: ${env.otpProvider}`);
    });
  } catch (err) {
    console.error('[Startup Failed]', err);
    process.exit(1);
  }
}

startServer();
