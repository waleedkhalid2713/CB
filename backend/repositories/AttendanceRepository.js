/**
 * Attendance Repository
 * Handles all database operations for attendance records
 */
const BaseRepository = require('./BaseRepository');

class AttendanceRepository extends BaseRepository {
  constructor() {
    super('attendance');
  }
  
  /**
   * Get attendance by month and year
   */
  async findByPeriod(month, year) {
    const provider = this.getProvider();
    
    if (this.isSqlServer()) {
      let query = `
        SELECT a.*, e.name as employee_name, e.employee_id as employee_code
        FROM ${this.tableName} a
        LEFT JOIN employees e ON a.employee_id = e.id
      `;
      
      const params = {};
      if (month && year) {
        query += ` WHERE a.month = @month AND a.year = @year`;
        params.month = { type: provider.types.int, value: parseInt(month) };
        params.year = { type: provider.types.int, value: parseInt(year) };
      }
      query += ` ORDER BY e.name`;
      
      return provider.query(query, params);
    } else {
      const client = provider.getConnection();
      let query = client
        .from(this.tableName)
        .select(`*, employees(name, employee_id)`);
      
      if (month && year) {
        query = query.eq('month', month).eq('year', year);
      }
      
      const { data, error } = await query.order('created_at');
      if (error) throw error;
      
      return data.map(a => ({
        ...a,
        employee_name: a.employees?.name,
        employee_code: a.employees?.employee_id
      }));
    }
  }
  
  /**
   * Get attendance for specific employee
   */
  async findByEmployee(employeeId, month, year) {
    const provider = this.getProvider();
    
    if (this.isSqlServer()) {
      return provider.queryOne(
        `SELECT * FROM ${this.tableName} 
         WHERE employee_id = @employee_id AND month = @month AND year = @year`,
        {
          employee_id: { type: provider.types.uuid, value: employeeId },
          month: { type: provider.types.int, value: parseInt(month) },
          year: { type: provider.types.int, value: parseInt(year) }
        }
      );
    } else {
      return provider.query(this.tableName, {
        filters: [
          { method: 'eq', column: 'employee_id', value: employeeId },
          { method: 'eq', column: 'month', value: month },
          { method: 'eq', column: 'year', value: year }
        ],
        single: true
      });
    }
  }
  
  /**
   * Upsert attendance (create or update)
   */
  async upsert(data) {
    const provider = this.getProvider();
    const existing = await this.findByEmployee(data.employee_id, data.month, data.year);
    
    if (existing) {
      return this.update(existing.id, data);
    } else {
      return this.create(data);
    }
  }
  
  /**
   * Create attendance record
   */
  async create(data) {
    const provider = this.getProvider();
    const id = this.generateId();
    
    if (this.isSqlServer()) {
      await provider.execute(
        `INSERT INTO ${this.tableName} (id, employee_id, month, year, worked_days, overtime_hours, remarks, created_at, updated_at)
         VALUES (@id, @employee_id, @month, @year, @worked_days, @overtime_hours, @remarks, GETDATE(), GETDATE())`,
        {
          id: { type: provider.types.uuid, value: id },
          employee_id: { type: provider.types.uuid, value: data.employee_id },
          month: { type: provider.types.int, value: data.month },
          year: { type: provider.types.int, value: data.year },
          worked_days: { type: provider.types.int, value: data.worked_days || 30 },
          overtime_hours: { type: provider.types.decimal(10, 2), value: data.overtime_hours || 0 },
          remarks: { type: provider.types.string, value: data.remarks || null }
        }
      );
      return { id, ...data };
    } else {
      return provider.insert(this.tableName, {
        employee_id: data.employee_id,
        month: data.month,
        year: data.year,
        worked_days: data.worked_days || 30,
        overtime_hours: data.overtime_hours || 0,
        remarks: data.remarks || null
      });
    }
  }
  
  /**
   * Update attendance record
   */
  async update(id, data) {
    const provider = this.getProvider();
    
    if (this.isSqlServer()) {
      await provider.execute(
        `UPDATE ${this.tableName} SET 
           worked_days = @worked_days, overtime_hours = @overtime_hours, 
           remarks = @remarks, updated_at = GETDATE()
         WHERE id = @id`,
        {
          id: { type: provider.types.uuid, value: id },
          worked_days: { type: provider.types.int, value: data.worked_days || 30 },
          overtime_hours: { type: provider.types.decimal(10, 2), value: data.overtime_hours || 0 },
          remarks: { type: provider.types.string, value: data.remarks || null }
        }
      );
      return { id, ...data };
    } else {
      return provider.update(this.tableName, id, {
        worked_days: data.worked_days || 30,
        overtime_hours: data.overtime_hours || 0,
        remarks: data.remarks || null
      });
    }
  }
  
  /**
   * Bulk import attendance
   */
  async bulkImport(records) {
    const results = [];
    for (const record of records) {
      const result = await this.upsert(record);
      results.push(result);
    }
    return results;
  }
  
  /**
   * Bulk delete attendance records
   */
  async bulkDelete(ids) {
    const provider = this.getProvider();
    
    if (this.isSqlServer()) {
      // SQL Server doesn't support array parameters directly, so we need to build the IN clause
      const placeholders = ids.map((_, i) => `@id${i}`).join(', ');
      const params = {};
      ids.forEach((id, i) => {
        params[`id${i}`] = { type: provider.types.uuid, value: id };
      });
      
      await provider.execute(
        `DELETE FROM ${this.tableName} WHERE id IN (${placeholders})`,
        params
      );
    } else {
      const client = provider.getConnection();
      const { error } = await client
        .from(this.tableName)
        .delete()
        .in('id', ids);
      
      if (error) throw error;
    }
    
    return { deleted: ids.length };
  }
}

module.exports = new AttendanceRepository();
