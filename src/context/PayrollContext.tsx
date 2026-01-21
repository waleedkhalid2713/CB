import React, { createContext, useContext, useState, useCallback } from 'react';
import { Employee, PayrollSettings, PayrollCalculation, PayrollSummary } from '@/types/payroll';
import { defaultPayrollSettings, calculatePayroll } from '@/lib/payrollCalculations';
import { sampleEmployees } from '@/data/sampleEmployees';

interface PayrollContextType {
  employees: Employee[];
  settings: PayrollSettings;
  payrollRuns: PayrollCalculation[];
  addEmployee: (employee: Employee) => void;
  updateEmployee: (employee: Employee) => void;
  deleteEmployee: (id: string) => void;
  updateSettings: (settings: PayrollSettings) => void;
  processPayroll: (month: string, year: number) => PayrollSummary;
  getPayrollForEmployee: (employeeId: string, month: string, year: number) => PayrollCalculation | undefined;
}

const PayrollContext = createContext<PayrollContextType | undefined>(undefined);

export function PayrollProvider({ children }: { children: React.ReactNode }) {
  const [employees, setEmployees] = useState<Employee[]>(sampleEmployees);
  const [settings, setSettings] = useState<PayrollSettings>(defaultPayrollSettings);
  const [payrollRuns, setPayrollRuns] = useState<PayrollCalculation[]>([]);

  const addEmployee = useCallback((employee: Employee) => {
    setEmployees(prev => [...prev, employee]);
  }, []);

  const updateEmployee = useCallback((employee: Employee) => {
    setEmployees(prev => prev.map(e => e.id === employee.id ? employee : e));
  }, []);

  const deleteEmployee = useCallback((id: string) => {
    setEmployees(prev => prev.filter(e => e.id !== id));
  }, []);

  const updateSettings = useCallback((newSettings: PayrollSettings) => {
    setSettings(newSettings);
  }, []);

  const processPayroll = useCallback((month: string, year: number): PayrollSummary => {
    const activeEmployees = employees.filter(e => e.isActive);
    const calculations = activeEmployees.map(employee => 
      calculatePayroll(employee, settings, month, year)
    );

    // Update payroll runs (replace existing for same month/year)
    setPayrollRuns(prev => {
      const filtered = prev.filter(p => !(p.month === month && p.year === year));
      return [...filtered, ...calculations];
    });

    // Calculate summary
    const summary: PayrollSummary = {
      month,
      year,
      totalEmployees: activeEmployees.length,
      totalGrossSalary: calculations.reduce((sum, c) => sum + c.grossSalary, 0),
      totalIncomeTax: calculations.reduce((sum, c) => sum + c.incomeTax, 0),
      totalEobiEmployee: calculations.reduce((sum, c) => sum + c.eobiEmployee, 0),
      totalEobiEmployer: calculations.reduce((sum, c) => sum + c.eobiEmployer, 0),
      totalSocialSecurity: calculations.reduce((sum, c) => sum + c.socialSecurity, 0),
      totalProvidentFund: calculations.reduce((sum, c) => sum + c.providentFundEmployee + c.providentFundEmployer, 0),
      totalNetSalary: calculations.reduce((sum, c) => sum + c.netSalary, 0),
      totalPayrollCost: calculations.reduce((sum, c) => sum + c.netSalary + c.totalEmployerContributions, 0),
    };

    return summary;
  }, [employees, settings]);

  const getPayrollForEmployee = useCallback((employeeId: string, month: string, year: number) => {
    return payrollRuns.find(p => 
      p.employeeId === employeeId && p.month === month && p.year === year
    );
  }, [payrollRuns]);

  return (
    <PayrollContext.Provider value={{
      employees,
      settings,
      payrollRuns,
      addEmployee,
      updateEmployee,
      deleteEmployee,
      updateSettings,
      processPayroll,
      getPayrollForEmployee,
    }}>
      {children}
    </PayrollContext.Provider>
  );
}

export function usePayroll() {
  const context = useContext(PayrollContext);
  if (context === undefined) {
    throw new Error('usePayroll must be used within a PayrollProvider');
  }
  return context;
}
