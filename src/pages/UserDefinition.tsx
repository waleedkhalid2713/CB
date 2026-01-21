import React from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { UserManagement as UserManagementComponent } from '@/components/settings/UserManagement';

export default function UserDefinition() {
  return (
    <MainLayout>
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">User Definition</h1>
          <p className="text-muted-foreground mt-1">Manage system users and their roles</p>
        </div>

        <UserManagementComponent />
      </div>
    </MainLayout>
  );
}
