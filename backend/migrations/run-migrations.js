const fs = require('fs');
const path = require('path');
const { getConnection, closeConnection } = require('../config/database');

// Migration tracking table name
const MIGRATION_TABLE = '_migrations';

/**
 * Get all migration files sorted by version
 */
function getMigrationFiles() {
  const migrationsDir = __dirname;
  const files = fs.readdirSync(migrationsDir)
    .filter(f => f.endsWith('.sql') && /^\d{3}_/.test(f))
    .sort();
  return files;
}

/**
 * Ensure migration tracking table exists
 */
async function ensureMigrationTable(pool) {
  const createTableSQL = `
    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = '${MIGRATION_TABLE}')
    BEGIN
      CREATE TABLE ${MIGRATION_TABLE} (
        id INT IDENTITY(1,1) PRIMARY KEY,
        version NVARCHAR(10) NOT NULL,
        filename NVARCHAR(255) NOT NULL,
        applied_at DATETIMEOFFSET NOT NULL DEFAULT SYSDATETIMEOFFSET(),
        checksum NVARCHAR(64) NULL
      );
      PRINT 'Created migration tracking table';
    END
  `;
  await pool.request().query(createTableSQL);
}

/**
 * Get applied migrations from tracking table
 */
async function getAppliedMigrations(pool) {
  const result = await pool.request().query(`SELECT version, filename FROM ${MIGRATION_TABLE}`);
  return new Set(result.recordset.map(r => r.version));
}

/**
 * Record migration as applied
 */
async function recordMigration(pool, version, filename) {
  await pool.request().query(`
    INSERT INTO ${MIGRATION_TABLE} (version, filename)
    VALUES ('${version}', '${filename}')
  `);
}

/**
 * Execute a single migration file
 */
async function executeMigration(pool, filename) {
  const migrationPath = path.join(__dirname, filename);
  const migrationSQL = fs.readFileSync(migrationPath, 'utf8');
  
  // Split by GO statements and execute each batch
  const batches = migrationSQL.split(/\nGO\n/i).filter(batch => batch.trim());
  
  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i].trim();
    if (batch && !batch.startsWith('--')) {
      try {
        await pool.request().query(batch);
      } catch (err) {
        // Ignore "already exists" errors for idempotent migrations
        if (!err.message.includes('already exists') && 
            !err.message.includes('There is already') &&
            !err.message.includes('Cannot insert duplicate')) {
          throw err;
        }
      }
    }
  }
}

/**
 * Update migration log JSON file
 */
function updateMigrationLog(version, filename, status) {
  const logPath = path.join(__dirname, 'migration_log.json');
  let log = { migrations: [], last_updated: new Date().toISOString().split('T')[0] };
  
  if (fs.existsSync(logPath)) {
    log = JSON.parse(fs.readFileSync(logPath, 'utf8'));
  }
  
  const migrationIndex = log.migrations.findIndex(m => m.version === version);
  if (migrationIndex >= 0) {
    log.migrations[migrationIndex].status = status;
    log.migrations[migrationIndex].applied_at = new Date().toISOString();
  }
  
  log.last_updated = new Date().toISOString().split('T')[0];
  fs.writeFileSync(logPath, JSON.stringify(log, null, 2));
}

/**
 * Main migration runner
 */
async function runMigrations(options = {}) {
  const { specific, force } = options;
  
  console.log('🚀 Starting database migrations...\n');
  console.log('📁 Migration directory:', __dirname);
  
  try {
    const pool = await getConnection();
    
    // Ensure tracking table exists
    await ensureMigrationTable(pool);
    
    // Get applied migrations
    const appliedMigrations = force ? new Set() : await getAppliedMigrations(pool);
    console.log(`📋 Already applied: ${appliedMigrations.size} migrations\n`);
    
    // Get all migration files
    const migrationFiles = getMigrationFiles();
    console.log(`📦 Found ${migrationFiles.length} migration files\n`);
    
    let appliedCount = 0;
    let skippedCount = 0;
    
    for (const filename of migrationFiles) {
      const version = filename.split('_')[0];
      
      // Skip if specific version requested and this isn't it
      if (specific && version !== specific) {
        continue;
      }
      
      // Skip if already applied (unless forced)
      if (appliedMigrations.has(version) && !force) {
        console.log(`⏭️  Skipping ${filename} (already applied)`);
        skippedCount++;
        continue;
      }
      
      console.log(`🔄 Applying ${filename}...`);
      
      try {
        await executeMigration(pool, filename);
        await recordMigration(pool, version, filename);
        updateMigrationLog(version, filename, 'applied');
        console.log(`✅ ${filename} applied successfully\n`);
        appliedCount++;
      } catch (err) {
        console.error(`❌ ${filename} failed:`, err.message);
        updateMigrationLog(version, filename, 'failed');
        throw err;
      }
    }
    
    console.log('\n====================================');
    console.log(`✅ Migration complete!`);
    console.log(`   Applied: ${appliedCount}`);
    console.log(`   Skipped: ${skippedCount}`);
    console.log('====================================\n');
    
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    process.exit(1);
  } finally {
    await closeConnection();
  }
}

// CLI handling
const args = process.argv.slice(2);
const options = {
  specific: args.find(a => a.startsWith('--version='))?.split('=')[1],
  force: args.includes('--force')
};

if (args.includes('--help')) {
  console.log(`
Usage: node run-migrations.js [options]

Options:
  --version=XXX   Run only migration version XXX (e.g., --version=002)
  --force         Re-run migrations even if already applied
  --help          Show this help message
  
Examples:
  node run-migrations.js                    # Run all pending migrations
  node run-migrations.js --version=002      # Run only migration 002
  node run-migrations.js --force            # Force re-run all migrations
`);
  process.exit(0);
}

runMigrations(options);
