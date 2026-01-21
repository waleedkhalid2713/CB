import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { API_CONFIG } from '@/lib/api/config';
import { api } from '@/lib/api/httpClient';

// Define all available permissions grouped by tabs
export const PERMISSION_TABS = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    permissions: [
      { key: 'dashboard.view', label: 'View Dashboard' },
      { key: 'dashboard.stats', label: 'View Statistics' },
    ],
  },
  {
    id: 'employees',
    label: 'Employees',
    permissions: [
      { key: 'employees.view', label: 'View Employees' },
      { key: 'employees.create', label: 'Create Employees' },
      { key: 'employees.edit', label: 'Edit Employees' },
      { key: 'employees.delete', label: 'Delete Employees' },
      { key: 'employees.import', label: 'Import Employees' },
    ],
  },
  {
    id: 'payroll',
    label: 'Process Payroll',
    permissions: [
      { key: 'payroll.view', label: 'View Payroll' },
      { key: 'payroll.process', label: 'Process Payroll' },
      { key: 'payroll.lock', label: 'Lock/Unlock Payroll' },
      { key: 'payroll.delete', label: 'Delete Payroll' },
      { key: 'payroll.export', label: 'Export Payroll' },
      { key: 'payroll.edit_entry', label: 'Edit Payroll Entry' },
      { key: 'payroll.delete_entry', label: 'Delete Payroll Entry' },
    ],
  },
  {
    id: 'payslips',
    label: 'Payslips',
    permissions: [
      { key: 'payslips.view', label: 'View Payslips' },
      { key: 'payslips.download', label: 'Download Payslips' },
      { key: 'payslips.bulk_download', label: 'Bulk Download Payslips' },
    ],
  },
  {
    id: 'attendance',
    label: 'Attendance',
    permissions: [
      { key: 'attendance.view', label: 'View Attendance' },
      { key: 'attendance.import', label: 'Import Attendance' },
      { key: 'attendance.export', label: 'Export Attendance' },
      { key: 'attendance.configure', label: 'Configure Attendance' },
      { key: 'attendance.edit', label: 'Edit Attendance' },
      { key: 'attendance.delete', label: 'Delete Attendance' },
    ],
  },
  {
    id: 'reports',
    label: 'Reports',
    permissions: [
      { key: 'reports.view', label: 'View Reports' },
      { key: 'reports.export', label: 'Export Reports' },
    ],
  },
  {
    id: 'settlements',
    label: 'Final Settlements',
    permissions: [
      { key: 'settlements.view', label: 'View Settlements' },
      { key: 'settlements.create', label: 'Create Settlements' },
      { key: 'settlements.process', label: 'Process Settlements' },
      { key: 'settlements.edit', label: 'Edit Settlements' },
      { key: 'settlements.delete', label: 'Delete Settlements' },
    ],
  },
  {
    id: 'security',
    label: 'Security Installments',
    permissions: [
      { key: 'security.view', label: 'View Installments' },
      { key: 'security.create', label: 'Create Installments' },
      { key: 'security.edit', label: 'Edit Installments' },
      { key: 'security.cancel', label: 'Cancel Installments' },
    ],
  },
  {
    id: 'pf_loan',
    label: 'PF Loan',
    permissions: [
      { key: 'pf_loan.view', label: 'View PF Loans' },
      { key: 'pf_loan.create', label: 'Create PF Loans' },
      { key: 'pf_loan.edit', label: 'Edit PF Loans' },
      { key: 'pf_loan.cancel', label: 'Cancel PF Loans' },
    ],
  },
  {
    id: 'advance',
    label: 'Advance Adjustment',
    permissions: [
      { key: 'advance.view', label: 'View Advances' },
      { key: 'advance.create', label: 'Create Advances' },
      { key: 'advance.edit', label: 'Edit Advances' },
      { key: 'advance.cancel', label: 'Cancel Advances' },
    ],
  },
  {
    id: 'configuration',
    label: 'Configuration',
    permissions: [
      { key: 'configuration.view', label: 'View Configuration' },
      { key: 'configuration.edit_branches', label: 'Manage Branches' },
      { key: 'configuration.edit_categories', label: 'Manage Categories' },
      { key: 'configuration.edit_columns', label: 'Manage Custom Columns' },
      { key: 'configuration.edit_eobi', label: 'Manage EOBI Settings' },
      { key: 'configuration.edit_tax', label: 'Manage Tax Slabs' },
    ],
  },
  {
    id: 'settings',
    label: 'Settings & Users',
    permissions: [
      { key: 'settings.view', label: 'View Settings' },
      { key: 'settings.edit', label: 'Edit Settings' },
      { key: 'settings.manage_users', label: 'Manage Users' },
      { key: 'settings.manage_permissions', label: 'Manage Permissions' },
      { key: 'settings.manage_approvers', label: 'Manage Approvers' },
    ],
  },
];

