require("dotenv").config();
const { Pool } = require("pg");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false,
  },
});

const categories = [
  "Electronics",
  "Books",
  "Fashion",
  "Sports",
  "Home",
  "Beauty",
];

function randomCategory() {
  return categories[Math.floor(Math.random() * categories.length)];
}

function randomPrice() {
  return (Math.random() * 5000 + 100).toFixed(2);
}

function randomDate() {
  const now = Date.now();
  const twoYearsAgo = now - 1000 * 60 * 60 * 24 * 365 * 2;

  return new Date(
    twoYearsAgo + Math.random() * (now - twoYearsAgo)
  );
}

async function seedProducts() {
  const TOTAL_PRODUCTS = 200000;
  const BATCH_SIZE = 5000;

  for (let start = 0; start < TOTAL_PRODUCTS; start += BATCH_SIZE) {
    const values = [];
    const placeholders = [];

    let index = 1;

    for (let i = 0; i < BATCH_SIZE; i++) {
      const productNumber = start + i + 1;

      const name = `Product ${productNumber}`;
      const category = randomCategory();
      const price = randomPrice();
      const createdAt = randomDate();
      const updatedAt = createdAt;

      values.push(
        name,
        category,
        price,
        createdAt,
        updatedAt
      );

      placeholders.push(
        `($${index++},$${index++},$${index++},$${index++},$${index++})`
      );
    }

    await pool.query(
      `
      INSERT INTO products
      (name, category, price, created_at, updated_at)
      VALUES
      ${placeholders.join(",")}
      `,
      values
    );

    console.log(
      `Inserted ${Math.min(
        start + BATCH_SIZE,
        TOTAL_PRODUCTS
      )} products`
    );
  }

  console.log("Finished inserting 200000 products");

  await pool.end();
}

seedProducts().catch(console.error);