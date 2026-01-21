import * as XLSX from 'xlsx';

export function exportToExcel<T extends Record<string, any>>(
  data: T[],
  filename: string,
  sheetName: string = 'Sheet1'
) {
  if (data.length === 0) {
    return;
  }

  // Create workbook and worksheet
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(data);

  // Auto-size columns
  const colWidths = Object.keys(data[0]).map(key => ({
    wch: Math.max(
      key.length,
      ...data.map(row => String(row[key] ?? '').length)
    ) + 2
  }));
  ws['!cols'] = colWidths;

  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  XLSX.writeFile(wb, `${filename}.xlsx`);
}

export function exportToCSV<T extends Record<string, any>>(
  data: T[],
  filename: string
) {
  if (data.length === 0) {
    return;
  }

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(data);
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
  XLSX.writeFile(wb, `${filename}.csv`, { bookType: 'csv' });
}

// Generate PDF from data by opening a print-ready window
export function exportToPDF<T extends Record<string, any>>(
  data: T[],
  title: string,
  filename: string
) {
  if (data.length === 0) {
    return;
  }

  const printWindow = window.open('', '_blank');
  if (!printWindow) return;

  const columns = Object.keys(data[0]);
  
  const tableRows = data.map(row => 
    `<tr>${columns.map(col => `<td>${row[col] ?? ''}</td>`).join('')}</tr>`
  ).join('');

  const content = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>${title}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 20px; }
          h1 { font-size: 20px; color: #024873; margin-bottom: 20px; }
          table { width: 100%; border-collapse: collapse; font-size: 11px; }
          th { background: #024873; color: white; padding: 8px 6px; text-align: left; font-weight: 600; }
          td { padding: 6px; border-bottom: 1px solid #e5e7eb; }
          tr:nth-child(even) { background: #f9fafb; }
          .footer { margin-top: 20px; font-size: 10px; color: #666; text-align: center; }
          @media print {
            body { padding: 10px; }
            @page { size: landscape; margin: 10mm; }
          }
        </style>
      </head>
      <body>
        <h1>${title}</h1>
        <table>
          <thead>
            <tr>${columns.map(col => `<th>${col}</th>`).join('')}</tr>
          </thead>
          <tbody>
            ${tableRows}
          </tbody>
        </table>
        <div class="footer">Generated on ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}</div>
      </body>
    </html>
  `;

  printWindow.document.write(content);
  printWindow.document.close();
  printWindow.print();
}

// Transform payroll entries for export
export function transformPayrollEntriesForExport(entries: any[], employees: any[], branches: any[]) {
  return entries.map(entry => {
    const employee = employees.find(e => e.id === entry.employee_id);
    const branch = branches.find(b => b.id === employee?.branch_id);
    
    return {
      'Employee ID': employee?.employee_id || '',
      'Employee Name': employee?.name || '',
      'Branch': branch?.name || '',
      'Base Salary': entry.base_salary,
      'Worked Days': entry.worked_days,
      'Pro-Rated Salary': entry.pro_rated_salary,
      'House Rent Allowance': entry.house_rent_allowance,
      'Medical Allowance': entry.medical_allowance,
      'Conveyance Allowance': entry.conveyance_allowance,
      'Special Allowance': entry.special_allowance,
      'Custom Income': entry.custom_income,
      'Gross Salary': entry.gross_salary,
      'Income Tax': entry.income_tax,
      'Tax Before Rebate': entry.tax_before_rebate,
      'Rebate Amount': entry.rebate_amount,
      'Advance Tax Adjustment': entry.advance_tax_adjustment,
      'EOBI Employee': entry.eobi_employee,
      'EOBI Employer': entry.eobi_employer,
      'PF Employee': entry.pf_employee,
      'PF Employer': entry.pf_employer,
      'Security Installment': entry.security_installment,
      'Custom Deductions': entry.custom_deductions,
      'Total Deductions': entry.total_deductions,
      'Net Salary': entry.net_salary,
      'Remarks': entry.remarks || '',
    };
  });
}

// Transform employees for export
export function transformEmployeesForExport(employees: any[]) {
  return employees.map(emp => ({
    'Employee ID': emp.employee_id,
    'Name': emp.name,
    'CNIC': emp.cnic,
    'Date of Birth': emp.date_of_birth || '',
    'Gender': emp.gender,
    'Email': emp.email || '',
    'Phone': emp.phone || '',
    'Branch': emp.branch?.name || '',
    'Category': emp.category?.name || '',
    'Designation': emp.designation || '',
    'Date of Joining': emp.date_of_joining,
    'Employment Status': emp.employment_status,
    'Bank Name': emp.bank_name || '',
    'Account Number': emp.account_number || '',
    'IBAN': emp.iban || '',
    'Base Salary': emp.base_salary,
    'House Rent Allowance': emp.house_rent_allowance,
    'Medical Allowance': emp.medical_allowance,
    'Conveyance Allowance': emp.conveyance_allowance,
    'Special Allowance': emp.special_allowance,
    'Rebate Status': emp.rebate_status ? 'Yes' : 'No',
    'Rebate Percentage': emp.rebate_percentage,
    'Advance Tax Paid': emp.advance_tax_paid,
    'PF Enabled': emp.pf_enabled ? 'Yes' : 'No',
    'PF Percentage': emp.pf_percentage,
  }));
}

// Transform branches for export
export function transformBranchesForExport(branches: any[]) {
  return branches.map(branch => ({
    'Name': branch.name,
    'Code': branch.code || '',
    'Status': branch.is_active ? 'Active' : 'Inactive',
    'Created At': branch.created_at,
  }));
}

// Transform payroll runs for export
export function transformPayrollRunsForExport(runs: any[]) {
  return runs.map(run => ({
    'Month': run.month,
    'Year': run.year,
    'Status': run.status,
    'Total Employees': run.total_employees,
    'Total Gross': run.total_gross,
    'Total Deductions': run.total_deductions,
    'Total Net': run.total_net,
    'Is Locked': run.is_locked ? 'Yes' : 'No',
    'Processed At': run.processed_at || '',
    'Created At': run.created_at,
  }));
}
