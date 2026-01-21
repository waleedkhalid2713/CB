import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import Index from "./pages/Index";
import Login from "./pages/Login";
import Configuration from "./pages/Configuration";
import Employees from "./pages/Employees";
import CustomColumns from "./pages/CustomColumns";
import SecurityInstallments from "./pages/SecurityInstallments";
import Attendance from "./pages/Attendance";
import Payroll from "./pages/Payroll";
import Payslips from "./pages/Payslips";
import Reports from "./pages/Reports";
import FinalSettlements from "./pages/FinalSettlements";
import GeneralSettings from "./pages/GeneralSettings";
import TaxSlabs from "./pages/TaxSlabs";
import UserDefinition from "./pages/UserDefinition";
import Permissions from "./pages/Permissions";
import PFLoan from "./pages/PFLoan";
import AdvanceAdjustment from "./pages/AdvanceAdjustment";
import NotFound from "./pages/NotFound";
import { Loader2 } from "lucide-react";

const queryClient = new QueryClient();

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
      <Route path="/" element={<ProtectedRoute><Index /></ProtectedRoute>} />
      <Route path="/configuration" element={<ProtectedRoute><Configuration /></ProtectedRoute>} />
      <Route path="/employees" element={<ProtectedRoute><Employees /></ProtectedRoute>} />
      <Route path="/custom-columns" element={<ProtectedRoute><CustomColumns /></ProtectedRoute>} />
      <Route path="/security-installments" element={<ProtectedRoute><SecurityInstallments /></ProtectedRoute>} />
      <Route path="/attendance" element={<ProtectedRoute><Attendance /></ProtectedRoute>} />
      <Route path="/payroll" element={<ProtectedRoute><Payroll /></ProtectedRoute>} />
      <Route path="/payslips" element={<ProtectedRoute><Payslips /></ProtectedRoute>} />
      <Route path="/reports" element={<ProtectedRoute><Reports /></ProtectedRoute>} />
      <Route path="/settlements" element={<ProtectedRoute><FinalSettlements /></ProtectedRoute>} />
      <Route path="/settings/general" element={<ProtectedRoute><GeneralSettings /></ProtectedRoute>} />
      <Route path="/settings/tax-slabs" element={<ProtectedRoute><TaxSlabs /></ProtectedRoute>} />
      <Route path="/users" element={<ProtectedRoute><UserDefinition /></ProtectedRoute>} />
      <Route path="/permissions" element={<ProtectedRoute><Permissions /></ProtectedRoute>} />
      <Route path="/pf-loan" element={<ProtectedRoute><PFLoan /></ProtectedRoute>} />
      <Route path="/advance-adjustment" element={<ProtectedRoute><AdvanceAdjustment /></ProtectedRoute>} />
      {/* Redirect old settings route to general settings */}
      <Route path="/settings" element={<Navigate to="/settings/general" replace />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
