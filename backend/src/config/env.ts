function requiredEnv(name: string, fallback?: string): string {
  const value = process.env[name]?.trim() ?? fallback;
  if (value === undefined || value === "") {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function parseIntEnv(name: string, fallback: number): number {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (Number.isNaN(parsed)) {
    throw new Error(`Environment variable ${name} must be an integer, got: ${raw}`);
  }
  return parsed;
}

const nodeEnv = process.env.NODE_ENV?.trim() || "development";
const isProduction = nodeEnv === "production";

export const env = {
  nodeEnv,
  isProduction,
  port: parseIntEnv("PORT", 4000),
  frontendUrl: (process.env.FRONTEND_URL?.trim() || "http://localhost:3000").replace(/\/$/, ""),
  backendUrl: (process.env.BACKEND_URL?.trim() || "http://localhost:4000").replace(/\/$/, ""),
  corsOrigins: (process.env.CORS_ORIGINS?.trim() || "http://localhost:3000")
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean),

  databaseUrl: requiredEnv(
    "DATABASE_URL",
    isProduction ? undefined : "postgresql://postgres:postgres@localhost:5432/edupay"
  ),

  jwtSecret: requiredEnv(
    "JWT_SECRET",
    isProduction ? undefined : "dev-only-edupay-jwt-secret-change-in-production-32chars"
  ),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN?.trim() || "12h",

  bachsApiBaseUrl: (process.env.BACHS_API_BASE_URL?.trim() || "https://sandbox-api.bachs.io").replace(
    /\/$/,
    ""
  ),
  bachsSecretKey: process.env.BACHS_SECRET_KEY?.trim() || "",
  bachsWebhookSecret: process.env.BACHS_WEBHOOK_SECRET?.trim() || "",
  bachsWebhookToleranceSeconds: parseIntEnv("BACHS_WEBHOOK_TOLERANCE_SECONDS", 300),

  starterLimitKobo: BigInt(process.env.STARTER_LIMIT_KOBO?.trim() || "2000000000"),

  emailFrom: process.env.EMAIL_FROM?.trim() || "EduPay Receipts <receipts@edupay.ng>",
  resendApiKey: process.env.RESEND_API_KEY?.trim() || "",
  smtpHost: process.env.SMTP_HOST?.trim() || "",
  smtpPort: parseIntEnv("SMTP_PORT", 587),
  smtpSecure: process.env.SMTP_SECURE?.trim() === "true",
  smtpUser: process.env.SMTP_USER?.trim() || "",
  smtpPass: process.env.SMTP_PASS?.trim() || "",
} as const;

export const isBachsMockMode = (): boolean => !env.bachsSecretKey && !env.isProduction;
