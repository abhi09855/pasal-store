const express = require("express");
const { all, get } = require("../database");

const router = express.Router();

router.get("/", async (request, response) => {
  const { search = "", category } = request.query;
  let sql = `SELECT p.*, c.name AS category FROM products p
             LEFT JOIN categories c ON c.id = p.category_id
             WHERE p.is_active = 1`;
  const params = [];

  if (search) {
    sql += " AND (p.name LIKE ? OR p.description LIKE ?)";
    params.push(`%${search}%`, `%${search}%`);
  }
  if (category) {
    sql += " AND c.name = ?";
    params.push(category);
  }
  sql += " ORDER BY p.created_at DESC";

  response.json({ products: await all(sql, params) });
});

router.get("/categories", async (request, response) => {
  response.json({ categories: await all("SELECT * FROM categories ORDER BY name") });
});

router.get("/:id", async (request, response) => {
  const product = await get(`SELECT p.*, c.name AS category FROM products p
    LEFT JOIN categories c ON c.id = p.category_id WHERE p.id = ? AND p.is_active = 1`, [request.params.id]);
  if (!product) return response.status(404).json({ message: "Product not found" });
  response.json({ product });
});

module.exports = router;
