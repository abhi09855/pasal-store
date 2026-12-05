const express = require("express");
const { body, validationResult } = require("express-validator");
const { authenticate } = require("../middleware/auth");
const { all, get, run } = require("../database");

const router = express.Router();
router.use(authenticate);

router.get("/", async (request, response) => {
  response.json({ addresses: await all("SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC", [request.user.id]) });
});

router.post("/", [
  body("label").optional().trim().escape(),
  body("fullName").trim().isLength({ min: 2 }).escape(),
  body("phone").trim().isLength({ min: 7 }).escape(),
  body("address").trim().isLength({ min: 5 }).escape()
], async (request, response) => {
  const errors = validationResult(request);
  if (!errors.isEmpty()) return response.status(400).json({ errors: errors.array() });
  if (request.body.isDefault) await run("UPDATE addresses SET is_default = 0 WHERE user_id = ?", [request.user.id]);
  const result = await run("INSERT INTO addresses (user_id, label, full_name, phone, address, is_default) VALUES (?, ?, ?, ?, ?, ?)", [request.user.id, request.body.label || "Home", request.body.fullName, request.body.phone, request.body.address, request.body.isDefault ? 1 : 0]);
  response.status(201).json({ id: result.id });
});

router.delete("/:id", async (request, response) => {
  await run("DELETE FROM addresses WHERE id = ? AND user_id = ?", [request.params.id, request.user.id]);
  response.json({ message: "Address deleted" });
});

module.exports = router;
