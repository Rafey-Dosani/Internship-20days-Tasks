export default function errorHandler(error, _req, res, next) {
  if (res.headersSent) return next(error);

  if (error.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      error: { message: "Request body contains invalid JSON." },
    });
  }

  if (["23514", "22001", "22P02"].includes(error.code)) {
    return res.status(400).json({
      success: false,
      error: { message: "Product data violates a database constraint." },
    });
  }

  console.error(error);
  return res.status(500).json({
    success: false,
    error: { message: "An unexpected database or server error occurred." },
  });
}
