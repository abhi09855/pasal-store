const express = require("express");
const { authenticate } = require("../middleware/auth");
const { all, run } = require("../database");

const router = express.Router();
router.use(authenticate);

router.get("/", async (request, response) => {
  const items = await all(`SELECT p.* FROM wishlist w JOIN products p ON p.id = w.product_id
    WHERE w.user_id = ?`, [request.user.id]);
  response.json({ items });
});

router.put("/:productId", async (request, response) => {
  await run("INSERT OR IGNORE INTO wishlist (user_id, product_id) VALUES (?, ?)", [request.user.id, request.params.productId]);
  response.status(201).json({ message: "Saved to wishlist" });
});

router.delete("/:productId", async (request, response) => {
  await run("DELETE FROM wishlist WHERE user_id = ? AND product_id = ?", [request.user.id, request.params.productId]);
  response.json({ message: "Removed from wishlist" });
});

module.exports = router;
