const express = require("express");
const multer = require("multer");
const path = require("path");
const { body, validationResult } = require("express-validator");
const { authenticate, requireAdmin } = require("../middleware/auth");
const { all, get, run } = require("../database");

const router = express.Router();
router.use(authenticate, requireAdmin);

const upload = multer({
  dest: path.join(__dirname, "..", "uploads"),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (request, file, callback) => {
    callback(null, ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype));
  }
});

router.get("/dashboard", async (request, response) => {
  const sales = await get("SELECT COALESCE(SUM(total), 0) AS total FROM orders WHERE payment_status = 'paid'");
  const orders = await get("SELECT COUNT(*) AS count FROM orders");
  const users = await get("SELECT COUNT(*) AS count FROM users");
  const products = await get("SELECT COUNT(*) AS count FROM products WHERE is_active = 1");
  response.json({ dashboard: { sales: sales.total, orders: orders.count, users: users.count, products: products.count } });
});

router.post("/products", upload.single("image"), [
  body("name").trim().isLength({ min: 2 }).escape(),
  body("price").isInt({ min: 0 }),
  body("stock").isInt({ min: 0 })
], async (request, response) => {
  const errors = validationResult(request);
  if (!errors.isEmpty()) return response.status(400).json({ errors: errors.array() });
  const imageUrl = request.file ? `/uploads/${request.file.filename}` : (request.body.imageUrl || null);
  const result = await run("INSERT INTO products (name, description, category_id, price, stock, image_url) VALUES (?, ?, ?, ?, ?, ?)", [request.body.name, request.body.description || "", request.body.categoryId || null, request.body.price, request.body.stock, imageUrl]);
  response.status(201).json({ id: result.id });
});

router.put("/products/:id", [body("name").optional().trim().escape(), body("price").optional().isInt({ min: 0 }), body("stock").optional().isInt({ min: 0 })], async (request, response) => {
  const errors = validationResult(request);
  if (!errors.isEmpty()) return response.status(400).json({ errors: errors.array() });
  await run("UPDATE products SET name = COALESCE(?, name), description = COALESCE(?, description), category_id = COALESCE(?, category_id), price = COALESCE(?, price), stock = COALESCE(?, stock), image_url = COALESCE(?, image_url), is_active = COALESCE(?, is_active) WHERE id = ?", [request.body.name || null, request.body.description || null, request.body.categoryId ?? null, request.body.price ?? null, request.body.stock ?? null, request.body.imageUrl || null, request.body.isActive ?? null, request.params.id]);
  response.json({ message: "Product updated" });
});

router.delete("/products/:id", async (request, response) => {
  await run("UPDATE products SET is_active = 0 WHERE id = ?", [request.params.id]);
  response.json({ message: "Product removed" });
});

router.get("/orders", async (request, response) => {
  response.json({ orders: await all("SELECT * FROM orders ORDER BY created_at DESC") });
});

router.patch("/orders/:id/status", [body("status").isIn(["placed", "processing", "shipped", "delivered", "cancelled", "refunded"])], async (request, response) => {
  const errors = validationResult(request);
  if (!errors.isEmpty()) return response.status(400).json({ errors: errors.array() });
  await run("UPDATE orders SET status = ? WHERE id = ?", [request.body.status, request.params.id]);
  response.json({ message: "Order status updated" });
});

router.get("/users", async (request, response) => {
  response.json({ users: await all("SELECT id, name, email, phone, role, created_at FROM users ORDER BY created_at DESC") });
});

module.exports = router;
