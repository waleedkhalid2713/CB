/**
 * Database Factory
 * Returns the appropriate database provider based on environment
 * 
 * Usage:
 *   const db = require('./config/dbFactory');
 *   const provider = db.getProvider();
 */
const config = require('./index');

let currentProvider = null;

/**
 * Get the database provider based on configuration
 * @returns {Object} Database provider instance
 */
function getProvider() {
  if (currentProvider) {
    return currentProvider;
  }
  
  const providerType = config.dbProvider;
  
  console.log(`\n🔧 Database Configuration:`);
  console.log(`   Environment: ${config.env}`);
  console.log(`   Provider: ${providerType}`);
  
  switch (providerType) {
    case 'supabase':
      currentProvider = require('./providers/supabaseProvider');
      break;
    case 'sqlserver':
    default:
      currentProvider = require('./providers/sqlServerProvider');
      break;
  }
  
  return currentProvider;
}

/**
 * Initialize database connection
 */
async function initialize() {
  const provider = getProvider();
  await provider.getConnection();
  return provider;
}

/**
 * Close database connection
 */
async function close() {
  if (currentProvider) {
    await currentProvider.closeConnection();
    currentProvider = null;
  }
}

/**
 * Get provider name
 */
function getProviderName() {
  return config.dbProvider;
}

/**
 * Check if using SQL Server
 */
function isSqlServer() {
  return config.dbProvider === 'sqlserver';
}

/**
 * Check if using Supabase
 */
function isSupabase() {
  return config.dbProvider === 'supabase';
}

module.exports = {
  getProvider,
  initialize,
  close,
  getProviderName,
  isSqlServer,
  isSupabase
};
