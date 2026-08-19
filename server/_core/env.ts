function envInt(value: string | undefined, fallback: number): number {
  if (!value?.trim()) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function envBool(value: string | undefined, fallback: boolean): boolean {
  if (value == null || value.trim() === "") return fallback;
  return ["1", "true", "yes", "on"].includes(value.trim().toLowerCase());
}

const isProduction = process.env.NODE_ENV === "production";
const jwtSecret = process.env.JWT_SECRET?.trim() ?? "";

if (isProduction && !jwtSecret) {
  throw new Error("JWT_SECRET is required in production");
}

export const ENV = {
  cookieSecret: jwtSecret || "dev-local-jwt-secret-change-me",
  db: {
    host: process.env.DB_HOST ?? "localhost",
    port: envInt(process.env.DB_PORT, 3306),
    user: process.env.DB_USER ?? "root",
    password: process.env.DB_PASS ?? "",
    name: process.env.DB_NAME ?? "",
  },
  s3: {
    endpoint: process.env.S3_ENDPOINT?.trim() ?? "",
    region: process.env.S3_REGION?.trim() || "us-east-1",
    accessKeyId: process.env.S3_ACCESS_KEY_ID?.trim() ?? "",
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY?.trim() ?? "",
    bucket: process.env.S3_BUCKET?.trim() ?? "",
    forcePathStyle: envBool(process.env.S3_FORCE_PATH_STYLE, true),
    publicBaseUrl: process.env.S3_PUBLIC_URL?.trim() ?? "",
  },
  isProduction,
  port: envInt(process.env.PORT, 3000),
};
