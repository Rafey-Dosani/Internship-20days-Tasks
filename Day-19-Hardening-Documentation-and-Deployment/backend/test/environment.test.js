import assert from "node:assert/strict";
import { test } from "node:test";
import {
  EnvironmentConfigurationError,
  getDatabaseConfig,
  getHttpConfig,
} from "../config/environment.js";

test("reports missing database environment variables without echoing values", () => {
  assert.throws(
    () => getDatabaseConfig({ DB_PASSWORD: "do-not-print-this-password" }),
    (error) => {
      assert.ok(error instanceof EnvironmentConfigurationError);
      assert.match(error.message, /DB_HOST, DB_PORT, DB_NAME, DB_USER/);
      assert.doesNotMatch(error.message, /do-not-print-this-password/);
      return true;
    },
  );
});

test("requires explicit CORS origins in production", () => {
  assert.throws(
    () => getHttpConfig({ NODE_ENV: "production" }),
    /CORS_ORIGIN must be configured in production/,
  );
});
