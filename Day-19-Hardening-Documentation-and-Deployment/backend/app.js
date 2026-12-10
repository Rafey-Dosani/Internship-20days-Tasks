import cors from "cors";
import express from "express";
import { getHttpConfig } from "./config/environment.js";
import { createProductRouter } from "./routes/products.js";
import { createProductService } from "./services/productService.js";
import errorHandler from "./middleware/errorHandler.js";
import notFound from "./middleware/notFound.js";

export function createApp({ databasePool, env = process.env } = {}) {
  if (!databasePool) {
    throw new Error("A database pool must be provided to create the API.");
  }

  const app = express();
  const { origins } = getHttpConfig(env);

  app.disable("x-powered-by");
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
    );
    next();
  });
  app.use(cors({ origin: origins }));
  app.use(express.json({ limit: "100kb" }));
  app.use(
    "/api/products",
    createProductRouter(createProductService(databasePool)),
  );
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
