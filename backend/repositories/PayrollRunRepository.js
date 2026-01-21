/**
 * Payroll Run Repository
 * Handles all database operations for payroll runs
 */
const BaseRepository = require('./BaseRepository');

class PayrollRunRepository extends BaseRepository {
  constructor() {
    super('payroll_runs');
  }
  
  /**
   * Get all payroll runs
   */
  async findAll() {
    const provider = this.getProvider();
    
    if (this.isSqlServer()) {
      return provider.query(
        `SELECT * FROM ${this.tableName} ORDER BY year DESC, month DESC`
      );
    } else {
      const client = provider.getConnection();
      const { data, error } = await client
        .from(this.tableName)
        .select('*')
        .order('year', { ascending: false })
        .order('month', { ascending: false });
      
      if (error) throw error;
      return data;
    }
  }
  
  /**
   * Find by month and year
   */
  async findByPeriod(month, year) {
    const provider = this.getProvider();
    
    if (this.isSqlServer()) {
      return provider.queryOne(
        `SELECT * FROM ${this.tableName} WHERE month = @month AND year = @year`,
        {
          month: { type: provider.types.int, value: parseInt(month) },
          year: { type: provider.types.int, value: parseInt(year) }
        }
      );
    } else {
      return provider.query(this.tableName, {
        filters: [
          { method: 'eq', column: 'month', value: month },
          { method: 'eq', column: 'year', value: year }
        ],
        single: true
      });
    }
  }
  
  /**
   * Create payroll run
   */
  async create(data) {
    const provider = this.getProvider();
    const id = this.generateId();
    
    if (this.isSqlServer()) {
      await provider.execute(
        `INSERT INTO ${this.tableName} (id, month, year, status, is_locked, total_employees, total_gross, total_deductions, total_net, processed_by, created_at)
         VALUES (@id, @month, @year, @status, 0, 0, 0, 0, 0, @processed_by, GETDATE())`,
        {
          id: { type: provider.types.uuid, value: id },
          month: { type: provider.types.int, value: data.month },
          year: { type: provider.types.int, value: data.year },
          status: { type: provider.types.string, value: data.status || 'Draft' },
          processed_by: { type: provider.types.string, value: data.processed_by || null }
        }
      );
      return { id, ...data };
    } else {
      return provider.insert(this.tableName, {
        month: data.month,
        year: data.year,
        status: data.status || 'Draft',
        is_locked: false,
        total_employees: 0,
        total_gross: 0,
        total_deductions: 0,
        total_net: 0,
        processed_by: data.processed_by || null
      });
    }
  }
  
  /**
   * Update payroll run
   */
  async update(id, data) {
    const provider = this.getProvider();
    
    if (this.isSqlServer()) {
      await provider.execute(
        `UPDATE ${this.tableName} SET 
           status = @status, is_locked = @is_locked, total_employees = @total_employees,
           total_gross = @total_gross, total_deductions = @total_deductions, 
           total_net = @total_net, processed_at = @processed_at
         WHERE id = @id`,
        {
          id: { type: provider.types.uuid, value: id },
          status: { type: provider.types.string, value: data.status },
          is_locked: { type: provider.types.boolean, value: data.is_locked || false },
          total_employees: { type: provider.types.int, value: data.total_employees || 0 },
          total_gross: { type: provider.types.decimal(18, 2), value: data.total_gross || 0 },
          total_deductions: { type: provider.types.decimal(18, 2), value: data.total_deductions || 0 },
          total_net: { type: provider.types.decimal(18, 2), value: data.total_net || 0 },
          processed_at: { type: provider.types.datetime, value: data.processed_at || null }
        }
      );
      return { id, ...data };
    } else {
      return provider.update(this.tableName, id, data);
    }
  }
  
  /**
   * Lock/unlock payroll
   */
  async setLocked(id, isLocked) {
    const provider = this.getProvider();
    
    if (this.isSqlServer()) {
      await provider.execute(
        `UPDATE ${this.tableName} SET is_locked = @is_locked WHERE id = @id`,
        {
          id: { type: provider.types.uuid, value: id },
          is_locked: { type: provider.types.boolean, value: isLocked }
        }
      );
      return { id, is_locked: isLocked };
    } else {
      return provider.update(this.tableName, id, { is_locked: isLocked });
    }
  }
  
  /**
   * Check if payroll is locked
   */
  async isLocked(id) {
    const run = await this.findById(id);
    return run?.is_locked || false;
  }
  
  /**
   * Delete payroll run with cascade delete of entries
   */
  async delete(id) {
    const provider = this.getProvider();
    
    if (this.isSqlServer()) {
      // First delete all associated payroll entries
      await provider.execute(
        `DELETE FROM payroll_entries WHERE payroll_run_id = @payroll_run_id`,
        { payroll_run_id: { type: provider.types.uuid, value: id } }
      );
      
      // Then delete the payroll run
      await provider.execute(
        `DELETE FROM ${this.tableName} WHERE id = @id`,
        { id: { type: provider.types.uuid, value: id } }
      );
      
      return { success: true, message: 'Payroll run deleted' };
    } else {
      // For Supabase, delete entries first
      const client = provider.getConnection();
      await client.from('payroll_entries').delete().eq('payroll_run_id', id);
      
      const { error } = await client.from(this.tableName).delete().eq('id', id);
      if (error) throw error;
      
      return { success: true, message: 'Payroll run deleted' };
    }
  }
}

module.exports = new PayrollRunRepository();
