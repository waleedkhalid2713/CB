import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { AppRole } from '@/types/database';
import { 
  userManagementService, 
  UserWithRole, 
  ImportResult 
} from '@/lib/api/services/userManagementService';

// Re-export the UserWithRole type for consumers
export type { UserWithRole, ImportResult } from '@/lib/api/services/userManagementService';

export function useUsers() {
  return useQuery({
    queryKey: ['users_with_roles'],
    queryFn: () => userManagementService.getUsers(),
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ email, password, displayName, role }: { 
      email: string; 
      password: string; 
      displayName: string; 
      role: AppRole 
    }) => {
      return userManagementService.createUser(email, password, displayName, role);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['users_with_roles'] });
      toast.success(`User "${variables.email}" created successfully!`);
    },
    onError: (error: Error) => {
      toast.error(`Failed to create user: ${error.message}`);
    },
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userId, data }: { 
      userId: string; 
      data: { 
        email?: string; 
        display_name?: string; 
        employee_id?: string | null;
        role?: AppRole;
      } 
    }) => {
      return userManagementService.updateUser(userId, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users_with_roles'] });
      toast.success('User updated successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to update user: ${error.message}`);
    },
  });
}

export function useUpdateUserRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: AppRole }) => {
      await userManagementService.updateUserRole(userId, role);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users_with_roles'] });
      toast.success('User role updated successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to update role: ${error.message}`);
    },
  });
}

export function useLinkEmployeeToProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ profileId, employeeId }: { profileId: string; employeeId: string | null }) => {
      await userManagementService.linkEmployeeToProfile(profileId, employeeId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users_with_roles'] });
      toast.success('Employee linked to user profile');
    },
    onError: (error: Error) => {
      toast.error(`Failed to link employee: ${error.message}`);
    },
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ profileId, displayName }: { profileId: string; displayName: string }) => {
      await userManagementService.updateProfile(profileId, displayName);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users_with_roles'] });
      toast.success('User profile updated successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to update profile: ${error.message}`);
    },
  });
}

export function useDeleteUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userId }: { userId: string }) => {
      await userManagementService.deleteUser(userId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users_with_roles'] });
      toast.success('User deleted successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to delete user: ${error.message}`);
    },
  });
}

export function useImportUsers() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (users: Array<{
      email: string;
      password?: string;
      display_name?: string;
      name?: string;
      role?: AppRole;
    }>) => {
      return userManagementService.importUsers(users);
    },
    onSuccess: (result: ImportResult) => {
      queryClient.invalidateQueries({ queryKey: ['users_with_roles'] });
      if (result.inserted > 0) {
        toast.success(`Imported ${result.inserted} users successfully`);
      }
      if (result.skipped > 0) {
        toast.info(`Skipped ${result.skipped} duplicate users`);
      }
      if (result.failed > 0) {
        toast.error(`Failed to import ${result.failed} users`);
      }
    },
    onError: (error: Error) => {
      toast.error(`Import failed: ${error.message}`);
    },
  });
}
