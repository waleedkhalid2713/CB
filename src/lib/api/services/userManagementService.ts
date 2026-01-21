/**
 * User Management Service
 * Handles all user CRUD operations
 * Uses local SQL Server backend in development, Supabase in production
 */
import { API_CONFIG } from '../config';
import { api } from '../httpClient';
import { supabase } from '@/integrations/supabase/client';
import { AppRole } from '@/types/database';

export interface UserProfile {
  id: string;
  user_id: string;
  display_name: string | null;
  employee_id: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface UserWithRole {
  id: string;
  email: string;
  profile: UserProfile | null;
  roles: AppRole[];
  employee?: {
    id: string;
    name: string;
    employee_id: string;
    designation?: string | null;
    branch?: { name: string } | null;
  } | null;
}

export interface UserPermission {
  id: string;
  user_id: string;
  permission_key: string;
  is_enabled: boolean;
  created_at: string | null;
  updated_at: string | null;
}

export interface ImportResult {
  total: number;
  inserted: number;
  skipped: number;
  failed: number;
  errors: Array<{ row: number; email: string; reason: string }>;
}

export const userManagementService = {
  /**
   * Get all users with their profiles and roles
   */
  async getUsers(): Promise<UserWithRole[]> {
    // Always use local backend in local mode
    if (API_CONFIG.useLocalBackend) {
      return api.get<UserWithRole[]>('/users');
    }
    
    // Supabase mode for production
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select(`
        id,
        user_id,
        display_name,
        employee_id,
        created_at,
        updated_at,
        employee:employees(
          id,
          name,
          employee_id,
          designation,
          branch:branches(name)
        )
      `)
      .order('created_at', { ascending: false });

    if (profilesError) throw profilesError;

    const { data: userRoles, error: rolesError } = await supabase
      .from('user_roles')
      .select('*');

    if (rolesError) throw rolesError;

    const rolesMap: Record<string, AppRole[]> = {};
    (userRoles || []).forEach((role) => {
      if (!rolesMap[role.user_id]) {
        rolesMap[role.user_id] = [];
      }
      rolesMap[role.user_id].push(role.role);
    });

    const users: UserWithRole[] = (profiles || []).map((profile: any) => ({
      id: profile.user_id,
      email: '',
      profile: profile as UserProfile,
      roles: rolesMap[profile.user_id] || ['user'],
      employee: profile.employee as any,
    }));

    return users;
  },

  /**
   * Create a new user
   */
  async createUser(email: string, password: string, displayName: string, role: AppRole): Promise<UserWithRole> {
    // Always use local backend in local mode
    if (API_CONFIG.useLocalBackend) {
      return api.post<UserWithRole>('/users', { 
        email, 
        password, 
        display_name: displayName, 
        role 
      });
    }
    
    // Supabase mode for production
    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          display_name: displayName || email.split('@')[0],
        },
      },
    });

    if (signUpError) throw signUpError;
    if (!signUpData.user) throw new Error('User creation failed');

    // Wait for trigger to create profile
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Assign the role
    if (role !== 'user') {
      const { error: roleError } = await supabase
        .from('user_roles')
        .upsert({ 
          user_id: signUpData.user.id, 
          role 
        });
      
      if (roleError) {
        console.error('Role assignment error:', roleError);
      }
    }

    // Update profile display name
    await supabase
      .from('profiles')
      .update({ display_name: displayName || email.split('@')[0] })
      .eq('user_id', signUpData.user.id);

    return {
      id: signUpData.user.id,
      email,
      profile: {
        id: '',
        user_id: signUpData.user.id,
        display_name: displayName,
        employee_id: null,
        created_at: null,
        updated_at: null,
      },
      roles: [role],
      employee: null,
    };
  },

  /**
   * Update a user's information
   */
  async updateUser(userId: string, data: { 
    email?: string; 
    display_name?: string; 
    employee_id?: string | null;
    role?: AppRole;
  }): Promise<UserWithRole> {
    // Always use local backend in local mode
    if (API_CONFIG.useLocalBackend) {
      return api.put<UserWithRole>(`/users/${userId}`, data);
    }
    
    // Supabase mode - update profile and role separately
    if (data.display_name !== undefined || data.employee_id !== undefined) {
      const updateData: any = {};
      if (data.display_name !== undefined) updateData.display_name = data.display_name;
      if (data.employee_id !== undefined) updateData.employee_id = data.employee_id;
      
      const { error } = await supabase
        .from('profiles')
        .update(updateData)
        .eq('user_id', userId);
      
      if (error) throw error;
    }
    
    if (data.role) {
      await this.updateUserRole(userId, data.role);
    }
    
    // Return updated user
    const users = await this.getUsers();
    return users.find(u => u.id === userId) || { id: userId, email: '', profile: null, roles: ['user'] };
  },

  /**
   * Update a user's role
   */
  async updateUserRole(userId: string, role: AppRole): Promise<void> {
    // Always use local backend in local mode
    if (API_CONFIG.useLocalBackend) {
      await api.put(`/users/roles/${userId}`, { role });
      return;
    }
    
    // Supabase mode
    const { error: deleteError } = await supabase
      .from('user_roles')
      .delete()
      .eq('user_id', userId);

    if (deleteError) throw deleteError;

    const { error: insertError } = await supabase
      .from('user_roles')
      .insert({ user_id: userId, role });

    if (insertError) throw insertError;
  },

  /**
   * Link an employee to a user profile
   */
  async linkEmployeeToProfile(profileId: string, employeeId: string | null): Promise<void> {
    // Always use local backend in local mode
    if (API_CONFIG.useLocalBackend) {
      await api.put(`/users/profiles/${profileId}`, { employee_id: employeeId });
      return;
    }
    
    // Supabase mode
    const { error } = await supabase
      .from('profiles')
      .update({ employee_id: employeeId })
      .eq('id', profileId);

    if (error) throw error;
  },

  /**
   * Update a user's profile (display name)
   */
  async updateProfile(profileId: string, displayName: string): Promise<void> {
    // Always use local backend in local mode
    if (API_CONFIG.useLocalBackend) {
      await api.put(`/users/profiles/${profileId}`, { display_name: displayName });
      return;
    }
    
    // Supabase mode
    const { error } = await supabase
      .from('profiles')
      .update({ display_name: displayName })
      .eq('id', profileId);

    if (error) throw error;
  },

  /**
   * Delete a user
   */
  async deleteUser(userId: string): Promise<void> {
    // Always use local backend in local mode
    if (API_CONFIG.useLocalBackend) {
      await api.delete(`/users/${userId}`);
      return;
    }
    
    // Supabase mode
    const { error: rolesError } = await supabase
      .from('user_roles')
      .delete()
      .eq('user_id', userId);

    if (rolesError) throw rolesError;

    const { error: profileError } = await supabase
      .from('profiles')
      .delete()
      .eq('user_id', userId);

    if (profileError) throw profileError;
  },

  /**
   * Import multiple users from CSV/Excel/JSON
   */
  async importUsers(users: Array<{
    email: string;
    password?: string;
    display_name?: string;
    name?: string;
    role?: AppRole;
  }>): Promise<ImportResult> {
    // Always use local backend in local mode
    if (API_CONFIG.useLocalBackend) {
      return api.post<ImportResult>('/users/import', { users });
    }
    
    // Supabase mode - import one by one
    const results: ImportResult = {
      total: users.length,
      inserted: 0,
      skipped: 0,
      failed: 0,
      errors: []
    };
    
    for (let i = 0; i < users.length; i++) {
      const user = users[i];
      try {
        await this.createUser(
          user.email,
          user.password || 'default123',
          user.display_name || user.name || user.email.split('@')[0],
          user.role || 'user'
        );
        results.inserted++;
      } catch (error: any) {
        if (error.message?.includes('already') || error.message?.includes('duplicate')) {
          results.skipped++;
          results.errors.push({ row: i + 1, email: user.email, reason: 'Email already exists' });
        } else {
          results.failed++;
          results.errors.push({ row: i + 1, email: user.email, reason: error.message });
        }
      }
    }
    
    return results;
  }
};

