import React from 'react';
import { InstallmentPlanPage } from '@/components/installments/InstallmentPlanPage';
import { 
  useAdvanceInstallments,
  useCreateAdvanceInstallment,
  useUpdateAdvanceInstallment,
  useDeactivateAdvanceInstallment,
  useSkipAdvanceMonth,
  useUnskipAdvanceMonth,
  useSkipLog,
  useProcessedPayrollMonths,
} from '@/hooks/useInstallments';
import { Wallet } from 'lucide-react';

export default function AdvanceAdjustment() {
  const { data: installments = [], isLoading } = useAdvanceInstallments();
  const createInstallment = useCreateAdvanceInstallment();
  const updateInstallment = useUpdateAdvanceInstallment();
  const deactivateInstallment = useDeactivateAdvanceInstallment();
  const skipMonth = useSkipAdvanceMonth();
  const unskipMonth = useUnskipAdvanceMonth();
  const { data: skipLog = [] } = useSkipLog('advance');
  const { data: processedPayrollMonths = [] } = useProcessedPayrollMonths();

  return (
    <InstallmentPlanPage
      title="Advance Adjustment"
      description="Manage salary advances and recovery schedules"
      icon={<Wallet className="h-5 w-5" />}
      cardTitle="Active Advance Recovery Plans"
      cardDescription="Track salary advances and automatic monthly recovery from payroll"
      planType="advance"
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
      amountLabel="Advance Amount (PKR)"
      amountHint="Total salary advance amount to be recovered"
    />
  );
}
