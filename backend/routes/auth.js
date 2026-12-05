const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { body, validationResult } = require("express-validator");
const { all, get, run } = require("../database");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

function createToken(user) {
  return jwt.sign(
    { id: user.id, name: user.name, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

router.post("/signup", [
  body("name").trim().isLength({ min: 2 }).escape(),
  body("email").isEmail().normalizeEmail(),
  body("phone").optional().trim().isLength({ min: 7 }).escape(),
  body("password").isLength({ min: 8 })
], async (request, response) => {
  const errors = validationResult(request);
  if (!errors.isEmpty()) return response.status(400).json({ errors: errors.array() });

  try {
    const { name, email, phone, password } = request.body;
    const existing = await get("SELECT id FROM users WHERE email = ?", [email]);
    if (existing) return response.status(409).json({ message: "Email already registered" });

    const passwordHash = await bcrypt.hash(password, 12);
    const result = await run(
      "INSERT INTO users (name, email, phone, password_hash) VALUES (?, ?, ?, ?)",
      [name, email, phone || null, passwordHash]
    );
    const user = await get("SELECT id, name, email, role FROM users WHERE id = ?", [result.id]);
    response.status(201).json({ token: createToken(user), user });
  } catch (error) {
    response.status(500).json({ message: "Could not create account" });
  }
});

router.post("/login", [
  body("email").isEmail().normalizeEmail(),
  body("password").isLength({ min: 1 })
], async (request, response) => {
  const errors = validationResult(request);
  if (!errors.isEmpty()) return response.status(400).json({ errors: errors.array() });

  try {
    const user = await get("SELECT * FROM users WHERE email = ?", [request.body.email]);
    if (!user || !(await bcrypt.compare(request.body.password, user.password_hash))) {
      return response.status(401).json({ message: "Invalid email or password" });
    }
    const safeUser = { id: user.id, name: user.name, email: user.email, role: user.role };
    response.json({ token: createToken(safeUser), user: safeUser });
  } catch {
    response.status(500).json({ message: "Could not sign in" });
  }
});

router.get("/me", authenticate, async (request, response) => {
  const user = await get("SELECT id, name, email, phone, role FROM users WHERE id = ?", [request.user.id]);
  if (!user) return response.status(404).json({ message: "User not found" });
  response.json({ user });
});

router.put("/me", authenticate, [
  body("name").trim().isLength({ min: 2 }).escape(),
  body("phone").optional().trim().escape()
], async (request, response) => {
  const errors = validationResult(request);
  if (!errors.isEmpty()) return response.status(400).json({ errors: errors.array() });
  await run("UPDATE users SET name = ?, phone = ? WHERE id = ?", [request.body.name, request.body.phone || null, request.user.id]);
  response.json({ message: "Profile updated" });
});

router.post("/change-password", authenticate, [
  body("currentPassword").isLength({ min: 1 }),
  body("newPassword").isLength({ min: 8 })
], async (request, response) => {
  const errors = validationResult(request);
  if (!errors.isEmpty()) return response.status(400).json({ errors: errors.array() });
  const user = await get("SELECT password_hash FROM users WHERE id = ?", [request.user.id]);
  if (!(await bcrypt.compare(request.body.currentPassword, user.password_hash))) {
    return response.status(401).json({ message: "Current password is incorrect" });
  }
  await run("UPDATE users SET password_hash = ? WHERE id = ?", [await bcrypt.hash(request.body.newPassword, 12), request.user.id]);
  response.json({ message: "Password changed" });
});

module.exports = router;
