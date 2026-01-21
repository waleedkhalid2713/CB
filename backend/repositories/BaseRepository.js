/**
 * Base Repository
 * Abstract base class for all repositories providing common CRUD operations
 * Uses the database factory to remain database-agnostic
 */
const { v4: uuidv4 } = require('uuid');
const dbFactory = require('../config/dbFactory');

class BaseRepository {
  constructor(tableName) {
    this.tableName = tableName;
  }
  
  /**
   * Get the current database provider
   */
  getProvider() {
    return dbFactory.getProvider();
  }
  
  /**
   * Check if using SQL Server
   */
  isSqlServer() {
    return dbFactory.isSqlServer();
  }
  
  /**
   * Check if using Supabase
   */
  isSupabase() {
    return dbFactory.isSupabase();
  }
  
  /**
   * Generate a new UUID
   */
  generateId() {
    return uuidv4();
  }
  
  /**
   * Get all records
   */
  async findAll(options = {}) {
    const provider = this.getProvider();
    
    if (this.isSqlServer()) {
      let query = `SELECT * FROM ${this.tableName}`;
      if (options.where) {
        query += ` WHERE ${options.where}`;
      }
      if (options.orderBy) {
        query += ` ORDER BY ${options.orderBy}`;
      }
      return provider.query(query, options.params || {});
    } else {
      return provider.query(this.tableName, {
        filters: options.filters,
        order: options.order
      });
    }
  }
  
  /**
   * Find by ID
   */
  async findById(id) {
    const provider = this.getProvider();
    
    if (this.isSqlServer()) {
      return provider.queryOne(
        `SELECT * FROM ${this.tableName} WHERE id = @id`,
        { id: { type: provider.types.uuid, value: id } }
      );
    } else {
      return provider.query(this.tableName, {
        filters: [{ method: 'eq', column: 'id', value: id }],
        single: true
      });
    }
  }
  
  /**
   * Create a new record
   * @param {Object} data - Record data
   * @returns {Object} Created record with ID
   */
  async create(data) {
    throw new Error('create() must be implemented by subclass');
  }
  
  /**
   * Update a record
   * @param {string} id - Record ID
   * @param {Object} data - Updated data
   */
  async update(id, data) {
    throw new Error('update() must be implemented by subclass');
  }
  
  /**
   * Delete a record
   * @param {string} id - Record ID
   */
  async delete(id) {
    const provider = this.getProvider();
    
    if (this.isSqlServer()) {
      await provider.execute(
        `DELETE FROM ${this.tableName} WHERE id = @id`,
        { id: { type: provider.types.uuid, value: id } }
      );
      return { success: true };
    } else {
      return provider.remove(this.tableName, id);
    }
  }
}

module.exports = BaseRepository;
