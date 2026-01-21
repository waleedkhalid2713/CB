import React from 'react';
import { Button } from '@/components/ui/button';
import { Printer } from 'lucide-react';
import { RefreshButton } from './RefreshButton';

interface PageHeaderProps {
  title: string;
  description?: string;
  children?: React.ReactNode;
  showPrint?: boolean;
  showRefresh?: boolean;
  refreshQueryKeys?: string[];
  onRefresh?: () => Promise<void>;
}

export function PageHeader({ 
  title, 
  description, 
  children, 
  showPrint = true,
  showRefresh = true,
  refreshQueryKeys,
  onRefresh
}: PageHeaderProps) {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between print:hidden">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        {description && (
          <p className="text-muted-foreground mt-1">{description}</p>
        )}
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        {showRefresh && (
          <RefreshButton 
            queryKeys={refreshQueryKeys} 
            onRefresh={onRefresh}
            size="sm"
          />
        )}
        {showPrint && (
          <Button variant="outline" size="sm" onClick={handlePrint} className="gap-2">
            <Printer className="h-4 w-4" />
            Print
          </Button>
        )}
        {children}
      </div>
    </div>
  );
}