export const userPermissionsService = {
  async getByUser(userId: string): Promise<UserPermission[]> {
    if (API_CONFIG.useLocalBackend) {
      return api.get<UserPermission[]>(`/users/permissions/${userId}`);
    }
    
    const { data, error } = await supabase
      .from('user_permissions')
      .select('*')
      .eq('user_id', userId);

    if (error) throw error;
    return (data || []) as UserPermission[];
  },

  async getAll(): Promise<UserPermission[]> {
    if (API_CONFIG.useLocalBackend) {
      return api.get<UserPermission[]>('/users/permissions');
    }
    
    const { data, error } = await supabase
      .from('user_permissions')
      .select('*');

    if (error) throw error;
    return (data || []) as UserPermission[];
  },

  async update(userId: string, permissionKey: string, isEnabled: boolean): Promise<void> {
    if (API_CONFIG.useLocalBackend) {
      await api.post('/users/permissions', { user_id: userId, permission_key: permissionKey, is_enabled: isEnabled });
      return;
    }
    
    const { error } = await supabase
      .from('user_permissions')
      .upsert(
        { user_id: userId, permission_key: permissionKey, is_enabled: isEnabled },
        { onConflict: 'user_id,permission_key' }
      );

    if (error) throw error;
  },

  async bulkUpdate(userId: string, permissions: { key: string; enabled: boolean }[]): Promise<void> {
    if (API_CONFIG.useLocalBackend) {
      await api.put(`/users/permissions/bulk/${userId}`, { permissions });
      return;
    }
    
    const { error: deleteError } = await supabase
      .from('user_permissions')
      .delete()
      .eq('user_id', userId);

    if (deleteError) throw deleteError;

    if (permissions.length > 0) {
      const { error: insertError } = await supabase
        .from('user_permissions')
        .insert(
          permissions.map(p => ({
            user_id: userId,
            permission_key: p.key,
            is_enabled: p.enabled,
          }))
        );

      if (insertError) throw insertError;
    }
  },
};

export const documentApproversService = {
  async getAll(documentType?: string): Promise<any[]> {
    if (API_CONFIG.useLocalBackend) {
      const url = documentType 
        ? `/users/document-approvers?documentType=${documentType}` 
        : '/users/document-approvers';
      return api.get(url);
    }
    
    let query = supabase
      .from('document_approvers')
      .select(`
        *,
        employee:employees(id, employee_id, name, designation, branch:branches(name))
      `)
      .eq('is_active', true)
      .order('sort_order');

    if (documentType) {
      query = query.eq('document_type', documentType);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data;
  },

  async create(approver: {
    document_type: string;
    approver_type: string;
    employee_id: string;
    sort_order?: number;
  }): Promise<any> {
    if (API_CONFIG.useLocalBackend) {
      return api.post('/users/document-approvers', approver);
    }
    
    const { data, error } = await supabase
      .from('document_approvers')
      .insert(approver)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async delete(id: string): Promise<void> {
    if (API_CONFIG.useLocalBackend) {
      await api.delete(`/users/document-approvers/${id}`);
      return;
    }
    
    const { error } = await supabase
      .from('document_approvers')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },
};
