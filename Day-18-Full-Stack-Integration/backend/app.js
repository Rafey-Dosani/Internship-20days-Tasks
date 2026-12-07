import cors from "cors";
import express from "express";
import pool from "./config/database.js";
import { createProductRouter } from "./routes/products.js";
import { createProductService } from "./services/productService.js";
import errorHandler from "./middleware/errorHandler.js";
import notFound from "./middleware/notFound.js";

export function createApp({ databasePool = pool } = {}) {
  const app = express();
  const origins = (
    process.env.CORS_ORIGIN ||
    "http://localhost:4200,http://127.0.0.1:4200"
  )
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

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

export default createApp();
