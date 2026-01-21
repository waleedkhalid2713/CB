/**
 * Settings Repository
 * Handles all database operations for payroll and attendance settings
 */
const BaseRepository = require('./BaseRepository');

class SettingsRepository extends BaseRepository {
  constructor() {
    super('payroll_settings');
  }
  
  /**
   * Get payroll settings
   */
  async getPayrollSettings() {
    const provider = this.getProvider();
    
    if (this.isSqlServer()) {
      return provider.queryOne(`SELECT TOP 1 * FROM ${this.tableName}`);
    } else {
      return provider.query(this.tableName, { limit: 1, single: true });
    }
  }
  
  /**
   * Upsert payroll settings
   */
  async upsertPayrollSettings(data) {
    const provider = this.getProvider();
    const existing = await this.getPayrollSettings();
    
    if (existing) {
      if (this.isSqlServer()) {
        await provider.execute(
          `UPDATE ${this.tableName} SET
             fiscal_year = @fiscal_year, calculation_basis = @calculation_basis,
             pf_basis = @pf_basis, social_security_rate = @social_security_rate,
             social_security_ceiling = @social_security_ceiling, updated_at = GETDATE()
           WHERE id = @id`,
          {
            id: { type: provider.types.uuid, value: existing.id },
            fiscal_year: { type: provider.types.string, value: data.fiscal_year },
            calculation_basis: { type: provider.types.string, value: data.calculation_basis || 'Standard 30 Days' },
            pf_basis: { type: provider.types.string, value: data.pf_basis || 'Gross' },
            social_security_rate: { type: provider.types.decimal(5, 2), value: data.social_security_rate || 6 },
            social_security_ceiling: { type: provider.types.decimal(18, 2), value: data.social_security_ceiling || 25000 }
          }
        );
        return { id: existing.id, ...data };
      } else {
        return provider.update(this.tableName, existing.id, data);
      }
    } else {
      const id = this.generateId();
      if (this.isSqlServer()) {
        await provider.execute(
          `INSERT INTO ${this.tableName} (id, fiscal_year, calculation_basis, pf_basis, social_security_rate, social_security_ceiling, created_at, updated_at)
           VALUES (@id, @fiscal_year, @calculation_basis, @pf_basis, @social_security_rate, @social_security_ceiling, GETDATE(), GETDATE())`,
          {
            id: { type: provider.types.uuid, value: id },
            fiscal_year: { type: provider.types.string, value: data.fiscal_year || '2025-26' },
            calculation_basis: { type: provider.types.string, value: data.calculation_basis || 'Standard 30 Days' },
            pf_basis: { type: provider.types.string, value: data.pf_basis || 'Gross' },
            social_security_rate: { type: provider.types.decimal(5, 2), value: data.social_security_rate || 6 },
            social_security_ceiling: { type: provider.types.decimal(18, 2), value: data.social_security_ceiling || 25000 }
          }
        );
        return { id, ...data };
      } else {
        return provider.insert(this.tableName, data);
      }
    }
  }
  
  /**
   * Get attendance config
   */
  async getAttendanceConfig() {
    const provider = this.getProvider();
    
    if (this.isSqlServer()) {
      return provider.queryOne(`SELECT TOP 1 * FROM attendance_config WHERE is_active = 1`);
    } else {
      return provider.query('attendance_config', {
        filters: [{ method: 'eq', column: 'is_active', value: true }],
        limit: 1,
        single: true
      });
    }
  }
  
  /**
   * Upsert attendance config
   */
  async upsertAttendanceConfig(data) {
    const provider = this.getProvider();
    const existing = await this.getAttendanceConfig();
    
    if (existing) {
      if (this.isSqlServer()) {
        await provider.execute(
          `UPDATE attendance_config SET cut_off_date = @cut_off_date, updated_at = GETDATE() WHERE id = @id`,
          {
            id: { type: provider.types.uuid, value: existing.id },
            cut_off_date: { type: provider.types.int, value: data.cut_off_date || 25 }
          }
        );
        return { id: existing.id, ...data };
      } else {
        return provider.update('attendance_config', existing.id, data);
      }
    } else {
      const id = this.generateId();
      if (this.isSqlServer()) {
        await provider.execute(
          `INSERT INTO attendance_config (id, cut_off_date, is_active, created_at, updated_at)
           VALUES (@id, @cut_off_date, 1, GETDATE(), GETDATE())`,
          {
            id: { type: provider.types.uuid, value: id },
            cut_off_date: { type: provider.types.int, value: data.cut_off_date || 25 }
          }
        );
        return { id, ...data };
      } else {
        return provider.insert('attendance_config', { ...data, is_active: true });
      }
    }
  }
}

module.exports = new SettingsRepository();
