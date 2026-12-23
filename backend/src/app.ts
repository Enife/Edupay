import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env, isBachsMockMode } from "./config/env";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import adminRouter from "./routes/admin";
import authRouter from "./routes/auth";
import executiveRouter from "./routes/executive";
import publicRouter from "./routes/public";
import webhooksRouter from "./routes/webhooks";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (env.corsOrigins.includes(origin)) return callback(null, true);
        return callback(new Error(`Origin ${origin} not allowed by CORS`));
      },
      credentials: true,
      exposedHeaders: ["Content-Disposition"],
    })
  );

  // Healthcheck
  app.get("/health", (_req, res) => {
    res.status(200).json({
      status: "ok",
      service: "edupay-backend",
      gateway: "bachs",
      mockMode: isBachsMockMode(),
      timestamp: new Date().toISOString(),
    });
  });

  // IMPORTANT: Mount Bachs webhook route BEFORE express.json() so raw body bytes
  // are preserved for X-Bachs-Signature-V2 HMAC-SHA256 verification.
  app.use("/api/webhooks", webhooksRouter);

  // Parse JSON for all other routes
  app.use(express.json({ limit: "1mb" }));

  // Application routes
  app.use("/api/auth", authRouter);
  app.use("/api", publicRouter);
  app.use("/api/executive", executiveRouter);
  app.use("/api/admin", adminRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
