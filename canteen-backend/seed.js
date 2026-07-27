require("dotenv").config();
const bcrypt = require("bcryptjs");
const pool = require("./db");

const CATEGORIES = [
  { id: "burger", label: "Burger", emoji: "🍔", sort_order: 1 },
  { id: "pizza", label: "Pizza", emoji: "🍕", sort_order: 2 },
  { id: "rolls", label: "Rolls", emoji: "🌯", sort_order: 3 },
  { id: "tea", label: "Tea", emoji: "🍵", sort_order: 4 },
  { id: "beverages", label: "Beverages", emoji: "🥤", sort_order: 5 },
  { id: "momos", label: "Momos", emoji: "🥟", sort_order: 6 },
  { id: "paratha", label: "Paratha", emoji: "🫓", sort_order: 7 },
  { id: "rice", label: "Rice", emoji: "🍚", sort_order: 8 },
  { id: "sandwich", label: "Sandwich", emoji: "🥪", sort_order: 9 },
];

const MENU = [
  { id: "margherita", name: "Margherita Pizza", description: "Classic cheese and tomato", price: 90, category_id: "pizza", popular: 1, image_url: "https://images.unsplash.com/photo-1548365328-9f547fb0953e?w=400&q=80" },
  { id: "vegroll", name: "Veg Roll", description: "Fresh veggies wrapped in flatbread", price: 35, category_id: "rolls", popular: 1, image_url: "https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=400&q=80" },
  { id: "vegburger", name: "Veg Burger", description: "Crispy veg patty with fresh veggies", price: 40, category_id: "burger", popular: 1, image_url: "https://images.unsplash.com/photo-1550547660-d9450f859349?w=400&q=80" },
  { id: "cappuccino", name: "Cappuccino", description: "Espresso with steamed milk", price: 30, category_id: "beverages", popular: 1, image_url: "https://images.unsplash.com/photo-1572442388796-11668a67e53d?w=400&q=80" },
  { id: "chai", name: "Masala Chai", description: "Spiced Indian tea", price: 15, category_id: "tea", popular: 1, image_url: "https://images.unsplash.com/photo-1571934811356-5cc061b6821f?w=400&q=80" },
  { id: "momos", name: "Veg Steamed Momos", description: "8 pieces with spicy chutney", price: 50, category_id: "momos", popular: 1, image_url: "https://images.unsplash.com/photo-1626777553635-be62f0857d17?w=400&q=80" },
  { id: "paratha", name: "Aloo Paratha", description: "Stuffed with spiced potato", price: 35, category_id: "paratha", popular: 1, image_url: "https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=400&q=80" },
  { id: "friedrice", name: "Veg Fried Rice", description: "Wok-tossed with veggies", price: 60, category_id: "rice", popular: 1, image_url: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=400&q=80" },
  { id: "paneerroll", name: "Paneer Roll", description: "Grilled paneer with masala", price: 50, category_id: "rolls", popular: 1, image_url: "https://images.unsplash.com/photo-1601050690597-df0568f70950?w=400&q=80" },
  { id: "coldcoffee", name: "Cold Coffee", description: "Chilled and creamy", price: 40, category_id: "beverages", popular: 1, image_url: "https://images.unsplash.com/photo-1517701604599-bb29b565090c?w=400&q=80" },
  { id: "mangoshake", name: "Mango Shake", description: "Thick and creamy mango", price: 40, category_id: "beverages", popular: 1, image_url: "https://images.unsplash.com/photo-1546173159-315724a31696?w=400&q=80" },
  { id: "clubsandwich", name: "Club Sandwich", description: "Triple decker loaded", price: 55, category_id: "sandwich", popular: 1, image_url: "https://images.unsplash.com/photo-1567234669003-dce7a7a88821?w=400&q=80" },
  { id: "cheeseburger", name: "Cheese Burger", description: "Loaded with melted cheese", price: 55, category_id: "burger", popular: 1, image_url: "https://images.unsplash.com/photo-1553979459-d2229ba7433b?w=400&q=80" },
];

async function seed() {
  console.log("Seeding categories...");
  for (const c of CATEGORIES) {
    await pool.query(
      `INSERT INTO categories (id, label, emoji, sort_order) VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE label = VALUES(label), emoji = VALUES(emoji), sort_order = VALUES(sort_order)`,
      [c.id, c.label, c.emoji, c.sort_order]
    );
  }

  console.log("Seeding menu items...");
  for (const item of MENU) {
    await pool.query(
      `INSERT INTO menu_items (id, name, description, price, category_id, popular, image_url)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         name = VALUES(name), description = VALUES(description), price = VALUES(price),
         category_id = VALUES(category_id), popular = VALUES(popular), image_url = VALUES(image_url)`,
      [item.id, item.name, item.description, item.price, item.category_id, item.popular, item.image_url]
    );
  }

  console.log("Seeding default settings...");
  const defaults = {
    delivery_charge: "2",
    delivery_open: "1",
    store_open: "1",
    cash_enabled: "1",
    restaurant_name: "My Canteen",
    restaurant_logo: "",
    support_number: "8873718153",
    upi_id: "",
    min_delivery_amount: "100",
    prep_time_minutes: "20",
    sound_enabled: "1",
  };
  for (const [key, value] of Object.entries(defaults)) {
    await pool.query(
      `INSERT INTO settings (setting_key, setting_value) VALUES (?, ?)
       ON DUPLICATE KEY UPDATE setting_value = setting_value`, // don't overwrite if admin already changed it
      [key, value]
    );
  }

  const adminUsername = process.env.SEED_ADMIN_USERNAME || "admin";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "admin123";
  const kitchenUsername = process.env.SEED_KITCHEN_USERNAME || "kitchen";
  const kitchenPassword = process.env.SEED_KITCHEN_PASSWORD || "kitchen123";

  console.log("Creating/updating admin + kitchen accounts...");
  const adminHash = await bcrypt.hash(adminPassword, 10);
  const kitchenHash = await bcrypt.hash(kitchenPassword, 10);

  await pool.query(
    `INSERT INTO users (username, password_hash, role) VALUES (?, ?, 'admin')
     ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), role = 'admin'`,
    [adminUsername, adminHash]
  );
  await pool.query(
    `INSERT INTO users (username, password_hash, role) VALUES (?, ?, 'kitchen')
     ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), role = 'kitchen'`,
    [kitchenUsername, kitchenHash]
  );

  console.log("Done.");
  console.log(`Admin login   -> ${adminUsername} / ${adminPassword}`);
  console.log(`Kitchen login -> ${kitchenUsername} / ${kitchenPassword}`);
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
