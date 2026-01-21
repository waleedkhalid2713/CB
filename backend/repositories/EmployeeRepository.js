/**
 * Employee Repository
 * Handles all database operations for employees
 */
const BaseRepository = require('./BaseRepository');

class EmployeeRepository extends BaseRepository {
  constructor() {
    super('employees');
  }
  
  /**
   * Get all employees with related data
   */
  async findAll() {
    const provider = this.getProvider();
    
    if (this.isSqlServer()) {
      return provider.query(`
        SELECT e.*, b.name as branch_name, c.name as category_name
        FROM ${this.tableName} e
        LEFT JOIN branches b ON e.branch_id = b.id
        LEFT JOIN salary_categories c ON e.category_id = c.id
        ORDER BY e.name
      `);
    } else {
      const client = provider.getConnection();
      const { data, error } = await client
        .from(this.tableName)
        .select(`
          *,
          branches(name),
          salary_categories(name)
        `)
        .order('name');
      
      if (error) throw error;
      
      // Transform to match expected format
      return data.map(emp => ({
        ...emp,
        branch_name: emp.branches?.name,
        category_name: emp.salary_categories?.name,
        branches: undefined,
        salary_categories: undefined
      }));
    }
  }
  
  /**
   * Get employee by ID with related data
   */
  async findById(id) {
    const provider = this.getProvider();
    
    if (this.isSqlServer()) {
      return provider.queryOne(`
        SELECT e.*, b.name as branch_name, c.name as category_name
        FROM ${this.tableName} e
        LEFT JOIN branches b ON e.branch_id = b.id
        LEFT JOIN salary_categories c ON e.category_id = c.id
        WHERE e.id = @id
      `, { id: { type: provider.types.uuid, value: id } });
    } else {
      const client = provider.getConnection();
      const { data, error } = await client
        .from(this.tableName)
        .select(`*, branches(name), salary_categories(name)`)
        .eq('id', id)
        .single();
      
      if (error) throw error;
      return {
        ...data,
        branch_name: data.branches?.name,
        category_name: data.salary_categories?.name
      };
    }
  }
  
  /**
   * Get active employees only
   */
  async findActive() {
    const provider = this.getProvider();
    
    if (this.isSqlServer()) {
      return provider.query(`
        SELECT e.*, b.name as branch_name, c.name as category_name
        FROM ${this.tableName} e
        LEFT JOIN branches b ON e.branch_id = b.id
        LEFT JOIN salary_categories c ON e.category_id = c.id
        WHERE e.employment_status = 'Active'
        ORDER BY e.name
      `);
    } else {
      const client = provider.getConnection();
      const { data, error } = await client
        .from(this.tableName)
        .select(`*, branches(name), salary_categories(name)`)
        .eq('employment_status', 'Active')
        .order('name');
      
      if (error) throw error;
      return data.map(emp => ({
        ...emp,
        branch_name: emp.branches?.name,
        category_name: emp.salary_categories?.name
      }));
    }
  }
  
  /**
   * Get inactive employees only (Resigned, Terminated, Contract Expired, Other)
   */
  async findInactive() {
    const provider = this.getProvider();
    
    if (this.isSqlServer()) {
      return provider.query(`
        SELECT e.id, e.name, e.employee_id, e.employment_status, e.inactive_reason
        FROM ${this.tableName} e
        WHERE e.employment_status IN ('Resigned', 'Terminated', 'Contract Expired', 'Other')
        ORDER BY e.name
      `);
    } else {
      const client = provider.getConnection();
      const { data, error } = await client
        .from(this.tableName)
        .select('id, name, employee_id, employment_status, inactive_reason')
        .in('employment_status', ['Resigned', 'Terminated', 'Contract Expired'])
        .order('name');
      
      if (error) throw error;
      return data || [];
    }
  }
  
