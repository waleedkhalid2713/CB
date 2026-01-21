/**
 * C&B Processor Backend Server
 * Multi-database architecture with environment-based provider switching
 */

// CRITICAL: Load environment variables FIRST before any other imports
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const config = require('./config');
const dbFactory = require('./config/dbFactory');

// Log environment configuration at startup
console.log('\n📋 Environment Configuration:');
console.log(`   NODE_ENV: ${process.env.NODE_ENV || 'not set (defaulting to development)'}`);
console.log(`   DB_DATABASE: ${process.env.DB_DATABASE || 'not set'}`);
console.log(`   DB_SERVER: ${process.env.DB_SERVER || 'not set'}`);
console.log(`   PORT: ${process.env.PORT || '5000 (default)'}`);
console.log(`   Config dbProvider: ${config.dbProvider}`);

// Import Controllers (database-agnostic)
const {
  branchesController,
  categoriesController,
  employeesController,
  attendanceController,
  payrollRunsController,
  settingsController
} = require('./controllers');

// Legacy routes (for modules not yet migrated)
const payrollEntriesRoutes = require('./routes/payrollEntries');
const taxSlabsRoutes = require('./routes/taxSlabs');
const eobiSettingsRoutes = require('./routes/eobiSettings');
const securityInstallmentsRoutes = require('./routes/securityInstallments');
const finalSettlementsRoutes = require('./routes/finalSettlements');
const customColumnsRoutes = require('./routes/customColumns');
const remarksLogRoutes = require('./routes/remarksLog');
const installmentsRoutes = require('./routes/installments');
const usersRoutes = require('./routes/users');
const securityRefundLogRoutes = require('./routes/securityRefundLog');
const reportsRoutes = require('./routes/reports');

const app = express();

// Middleware
app.use(cors({
  origin: config.cors.origins,
  credentials: true
}));
app.use(express.json());

// Health Check with provider info
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'C&B Processor API is running',
    environment: config.env,
    dbProvider: dbFactory.getProviderName()
  });
});

// New Controllers (Repository Pattern - Database Agnostic)
app.use('/api/employees', employeesController);
app.use('/api/branches', branchesController);
app.use('/api/categories', categoriesController);
app.use('/api/attendance', attendanceController);
app.use('/api/payroll-runs', payrollRunsController);
app.use('/api/settings', settingsController);

// Legacy Routes (SQL Server specific - to be migrated)
app.use('/api/payroll-entries', payrollEntriesRoutes);
app.use('/api/tax-slabs', taxSlabsRoutes);
app.use('/api/eobi-settings', eobiSettingsRoutes);
app.use('/api/security-installments', securityInstallmentsRoutes);
app.use('/api/final-settlements', finalSettlementsRoutes);
app.use('/api/custom-columns', customColumnsRoutes);
app.use('/api/remarks-log', remarksLogRoutes);
app.use('/api/installments', installmentsRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/security-refund-log', securityRefundLogRoutes);
app.use('/api/reports', reportsRoutes);

// Unified installment routes for frontend compatibility
app.use('/api/security-installments', installmentsRoutes);
app.use('/api/pf-loan-installments', installmentsRoutes);
app.use('/api/advance-installments', installmentsRoutes);
app.use('/api/installment-skip-log', installmentsRoutes);

// Error Handler
app.use((err, req, res, next) => {
  console.error('Error:', err.message);
  res.status(500).json({ error: err.message });
});

// Start Server
async function startServer() {
  try {
    await dbFactory.initialize();
    app.listen(config.port, () => {
      console.log(`\n🚀 C&B Processor API running on http://localhost:${config.port}`);
      console.log(`📊 Health check: http://localhost:${config.port}/api/health`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();
