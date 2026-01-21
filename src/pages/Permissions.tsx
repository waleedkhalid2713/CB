import React from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { PermissionsControl } from '@/components/settings/PermissionsControl';

export default function Permissions() {
  return (
    <MainLayout>
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Permissions</h1>
          <p className="text-muted-foreground mt-1">Configure user permissions and access controls</p>
        </div>

        <PermissionsControl />
      </div>
    </MainLayout>
  );
}
