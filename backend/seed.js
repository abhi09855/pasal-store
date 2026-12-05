require("dotenv").config();

const bcrypt = require("bcryptjs");
const { initializeDatabase, run, get } = require("./database");

async function seed() {
  initializeDatabase();

  const categories = ["Fashion", "Electronics", "Home", "Beauty"];
  for (const name of categories) {
    await run("INSERT OR IGNORE INTO categories (name) VALUES (?)", [name]);
  }

  const adminEmail = process.env.ADMIN_EMAIL || "admin@pasal.local";
  const existingAdmin = await get("SELECT id FROM users WHERE email = ?", [adminEmail]);
  if (!existingAdmin) {
    const password = process.env.ADMIN_PASSWORD || "ChangeMeNow123!";
    await run("INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)", ["Pasal Admin", adminEmail, null, await bcrypt.hash(password, 12), "admin"]);
  }

  const existingProducts = await get("SELECT COUNT(*) AS count FROM products");
  if (!existingProducts || existingProducts.count === 0) {
    const products = [
      ["Wireless Headphones", "Electronics", 3490, 20, "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=700&q=85"],
      ["Everyday Denim Jacket", "Fashion", 4200, 14, "https://images.unsplash.com/photo-1523205771623-e0faa4d2813d?auto=format&fit=crop&w=700&q=85"],
      ["Smart Watch S2", "Electronics", 5900, 12, "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=700&q=85"],
      ["Handmade Ceramic Set", "Home", 1850, 25, "https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=700&q=85"],
      ["Classic White Sneakers", "Fashion", 3790, 18, "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=700&q=85"],
      ["Warm Table Lamp", "Home", 2650, 10, "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=700&q=85"],
      ["Hydrating Skin Duo", "Beauty", 2100, 30, "https://images.unsplash.com/photo-1556228578-8c89e6adf883?auto=format&fit=crop&w=700&q=85"],
      ["Portable Speaker", "Electronics", 3200, 16, "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=700&q=85"]
    ];

    for (const [name, categoryName, price, stock, imageUrl] of products) {
      const category = await get("SELECT id FROM categories WHERE name = ?", [categoryName]);
      await run("INSERT INTO products (name, description, category_id, price, stock, image_url, rating) VALUES (?, ?, ?, ?, ?, ?, ?)", [name, "Designed for everyday use.", category.id, price, stock, imageUrl, 4.6]);
    }
  }

  await run("INSERT OR IGNORE INTO coupons (code, percent_off) VALUES (?, ?)", ["PASAL15", 15]);
  console.log("Database seeded successfully");
  process.exit(0);
}

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});
