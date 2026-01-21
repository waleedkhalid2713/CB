/**
 * Repository Index
 * Central export for all repositories
 */

module.exports = {
  branchRepository: require('./BranchRepository'),
  categoryRepository: require('./CategoryRepository'),
  employeeRepository: require('./EmployeeRepository'),
  attendanceRepository: require('./AttendanceRepository'),
  payrollRunRepository: require('./PayrollRunRepository'),
  settingsRepository: require('./SettingsRepository')
};
