require("dotenv").config();

const fs = require("fs");
const path = require("path");

const pool = require("./pool");

async function initDb() {
  try {
    const sql = fs.readFileSync(
      path.join(__dirname, "schema.sql"),
      "utf8"
    );

    await pool.query(sql);

    console.log("Database initialized");

    process.exit();
  } catch (error) {
    console.error(error);

    process.exit(1);
  }
}

initDb();