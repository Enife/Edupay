// Load .env before any other module reads process.env
import "dotenv/config";

import { createApp } from "./app";
import { env, isBachsMockMode } from "./config/env";
import { closePool } from "./db/pool";

const app = createApp();

const server = app.listen(env.port, () => {
  console.log(`[server] EduPay backend listening on http://localhost:${env.port}`);
  console.log(`[server] Environment: ${env.nodeEnv}`);
  console.log(
    `[server] Gateway: Bachs Connect & Split Pay (${
      isBachsMockMode() ? "MOCK FALLBACK MODE" : env.bachsApiBaseUrl
    })`
  );
});

function shutdown(signal: string) {
  console.log(`[server] Received ${signal}. Closing HTTP server...`);
  server.close(async () => {
    await closePool();
    console.log("[server] Shutdown complete.");
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
