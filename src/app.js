require("dotenv").config();

const express = require("express");
const { Pool } = require("pg");
const path = require("path");

const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.static(path.join(__dirname, "public")));

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

app.get("/products", async (req, res) => {
  try {
    const limit = Number(req.query.limit) || 20;
    const category = req.query.category;
    const cursor = req.query.cursor;
    const search = req.query.search;
    const snapshot = req.query.snapshot;

    let query = `SELECT * FROM products`;

    const values = [];
    const whereConditions = [];

    if (category) {
      values.push(category);
      whereConditions.push(`category = $${values.length}`);
    }

    if (search) {
      values.push(`%${search}%`);
      whereConditions.push(`name ILIKE $${values.length}`);
    }

    // Freeze result set at the timestamp of the first page load
    if (snapshot) {
      values.push(snapshot);
      whereConditions.push(`created_at <= $${values.length}`);
    }

    if (cursor) {
      const [createdAt, id] = cursor.split("|");
      values.push(createdAt);
      const createdIndex = values.length;
      values.push(id);
      const idIndex = values.length;
      whereConditions.push(`(created_at, id) < ($${createdIndex}, $${idIndex})`);
    }

    if (whereConditions.length > 0) {
      query += ` WHERE ${whereConditions.join(" AND ")}`;
    }

    values.push(limit + 1);
    query += ` ORDER BY created_at DESC, id DESC LIMIT $${values.length}`;

    const result = await pool.query(query, values);
    let products = result.rows;

    let hasMore = false;
    let nextCursor = null;

    if (products.length > limit) {
      hasMore = true;
      products.pop();
      const last = products[products.length - 1];
      nextCursor = `${last.created_at.toISOString()}|${last.id}`;
    }

    res.json({ products, nextCursor, hasMore });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Server Error" });
  }
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