// Get all permission keys flattened
export const ALL_PERMISSION_KEYS = PERMISSION_TABS.flatMap(tab => 
  tab.permissions.map(p => p.key)
);

interface UserPermission {
  id: string;
  user_id: string;
  permission_key: string;
  is_enabled: boolean;
  created_at: string | null;
  updated_at: string | null;
}

export function useUserPermissions(userId?: string) {
  return useQuery({
    queryKey: ['user_permissions', userId],
    queryFn: async () => {
      if (!userId) return [];
      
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
    enabled: !!userId,
  });
}

export function useAllUserPermissions() {
  return useQuery({
    queryKey: ['all_user_permissions'],
    queryFn: async () => {
      if (API_CONFIG.useLocalBackend) {
        return api.get<UserPermission[]>('/users/permissions');
      }
      
      const { data, error } = await supabase
        .from('user_permissions')
        .select('*');

      if (error) throw error;
      return (data || []) as UserPermission[];
    },
  });
}

export function useUpdateUserPermission() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      userId, 
      permissionKey, 
      isEnabled 
    }: { 
      userId: string; 
      permissionKey: string; 
      isEnabled: boolean;
    }) => {
      if (API_CONFIG.useLocalBackend) {
        return api.post('/users/permissions', {
          user_id: userId,
          permission_key: permissionKey,
          is_enabled: isEnabled
        });
      }
      
      // Upsert the permission
      const { error } = await supabase
        .from('user_permissions')
        .upsert(
          { 
            user_id: userId, 
            permission_key: permissionKey, 
            is_enabled: isEnabled 
          },
          { 
            onConflict: 'user_id,permission_key' 
          }
        );

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user_permissions'] });
      queryClient.invalidateQueries({ queryKey: ['all_user_permissions'] });
    },
    onError: (error: Error) => {
      toast.error(`Failed to update permission: ${error.message}`);
    },
  });
}

export function useBulkUpdateUserPermissions() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      userId, 
      permissions 
    }: { 
      userId: string; 
      permissions: { key: string; enabled: boolean }[];
    }) => {
      if (API_CONFIG.useLocalBackend) {
        return api.put(`/users/permissions/bulk/${userId}`, { permissions });
      }
      
      // Delete existing permissions for this user
      const { error: deleteError } = await supabase
        .from('user_permissions')
        .delete()
        .eq('user_id', userId);

      if (deleteError) throw deleteError;

      // Insert new permissions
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
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user_permissions'] });
      queryClient.invalidateQueries({ queryKey: ['all_user_permissions'] });
      toast.success('Permissions updated successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to update permissions: ${error.message}`);
    },
  });
}

// Helper function to check if user has permission
export function hasPermission(
  permissions: UserPermission[], 
  permissionKey: string, 
  userRole: string
): boolean {
  // Admins have all permissions
  if (userRole === 'admin') return true;
  
  // Check if permission exists and is enabled
  const permission = permissions.find(p => p.permission_key === permissionKey);
  
  // If no permission record exists, default to false for non-admins
  if (!permission) return false;
  
  return permission.is_enabled;
}
