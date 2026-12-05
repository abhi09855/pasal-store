const express = require("express");
const { body, validationResult } = require("express-validator");
const { authenticate } = require("../middleware/auth");
const { all, get, run } = require("../database");

const router = express.Router();
router.use(authenticate);

router.get("/", async (request, response) => {
  const items = await all(`SELECT c.quantity, p.id, p.name, p.price, p.image_url
    FROM cart_items c JOIN products p ON p.id = c.product_id
    WHERE c.user_id = ?`, [request.user.id]);
  response.json({ items });
});

router.post("/", [
  body("productId").isInt({ min: 1 }),
  body("quantity").optional().isInt({ min: 1 })
], async (request, response) => {
  const errors = validationResult(request);
  if (!errors.isEmpty()) return response.status(400).json({ errors: errors.array() });

  const product = await get("SELECT id FROM products WHERE id = ? AND is_active = 1", [request.body.productId]);
  if (!product) return response.status(404).json({ message: "Product not found" });

  await run(`INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)
    ON CONFLICT(user_id, product_id) DO UPDATE SET quantity = quantity + excluded.quantity`,
  [request.user.id, request.body.productId, request.body.quantity || 1]);
  response.status(201).json({ message: "Cart updated" });
});

router.patch("/:productId", [body("quantity").isInt({ min: 1 })], async (request, response) => {
  const errors = validationResult(request);
  if (!errors.isEmpty()) return response.status(400).json({ errors: errors.array() });
  await run("UPDATE cart_items SET quantity = ? WHERE user_id = ? AND product_id = ?", [request.body.quantity, request.user.id, request.params.productId]);
  response.json({ message: "Quantity updated" });
});

router.delete("/:productId", async (request, response) => {
  await run("DELETE FROM cart_items WHERE user_id = ? AND product_id = ?", [request.user.id, request.params.productId]);
  response.json({ message: "Item removed" });
});

module.exports = router;
