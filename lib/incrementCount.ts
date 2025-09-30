import pool from "../config/db";

export const incrementCount = async (shortId: string) => {
  const query =
    "UPDATE urls SET click_count = click_count + 1 WHERE shortId = $1";
  const values = [shortId];
  await pool.query(query, values);
};
