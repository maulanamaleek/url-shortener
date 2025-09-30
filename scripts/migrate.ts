import dotenv from "dotenv";
import { Pool } from "pg";
import * as fs from "fs";
import * as path from "path";

// Load environment variables
dotenv.config();

interface Migration {
  name: string;
  description: string;
  up: (pool: Pool) => Promise<void>;
  down: (pool: Pool) => Promise<void>;
}

class MigrationRunner {
  private pool: Pool;
  private migrationsDir: string;

  constructor() {
    this.pool = new Pool({
      host: process.env.DB_HOST || "localhost",
      port: Number(process.env.DB_PORT) || 5432,
      database: process.env.DB_NAME || "url_short",
      user: process.env.DB_USER || "postgres",
      password: process.env.DB_PASSWORD || "postgres",
    });

    this.migrationsDir = path.join(__dirname, "../migrations");
  }

  async ensureMigrationsTable(): Promise<void> {
    const client = await this.pool.connect();
    try {
      await client.query(`
        CREATE TABLE IF NOT EXISTS migrations (
          id SERIAL PRIMARY KEY,
          name VARCHAR(255) UNIQUE NOT NULL,
          description TEXT,
          executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          execution_time_ms INTEGER
        );
      `);
    } finally {
      client.release();
    }
  }

  async getExecutedMigrations(): Promise<string[]> {
    const client = await this.pool.connect();
    try {
      const result = await client.query(
        "SELECT name FROM migrations ORDER BY executed_at"
      );
      return result.rows.map((row) => row.name);
    } finally {
      client.release();
    }
  }

  async loadMigrations(): Promise<Migration[]> {
    const migrationFiles = fs
      .readdirSync(this.migrationsDir)
      .filter((file) => file.endsWith(".ts") && file !== "migrations.ts")
      .sort();

    const migrations: Migration[] = [];

    for (const file of migrationFiles) {
      const migrationPath = path.join(this.migrationsDir, file);
      const migration = await import(migrationPath);

      migrations.push({
        name: migration.migrationName || file.replace(".ts", ""),
        description: migration.migrationDescription || "",
        up: migration.up,
        down: migration.down,
      });
    }

    return migrations;
  }

  async runMigrations(): Promise<void> {
    console.log("🚀 Starting migration process...");

    await this.ensureMigrationsTable();

    const executedMigrations = await this.getExecutedMigrations();
    const allMigrations = await this.loadMigrations();

    const pendingMigrations = allMigrations.filter(
      (migration) => !executedMigrations.includes(migration.name)
    );

    if (pendingMigrations.length === 0) {
      console.log("✅ No pending migrations found. Database is up to date.");
      return;
    }

    console.log(`📋 Found ${pendingMigrations.length} pending migration(s):`);
    pendingMigrations.forEach((migration) => {
      console.log(`   - ${migration.name}: ${migration.description}`);
    });

    for (const migration of pendingMigrations) {
      const startTime = Date.now();
      console.log(`\n⏳ Running migration: ${migration.name}`);

      try {
        await migration.up(this.pool);

        const executionTime = Date.now() - startTime;

        // Record successful migration
        const client = await this.pool.connect();
        try {
          await client.query(
            "INSERT INTO migrations (name, description, execution_time_ms) VALUES ($1, $2, $3)",
            [migration.name, migration.description, executionTime]
          );
        } finally {
          client.release();
        }

        console.log(
          `✅ Migration ${migration.name} completed in ${executionTime}ms`
        );
      } catch (error) {
        console.error(`❌ Migration ${migration.name} failed:`, error);
        throw error;
      }
    }

    console.log("\n🎉 All migrations completed successfully!");
  }

  async rollbackMigration(migrationName?: string): Promise<void> {
    console.log("🔄 Starting rollback process...");

    await this.ensureMigrationsTable();

    const executedMigrations = await this.getExecutedMigrations();
    const allMigrations = await this.loadMigrations();

    if (executedMigrations.length === 0) {
      console.log("ℹ️  No migrations to rollback.");
      return;
    }

    let targetMigration: string;

    if (migrationName) {
      if (!executedMigrations.includes(migrationName)) {
        console.error(`❌ Migration ${migrationName} has not been executed.`);
        return;
      }
      targetMigration = migrationName;
    } else {
      // Rollback the last migration
      targetMigration = executedMigrations[executedMigrations.length - 1];
    }

    const migration = allMigrations.find((m) => m.name === targetMigration);

    if (!migration) {
      console.error(`❌ Migration file for ${targetMigration} not found.`);
      return;
    }

    console.log(`⏳ Rolling back migration: ${targetMigration}`);

    try {
      await migration.down(this.pool);

      // Remove migration record
      const client = await this.pool.connect();
      try {
        await client.query("DELETE FROM migrations WHERE name = $1", [
          targetMigration,
        ]);
      } finally {
        client.release();
      }

      console.log(`✅ Migration ${targetMigration} rolled back successfully`);
    } catch (error) {
      console.error(`❌ Rollback of ${targetMigration} failed:`, error);
      throw error;
    }
  }

  async getStatus(): Promise<void> {
    console.log("📊 Migration Status:");

    await this.ensureMigrationsTable();

    const executedMigrations = await this.getExecutedMigrations();
    const allMigrations = await this.loadMigrations();

    console.log(`\n✅ Executed migrations (${executedMigrations.length}):`);
    if (executedMigrations.length === 0) {
      console.log("   None");
    } else {
      executedMigrations.forEach((name) => console.log(`   - ${name}`));
    }

    const pendingMigrations = allMigrations.filter(
      (migration) => !executedMigrations.includes(migration.name)
    );

    console.log(`\n⏳ Pending migrations (${pendingMigrations.length}):`);
    if (pendingMigrations.length === 0) {
      console.log("   None");
    } else {
      pendingMigrations.forEach((migration) =>
        console.log(`   - ${migration.name}: ${migration.description}`)
      );
    }
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}

async function main() {
  const runner = new MigrationRunner();

  try {
    const command = process.argv[2];
    const migrationName = process.argv[3];

    switch (command) {
      case "up":
      case "migrate":
        await runner.runMigrations();
        break;

      case "down":
      case "rollback":
        await runner.rollbackMigration(migrationName);
        break;

      case "status":
        await runner.getStatus();
        break;

      default:
        console.log("Usage:");
        console.log("  npm run migrate up     - Run pending migrations");
        console.log("  npm run migrate down   - Rollback last migration");
        console.log(
          "  npm run migrate down <name> - Rollback specific migration"
        );
        console.log("  npm run migrate status - Show migration status");
        break;
    }
  } catch (error) {
    console.error("Migration failed:", error);
    process.exit(1);
  } finally {
    await runner.close();
  }
}

if (require.main === module) {
  main();
}
