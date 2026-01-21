/**
 * Category Repository
 * Handles all database operations for salary categories
 */
const BaseRepository = require('./BaseRepository');

class CategoryRepository extends BaseRepository {
  constructor() {
    super('salary_categories');
  }
  
  /**
   * Get all active categories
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
   * Create a new category
   */
  async create(data) {
    const provider = this.getProvider();
    const id = this.generateId();
    
    if (this.isSqlServer()) {
      await provider.execute(
        `INSERT INTO ${this.tableName} (id, name, description, is_active, created_at, updated_at)
         VALUES (@id, @name, @description, @is_active, GETDATE(), GETDATE())`,
        {
          id: { type: provider.types.uuid, value: id },
          name: { type: provider.types.string, value: data.name },
          description: { type: provider.types.string, value: data.description || null },
          is_active: { type: provider.types.boolean, value: data.is_active !== false }
        }
      );
      return { id, ...data };
    } else {
      return provider.insert(this.tableName, {
        name: data.name,
        description: data.description || null,
        is_active: data.is_active !== false
      });
    }
  }
  
  /**
   * Update a category
   */
  async update(id, data) {
    const provider = this.getProvider();
    
    if (this.isSqlServer()) {
      await provider.execute(
        `UPDATE ${this.tableName} SET 
           name = @name, description = @description, is_active = @is_active, updated_at = GETDATE()
         WHERE id = @id`,
        {
          id: { type: provider.types.uuid, value: id },
          name: { type: provider.types.string, value: data.name },
          description: { type: provider.types.string, value: data.description || null },
          is_active: { type: provider.types.boolean, value: data.is_active !== false }
        }
      );
      return { id, ...data };
    } else {
      return provider.update(this.tableName, id, data);
    }
  }
}

module.exports = new CategoryRepository();
