import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Employee, Branch, SalaryCategory } from '@/types/database';
import { ScrollArea } from '@/components/ui/scroll-area';
import { AlertTriangle } from 'lucide-react';

const employeeSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  employee_id: z.string().min(1, 'Employee ID is required'),
  cnic: z.string().regex(/^\d{5}-\d{7}-\d$/, 'Invalid CNIC format (e.g., 35201-1234567-1)'),
  date_of_birth: z.string().optional(),
  gender: z.enum(['Male', 'Female', 'Other']).optional(),
  date_of_joining: z.string().min(1, 'Date of joining is required'),
  designation: z.string().optional(),
  branch_id: z.string().optional(),
  category_id: z.string().optional(),
  is_inactive: z.boolean().default(false),
  inactive_reason: z.string().optional(),
  inactive_reason_details: z.string().optional(),
  bank_name: z.string().optional(),
  account_number: z.string().optional(),
  iban: z.string().optional(),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  phone: z.string().optional(),
  base_salary: z.number().min(0).default(0),
  house_rent_allowance: z.number().min(0).default(0),
  medical_allowance: z.number().min(0).default(0),
  conveyance_allowance: z.number().min(0).default(0),
  special_allowance: z.number().min(0).default(0),
  pf_enabled: z.boolean().default(false),
  pf_percentage: z.number().min(0).max(100).default(8.33),
  rebate_status: z.boolean().default(false),
  rebate_percentage: z.number().min(0).max(100).default(25),
  advance_tax_paid: z.number().min(0).default(0),
}).refine((data) => {
  if (data.is_inactive && !data.inactive_reason) {
    return false;
  }
  return true;
}, {
  message: 'Reason for inactivity is required when employee is inactive',
  path: ['inactive_reason'],
}).refine((data) => {
  if (data.is_inactive && data.inactive_reason === 'Other' && !data.inactive_reason_details) {
    return false;
  }
  return true;
}, {
  message: 'Please provide details for the reason',
  path: ['inactive_reason_details'],
});

type EmployeeFormData = z.infer<typeof employeeSchema>;

interface EmployeeFormProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (employee: Partial<Employee>) => void;
  employee?: Employee;
  branches: Branch[];
  categories: SalaryCategory[];
  isSubmitting?: boolean;
  hasProcessedSettlement?: boolean; // Block reactivation if true
}

