import dotenv from "dotenv";
import { fileURLToPath } from "node:url";

const requiredDatabaseVariables = [
  "DB_HOST",
  "DB_PORT",
  "DB_NAME",
  "DB_USER",
  "DB_PASSWORD",
];

dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)) });

export class EnvironmentConfigurationError extends Error {
  constructor(message) {
    super(message);
    this.name = "EnvironmentConfigurationError";
  }
}

export function getDatabaseConfig(env = process.env) {
  const missing = requiredDatabaseVariables.filter(
    (name) => typeof env[name] !== "string" || env[name].trim() === "",
  );

  if (missing.length > 0) {
    throw new EnvironmentConfigurationError(
      `Missing required database environment variables: ${missing.join(", ")}. Set them in backend/.env or the deployment environment.`,
    );
  }

  if (!/^[1-9]\d*$/.test(env.DB_PORT)) {
    throw new EnvironmentConfigurationError(
      "DB_PORT must be an integer between 1 and 65535.",
    );
  }

  const port = Number(env.DB_PORT);
  if (!Number.isSafeInteger(port) || port > 65535) {
    throw new EnvironmentConfigurationError(
      "DB_PORT must be an integer between 1 and 65535.",
    );
  }

  return {
    host: env.DB_HOST.trim(),
    port,
    database: env.DB_NAME.trim(),
    user: env.DB_USER.trim(),
    password: env.DB_PASSWORD,
  };
}

export function getHttpConfig(env = process.env) {
  const portValue = env.PORT ?? "3000";
  if (!/^[1-9]\d*$/.test(portValue)) {
    throw new EnvironmentConfigurationError(
      "PORT must be an integer between 1 and 65535.",
    );
  }

  const port = Number(portValue);
  if (!Number.isSafeInteger(port) || port > 65535) {
    throw new EnvironmentConfigurationError(
      "PORT must be an integer between 1 and 65535.",
    );
  }

  const configuredOrigins = env.CORS_ORIGIN?.trim();
  if (!configuredOrigins && env.NODE_ENV === "production") {
    throw new EnvironmentConfigurationError(
      "CORS_ORIGIN must be configured in production.",
    );
  }

  const origins = configuredOrigins
    ? configuredOrigins.split(",").map((origin) => origin.trim()).filter(Boolean)
    : ["http://localhost:4200", "http://127.0.0.1:4200"];

  if (origins.length === 0) {
    throw new EnvironmentConfigurationError(
      "CORS_ORIGIN must contain at least one allowed origin.",
    );
  }

  return { port, origins };
}
