import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { attendanceService } from '@/lib/api';
import { API_CONFIG } from '@/lib/api/config';
import { Attendance, AttendanceConfig } from '@/types/database';
import { toast } from 'sonner';

export function useAttendance(month: number, year: number) {
  return useQuery({
    queryKey: ['attendance', month, year],
    queryFn: async () => {
      if (API_CONFIG.useLocalBackend) {
        return attendanceService.getByPeriod(month, year);
      }
      
      const { data, error } = await supabase
        .from('attendance')
        .select(`
          *,
          employee:employees(*)
        `)
        .eq('month', month)
        .eq('year', year);
      
      if (error) throw error;
      return data as Attendance[];
    },
    enabled: month > 0 && year > 0,
  });
}

export function useAttendanceConfig() {
  return useQuery({
    queryKey: ['attendance_config'],
    queryFn: async () => {
      if (API_CONFIG.useLocalBackend) {
        return attendanceService.getConfig();
      }
      
      const { data, error } = await supabase
        .from('attendance_config')
        .select('*')
        .limit(1)
        .maybeSingle();
      
      if (error) throw error;
      return data as AttendanceConfig | null;
    },
  });
}

export function useUpdateAttendanceConfig() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (config: Partial<AttendanceConfig>) => {
      if (API_CONFIG.useLocalBackend) {
        return attendanceService.updateConfig(config);
      }
      
      const { data: existing } = await supabase
        .from('attendance_config')
        .select('id')
        .limit(1)
        .maybeSingle();
      
      if (existing) {
        const { data, error } = await supabase
          .from('attendance_config')
          .update(config)
          .eq('id', existing.id)
          .select()
          .single();
        
        if (error) throw error;
        return data;
      } else {
        const { data, error } = await supabase
          .from('attendance_config')
          .insert({ cut_off_date: config.cut_off_date || 25 })
          .select()
          .single();
        
        if (error) throw error;
        return data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['attendance_config'] });
      toast.success('Attendance configuration updated');
    },
    onError: (error: Error) => {
      toast.error(`Failed to update configuration: ${error.message}`);
    },
  });
}

export function useBulkImportAttendance() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ month, year, records }: { 
      month: number; 
      year: number; 
      records: { employee_id: string; worked_days: number; overtime_hours?: number; remarks?: string }[] 
    }) => {
      if (API_CONFIG.useLocalBackend) {
        const attendanceRecords = records.map(r => ({
          employee_id: r.employee_id,
          month,
          year,
          worked_days: r.worked_days,
          overtime_hours: r.overtime_hours || 0,
          remarks: r.remarks || null,
        }));
        await attendanceService.bulkImport(attendanceRecords, month, year);
        return;
      }
      
      // Delete existing attendance for this month/year
      await supabase
        .from('attendance')
        .delete()
        .eq('month', month)
        .eq('year', year);
      
      // Insert new records
      const attendanceRecords = records.map(r => ({
        employee_id: r.employee_id,
        month,
        year,
        worked_days: r.worked_days,
        overtime_hours: r.overtime_hours || 0,
        remarks: r.remarks || null,
      }));
      
      const { error } = await supabase
        .from('attendance')
        .insert(attendanceRecords);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
      toast.success('Attendance imported successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to import attendance: ${error.message}`);
    },
  });
}

export function useUpsertAttendance() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (attendance: Omit<Attendance, 'id' | 'created_at' | 'updated_at' | 'employee'>) => {
      if (API_CONFIG.useLocalBackend) {
        return attendanceService.upsert(attendance);
      }
      
      const { data, error } = await supabase
        .from('attendance')
        .upsert(attendance, { onConflict: 'employee_id,month,year' })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
    },
    onError: (error: Error) => {
      toast.error(`Failed to save attendance: ${error.message}`);
    },
  });
}

export function useUpdateAttendance() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string; worked_days?: number; overtime_hours?: number; remarks?: string | null }) => {
      if (API_CONFIG.useLocalBackend) {
        return attendanceService.update(id, updates);
      }
      
      const { data, error } = await supabase
        .from('attendance')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
      toast.success('Attendance updated successfully');
    },
    onError: (error: Error) => {
      toast.error(`Failed to update attendance: ${error.message}`);
    },
  });
}

export function useDeleteAttendance() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      if (API_CONFIG.useLocalBackend) {
        return attendanceService.delete(id);
      }
      
      const { error } = await supabase
        .from('attendance')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
      toast.success('Attendance record deleted');
    },
    onError: (error: Error) => {
      toast.error(`Failed to delete attendance: ${error.message}`);
    },
  });
}

export function useBulkDeleteAttendance() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (ids: string[]) => {
      if (API_CONFIG.useLocalBackend) {
        return attendanceService.bulkDelete(ids);
      }
      
      const { error } = await supabase
        .from('attendance')
        .delete()
        .in('id', ids);
      
      if (error) throw error;
    },
    onSuccess: (_, ids) => {
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
      toast.success(`${ids.length} attendance record(s) deleted`);
    },
    onError: (error: Error) => {
      toast.error(`Failed to delete attendance records: ${error.message}`);
    },
  });
}
