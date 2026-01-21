/**
 * Configuration Index
 * Central configuration management for the C&B Processor backend
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const config = {
  // Environment
  env: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  isDevelopment: process.env.NODE_ENV !== 'production',
  
  // Server
  port: parseInt(process.env.PORT) || 5000,
  
  // Database Provider Selection
  // 'sqlserver' for local development, 'supabase' for production
  dbProvider: process.env.NODE_ENV === 'production' ? 'supabase' : 'sqlserver',
  
  // SQL Server Configuration (Development)
  sqlServer: {
    server: process.env.DB_SERVER || '127.0.0.1',
    database: process.env.DB_DATABASE || 'CBProcessor',
    user: process.env.DB_USER || 'sa',
    password: process.env.DB_PASSWORD || '',
    port: parseInt(process.env.DB_PORT) || 1433,
    options: {
      encrypt: process.env.DB_ENCRYPT === 'true',
      trustServerCertificate: process.env.DB_TRUST_SERVER_CERTIFICATE === 'true',
      enableArithAbort: true
    },
    pool: {
      max: 10,
      min: 0,
      idleTimeoutMillis: 30000
    }
  },
  
  // Supabase Configuration (Production)
  supabase: {
    url: process.env.SUPABASE_URL || '',
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
    anonKey: process.env.SUPABASE_ANON_KEY || ''
  },
  
  // CORS
  cors: {
    origins: [
      'http://localhost:5173',
      'http://localhost:3000',
      'http://localhost:8080',
      'http://127.0.0.1:5173',
      'http://127.0.0.1:8080',
      process.env.FRONTEND_URL
    ].filter(Boolean)
  }
};

module.exports = config;
