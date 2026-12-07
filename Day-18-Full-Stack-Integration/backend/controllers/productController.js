function isRequestBody(body) {
  return body !== null && typeof body === "object" && !Array.isArray(body);
}

function validateProductFields(body, { creating = false } = {}) {
  if (!isRequestBody(body)) return "Request body must be a JSON object.";

  const allowedFields = ["name", "description", "price"];
  const suppliedFields = Object.keys(body).filter((field) =>
    allowedFields.includes(field),
  );

  if (Object.keys(body).some((field) => !allowedFields.includes(field))) {
    return "Only name, description, and price fields are allowed.";
  }

  if (creating && !Object.hasOwn(body, "name")) return "Name is required.";
  if (creating && !Object.hasOwn(body, "price")) return "Price is required.";
  if (!creating && suppliedFields.length === 0) {
    return "Provide at least one field to update.";
  }

  if (Object.hasOwn(body, "name")) {
    if (typeof body.name !== "string" || body.name.trim().length === 0) {
      return "Name must be a non-empty string.";
    }
    if (Array.from(body.name.trim()).length > 120) {
      return "Name must be 120 characters or fewer.";
    }
  }

  if (
    Object.hasOwn(body, "description") &&
    typeof body.description !== "string"
  ) {
    return "Description must be a string.";
  }

  if (Object.hasOwn(body, "price")) {
    const price = body.price;
    if (
      typeof price !== "number" ||
      !Number.isFinite(price) ||
      price < 0.01 ||
      price >= 100000000 ||
      (String(price).split(".")[1] ?? "").length > 2
    ) {
      return "Price must be a positive number with at most two decimal places.";
    }
  }

  return null;
}

function parsePositiveInteger(value) {
  if (!/^[1-9]\d*$/.test(value)) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) ? number : null;
}

function parseProductId(value) {
  const id = parsePositiveInteger(value);
  return id !== null && id <= 2147483647 ? id : null;
}

function sendValidationError(res, message) {
  return res.status(400).json({
    success: false,
    error: { message },
  });
}

export function createProductController(productService) {
  return {
    async getProducts(req, res) {
      const page = parsePositiveInteger(req.query.page ?? "1");
      const limit = parsePositiveInteger(req.query.limit ?? "10");

      if (page === null) return sendValidationError(res, "Page must be a positive integer.");
      if (limit === null || limit > 100) {
        return sendValidationError(res, "Limit must be an integer between 1 and 100.");
      }

      const { products, total } = await productService.getProducts({ page, limit });
      return res.status(200).json({
        success: true,
        data: products,
        meta: {
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
          },
        },
      });
    },

    async getProductById(req, res) {
      const id = parseProductId(req.params.id);
      if (id === null) {
        return sendValidationError(res, "Product ID must be a positive integer.");
      }

      const product = await productService.getProductById(id);
      if (!product) {
        return res.status(404).json({
          success: false,
          error: { message: `Product with ID ${id} was not found.` },
        });
      }

      return res.status(200).json({ success: true, data: product });
    },

    async createProduct(req, res) {
      const validationError = validateProductFields(req.body, { creating: true });
      if (validationError) return sendValidationError(res, validationError);

      const product = await productService.createProduct({
        name: req.body.name.trim(),
        description: req.body.description ?? "",
        price: req.body.price,
      });

      return res.status(201).json({ success: true, data: product });
    },

    async updateProduct(req, res) {
      const id = parseProductId(req.params.id);
      if (id === null) {
        return sendValidationError(res, "Product ID must be a positive integer.");
      }

      const validationError = validateProductFields(req.body);
      if (validationError) return sendValidationError(res, validationError);

      const updates = { ...req.body };
      if (Object.hasOwn(updates, "name")) updates.name = updates.name.trim();

      const product = await productService.updateProduct(id, updates);
      if (!product) {
        return res.status(404).json({
          success: false,
          error: { message: `Product with ID ${id} was not found.` },
        });
      }

      return res.status(200).json({ success: true, data: product });
    },

    async deleteProduct(req, res) {
      const id = parseProductId(req.params.id);
      if (id === null) {
        return sendValidationError(res, "Product ID must be a positive integer.");
      }

      const product = await productService.deleteProduct(id);
      if (!product) {
        return res.status(404).json({
          success: false,
          error: { message: `Product with ID ${id} was not found.` },
        });
      }

      return res.status(200).json({ success: true, data: product });
    },
  };
}
