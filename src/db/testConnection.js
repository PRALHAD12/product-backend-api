require("dotenv").config();

const pool = require("./pool");

async function test() {
  try {
    const result = await pool.query(
      "SELECT NOW()"
    );

    console.log(result.rows);

    process.exit();
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
}

test();