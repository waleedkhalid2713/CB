/**
 * SQL Server Database Provider
 * Handles all SQL Server specific connection and query logic
 */
const sql = require('mssql');
const config = require('../index');

let pool = null;

/**
 * Get SQL Server connection pool
 */
async function getConnection() {
  try {
    if (pool) {
      return pool;
    }
    pool = await sql.connect(config.sqlServer);
    console.log('✅ Connected to SQL Server successfully');
    console.log(`   Server: ${config.sqlServer.server}`);
    console.log(`   Database: ${config.sqlServer.database}`);
    return pool;
  } catch (error) {
    console.error('❌ SQL Server connection failed:', error.message);
    throw error;
  }
}

/**
 * Close SQL Server connection
 */
async function closeConnection() {
  try {
    if (pool) {
      await pool.close();
      pool = null;
      console.log('SQL Server connection closed');
    }
  } catch (error) {
    console.error('Error closing SQL Server connection:', error.message);
  }
}

/**
 * Infer SQL type from JavaScript value
 */
function inferSqlType(value) {
  if (value === null || value === undefined) {
    return sql.NVarChar;
  }
  if (typeof value === 'string') {
    // Check if it's a UUID
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) {
      return sql.UniqueIdentifier;
    }
    return sql.NVarChar;
  }
  if (typeof value === 'number') {
    if (Number.isInteger(value)) {
      return sql.Int;
    }
    return sql.Decimal(18, 2);
  }
  if (typeof value === 'boolean') {
    return sql.Bit;
  }
  if (value instanceof Date) {
    return sql.DateTime;
  }
  // Default to NVarChar for unknown types
  return sql.NVarChar;
}

/**
 * Execute a raw query with auto-type inference for parameters
 */
async function query(queryString, params = {}) {
  const dbPool = await getConnection();
  const request = dbPool.request();
  
  // Add parameters with auto-inferred types
  for (const [key, value] of Object.entries(params)) {
    // Support both { type, value } format and simple values
    if (value && typeof value === 'object' && 'type' in value && 'value' in value) {
      request.input(key, value.type, value.value);
    } else {
      const sqlType = inferSqlType(value);
      request.input(key, sqlType, value);
    }
  }
  
  try {
    const result = await request.query(queryString);
    return result.recordset || [];
  } catch (error) {
    console.error('SQL Query Error:', error.message);
    console.error('Query:', queryString);
    console.error('Params:', JSON.stringify(params, null, 2));
    throw error;
  }
}

/**
 * Execute a query and return single result
 */
async function queryOne(queryString, params = {}) {
  const results = await query(queryString, params);
  return results[0] || null;
}

/**
 * Execute an insert/update/delete with auto-type inference
 */
async function execute(queryString, params = {}) {
  const dbPool = await getConnection();
  const request = dbPool.request();
  
  for (const [key, value] of Object.entries(params)) {
    // Support both { type, value } format and simple values
    if (value && typeof value === 'object' && 'type' in value && 'value' in value) {
      request.input(key, value.type, value.value);
    } else {
      const sqlType = inferSqlType(value);
      request.input(key, sqlType, value);
    }
  }
  
  try {
    const result = await request.query(queryString);
    return result;
  } catch (error) {
    console.error('SQL Execute Error:', error.message);
    console.error('Query:', queryString);
    console.error('Params:', JSON.stringify(params, null, 2));
    throw error;
  }
}

/**
 * Get current timestamp function for SQL Server
 */
function now() {
  return 'GETDATE()';
}

/**
 * Get parameter placeholder style
 */
function param(name) {
  return `@${name}`;
}

/**
 * Get SQL types for parameter binding
 */
const types = {
  uuid: sql.UniqueIdentifier,
  string: sql.NVarChar,
  text: sql.NVarChar(sql.MAX),
  int: sql.Int,
  decimal: (precision, scale) => sql.Decimal(precision, scale),
  boolean: sql.Bit,
  date: sql.Date,
  datetime: sql.DateTime
};

module.exports = {
  name: 'sqlserver',
  getConnection,
  closeConnection,
  query,
  queryOne,
  execute,
  now,
  param,
  types,
  sql // Export raw sql for advanced usage
};
