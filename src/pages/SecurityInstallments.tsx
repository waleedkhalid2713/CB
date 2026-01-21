import React from 'react';
import { InstallmentPlanPage } from '@/components/installments/InstallmentPlanPage';
import { 
  useSecurityInstallmentsNew,
  useCreateSecurityInstallmentNew,
  useUpdateSecurityInstallmentNew,
  useDeactivateSecurityInstallmentNew,
  useSkipSecurityMonth,
  useUnskipSecurityMonth,
  useSkipLog,
  useProcessedPayrollMonths,
} from '@/hooks/useInstallments';
import { Shield } from 'lucide-react';

export default function SecurityInstallments() {
  const { data: installments = [], isLoading } = useSecurityInstallmentsNew();
  const createInstallment = useCreateSecurityInstallmentNew();
  const updateInstallment = useUpdateSecurityInstallmentNew();
  const deactivateInstallment = useDeactivateSecurityInstallmentNew();
  const skipMonth = useSkipSecurityMonth();
  const unskipMonth = useUnskipSecurityMonth();
  const { data: skipLog = [] } = useSkipLog('security');
  const { data: processedPayrollMonths = [] } = useProcessedPayrollMonths();

  return (
    <InstallmentPlanPage
      title="Staff Security Plan"
      description="Manage staff security deposit installment deductions"
      icon={<Shield className="h-5 w-5" />}
      cardTitle="Active Security Plans"
      cardDescription="One month's salary deducted over installments as security deposit"
      planType="security"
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
      amountLabel="Total Security Amount (PKR)"
      amountHint="Typically one month's gross salary"
    />
  );
}
