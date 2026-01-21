import React, { useState, useEffect } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { usePayrollSettings, useUpdatePayrollSettings, useEobiSettings, useCreateEobiSettings, useUpdateEobiSettings } from '@/hooks/useSettings';
import { useBranches } from '@/hooks/useBranches';
import { formatCurrency } from '@/lib/payrollCalculations';
import { Settings as SettingsIcon, Save, AlertCircle, Loader2, Building2, Plus, Users } from 'lucide-react';
import { toast } from 'sonner';

export default function GeneralSettings() {
  const { data: payrollSettings, isLoading: loadingSettings } = usePayrollSettings();
  const { data: eobiSettings = [] } = useEobiSettings();
  const { data: branches = [] } = useBranches();
  const updatePayrollSettings = useUpdatePayrollSettings();
  const updateEobiSettings = useUpdateEobiSettings();
  const createEobiSettings = useCreateEobiSettings();

  const [selectedBranchId, setSelectedBranchId] = useState<string>('');
  const [socialSecurityRate, setSocialSecurityRate] = useState(0);
  const [socialSecurityCeiling, setSocialSecurityCeiling] = useState(0);
  const [fiscalYear, setFiscalYear] = useState('2025-26');
  const [minimumWage, setMinimumWage] = useState(0);
  const [eobiEmployeeRate, setEobiEmployeeRate] = useState(0);
  const [eobiEmployerRate, setEobiEmployerRate] = useState(0);
  const [retirementAgeMale, setRetirementAgeMale] = useState(60);
  const [retirementAgeFemale, setRetirementAgeFemale] = useState(55);
  const [currentEobiId, setCurrentEobiId] = useState<string>('');

  useEffect(() => {
    if (payrollSettings) {
      setSocialSecurityRate(payrollSettings.social_security_rate || 0);
      setSocialSecurityCeiling(payrollSettings.social_security_ceiling || 0);
      setFiscalYear(payrollSettings.fiscal_year || '2025-26');
    }
  }, [payrollSettings]);

  useEffect(() => {
    if (branches.length > 0 && !selectedBranchId) {
      const activeBranches = branches.filter(b => b.is_active);
      if (activeBranches.length > 0) setSelectedBranchId(activeBranches[0].id);
    }
  }, [branches, selectedBranchId]);

  useEffect(() => {
    if (selectedBranchId && eobiSettings.length > 0) {
      const branchEobi = eobiSettings.find(e => e.branch_id === selectedBranchId);
      if (branchEobi) {
        setMinimumWage(branchEobi.minimum_wage || 0);
        setEobiEmployeeRate(branchEobi.employee_rate || 0);
        setEobiEmployerRate(branchEobi.employer_rate || 0);
        setRetirementAgeMale(branchEobi.retirement_age_male || 60);
        setRetirementAgeFemale(branchEobi.retirement_age_female || 55);
        setCurrentEobiId(branchEobi.id);
      } else {
        setMinimumWage(40000);
        setEobiEmployeeRate(1);
        setEobiEmployerRate(5);
        setRetirementAgeMale(60);
        setRetirementAgeFemale(55);
        setCurrentEobiId('');
      }
    }
  }, [selectedBranchId, eobiSettings]);

  const handleSaveGeneral = async () => {
    await updatePayrollSettings.mutateAsync({
      social_security_rate: socialSecurityRate,
      social_security_ceiling: socialSecurityCeiling,
      fiscal_year: fiscalYear,
    });
  };

  const handleSaveEobiSettings = async () => {
    if (!selectedBranchId) {
      toast.error('Please select a branch first');
      return;
    }
    if (currentEobiId) {
      await updateEobiSettings.mutateAsync({
        id: currentEobiId,
        minimum_wage: minimumWage,
        employee_rate: eobiEmployeeRate,
        employer_rate: eobiEmployerRate,
        retirement_age_male: retirementAgeMale,
        retirement_age_female: retirementAgeFemale,
      });
    } else {
      await createEobiSettings.mutateAsync({
        branch_id: selectedBranchId,
        minimum_wage: minimumWage,
        employee_rate: eobiEmployeeRate,
        employer_rate: eobiEmployerRate,
        retirement_age_male: retirementAgeMale,
        retirement_age_female: retirementAgeFemale,
        is_active: true,
      });
    }
  };

  const selectedBranch = branches.find(b => b.id === selectedBranchId);

  if (loadingSettings) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">General Settings</h1>
          <p className="text-muted-foreground mt-1">Configure payroll parameters and EOBI settings</p>
        </div>

        <div className="flex items-start gap-4 rounded-lg border border-primary/20 bg-primary/5 p-4">
          <AlertCircle className="h-5 w-5 text-primary mt-0.5" />
          <div>
            <p className="font-medium text-primary">Pakistan Finance Act 2025-26</p>
            <p className="text-sm text-muted-foreground">Pre-configured based on latest Finance Act.</p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><SettingsIcon className="h-5 w-5" />General Settings</CardTitle>
              <CardDescription>Configure social security and fiscal year</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Social Security Rate (%)</Label>
                  <Input type="number" step="0.1" value={socialSecurityRate} onChange={(e) => setSocialSecurityRate(parseFloat(e.target.value) || 0)} />
                </div>
                <div className="space-y-2">
                  <Label>SS Wage Ceiling (PKR)</Label>
                  <Input type="number" value={socialSecurityCeiling} onChange={(e) => setSocialSecurityCeiling(parseInt(e.target.value) || 0)} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Fiscal Year</Label>
                <Input value={fiscalYear} onChange={(e) => setFiscalYear(e.target.value)} placeholder="2025-26" />
              </div>
              <Button onClick={handleSaveGeneral} className="w-full gap-2" disabled={updatePayrollSettings.isPending}>
                {updatePayrollSettings.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Save General Settings
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Building2 className="h-5 w-5" />EOBI Settings (Branch-Specific)</CardTitle>
              <CardDescription>Configure EOBI rates and retirement ages per branch</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>Select Branch</Label>
                <Select value={selectedBranchId} onValueChange={setSelectedBranchId}>
                  <SelectTrigger><SelectValue placeholder="Select a branch" /></SelectTrigger>
                  <SelectContent>
                    {branches.filter(b => b.is_active).map(branch => (
                      <SelectItem key={branch.id} value={branch.id}>{branch.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedBranch && <p className="text-xs text-muted-foreground">{currentEobiId ? '✓ Existing settings' : '+ New settings'}</p>}
              </div>
              <div className="space-y-2">
                <Label>Minimum Wage (PKR)</Label>
                <Input type="number" value={minimumWage} onChange={(e) => setMinimumWage(parseInt(e.target.value) || 0)} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Employee Rate (%)</Label>
                  <Input type="number" step="0.1" value={eobiEmployeeRate} onChange={(e) => setEobiEmployeeRate(parseFloat(e.target.value) || 0)} />
                </div>
                <div className="space-y-2">
                  <Label>Employer Rate (%)</Label>
                  <Input type="number" step="0.1" value={eobiEmployerRate} onChange={(e) => setEobiEmployerRate(parseFloat(e.target.value) || 0)} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label><Users className="h-4 w-4 inline mr-1" />Male Retirement Age</Label>
                  <Input type="number" value={retirementAgeMale} onChange={(e) => setRetirementAgeMale(parseInt(e.target.value) || 60)} />
                </div>
                <div className="space-y-2">
                  <Label><Users className="h-4 w-4 inline mr-1" />Female Retirement Age</Label>
                  <Input type="number" value={retirementAgeFemale} onChange={(e) => setRetirementAgeFemale(parseInt(e.target.value) || 55)} />
                </div>
              </div>
              <Button onClick={handleSaveEobiSettings} className="w-full gap-2" disabled={updateEobiSettings.isPending || createEobiSettings.isPending || !selectedBranchId}>
                {(updateEobiSettings.isPending || createEobiSettings.isPending) ? <Loader2 className="h-4 w-4 animate-spin" /> : currentEobiId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {currentEobiId ? 'Update EOBI Settings' : 'Create EOBI Settings'}
              </Button>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader><CardTitle>Fiscal Year Information</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-lg bg-primary/5 p-4">
                <p className="text-sm text-muted-foreground">Fiscal Year</p>
                <p className="text-2xl font-bold text-primary">{fiscalYear}</p>
              </div>
              <div className="rounded-lg bg-muted/50 p-4">
                <p className="text-sm text-muted-foreground">Social Security</p>
                <p className="text-xl font-semibold">{socialSecurityRate}%</p>
              </div>
              <div className="rounded-lg bg-muted/50 p-4">
                <p className="text-sm text-muted-foreground">SS Ceiling</p>
                <p className="text-xl font-semibold">{formatCurrency(socialSecurityCeiling)}</p>
              </div>
              <div className="rounded-lg bg-accent/10 p-4">
                <p className="text-sm text-muted-foreground">EOBI Branches</p>
                <p className="text-xl font-semibold">{eobiSettings.filter(e => e.branch_id).length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}
