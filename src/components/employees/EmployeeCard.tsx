import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Employee, Branch, SalaryCategory, EobiSettings } from '@/types/database';
import { formatCurrency, calculateAge } from '@/lib/payrollEngine';
import { Edit, Trash2, Mail, Phone, Building2, Banknote, ShieldCheck, ShieldX, AlertTriangle, CheckCircle, FileCheck } from 'lucide-react';

interface EmployeeCardProps {
  employee: Employee;
  branch?: Branch;
  category?: SalaryCategory;
  eobiSettings?: EobiSettings | null;
  settlementStatus?: { settlement_processed: boolean; pf_processed: boolean } | null;
  onEdit: (employee: Employee) => void;
  onDelete: (id: string) => void;
}

export function EmployeeCard({ employee, branch, category, eobiSettings, settlementStatus, onEdit, onDelete }: EmployeeCardProps) {
  const grossSalary = (employee.base_salary || 0) +
    (employee.house_rent_allowance || 0) +
    (employee.medical_allowance || 0) +
    (employee.conveyance_allowance || 0) +
    (employee.special_allowance || 0);

  const getStatusColor = (status: string | null) => {
    switch (status) {
      case 'Active': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      case 'Resigned': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'Terminated': return 'bg-red-100 text-red-700 border-red-200';
      case 'Contract Expired': return 'bg-gray-100 text-gray-700 border-gray-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  // Calculate EOBI eligibility based on age
  const getEobiEligibility = (): { eligible: boolean; reason?: string; age?: number } => {
    if (!employee.date_of_birth) {
      return { eligible: true }; // Assume eligible if no DOB
    }
    
    const age = calculateAge(employee.date_of_birth);
    const retirementAge = employee.gender === 'Female' 
      ? (eobiSettings?.retirement_age_female || 55)
      : (eobiSettings?.retirement_age_male || 60);
    
    if (age >= retirementAge) {
      return { 
        eligible: false, 
        reason: `Over Age (${age} years, retirement: ${retirementAge})`,
        age 
      };
    }
    
    return { eligible: true, age };
  };

  const eobiEligibility = getEobiEligibility();
  const isInactive = employee.employment_status !== 'Active';

  return (
    <Card className="group overflow-hidden transition-all duration-200 hover:shadow-lg">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-lg font-bold text-primary">
              {employee.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
            </div>
            <div>
              <h3 className="text-lg font-semibold">{employee.name}</h3>
              <p className="text-sm text-muted-foreground">{employee.designation || 'No designation'}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Badge variant="secondary">{employee.employee_id}</Badge>
                {branch && <Badge variant="outline">{branch.name}</Badge>}
                {category && <Badge className="bg-accent/10 text-accent border-accent/20">{category.name}</Badge>}
                {isInactive ? (
                  <Badge className="bg-amber-100 text-amber-700 border-amber-200">
                    Inactive
                  </Badge>
                ) : (
                  <Badge className={getStatusColor(employee.employment_status)}>
                    {employee.employment_status || 'Active'}
                  </Badge>
                )}
              </div>
            </div>
          </div>
          <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
            <Button variant="ghost" size="icon" onClick={() => onEdit(employee)}>
              <Edit className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => onDelete(employee.id)}>
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        </div>

        {/* Inactive reason if available */}
        {isInactive && employee.inactive_reason && (
          <div className="mt-2 text-sm text-muted-foreground">
            <span className="font-medium">Reason:</span> {employee.inactive_reason}
            {employee.inactive_reason === 'Other' && employee.inactive_reason_details && (
              <span> - {employee.inactive_reason_details}</span>
            )}
          </div>
        )}

        {/* EOBI Eligibility Status */}
        <div className="mt-3">
          {eobiEligibility.eligible ? (
            <div className="flex items-center gap-2 text-sm">
              <ShieldCheck className="h-4 w-4 text-success" />
              <span className="text-success font-medium">EOBI Eligible</span>
              {eobiEligibility.age && (
                <span className="text-muted-foreground">({eobiEligibility.age} years old)</span>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm">
              <ShieldX className="h-4 w-4 text-warning" />
              <span className="text-warning font-medium">EOBI Exempt</span>
              <span className="text-muted-foreground">({eobiEligibility.reason})</span>
            </div>
          )}
        </div>

        {/* Final Settlement Status for inactive employees */}
        {isInactive && (
          <div className="mt-3 space-y-2">
            {settlementStatus?.settlement_processed ? (
              <div className="flex items-center gap-2 text-sm rounded-md bg-emerald-50 dark:bg-emerald-900/20 p-2">
                <CheckCircle className="h-4 w-4 text-emerald-600" />
                <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                  Settlement Processed
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-sm rounded-md bg-amber-50 dark:bg-amber-900/20 p-2">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <span className="text-amber-700 dark:text-amber-400 font-medium">
                  Final Settlement Not Processed
                </span>
              </div>
            )}
            
            {settlementStatus?.pf_processed ? (
              <div className="flex items-center gap-2 text-sm rounded-md bg-emerald-50 dark:bg-emerald-900/20 p-2">
                <FileCheck className="h-4 w-4 text-emerald-600" />
                <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                  PF Processed
                </span>
              </div>
            ) : employee.pf_enabled && (
              <div className="flex items-center gap-2 text-sm rounded-md bg-blue-50 dark:bg-blue-900/20 p-2">
                <Banknote className="h-4 w-4 text-blue-600" />
                <span className="text-blue-700 dark:text-blue-400 font-medium">
                  PF Not Processed
                </span>
              </div>
            )}
          </div>
        )}

        <div className="mt-4 grid grid-cols-2 gap-4 border-t border-border pt-4">
          {employee.email && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Mail className="h-4 w-4" />
              <span className="truncate">{employee.email}</span>
            </div>
          )}
          {employee.phone && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Phone className="h-4 w-4" />
              <span>{employee.phone}</span>
            </div>
          )}
          {employee.bank_name && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Building2 className="h-4 w-4" />
              <span>{employee.bank_name}</span>
            </div>
          )}
          {employee.pf_enabled && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Banknote className="h-4 w-4" />
              <span>PF: {employee.pf_percentage}%</span>
            </div>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between rounded-lg bg-muted/50 p-3">
          <span className="text-sm text-muted-foreground">Gross Salary</span>
          <span className="text-lg font-bold text-accent">{formatCurrency(grossSalary)}</span>
        </div>

        {employee.rebate_status && (
          <div className="mt-2 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Tax Rebate</span>
            <Badge variant="secondary">{employee.rebate_percentage || 25}% Active</Badge>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
