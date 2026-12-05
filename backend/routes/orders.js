const express = require("express");
const { body, validationResult } = require("express-validator");
const { authenticate } = require("../middleware/auth");
const { all, get, run } = require("../database");

const router = express.Router();
router.use(authenticate);

router.get("/", async (request, response) => {
  const orders = await all("SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC", [request.user.id]);
  response.json({ orders });
});

router.post("/", [
  body("addressId").isInt({ min: 1 }),
  body("paymentMethod").isIn(["cod", "esewa", "khalti", "card"])
], async (request, response) => {
  const errors = validationResult(request);
  if (!errors.isEmpty()) return response.status(400).json({ errors: errors.array() });

  const cart = await all("SELECT c.*, p.price FROM cart_items c JOIN products p ON p.id = c.product_id WHERE c.user_id = ?", [request.user.id]);
  if (!cart.length) return response.status(400).json({ message: "Cart is empty" });

  const address = await get("SELECT id FROM addresses WHERE id = ? AND user_id = ?", [request.body.addressId, request.user.id]);
  if (!address) return response.status(400).json({ message: "Invalid address" });

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const delivery = subtotal >= 2500 ? 0 : 150;
  const order = await run("INSERT INTO orders (user_id, address_id, payment_method, subtotal, delivery_fee, total) VALUES (?, ?, ?, ?, ?, ?)", [request.user.id, address.id, request.body.paymentMethod, subtotal, delivery, subtotal + delivery]);

  for (const item of cart) {
    await run("INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)", [order.id, item.product_id, item.quantity, item.price]);
  }
  await run("DELETE FROM cart_items WHERE user_id = ?", [request.user.id]);
  response.status(201).json({ orderId: order.id, total: subtotal + delivery });
});

module.exports = router;
