export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      advance_installments: {
        Row: {
          created_at: string | null
          employee_id: string | null
          id: string
          installment_count: number | null
          installments_paid: number | null
          is_active: boolean | null
          monthly_amount: number
          reason: string | null
          skipped_months: number | null
          start_month: number
          start_year: number
          total_amount: number
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          employee_id?: string | null
          id?: string
          installment_count?: number | null
          installments_paid?: number | null
          is_active?: boolean | null
          monthly_amount: number
          reason?: string | null
          skipped_months?: number | null
          start_month: number
          start_year: number
          total_amount: number
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          employee_id?: string | null
          id?: string
          installment_count?: number | null
          installments_paid?: number | null
          is_active?: boolean | null
          monthly_amount?: number
          reason?: string | null
          skipped_months?: number | null
          start_month?: number
          start_year?: number
          total_amount?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "advance_installments_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance: {
        Row: {
          created_at: string | null
          employee_id: string | null
          id: string
          month: number
          overtime_hours: number | null
          remarks: string | null
          updated_at: string | null
          worked_days: number
          year: number
        }
        Insert: {
          created_at?: string | null
          employee_id?: string | null
          id?: string
          month: number
          overtime_hours?: number | null
          remarks?: string | null
          updated_at?: string | null
          worked_days?: number
          year: number
        }
        Update: {
          created_at?: string | null
          employee_id?: string | null
          id?: string
          month?: number
          overtime_hours?: number | null
          remarks?: string | null
          updated_at?: string | null
          worked_days?: number
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "attendance_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance_config: {
        Row: {
          created_at: string | null
          cut_off_date: number
          id: string
          is_active: boolean | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          cut_off_date?: number
          id?: string
          is_active?: boolean | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          cut_off_date?: number
          id?: string
          is_active?: boolean | null
          updated_at?: string | null
        }
        Relationships: []
      }
      branches: {
        Row: {
          code: string | null
          created_at: string | null
          id: string
          is_active: boolean | null
          name: string
          updated_at: string | null
        }
        Insert: {
          code?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          updated_at?: string | null
        }
        Update: {
          code?: string | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      custom_column_values: {
        Row: {
          amount: number | null
          column_id: string | null
          created_at: string | null
          employee_id: string | null
          id: string
          month: number
          remarks: string | null
          updated_at: string | null
          year: number
        }
        Insert: {
          amount?: number | null
          column_id?: string | null
          created_at?: string | null
          employee_id?: string | null
          id?: string
          month: number
          remarks?: string | null
          updated_at?: string | null
          year: number
        }
        Update: {
          amount?: number | null
          column_id?: string | null
          created_at?: string | null
          employee_id?: string | null
          id?: string
          month?: number
          remarks?: string | null
          updated_at?: string | null
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "custom_column_values_column_id_fkey"
            columns: ["column_id"]
            isOneToOne: false
            referencedRelation: "custom_columns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "custom_column_values_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_columns: {
        Row: {
          column_type: Database["public"]["Enums"]["column_type"]
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          name: string
        }
        Insert: {
          column_type: Database["public"]["Enums"]["column_type"]
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name: string
        }
        Update: {
          column_type?: Database["public"]["Enums"]["column_type"]
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
        }
        Relationships: []
      }
      document_approvers: {
        Row: {
          approver_type: string
          created_at: string | null
          document_type: string
          employee_id: string
          id: string
          is_active: boolean | null
          sort_order: number | null
          updated_at: string | null
        }
        Insert: {
          approver_type: string
          created_at?: string | null
          document_type: string
          employee_id: string
          id?: string
          is_active?: boolean | null
          sort_order?: number | null
          updated_at?: string | null
        }
        Update: {
          approver_type?: string
          created_at?: string | null
          document_type?: string
          employee_id?: string
          id?: string
          is_active?: boolean | null
          sort_order?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "document_approvers_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      document_signatures: {
        Row: {
          approver_type: string
          created_at: string | null
          document_id: string
          document_type: string
          employee_id: string | null
          id: string
          is_signed: boolean | null
          signed_at: string | null
        }
        Insert: {
          approver_type: string
          created_at?: string | null
          document_id: string
          document_type: string
          employee_id?: string | null
          id?: string
          is_signed?: boolean | null
          signed_at?: string | null
        }
        Update: {
          approver_type?: string
          created_at?: string | null
          document_id?: string
          document_type?: string
          employee_id?: string | null
          id?: string
          is_signed?: boolean | null
          signed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "document_signatures_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      employees: {
        Row: {
          account_number: string | null
          advance_tax_paid: number | null
          bank_name: string | null
          base_salary: number | null
          branch_id: string | null
          category_id: string | null
          cnic: string
          conveyance_allowance: number | null
          created_at: string | null
          date_of_birth: string | null
          date_of_joining: string
          designation: string | null
          email: string | null
          employee_id: string
          employment_status:
            | Database["public"]["Enums"]["employment_status"]
            | null
          gender: Database["public"]["Enums"]["gender_type"] | null
          house_rent_allowance: number | null
          iban: string | null
          id: string
          inactive_reason: string | null
          inactive_reason_details: string | null
          medical_allowance: number | null
          name: string
          pf_enabled: boolean | null
          pf_percentage: number | null
          phone: string | null
          rebate_percentage: number | null
          rebate_status: boolean | null
          special_allowance: number | null
          updated_at: string | null
        }
        Insert: {
          account_number?: string | null
          advance_tax_paid?: number | null
          bank_name?: string | null
          base_salary?: number | null
          branch_id?: string | null
          category_id?: string | null
          cnic: string
          conveyance_allowance?: number | null
          created_at?: string | null
          date_of_birth?: string | null
          date_of_joining: string
          designation?: string | null
          email?: string | null
          employee_id: string
          employment_status?:
            | Database["public"]["Enums"]["employment_status"]
            | null
          gender?: Database["public"]["Enums"]["gender_type"] | null
          house_rent_allowance?: number | null
          iban?: string | null
          id?: string
          inactive_reason?: string | null
          inactive_reason_details?: string | null
          medical_allowance?: number | null
          name: string
          pf_enabled?: boolean | null
          pf_percentage?: number | null
          phone?: string | null
          rebate_percentage?: number | null
          rebate_status?: boolean | null
          special_allowance?: number | null
          updated_at?: string | null
        }
        Update: {
          account_number?: string | null
          advance_tax_paid?: number | null
          bank_name?: string | null
          base_salary?: number | null
          branch_id?: string | null
          category_id?: string | null
          cnic?: string
          conveyance_allowance?: number | null
          created_at?: string | null
          date_of_birth?: string | null
          date_of_joining?: string
          designation?: string | null
          email?: string | null
          employee_id?: string
          employment_status?:
            | Database["public"]["Enums"]["employment_status"]
            | null
          gender?: Database["public"]["Enums"]["gender_type"] | null
          house_rent_allowance?: number | null
          iban?: string | null
          id?: string
          inactive_reason?: string | null
          inactive_reason_details?: string | null
          medical_allowance?: number | null
          name?: string
          pf_enabled?: boolean | null
          pf_percentage?: number | null
          phone?: string | null
          rebate_percentage?: number | null
          rebate_status?: boolean | null
          special_allowance?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employees_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "employees_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "salary_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      eobi_settings: {
        Row: {
          branch_id: string | null
          created_at: string | null
          employee_rate: number | null
          employer_rate: number | null
          id: string
          is_active: boolean | null
          minimum_wage: number | null
          retirement_age_female: number | null
          retirement_age_male: number | null
          updated_at: string | null
        }
        Insert: {
          branch_id?: string | null
          created_at?: string | null
          employee_rate?: number | null
          employer_rate?: number | null
          id?: string
          is_active?: boolean | null
          minimum_wage?: number | null
          retirement_age_female?: number | null
          retirement_age_male?: number | null
          updated_at?: string | null
        }
        Update: {
          branch_id?: string | null
          created_at?: string | null
          employee_rate?: number | null
          employer_rate?: number | null
          id?: string
          is_active?: boolean | null
          minimum_wage?: number | null
          retirement_age_female?: number | null
          retirement_age_male?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "eobi_settings_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: true
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
      final_settlements: {
        Row: {
          confirmation_text: string | null
          created_at: string | null
          employee_id: string | null
          final_amount: number | null
          gross_additions: number | null
          gross_deductions: number | null
          id: string
          pf_employee_total: number | null
          pf_employer_total: number | null
          pf_loan_deduction: number | null
          pf_other_deductions: number | null
          pf_processed: boolean | null
          pro_rated_allowances: number | null
          pro_rated_salary: number | null
          processed_at: string | null
          reason: string | null
          remarks: string | null
          security_refund_total: number | null
          settlement_date: string | null
          settlement_processed: boolean | null
          status: string | null
          worked_days_final: number | null
        }
        Insert: {
          confirmation_text?: string | null
          created_at?: string | null
          employee_id?: string | null
          final_amount?: number | null
          gross_additions?: number | null
          gross_deductions?: number | null
          id?: string
          pf_employee_total?: number | null
          pf_employer_total?: number | null
          pf_loan_deduction?: number | null
          pf_other_deductions?: number | null
          pf_processed?: boolean | null
          pro_rated_allowances?: number | null
          pro_rated_salary?: number | null
          processed_at?: string | null
          reason?: string | null
          remarks?: string | null
          security_refund_total?: number | null
          settlement_date?: string | null
          settlement_processed?: boolean | null
          status?: string | null
          worked_days_final?: number | null
        }
        Update: {
          confirmation_text?: string | null
          created_at?: string | null
          employee_id?: string | null
          final_amount?: number | null
          gross_additions?: number | null
          gross_deductions?: number | null
          id?: string
          pf_employee_total?: number | null
          pf_employer_total?: number | null
          pf_loan_deduction?: number | null
          pf_other_deductions?: number | null
          pf_processed?: boolean | null
          pro_rated_allowances?: number | null
          pro_rated_salary?: number | null
          processed_at?: string | null
          reason?: string | null
          remarks?: string | null
          security_refund_total?: number | null
          settlement_date?: string | null
          settlement_processed?: boolean | null
          status?: string | null
          worked_days_final?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "final_settlements_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      installment_skip_log: {
        Row: {
          created_at: string | null
          created_by: string | null
          employee_id: string | null
          id: string
          plan_id: string
          plan_type: string
          reason: string | null
          skip_month: number
          skip_year: number
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          employee_id?: string | null
          id?: string
          plan_id: string
          plan_type: string
          reason?: string | null
          skip_month: number
          skip_year: number
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          employee_id?: string | null
          id?: string
          plan_id?: string
          plan_type?: string
          reason?: string | null
          skip_month?: number
          skip_year?: number
        }
        Relationships: [
          {
            foreignKeyName: "installment_skip_log_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      payroll_entries: {
        Row: {
          advance_adjustment: number | null
          advance_skipped: boolean | null
          advance_tax_adjustment: number | null
          base_salary: number | null
          conveyance_allowance: number | null
          created_at: string | null
          custom_deductions: number | null
          custom_income: number | null
          employee_id: string | null
          eobi_employee: number | null
          eobi_employer: number | null
          gross_salary: number | null
          house_rent_allowance: number | null
          id: string
          income_tax: number | null
          installment_skipped: boolean | null
          medical_allowance: number | null
          net_salary: number | null
          payroll_run_id: string | null
          pf_employee: number | null
          pf_employer: number | null
          pf_loan_adjustment: number | null
          pf_loan_skipped: boolean | null
          pro_rated_salary: number | null
          rebate_amount: number | null
          remarks: string | null
          security_installment: number | null
          special_allowance: number | null
          tax_before_rebate: number | null
          total_deductions: number | null
          worked_days: number | null
        }
        Insert: {
          advance_adjustment?: number | null
          advance_skipped?: boolean | null
          advance_tax_adjustment?: number | null
          base_salary?: number | null
          conveyance_allowance?: number | null
          created_at?: string | null
          custom_deductions?: number | null
          custom_income?: number | null
          employee_id?: string | null
          eobi_employee?: number | null
          eobi_employer?: number | null
          gross_salary?: number | null
          house_rent_allowance?: number | null
          id?: string
          income_tax?: number | null
          installment_skipped?: boolean | null
          medical_allowance?: number | null
          net_salary?: number | null
          payroll_run_id?: string | null
          pf_employee?: number | null
          pf_employer?: number | null
          pf_loan_adjustment?: number | null
          pf_loan_skipped?: boolean | null
          pro_rated_salary?: number | null
          rebate_amount?: number | null
          remarks?: string | null
          security_installment?: number | null
          special_allowance?: number | null
          tax_before_rebate?: number | null
          total_deductions?: number | null
          worked_days?: number | null
        }
        Update: {
          advance_adjustment?: number | null
          advance_skipped?: boolean | null
          advance_tax_adjustment?: number | null
          base_salary?: number | null
          conveyance_allowance?: number | null
          created_at?: string | null
          custom_deductions?: number | null
          custom_income?: number | null
          employee_id?: string | null
          eobi_employee?: number | null
          eobi_employer?: number | null
          gross_salary?: number | null
          house_rent_allowance?: number | null
          id?: string
          income_tax?: number | null
          installment_skipped?: boolean | null
          medical_allowance?: number | null
          net_salary?: number | null
          payroll_run_id?: string | null
          pf_employee?: number | null
          pf_employer?: number | null
          pf_loan_adjustment?: number | null
          pf_loan_skipped?: boolean | null
          pro_rated_salary?: number | null
          rebate_amount?: number | null
          remarks?: string | null
          security_installment?: number | null
          special_allowance?: number | null
          tax_before_rebate?: number | null
          total_deductions?: number | null
          worked_days?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "payroll_entries_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payroll_entries_payroll_run_id_fkey"
            columns: ["payroll_run_id"]
            isOneToOne: false
            referencedRelation: "payroll_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      payroll_runs: {
        Row: {
          created_at: string | null
          id: string
          is_locked: boolean | null
          month: number
          processed_at: string | null
          processed_by: string | null
          status: string | null
          total_deductions: number | null
          total_employees: number | null
          total_gross: number | null
          total_net: number | null
          year: number
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_locked?: boolean | null
          month: number
          processed_at?: string | null
          processed_by?: string | null
          status?: string | null
          total_deductions?: number | null
          total_employees?: number | null
          total_gross?: number | null
          total_net?: number | null
          year: number
        }
        Update: {
          created_at?: string | null
          id?: string
          is_locked?: boolean | null
          month?: number
          processed_at?: string | null
          processed_by?: string | null
          status?: string | null
          total_deductions?: number | null
          total_employees?: number | null
          total_gross?: number | null
          total_net?: number | null
          year?: number
        }
        Relationships: []
      }
      payroll_settings: {
        Row: {
          calculation_basis:
            | Database["public"]["Enums"]["calculation_basis"]
            | null
          created_at: string | null
          fiscal_year: string | null
          id: string
          pf_basis: Database["public"]["Enums"]["pf_basis"] | null
          social_security_ceiling: number | null
          social_security_rate: number | null
          updated_at: string | null
        }
        Insert: {
          calculation_basis?:
            | Database["public"]["Enums"]["calculation_basis"]
            | null
          created_at?: string | null
          fiscal_year?: string | null
          id?: string
          pf_basis?: Database["public"]["Enums"]["pf_basis"] | null
          social_security_ceiling?: number | null
          social_security_rate?: number | null
          updated_at?: string | null
        }
        Update: {
          calculation_basis?:
            | Database["public"]["Enums"]["calculation_basis"]
            | null
          created_at?: string | null
          fiscal_year?: string | null
          id?: string
          pf_basis?: Database["public"]["Enums"]["pf_basis"] | null
          social_security_ceiling?: number | null
          social_security_rate?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      pf_loan_installments: {
        Row: {
          created_at: string | null
          employee_id: string | null
          id: string
          installment_count: number | null
          installments_paid: number | null
          is_active: boolean | null
          monthly_amount: number
          reason: string | null
          skipped_months: number | null
          start_month: number
          start_year: number
          total_amount: number
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          employee_id?: string | null
          id?: string
          installment_count?: number | null
          installments_paid?: number | null
          is_active?: boolean | null
          monthly_amount: number
          reason?: string | null
          skipped_months?: number | null
          start_month: number
          start_year: number
          total_amount: number
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          employee_id?: string | null
          id?: string
          installment_count?: number | null
          installments_paid?: number | null
          is_active?: boolean | null
          monthly_amount?: number
          reason?: string | null
          skipped_months?: number | null
          start_month?: number
          start_year?: number
          total_amount?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pf_loan_installments_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string | null
          display_name: string | null
          employee_id: string | null
          id: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          display_name?: string | null
          employee_id?: string | null
          id?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          display_name?: string | null
          employee_id?: string | null
          id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      remarks_log: {
        Row: {
          action_type: string
          created_at: string | null
          created_by: string | null
          employee_id: string | null
          field_name: string | null
          id: string
          month: number | null
          new_value: string | null
          old_value: string | null
          remarks: string
          year: number | null
        }
        Insert: {
          action_type: string
          created_at?: string | null
          created_by?: string | null
          employee_id?: string | null
          field_name?: string | null
          id?: string
          month?: number | null
          new_value?: string | null
          old_value?: string | null
          remarks: string
          year?: number | null
        }
        Update: {
          action_type?: string
          created_at?: string | null
          created_by?: string | null
          employee_id?: string | null
          field_name?: string | null
          id?: string
          month?: number | null
          new_value?: string | null
          old_value?: string | null
          remarks?: string
          year?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "remarks_log_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      salary_categories: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          name: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      security_installments: {
        Row: {
          created_at: string | null
          employee_id: string | null
          id: string
          installment_count: number | null
          installments_paid: number | null
          is_active: boolean | null
          monthly_amount: number
          skipped_months: number | null
          start_month: number
          start_year: number
          total_amount: number
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          employee_id?: string | null
          id?: string
          installment_count?: number | null
          installments_paid?: number | null
          is_active?: boolean | null
          monthly_amount: number
          skipped_months?: number | null
          start_month: number
          start_year: number
          total_amount: number
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          employee_id?: string | null
          id?: string
          installment_count?: number | null
          installments_paid?: number | null
          is_active?: boolean | null
          monthly_amount?: number
          skipped_months?: number | null
          start_month?: number
          start_year?: number
          total_amount?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "security_installments_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      security_refund_log: {
        Row: {
          amount: number
          created_at: string | null
          employee_id: string | null
          final_settlement_id: string | null
          id: string
          month: number
          year: number
        }
        Insert: {
          amount?: number
          created_at?: string | null
          employee_id?: string | null
          final_settlement_id?: string | null
          id?: string
          month: number
          year: number
        }
        Update: {
          amount?: number
          created_at?: string | null
          employee_id?: string | null
          final_settlement_id?: string | null
          id?: string
          month?: number
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "security_refund_log_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "security_refund_log_final_settlement_id_fkey"
            columns: ["final_settlement_id"]
            isOneToOne: false
            referencedRelation: "final_settlements"
            referencedColumns: ["id"]
          },
        ]
      }
      tax_slabs: {
        Row: {
          created_at: string | null
          exceeding: number | null
          fiscal_year: string
          fixed_tax: number | null
          id: string
          is_active: boolean | null
          max_income: number | null
          min_income: number
          rate: number | null
          sort_order: number | null
        }
        Insert: {
          created_at?: string | null
          exceeding?: number | null
          fiscal_year: string
          fixed_tax?: number | null
          id?: string
          is_active?: boolean | null
          max_income?: number | null
          min_income: number
          rate?: number | null
          sort_order?: number | null
        }
        Update: {
          created_at?: string | null
          exceeding?: number | null
          fiscal_year?: string
          fixed_tax?: number | null
          id?: string
          is_active?: boolean | null
          max_income?: number | null
          min_income?: number
          rate?: number | null
          sort_order?: number | null
        }
        Relationships: []
      }
      user_permissions: {
        Row: {
          created_at: string | null
          id: string
          is_enabled: boolean
          permission_key: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_enabled?: boolean
          permission_key: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          is_enabled?: boolean
          permission_key?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_user_employee_id: { Args: never; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "manager" | "user"
      calculation_basis: "Standard 30 Days" | "Actual Days in Month"
      column_type: "Income" | "Deduction"
      employment_status:
        | "Active"
        | "Resigned"
        | "Terminated"
        | "Contract Expired"
      gender_type: "Male" | "Female" | "Other"
      pf_basis: "Gross" | "Monthly Base"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "manager", "user"],
      calculation_basis: ["Standard 30 Days", "Actual Days in Month"],
      column_type: ["Income", "Deduction"],
      employment_status: [
        "Active",
        "Resigned",
        "Terminated",
        "Contract Expired",
      ],
      gender_type: ["Male", "Female", "Other"],
      pf_basis: ["Gross", "Monthly Base"],
    },
  },
} as const
