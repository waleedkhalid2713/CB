/**
 * User Management Routes
 * Handles profiles, roles, permissions, and user import
 * All operations use SQL Server for local deployment
 */
const express = require('express');
const router = express.Router();
const dbFactory = require('../config/dbFactory');
const crypto = require('crypto');

// ============ GET ALL USERS ============
router.get('/', async (req, res) => {
  try {
    const provider = dbFactory.getProvider();
    const profiles = await provider.query(`
      SELECT p.*, 
             e.id as emp_id, e.name as emp_name, e.employee_id as emp_code, e.designation,
             b.name as branch_name
      FROM profiles p
      LEFT JOIN employees e ON p.employee_id = e.id
      LEFT JOIN branches b ON e.branch_id = b.id
      ORDER BY p.created_at DESC
    `);
    
    const userRoles = await provider.query(`SELECT * FROM user_roles`);
    
    const rolesMap = {};
    userRoles.forEach(role => {
      if (!rolesMap[role.user_id]) {
        rolesMap[role.user_id] = [];
      }
      rolesMap[role.user_id].push(role.role);
    });
    
    const users = profiles.map(profile => ({
      id: profile.user_id,
      email: profile.email || '',
      profile: {
        id: profile.id,
        user_id: profile.user_id,
        display_name: profile.display_name,
        employee_id: profile.employee_id,
        created_at: profile.created_at,
        updated_at: profile.updated_at
      },
      roles: rolesMap[profile.user_id] || ['user'],
      employee: profile.emp_id ? {
        id: profile.emp_id,
        name: profile.emp_name,
        employee_id: profile.emp_code,
        designation: profile.designation,
        branch: profile.branch_name ? { name: profile.branch_name } : null
      } : null
    }));
    
    res.json(users);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ CREATE USER ============
router.post('/', async (req, res) => {
  try {
    const { email, password, display_name, role } = req.body;
    
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }
    
    const provider = dbFactory.getProvider();
    
    // Check if email already exists
    const existingUser = await provider.queryOne(`
      SELECT id FROM profiles WHERE email = @email
    `, { email });
    
    if (existingUser) {
      return res.status(400).json({ error: 'A user with this email already exists' });
    }
    
    // Generate a unique user_id
    const userId = crypto.randomUUID();
    const profileId = crypto.randomUUID();
    const roleId = crypto.randomUUID();
    const displayName = display_name || email.split('@')[0];
    
    // Create profile (no password_hash column in your schema)
    await provider.execute(`
      INSERT INTO profiles (id, user_id, display_name, email, created_at, updated_at)
      VALUES (@profileId, @userId, @displayName, @email, GETDATE(), GETDATE())
    `, { profileId, userId, displayName, email });
    
    // Fetch the created profile
    const profile = await provider.queryOne(`
      SELECT * FROM profiles WHERE id = @profileId
    `, { profileId });
    
    // Create user role
    await provider.execute(`
      INSERT INTO user_roles (id, user_id, role, created_at)
      VALUES (@roleId, @userId, @role, GETDATE())
    `, { roleId, userId, role: role || 'user' });
    
    res.status(201).json({
      id: userId,
      email,
      profile: {
        id: profile.id,
        user_id: userId,
        display_name: displayName,
        employee_id: null,
        created_at: profile.created_at,
        updated_at: profile.updated_at
      },
      roles: [role || 'user'],
      employee: null
    });
  } catch (error) {
    console.error('Error creating user:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ UPDATE USER ============
router.put('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { email, display_name, employee_id, role } = req.body;
    const provider = dbFactory.getProvider();
    
    // Update profile
    const updateFields = [];
    const params = { userId };
    
    if (email !== undefined) {
      updateFields.push('email = @email');
      params.email = email;
    }
    if (display_name !== undefined) {
      updateFields.push('display_name = @displayName');
      params.displayName = display_name;
    }
    if (employee_id !== undefined) {
      updateFields.push('employee_id = @employeeId');
      params.employeeId = employee_id;
    }
    
    if (updateFields.length > 0) {
      updateFields.push('updated_at = GETDATE()');
      await provider.execute(`
        UPDATE profiles 
        SET ${updateFields.join(', ')}
        WHERE user_id = @userId
      `, params);
    }
    
    // Update role if provided
    if (role) {
      await provider.execute(`DELETE FROM user_roles WHERE user_id = @userId`, { userId });
      const roleId = crypto.randomUUID();
      await provider.execute(`
        INSERT INTO user_roles (id, user_id, role, created_at)
        VALUES (@roleId, @userId, @role, GETDATE())
      `, { roleId, userId, role });
    }
    
    // Fetch updated user
    const profile = await provider.queryOne(`
      SELECT p.*, e.id as emp_id, e.name as emp_name, e.employee_id as emp_code, e.designation, b.name as branch_name
      FROM profiles p
      LEFT JOIN employees e ON p.employee_id = e.id
      LEFT JOIN branches b ON e.branch_id = b.id
      WHERE p.user_id = @userId
    `, { userId });
    
    const userRoles = await provider.query(`
      SELECT role FROM user_roles WHERE user_id = @userId
    `, { userId });
    
    res.json({
      id: userId,
      email: profile?.email || '',
      profile: profile ? {
        id: profile.id,
        user_id: profile.user_id,
        display_name: profile.display_name,
        employee_id: profile.employee_id,
        created_at: profile.created_at,
        updated_at: profile.updated_at
      } : null,
      roles: userRoles.map(r => r.role),
      employee: profile?.emp_id ? {
        id: profile.emp_id,
        name: profile.emp_name,
        employee_id: profile.emp_code,
        designation: profile.designation,
        branch: profile.branch_name ? { name: profile.branch_name } : null
      } : null
    });
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ DELETE USER ============
router.delete('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const provider = dbFactory.getProvider();
    
    // Delete in order: permissions, roles, profile
    await provider.execute(`DELETE FROM user_permissions WHERE user_id = @userId`, { userId });
    await provider.execute(`DELETE FROM user_roles WHERE user_id = @userId`, { userId });
    await provider.execute(`DELETE FROM profiles WHERE user_id = @userId`, { userId });
    
    res.json({ success: true, message: 'User deleted successfully' });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ BULK IMPORT USERS ============
router.post('/import', async (req, res) => {
  try {
    const { users } = req.body;
    
    if (!Array.isArray(users) || users.length === 0) {
      return res.status(400).json({ error: 'Users array is required' });
    }
    
    const provider = dbFactory.getProvider();
    const results = {
      total: users.length,
      inserted: 0,
      skipped: 0,
      failed: 0,
      errors: []
    };
    
    for (let i = 0; i < users.length; i++) {
      const user = users[i];
      const rowNum = i + 1;
      
      try {
        // Validate required fields
        if (!user.email) {
          results.failed++;
          results.errors.push({ row: rowNum, email: user.email, reason: 'Email is required' });
          continue;
        }
        
        // Check for duplicate
        const existing = await provider.queryOne(`
          SELECT id FROM profiles WHERE email = @email
        `, { email: user.email });
        
        if (existing) {
          results.skipped++;
          results.errors.push({ row: rowNum, email: user.email, reason: 'Email already exists' });
          continue;
        }
        
        // Create user
        const userId = crypto.randomUUID();
        const profileId = crypto.randomUUID();
        const roleId = crypto.randomUUID();
        const displayName = user.display_name || user.name || user.email.split('@')[0];
        const role = user.role || 'user';
        
        await provider.execute(`
          INSERT INTO profiles (id, user_id, display_name, email, created_at, updated_at)
          VALUES (@profileId, @userId, @displayName, @email, GETDATE(), GETDATE())
        `, { profileId, userId, displayName, email: user.email });
        
        await provider.execute(`
          INSERT INTO user_roles (id, user_id, role, created_at)
          VALUES (@roleId, @userId, @role, GETDATE())
        `, { roleId, userId, role });
        
        results.inserted++;
      } catch (error) {
        results.failed++;
        results.errors.push({ row: rowNum, email: user.email, reason: error.message });
      }
    }
    
    res.json(results);
  } catch (error) {
    console.error('Error importing users:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ USER ROLES ============
router.put('/roles/:userId', async (req, res) => {
  try {
    const { role } = req.body;
    const { userId } = req.params;
    const provider = dbFactory.getProvider();
    
    await provider.execute(`DELETE FROM user_roles WHERE user_id = @userId`, { userId });
    
    const roleId = crypto.randomUUID();
    await provider.execute(`
      INSERT INTO user_roles (id, user_id, role, created_at) 
      VALUES (@roleId, @userId, @role, GETDATE())
    `, { roleId, userId, role });
    
    res.json({ success: true });
  } catch (error) {
    console.error('Error updating role:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============ USER PERMISSIONS ============
router.get('/permissions', async (req, res) => {
  try {
    const provider = dbFactory.getProvider();
    const result = await provider.query(`SELECT * FROM user_permissions`);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/permissions/:userId', async (req, res) => {
  try {
    const provider = dbFactory.getProvider();
    const result = await provider.query(`
      SELECT * FROM user_permissions WHERE user_id = @userId
    `, { userId: req.params.userId });
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/permissions', async (req, res) => {
  try {
    const { user_id, permission_key, is_enabled } = req.body;
    const provider = dbFactory.getProvider();
    
    // Check if exists
    const existing = await provider.queryOne(`
      SELECT id FROM user_permissions WHERE user_id = @user_id AND permission_key = @permission_key
    `, { user_id, permission_key });
    
    if (existing) {
      await provider.execute(`
        UPDATE user_permissions SET is_enabled = @is_enabled, updated_at = GETDATE()
        WHERE user_id = @user_id AND permission_key = @permission_key
      `, { user_id, permission_key, is_enabled: is_enabled ? 1 : 0 });
    } else {
      const permId = crypto.randomUUID();
      await provider.execute(`
        INSERT INTO user_permissions (id, user_id, permission_key, is_enabled, created_at, updated_at) 
        VALUES (@permId, @user_id, @permission_key, @is_enabled, GETDATE(), GETDATE())
      `, { permId, user_id, permission_key, is_enabled: is_enabled ? 1 : 0 });
    }
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/permissions/bulk/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { permissions } = req.body;
    const provider = dbFactory.getProvider();
    
    await provider.execute(`DELETE FROM user_permissions WHERE user_id = @userId`, { userId });
    
    for (const p of permissions) {
      const permId = crypto.randomUUID();
      await provider.execute(`
        INSERT INTO user_permissions (id, user_id, permission_key, is_enabled, created_at, updated_at) 
        VALUES (@permId, @userId, @key, @enabled, GETDATE(), GETDATE())
      `, { permId, userId, key: p.key, enabled: p.enabled ? 1 : 0 });
    }
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ PROFILES ============
router.put('/profiles/:profileId', async (req, res) => {
  try {
    const { display_name, employee_id } = req.body;
    const { profileId } = req.params;
    const provider = dbFactory.getProvider();
    
    const updateFields = ['updated_at = GETDATE()'];
    const params = { profileId };
    
    if (display_name !== undefined) {
      updateFields.push('display_name = @display_name');
      params.display_name = display_name;
    }
    if (employee_id !== undefined) {
      updateFields.push('employee_id = @employee_id');
      params.employee_id = employee_id;
    }
    
    const result = await provider.queryOne(`
      UPDATE profiles 
      SET ${updateFields.join(', ')}
      OUTPUT INSERTED.*
      WHERE id = @profileId
    `, params);
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/profiles/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const provider = dbFactory.getProvider();
    
    await provider.execute(`DELETE FROM user_roles WHERE user_id = @userId`, { userId });
    await provider.execute(`DELETE FROM user_permissions WHERE user_id = @userId`, { userId });
    await provider.execute(`DELETE FROM profiles WHERE user_id = @userId`, { userId });
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ DOCUMENT APPROVERS ============
router.get('/document-approvers', async (req, res) => {
  try {
    const { documentType } = req.query;
    const provider = dbFactory.getProvider();
    
    let query = `
      SELECT da.*, e.name as employee_name, e.employee_id as employee_code
      FROM document_approvers da
      LEFT JOIN employees e ON da.employee_id = e.id
      WHERE da.is_active = 1
    `;
    const params = {};
    
    if (documentType) {
      query += ` AND da.document_type = @documentType`;
      params.documentType = documentType;
    }
    
    query += ` ORDER BY da.sort_order ASC`;
    
    const result = await provider.query(query, params);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/document-approvers', async (req, res) => {
  try {
    const { document_type, approver_type, employee_id, sort_order } = req.body;
    const provider = dbFactory.getProvider();
    
    const id = crypto.randomUUID();
    const result = await provider.queryOne(`
      INSERT INTO document_approvers (id, document_type, approver_type, employee_id, sort_order, is_active, created_at, updated_at)
      OUTPUT INSERTED.*
      VALUES (@id, @document_type, @approver_type, @employee_id, @sort_order, 1, GETDATE(), GETDATE())
    `, { id, document_type, approver_type, employee_id, sort_order: sort_order || 0 });
    
    res.status(201).json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/document-approvers/:id', async (req, res) => {
  try {
    const provider = dbFactory.getProvider();
    await provider.execute(`UPDATE document_approvers SET is_active = 0 WHERE id = @id`, { id: req.params.id });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ DOCUMENT SIGNATURES ============
router.get('/document-signatures', async (req, res) => {
  try {
    const { documentType, documentId } = req.query;
    const provider = dbFactory.getProvider();
    
    const result = await provider.query(`
      SELECT ds.*, e.name as employee_name
      FROM document_signatures ds
      LEFT JOIN employees e ON ds.employee_id = e.id
      WHERE ds.document_type = @documentType AND ds.document_id = @documentId
    `, { documentType, documentId });
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/document-signatures/bulk', async (req, res) => {
  try {
    const { signatures } = req.body;
    const provider = dbFactory.getProvider();
    
    for (const sig of signatures) {
      const id = crypto.randomUUID();
      await provider.execute(`
        INSERT INTO document_signatures (id, document_type, document_id, approver_type, employee_id, is_signed, created_at)
        VALUES (@id, @document_type, @document_id, @approver_type, @employee_id, 0, GETDATE())
      `, { id, ...sig });
    }
    
    res.status(201).json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/document-signatures/:id/sign', async (req, res) => {
  try {
    const { employee_id } = req.body;
    const provider = dbFactory.getProvider();
    
    const result = await provider.queryOne(`
      UPDATE document_signatures 
      SET is_signed = 1, signed_at = GETDATE(), employee_id = @employee_id
      OUTPUT INSERTED.*
      WHERE id = @id
    `, { id: req.params.id, employee_id });
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete('/document-signatures/:id', async (req, res) => {
  try {
    const provider = dbFactory.getProvider();
    await provider.execute(`DELETE FROM document_signatures WHERE id = @id`, { id: req.params.id });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
