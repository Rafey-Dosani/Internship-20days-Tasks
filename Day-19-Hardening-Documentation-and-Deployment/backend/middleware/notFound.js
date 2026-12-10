export default function notFound(_req, res) {
  return res.status(404).json({
    success: false,
    error: { message: "API endpoint was not found." },
  });
}
