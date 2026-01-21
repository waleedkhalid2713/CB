import { API_CONFIG } from '../config';
import { api } from '../httpClient';
import { supabase } from '@/integrations/supabase/client';
import type { Attendance, AttendanceConfig } from '@/types/database';

// Transform backend flat response to nested employee structure
function transformAttendanceResponse(records: any[]): Attendance[] {
  return records.map(record => ({
    ...record,
    employee: record.employee_name ? {
      id: record.employee_id,
      name: record.employee_name,
      employee_id: record.employee_code,
    } : null,
  }));
}

export const attendanceService = {
  async getByPeriod(month: number, year: number): Promise<Attendance[]> {
    if (API_CONFIG.useLocalBackend) {
      const data = await api.get<any[]>(`/attendance?month=${month}&year=${year}`);
      return transformAttendanceResponse(data);
    }
    
    const { data, error } = await supabase
      .from('attendance')
      .select('*, employees(name, employee_id)')
      .eq('month', month)
      .eq('year', year);
    
    if (error) throw error;
    return data as Attendance[];
  },

  async getByEmployee(employeeId: string, month: number, year: number): Promise<Attendance | null> {
    if (API_CONFIG.useLocalBackend) {
      const data = await api.get<Attendance[]>(`/attendance/employee/${employeeId}?month=${month}&year=${year}`);
      return data[0] || null;
    }
    
    const { data, error } = await supabase
      .from('attendance')
      .select('*')
      .eq('employee_id', employeeId)
      .eq('month', month)
      .eq('year', year)
      .maybeSingle();
    
    if (error) throw error;
    return data as Attendance | null;
  },

  async upsert(attendance: Omit<Attendance, 'id' | 'created_at' | 'updated_at'>): Promise<Attendance> {
    if (API_CONFIG.useLocalBackend) {
      return api.post<Attendance>('/attendance', attendance);
    }
    
    const { data, error } = await supabase
      .from('attendance')
      .upsert(attendance, { 
        onConflict: 'employee_id,month,year',
        ignoreDuplicates: false 
      })
      .select()
      .single();
    
    if (error) throw error;
    return data as Attendance;
  },

  async update(id: string, updates: Partial<Attendance>): Promise<Attendance> {
    if (API_CONFIG.useLocalBackend) {
      return api.put<Attendance>(`/attendance/${id}`, updates);
    }
    
    const { data, error } = await supabase
      .from('attendance')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data as Attendance;
  },

  async delete(id: string): Promise<void> {
    if (API_CONFIG.useLocalBackend) {
      await api.delete(`/attendance/${id}`);
      return;
    }
    
    const { error } = await supabase
      .from('attendance')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },

  async bulkDelete(ids: string[]): Promise<void> {
    if (API_CONFIG.useLocalBackend) {
      await api.post('/attendance/bulk-delete', { ids });
      return;
    }
    
    const { error } = await supabase
      .from('attendance')
      .delete()
      .in('id', ids);
    
    if (error) throw error;
  },

  async bulkImport(records: Array<Omit<Attendance, 'id' | 'created_at' | 'updated_at'>>, month: number, year: number): Promise<void> {
    if (API_CONFIG.useLocalBackend) {
      await api.post('/attendance/bulk', { records, month, year });
      return;
    }
    
    // Delete existing records for the month/year
    await supabase
      .from('attendance')
      .delete()
      .eq('month', month)
      .eq('year', year);
    
    // Insert new records
    const { error } = await supabase
      .from('attendance')
      .insert(records);
    
    if (error) throw error;
  },

  async getConfig(): Promise<AttendanceConfig | null> {
    if (API_CONFIG.useLocalBackend) {
      const data = await api.get<AttendanceConfig[]>('/settings/attendance-config');
      return data[0] || null;
    }
    
    const { data, error } = await supabase
      .from('attendance_config')
      .select('*')
      .eq('is_active', true)
      .maybeSingle();
    
    if (error) throw error;
    return data as AttendanceConfig | null;
  },

  async updateConfig(config: Partial<AttendanceConfig>): Promise<AttendanceConfig> {
    if (API_CONFIG.useLocalBackend) {
      return api.post<AttendanceConfig>('/settings/attendance-config', config);
    }
    
    // Check if config exists
    const existing = await this.getConfig();
    
    if (existing) {
      const { data, error } = await supabase
        .from('attendance_config')
        .update(config)
        .eq('id', existing.id)
        .select()
        .single();
      
      if (error) throw error;
      return data as AttendanceConfig;
    } else {
      const { data, error } = await supabase
        .from('attendance_config')
        .insert(config)
        .select()
        .single();
      
      if (error) throw error;
      return data as AttendanceConfig;
    }
  },
};