  /**
   * Create a new employee
   */
  async create(data) {
    const provider = this.getProvider();
    const id = this.generateId();
    
    if (this.isSqlServer()) {
      const types = provider.types;
      await provider.execute(
        `INSERT INTO ${this.tableName} (
          id, employee_id, name, cnic, date_of_joining, date_of_birth, gender,
          branch_id, category_id, designation, employment_status,
          base_salary, house_rent_allowance, medical_allowance,
          conveyance_allowance, special_allowance, rebate_status,
          rebate_percentage, advance_tax_paid, pf_enabled, pf_percentage,
          bank_name, account_number, iban, email, phone,
          inactive_reason, inactive_reason_details, created_at, updated_at
        ) VALUES (
          @id, @employee_id, @name, @cnic, @date_of_joining, @date_of_birth, @gender,
          @branch_id, @category_id, @designation, @employment_status,
          @base_salary, @house_rent_allowance, @medical_allowance,
          @conveyance_allowance, @special_allowance, @rebate_status,
          @rebate_percentage, @advance_tax_paid, @pf_enabled, @pf_percentage,
          @bank_name, @account_number, @iban, @email, @phone,
          @inactive_reason, @inactive_reason_details, GETDATE(), GETDATE()
        )`,
        {
          id: { type: types.uuid, value: id },
          employee_id: { type: types.string, value: data.employee_id },
          name: { type: types.string, value: data.name },
          cnic: { type: types.string, value: data.cnic },
          date_of_joining: { type: types.date, value: data.date_of_joining },
          date_of_birth: { type: types.date, value: data.date_of_birth || null },
          gender: { type: types.string, value: data.gender || 'Male' },
          branch_id: { type: types.uuid, value: data.branch_id || null },
          category_id: { type: types.uuid, value: data.category_id || null },
          designation: { type: types.string, value: data.designation || null },
          employment_status: { type: types.string, value: data.employment_status || 'Active' },
          base_salary: { type: types.decimal(18, 2), value: data.base_salary || 0 },
          house_rent_allowance: { type: types.decimal(18, 2), value: data.house_rent_allowance || 0 },
          medical_allowance: { type: types.decimal(18, 2), value: data.medical_allowance || 0 },
          conveyance_allowance: { type: types.decimal(18, 2), value: data.conveyance_allowance || 0 },
          special_allowance: { type: types.decimal(18, 2), value: data.special_allowance || 0 },
          rebate_status: { type: types.boolean, value: data.rebate_status || false },
          rebate_percentage: { type: types.decimal(5, 2), value: data.rebate_percentage || 25 },
          advance_tax_paid: { type: types.decimal(18, 2), value: data.advance_tax_paid || 0 },
          pf_enabled: { type: types.boolean, value: data.pf_enabled || false },
          pf_percentage: { type: types.decimal(5, 2), value: data.pf_percentage || 8.33 },
          bank_name: { type: types.string, value: data.bank_name || null },
          account_number: { type: types.string, value: data.account_number || null },
          iban: { type: types.string, value: data.iban || null },
          email: { type: types.string, value: data.email || null },
          phone: { type: types.string, value: data.phone || null },
          inactive_reason: { type: types.string, value: data.inactive_reason || null },
          inactive_reason_details: { type: types.string, value: data.inactive_reason_details || null }
        }
      );
      return { id, ...data };
    } else {
      return provider.insert(this.tableName, {
        employee_id: data.employee_id,
        name: data.name,
        cnic: data.cnic,
        date_of_joining: data.date_of_joining,
        date_of_birth: data.date_of_birth || null,
        gender: data.gender || 'Male',
        branch_id: data.branch_id || null,
        category_id: data.category_id || null,
        designation: data.designation || null,
        employment_status: data.employment_status || 'Active',
        base_salary: data.base_salary || 0,
        house_rent_allowance: data.house_rent_allowance || 0,
        medical_allowance: data.medical_allowance || 0,
        conveyance_allowance: data.conveyance_allowance || 0,
        special_allowance: data.special_allowance || 0,
        rebate_status: data.rebate_status || false,
        rebate_percentage: data.rebate_percentage || 25,
        advance_tax_paid: data.advance_tax_paid || 0,
        pf_enabled: data.pf_enabled || false,
        pf_percentage: data.pf_percentage || 8.33,
        bank_name: data.bank_name || null,
        account_number: data.account_number || null,
        iban: data.iban || null,
        email: data.email || null,
        phone: data.phone || null,
        inactive_reason: data.inactive_reason || null,
        inactive_reason_details: data.inactive_reason_details || null
      });
    }
  }
  
