/**
 * Branch Repository
 * Handles all database operations for branches
 */
const BaseRepository = require('./BaseRepository');

class BranchRepository extends BaseRepository {
  constructor() {
    super('branches');
  }
  
  /**
   * Get all active branches
   */
  async findAll() {
    const provider = this.getProvider();
    
    if (this.isSqlServer()) {
      return provider.query(
        `SELECT * FROM ${this.tableName} WHERE is_active = 1 ORDER BY name`
      );
    } else {
      return provider.query(this.tableName, {
        filters: [{ method: 'eq', column: 'is_active', value: true }],
        order: { column: 'name', ascending: true }
      });
    }
  }
  
  /**
   * Create a new branch
   */
  async create(data) {
    const provider = this.getProvider();
    const id = this.generateId();
    
    if (this.isSqlServer()) {
      await provider.execute(
        `INSERT INTO ${this.tableName} (id, name, code, is_active, created_at, updated_at)
         VALUES (@id, @name, @code, @is_active, GETDATE(), GETDATE())`,
        {
          id: { type: provider.types.uuid, value: id },
          name: { type: provider.types.string, value: data.name },
          code: { type: provider.types.string, value: data.code || null },
          is_active: { type: provider.types.boolean, value: data.is_active !== false }
        }
      );
      return { id, ...data };
    } else {
      return provider.insert(this.tableName, {
        name: data.name,
        code: data.code || null,
        is_active: data.is_active !== false
      });
    }
  }
  
  /**
   * Update a branch
   */
  async update(id, data) {
    const provider = this.getProvider();
    
    if (this.isSqlServer()) {
      await provider.execute(
        `UPDATE ${this.tableName} SET 
           name = @name, code = @code, is_active = @is_active, updated_at = GETDATE()
         WHERE id = @id`,
        {
          id: { type: provider.types.uuid, value: id },
          name: { type: provider.types.string, value: data.name },
          code: { type: provider.types.string, value: data.code || null },
          is_active: { type: provider.types.boolean, value: data.is_active !== false }
        }
      );
      return { id, ...data };
    } else {
      return provider.update(this.tableName, id, {
        name: data.name,
        code: data.code || null,
        is_active: data.is_active !== false
      });
    }
  }
}

module.exports = new BranchRepository();
