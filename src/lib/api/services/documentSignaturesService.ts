import { API_CONFIG } from '../config';
import { api } from '../httpClient';
import { supabase } from '@/integrations/supabase/client';
import type { DocumentSignature } from '@/types/database';

export const documentSignaturesService = {
  async getByDocument(documentType: string, documentId: string): Promise<DocumentSignature[]> {
    if (API_CONFIG.useLocalBackend) {
      return api.get<DocumentSignature[]>(
        `/users/document-signatures?documentType=${documentType}&documentId=${documentId}`
      );
    }
    
    const { data, error } = await supabase
      .from('document_signatures')
      .select('*')
      .eq('document_type', documentType)
      .eq('document_id', documentId);
    
    if (error) throw error;
    return data as DocumentSignature[];
  },

  async create(signature: Omit<DocumentSignature, 'id' | 'created_at'>): Promise<DocumentSignature> {
    if (API_CONFIG.useLocalBackend) {
      return api.post<DocumentSignature>('/users/document-signatures', signature);
    }
    
    const { data, error } = await supabase
      .from('document_signatures')
      .insert(signature)
      .select()
      .single();
    
    if (error) throw error;
    return data as DocumentSignature;
  },

  async bulkCreate(signatures: Omit<DocumentSignature, 'id' | 'created_at'>[]): Promise<void> {
    if (API_CONFIG.useLocalBackend) {
      await api.post('/users/document-signatures/bulk', { signatures });
      return;
    }
    
    const { error } = await supabase
      .from('document_signatures')
      .insert(signatures);
    
    if (error) throw error;
  },

  async sign(signatureId: string, employeeId: string): Promise<DocumentSignature> {
    if (API_CONFIG.useLocalBackend) {
      return api.put<DocumentSignature>(`/users/document-signatures/${signatureId}/sign`, { 
        employee_id: employeeId 
      });
    }
    
    const { data, error } = await supabase
      .from('document_signatures')
      .update({
        is_signed: true,
        signed_at: new Date().toISOString(),
        employee_id: employeeId,
      })
      .eq('id', signatureId)
      .select()
      .single();
    
    if (error) throw error;
    return data as DocumentSignature;
  },

  async delete(id: string): Promise<void> {
    if (API_CONFIG.useLocalBackend) {
      await api.delete(`/users/document-signatures/${id}`);
      return;
    }
    
    const { error } = await supabase
      .from('document_signatures')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },
};