  /**
   * Update an employee
   */
  async update(id, data) {
    const provider = this.getProvider();
    
    if (this.isSqlServer()) {
      const types = provider.types;
      await provider.execute(
        `UPDATE ${this.tableName} SET
          employee_id = @employee_id, name = @name, cnic = @cnic,
          date_of_joining = @date_of_joining, date_of_birth = @date_of_birth,
          gender = @gender, branch_id = @branch_id, category_id = @category_id,
          designation = @designation, employment_status = @employment_status,
          base_salary = @base_salary, house_rent_allowance = @house_rent_allowance,
          medical_allowance = @medical_allowance, conveyance_allowance = @conveyance_allowance,
          special_allowance = @special_allowance, rebate_status = @rebate_status,
          rebate_percentage = @rebate_percentage, advance_tax_paid = @advance_tax_paid,
          pf_enabled = @pf_enabled, pf_percentage = @pf_percentage,
          bank_name = @bank_name, account_number = @account_number, iban = @iban,
          email = @email, phone = @phone, inactive_reason = @inactive_reason,
          inactive_reason_details = @inactive_reason_details, updated_at = GETDATE()
        WHERE id = @id`,
        {
          id: { type: types.uuid, value: id },
          employee_id: { type: types.string, value: data.employee_id },
          name: { type: types.string, value: data.name },
          cnic: { type: types.string, value: data.cnic },
          date_of_joining: { type: types.date, value: data.date_of_joining },
          date_of_birth: { type: types.date, value: data.date_of_birth || null },
          gender: { type: types.string, value: data.gender || 'Male' },
          branch_id: { type: types.uuid, value: data.branch_id || null },
          category_id: { type: types.uuid, value: data.category_id || null },
          designation: { type: types.string, value: data.designation || null },
          employment_status: { type: types.string, value: data.employment_status || 'Active' },
          base_salary: { type: types.decimal(18, 2), value: data.base_salary || 0 },
          house_rent_allowance: { type: types.decimal(18, 2), value: data.house_rent_allowance || 0 },
          medical_allowance: { type: types.decimal(18, 2), value: data.medical_allowance || 0 },
          conveyance_allowance: { type: types.decimal(18, 2), value: data.conveyance_allowance || 0 },
          special_allowance: { type: types.decimal(18, 2), value: data.special_allowance || 0 },
          rebate_status: { type: types.boolean, value: data.rebate_status || false },
          rebate_percentage: { type: types.decimal(5, 2), value: data.rebate_percentage || 25 },
          advance_tax_paid: { type: types.decimal(18, 2), value: data.advance_tax_paid || 0 },
          pf_enabled: { type: types.boolean, value: data.pf_enabled || false },
          pf_percentage: { type: types.decimal(5, 2), value: data.pf_percentage || 8.33 },
          bank_name: { type: types.string, value: data.bank_name || null },
          account_number: { type: types.string, value: data.account_number || null },
          iban: { type: types.string, value: data.iban || null },
          email: { type: types.string, value: data.email || null },
          phone: { type: types.string, value: data.phone || null },
          inactive_reason: { type: types.string, value: data.inactive_reason || null },
          inactive_reason_details: { type: types.string, value: data.inactive_reason_details || null }
        }
      );
      return { id, ...data };
    } else {
      return provider.update(this.tableName, id, data);
    }
  }
  
  /**
   * Update employment status and auto-create final settlement if inactive
   * This mirrors the Supabase logic for SQL Server parity
   */
  async updateStatus(id, status, reason = null) {
    const provider = this.getProvider();
    
    if (this.isSqlServer()) {
      const types = provider.types;
      const pool = await provider.getConnection();
      
      // Update employee status
      await pool.request()
        .input('id', require('mssql').UniqueIdentifier, id)
        .input('status', require('mssql').NVarChar, status)
        .input('inactive_reason', require('mssql').NVarChar, reason || null)
        .query(`
          UPDATE ${this.tableName} 
          SET employment_status = @status, 
              inactive_reason = @inactive_reason,
              updated_at = GETDATE()
          WHERE id = @id
        `);
      
      // If status is not 'Active', check if settlement exists and create if not
      if (status !== 'Active') {
        // Check if settlement already exists
        const existingSettlement = await pool.request()
          .input('employee_id', require('mssql').UniqueIdentifier, id)
          .query('SELECT id FROM final_settlements WHERE employee_id = @employee_id');
        
        if (existingSettlement.recordset.length === 0) {
          // Create new settlement
          const { v4: uuidv4 } = require('uuid');
          const settlementId = uuidv4();
          
          await pool.request()
            .input('id', require('mssql').UniqueIdentifier, settlementId)
            .input('employee_id', require('mssql').UniqueIdentifier, id)
            .input('reason', require('mssql').NVarChar, reason || status)
            .query(`
              INSERT INTO final_settlements (
                id, employee_id, reason, status,
                settlement_processed, pf_processed, created_at
              ) VALUES (
                @id, @employee_id, @reason, 'Pending', 0, 0, GETDATE()
              )
            `);
        }
      } else {
        // If status changed back to Active, delete any pending settlement
        await pool.request()
          .input('employee_id', require('mssql').UniqueIdentifier, id)
          .query(`
            DELETE FROM final_settlements 
            WHERE employee_id = @employee_id AND status = 'Pending'
          `);
      }
      
      return { id, employment_status: status };
    } else {
      // Supabase logic
      const client = provider.getConnection();
      
      // Update employee status
      const { error: updateError } = await client
        .from(this.tableName)
        .update({ employment_status: status, inactive_reason: reason })
        .eq('id', id);
      
      if (updateError) throw updateError;
      
      // If not active, create final settlement entry
      if (status !== 'Active') {
        // Check if settlement already exists
        const { data: existing } = await client
          .from('final_settlements')
          .select('id')
          .eq('employee_id', id)
          .maybeSingle();
        
        if (!existing) {
          const { error: settlementError } = await client
            .from('final_settlements')
            .insert({
              employee_id: id,
              status: 'Pending',
              reason: reason || status,
            });
          
          if (settlementError) throw settlementError;
        }
      } else {
        // If status changed back to Active, delete any pending settlement
        await client
          .from('final_settlements')
          .delete()
          .eq('employee_id', id)
          .eq('status', 'Pending');
      }
      
      return { id, employment_status: status };
    }
  }
}

module.exports = new EmployeeRepository();

module.exports = new EmployeeRepository();
