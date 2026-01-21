import React from 'react';
import { InstallmentPlanPage } from '@/components/installments/InstallmentPlanPage';
import { 
  usePFLoanInstallments,
  useCreatePFLoanInstallment,
  useUpdatePFLoanInstallment,
  useDeactivatePFLoanInstallment,
  useSkipPFLoanMonth,
  useUnskipPFLoanMonth,
  useSkipLog,
  useProcessedPayrollMonths,
} from '@/hooks/useInstallments';
import { CreditCard } from 'lucide-react';

export default function PFLoan() {
  const { data: installments = [], isLoading } = usePFLoanInstallments();
  const createInstallment = useCreatePFLoanInstallment();
  const updateInstallment = useUpdatePFLoanInstallment();
  const deactivateInstallment = useDeactivatePFLoanInstallment();
  const skipMonth = useSkipPFLoanMonth();
  const unskipMonth = useUnskipPFLoanMonth();
  const { data: skipLog = [] } = useSkipLog('pf_loan');
  const { data: processedPayrollMonths = [] } = useProcessedPayrollMonths();

  return (
    <InstallmentPlanPage
      title="PF Loan Adjustment"
      description="Manage Provident Fund loan adjustments and recovery schedules"
      icon={<CreditCard className="h-5 w-5" />}
      cardTitle="Active PF Loan Plans"
      cardDescription="Track PF loans and automatic monthly deductions from salary"
      planType="pf_loan"
      installments={installments}
      isLoading={isLoading}
      onCreateInstallment={async (data) => {
        await createInstallment.mutateAsync(data);
      }}
      onUpdateInstallment={async (data) => {
        await updateInstallment.mutateAsync(data);
      }}
      onDeactivateInstallment={async (id) => {
        await deactivateInstallment.mutateAsync(id);
      }}
      onSkipMonth={async (data) => {
        await skipMonth.mutateAsync(data);
      }}
      onUnskipMonth={async (data) => {
        await unskipMonth.mutateAsync(data);
      }}
      skipLog={skipLog}
      processedPayrollMonths={processedPayrollMonths}
      amountLabel="PF Loan Amount (PKR)"
      amountHint="Total loan amount to be recovered from PF"
    />
  );
}