export function EmployeeForm({ open, onClose, onSubmit, employee, branches, categories, isSubmitting, hasProcessedSettlement = false }: EmployeeFormProps) {
  const { register, handleSubmit, watch, setValue, formState: { errors }, reset } = useForm<EmployeeFormData>({
    resolver: zodResolver(employeeSchema),
    defaultValues: {
      name: '',
      employee_id: '',
      cnic: '',
      date_of_joining: '',
      is_inactive: false,
      inactive_reason: undefined,
      inactive_reason_details: undefined,
      base_salary: 0,
      house_rent_allowance: 0,
      medical_allowance: 0,
      conveyance_allowance: 0,
      special_allowance: 0,
      pf_enabled: false,
      pf_percentage: 8.33,
      rebate_status: false,
      rebate_percentage: 25,
      advance_tax_paid: 0,
    },
  });

  useEffect(() => {
    if (employee) {
      const isInactive = employee.employment_status !== 'Active';
      reset({
        name: employee.name,
        employee_id: employee.employee_id,
        cnic: employee.cnic,
        date_of_birth: employee.date_of_birth || undefined,
        gender: employee.gender || undefined,
        date_of_joining: employee.date_of_joining,
        designation: employee.designation || undefined,
        branch_id: employee.branch_id || undefined,
        category_id: employee.category_id || undefined,
        is_inactive: isInactive,
        inactive_reason: (employee as any).inactive_reason || (isInactive ? employee.employment_status : undefined),
        inactive_reason_details: (employee as any).inactive_reason_details || undefined,
        bank_name: employee.bank_name || undefined,
        account_number: employee.account_number || undefined,
        iban: employee.iban || undefined,
        email: employee.email || undefined,
        phone: employee.phone || undefined,
        base_salary: employee.base_salary || 0,
        house_rent_allowance: employee.house_rent_allowance || 0,
        medical_allowance: employee.medical_allowance || 0,
        conveyance_allowance: employee.conveyance_allowance || 0,
        special_allowance: employee.special_allowance || 0,
        pf_enabled: employee.pf_enabled || false,
        pf_percentage: employee.pf_percentage || 8.33,
        rebate_status: employee.rebate_status || false,
        rebate_percentage: employee.rebate_percentage || 25,
        advance_tax_paid: employee.advance_tax_paid || 0,
      });
    } else {
      reset({
        name: '',
        employee_id: '',
        cnic: '',
        date_of_joining: '',
        is_inactive: false,
        inactive_reason: undefined,
        inactive_reason_details: undefined,
        base_salary: 0,
        house_rent_allowance: 0,
        medical_allowance: 0,
        conveyance_allowance: 0,
        special_allowance: 0,
        pf_enabled: false,
        pf_percentage: 8.33,
        rebate_status: false,
        rebate_percentage: 25,
        advance_tax_paid: 0,
      });
    }
  }, [employee, reset]);

  const pfEnabled = watch('pf_enabled');
  const rebateStatus = watch('rebate_status');
  const isInactive = watch('is_inactive');
  const inactiveReason = watch('inactive_reason');

  const handleFormSubmit = (data: EmployeeFormData) => {
    // Map inactive status to employment_status
    let employment_status: 'Active' | 'Resigned' | 'Terminated' | 'Contract Expired' = 'Active';
    if (data.is_inactive && data.inactive_reason) {
      if (data.inactive_reason === 'Resigned') employment_status = 'Resigned';
      else if (data.inactive_reason === 'Terminated') employment_status = 'Terminated';
      else if (data.inactive_reason === 'Contract Expired') employment_status = 'Contract Expired';
      else employment_status = 'Resigned'; // Default for 'Other'
    }

    onSubmit({
      name: data.name,
      employee_id: data.employee_id,
      cnic: data.cnic,
      date_of_birth: data.date_of_birth || null,
      gender: data.gender || null,
      date_of_joining: data.date_of_joining,
      designation: data.designation || null,
      branch_id: data.branch_id || null,
      category_id: data.category_id || null,
      employment_status: employment_status,
      inactive_reason: data.is_inactive ? data.inactive_reason : null,
      inactive_reason_details: data.is_inactive && data.inactive_reason === 'Other' ? data.inactive_reason_details : null,
      bank_name: data.bank_name || null,
      account_number: data.account_number || null,
      iban: data.iban || null,
      email: data.email || null,
      phone: data.phone || null,
      base_salary: data.base_salary,
      house_rent_allowance: data.house_rent_allowance,
      medical_allowance: data.medical_allowance,
      conveyance_allowance: data.conveyance_allowance,
      special_allowance: data.special_allowance,
      pf_enabled: data.pf_enabled,
      pf_percentage: data.pf_percentage,
      rebate_status: data.rebate_status,
      rebate_percentage: data.rebate_percentage,
      advance_tax_paid: data.advance_tax_paid,
    } as Partial<Employee>);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-h-[90vh] max-w-2xl p-0">
        <DialogHeader className="p-6 pb-0">
          <DialogTitle>{employee ? 'Edit Employee' : 'Add New Employee'}</DialogTitle>
        </DialogHeader>
        <ScrollArea className="max-h-[calc(90vh-100px)]">
          <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6 p-6 pt-4">
            {/* Personal Information */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Personal Information</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name *</Label>
                  <Input id="name" {...register('name')} placeholder="Ahmed Hassan" />
                  {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="employee_id">Employee ID *</Label>
                  <Input id="employee_id" {...register('employee_id')} placeholder="EMP001" />
                  {errors.employee_id && <p className="text-xs text-destructive">{errors.employee_id.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cnic">CNIC *</Label>
                  <Input id="cnic" {...register('cnic')} placeholder="35201-1234567-1" />
                  {errors.cnic && <p className="text-xs text-destructive">{errors.cnic.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="date_of_birth">Date of Birth</Label>
                  <Input id="date_of_birth" type="date" {...register('date_of_birth')} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gender">Gender</Label>
                  <Select onValueChange={(value) => setValue('gender', value as any)} defaultValue={employee?.gender || undefined}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select gender" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Male">Male</SelectItem>
                      <SelectItem value="Female">Female</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" {...register('email')} placeholder="ahmed@company.pk" />
                  {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input id="phone" {...register('phone')} placeholder="+92 300 1234567" />
                </div>
              </div>
            </div>

            {/* Employment Details */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Employment Details</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="branch_id">Branch</Label>
                  <Select onValueChange={(value) => setValue('branch_id', value)} defaultValue={employee?.branch_id || undefined}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select branch" />
                    </SelectTrigger>
                    <SelectContent>
                      {branches.filter(b => b.is_active).map(branch => (
                        <SelectItem key={branch.id} value={branch.id}>{branch.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="category_id">Category</Label>
                  <Select onValueChange={(value) => setValue('category_id', value)} defaultValue={employee?.category_id || undefined}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.filter(c => c.is_active).map(category => (
                        <SelectItem key={category.id} value={category.id}>{category.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="designation">Designation</Label>
                  <Input id="designation" {...register('designation')} placeholder="Senior Engineer" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="date_of_joining">Date of Joining *</Label>
                  <Input id="date_of_joining" type="date" {...register('date_of_joining')} />
                  {errors.date_of_joining && <p className="text-xs text-destructive">{errors.date_of_joining.message}</p>}
                </div>
              </div>

              {/* Inactive Status Toggle */}
              <div className="space-y-4 mt-4">
                {/* Settlement Lock Warning */}
                {employee && hasProcessedSettlement && isInactive && (
                  <div className="flex items-start gap-3 rounded-lg border border-destructive/50 bg-destructive/10 p-4">
                    <AlertTriangle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-destructive">Settlement Already Processed</p>
                      <p className="text-sm text-muted-foreground">
                        This employee's final settlement has been processed. To change their status back to Active, 
                        you must first reset/delete the settlement from the Final Settlements page.
                      </p>
                    </div>
                  </div>
                )}
                
                <div className="flex items-center justify-between rounded-lg border border-border p-4 bg-muted/30">
                  <div>
                    <Label htmlFor="is_inactive" className="text-base font-medium">Inactive Status</Label>
                    <p className="text-sm text-muted-foreground">Mark employee as inactive (will be added to Final Settlement queue)</p>
                  </div>
                  <Switch
                    id="is_inactive"
                    checked={isInactive}
                    disabled={hasProcessedSettlement && isInactive}
                    onCheckedChange={(checked) => {
                      // Block reactivation if settlement is processed
                      if (!checked && hasProcessedSettlement) {
                        return;
                      }
                      setValue('is_inactive', checked);
                      if (!checked) {
                        setValue('inactive_reason', undefined);
                        setValue('inactive_reason_details', undefined);
                      }
                    }}
                  />
                </div>

                {isInactive && (
                  <div className="space-y-4 pl-4 border-l-2 border-warning">
                    <div className="space-y-2">
                      <Label htmlFor="inactive_reason">Reason for Inactivity *</Label>
                      <Select 
                        onValueChange={(value) => setValue('inactive_reason', value)} 
                        value={inactiveReason}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select reason" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Resigned">Resigned</SelectItem>
                          <SelectItem value="Terminated">Terminated</SelectItem>
                          <SelectItem value="Contract Expired">Contract Expired</SelectItem>
                          <SelectItem value="Other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                      {errors.inactive_reason && <p className="text-xs text-destructive">{errors.inactive_reason.message}</p>}
                    </div>

                    {inactiveReason === 'Other' && (
                      <div className="space-y-2">
                        <Label htmlFor="inactive_reason_details">Detailed Reason *</Label>
                        <Textarea 
                          id="inactive_reason_details" 
                          {...register('inactive_reason_details')} 
                          placeholder="Please provide detailed reason for inactivity..."
                          rows={3}
                        />
                        {errors.inactive_reason_details && <p className="text-xs text-destructive">{errors.inactive_reason_details.message}</p>}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Bank Details */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Bank Details</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="bank_name">Bank Name</Label>
                  <Input id="bank_name" {...register('bank_name')} placeholder="HBL" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="account_number">Account Number</Label>
                  <Input id="account_number" {...register('account_number')} placeholder="1234567890123" />
                </div>
                <div className="space-y-2 col-span-2">
                  <Label htmlFor="iban">IBAN</Label>
                  <Input id="iban" {...register('iban')} placeholder="PK36HABB0000001234567890" />
                </div>
              </div>
            </div>

            {/* Salary Structure */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Salary Structure</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="base_salary">Base Salary (PKR)</Label>
                  <Input id="base_salary" type="number" {...register('base_salary', { valueAsNumber: true })} placeholder="100000" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="house_rent_allowance">House Rent Allowance</Label>
                  <Input id="house_rent_allowance" type="number" {...register('house_rent_allowance', { valueAsNumber: true })} placeholder="50000" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="medical_allowance">Medical Allowance</Label>
                  <Input id="medical_allowance" type="number" {...register('medical_allowance', { valueAsNumber: true })} placeholder="15000" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="conveyance_allowance">Conveyance Allowance</Label>
                  <Input id="conveyance_allowance" type="number" {...register('conveyance_allowance', { valueAsNumber: true })} placeholder="10000" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="special_allowance">Special Allowance</Label>
                  <Input id="special_allowance" type="number" {...register('special_allowance', { valueAsNumber: true })} placeholder="25000" />
                </div>
              </div>
            </div>

            {/* Provident Fund */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Provident Fund</h3>
              <div className="flex items-center justify-between rounded-lg border border-border p-4">
                <div>
                  <Label htmlFor="pf_enabled">Enable Provident Fund</Label>
                  <p className="text-sm text-muted-foreground">Deduct PF from salary</p>
                </div>
                <Switch
                  id="pf_enabled"
                  checked={pfEnabled}
                  onCheckedChange={(checked) => setValue('pf_enabled', checked)}
                />
              </div>
              {pfEnabled && (
                <div className="space-y-2">
                  <Label htmlFor="pf_percentage">PF Percentage (%)</Label>
                  <Input 
                    id="pf_percentage" 
                    type="number" 
                    step="0.01"
                    {...register('pf_percentage', { valueAsNumber: true })} 
                    placeholder="8.33" 
                  />
                </div>
              )}
            </div>

            {/* Tax Rebate */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Tax Settings</h3>
              <div className="flex items-center justify-between rounded-lg border border-border p-4">
                <div>
                  <Label htmlFor="rebate_status">Tax Rebate Status</Label>
                  <p className="text-sm text-muted-foreground">Apply tax rebate (e.g., for teachers/researchers)</p>
                </div>
                <Switch
                  id="rebate_status"
                  checked={rebateStatus}
                  onCheckedChange={(checked) => setValue('rebate_status', checked)}
                />
              </div>
              {rebateStatus && (
                <div className="space-y-2">
                  <Label htmlFor="rebate_percentage">Rebate Percentage (%)</Label>
                  <Input 
                    id="rebate_percentage" 
                    type="number" 
                    step="0.01"
                    {...register('rebate_percentage', { valueAsNumber: true })} 
                    placeholder="25" 
                  />
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="advance_tax_paid">Advance Tax Already Paid (PKR)</Label>
                <Input 
                  id="advance_tax_paid" 
                  type="number" 
                  {...register('advance_tax_paid', { valueAsNumber: true })} 
                  placeholder="0" 
                />
                <p className="text-xs text-muted-foreground">This amount will be deducted from the monthly tax liability</p>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Saving...' : (employee ? 'Update Employee' : 'Add Employee')}
              </Button>
            </div>
          </form>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
