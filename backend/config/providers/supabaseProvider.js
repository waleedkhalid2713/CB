/**
 * Supabase/PostgreSQL Database Provider
 * Handles all Supabase specific connection and query logic
 */
const { createClient } = require('@supabase/supabase-js');
const config = require('../index');

let supabase = null;

/**
 * Get Supabase client instance
 */
function getConnection() {
  if (supabase) {
    return supabase;
  }
  
  if (!config.supabase.url || !config.supabase.serviceRoleKey) {
    throw new Error('Supabase URL and Service Role Key are required for production');
  }
  
  supabase = createClient(config.supabase.url, config.supabase.serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });
  
  console.log('✅ Connected to Supabase successfully');
  console.log(`   URL: ${config.supabase.url}`);
  return supabase;
}

/**
 * Close Supabase connection (no-op for Supabase)
 */
async function closeConnection() {
  console.log('Supabase connection cleanup (no-op)');
}

/**
 * Query helper - wraps Supabase query methods
 */
async function query(table, options = {}) {
  const client = getConnection();
  let query = client.from(table).select(options.select || '*');
  
  if (options.filters) {
    for (const filter of options.filters) {
      query = query[filter.method](filter.column, filter.value);
    }
  }
  
  if (options.order) {
    query = query.order(options.order.column, { ascending: options.order.ascending ?? true });
  }
  
  if (options.limit) {
    query = query.limit(options.limit);
  }
  
  if (options.single) {
    query = query.single();
  }
  
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

/**
 * Insert data
 */
async function insert(table, data) {
  const client = getConnection();
  const { data: result, error } = await client
    .from(table)
    .insert(data)
    .select()
    .single();
  
  if (error) throw error;
  return result;
}

/**
 * Update data
 */
async function update(table, id, data) {
  const client = getConnection();
  const { data: result, error } = await client
    .from(table)
    .update(data)
    .eq('id', id)
    .select()
    .single();
  
  if (error) throw error;
  return result;
}

/**
 * Delete data
 */
async function remove(table, id) {
  const client = getConnection();
  const { error } = await client
    .from(table)
    .delete()
    .eq('id', id);
  
  if (error) throw error;
  return { success: true };
}

/**
 * Get current timestamp function for PostgreSQL
 */
function now() {
  return 'now()';
}

/**
 * Get parameter placeholder style
 */
function param(name) {
  return `$${name}`;
}

module.exports = {
  name: 'supabase',
  getConnection,
  closeConnection,
  query,
  insert,
  update,
  remove,
  now,
  param
};
