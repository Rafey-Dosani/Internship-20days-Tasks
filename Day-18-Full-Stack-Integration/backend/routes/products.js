import { Router } from "express";
import { createProductController } from "../controllers/productController.js";

export function createProductRouter(productService) {
  const router = Router();
  const controller = createProductController(productService);

  router.get("/", controller.getProducts);
  router.get("/:id", controller.getProductById);
  router.post("/", controller.createProduct);
  router.put("/:id", controller.updateProduct);
  router.delete("/:id", controller.deleteProduct);

  return router;
}
