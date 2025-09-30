import { Pool } from "pg";

export const migrationName = "001_initial_setup";
export const migrationDescription =
  "Create initial database schema with urls and analytics tables";

export async function up(pool: Pool): Promise<void> {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    await client.query(`
      CREATE TABLE IF NOT EXISTS urls (
        shortid VARCHAR(7) PRIMARY KEY,
        originalurl VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        click_count INTEGER DEFAULT 0
      );
    `);

    // Create indexes for urls table
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_urls_short_id ON urls(shortid);
    `);

    // Commit transaction
    await client.query("COMMIT");

    console.log("✅ Initial database schema created successfully");
  } catch (error) {
    // Rollback on error
    await client.query("ROLLBACK");
    console.error("❌ Error creating initial schema:", error);
    throw error;
  } finally {
    client.release();
  }
}

export async function down(pool: Pool): Promise<void> {
  const client = await pool.connect();

  try {
    // Start transaction
    await client.query("BEGIN");

    // Drop tables in reverse order (due to potential foreign keys)
    await client.query("DROP TABLE IF EXISTS url_analytics CASCADE;");
    await client.query("DROP TABLE IF EXISTS urls CASCADE;");
    await client.query("DROP TABLE IF EXISTS migrations CASCADE;");

    // Commit transaction
    await client.query("COMMIT");

    console.log("✅ Initial database schema dropped successfully");
  } catch (error) {
    // Rollback on error
    await client.query("ROLLBACK");
    console.error("❌ Error dropping initial schema:", error);
    throw error;
  } finally {
    client.release();
  }
}
