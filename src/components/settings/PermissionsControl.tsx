import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Shield, Save, ChevronDown, ChevronRight } from 'lucide-react';
import { useUsers } from '@/hooks/useUserManagement';
import { 
  useUserPermissions, 
  useBulkUpdateUserPermissions, 
  PERMISSION_TABS,
  ALL_PERMISSION_KEYS 
} from '@/hooks/useUserPermissions';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

export function PermissionsControl() {
  const { data: users = [], isLoading: usersLoading } = useUsers();
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [localPermissions, setLocalPermissions] = useState<Record<string, boolean>>({});
  const [expandedTabs, setExpandedTabs] = useState<Record<string, boolean>>({});
  
  const { data: userPermissions = [], isLoading: permissionsLoading } = useUserPermissions(selectedUserId);
  const bulkUpdate = useBulkUpdateUserPermissions();

  // Filter to only show non-admin users
  const nonAdminUsers = users.filter(u => !u.roles.includes('admin'));

  // Get selected user info
  const selectedUser = users.find(u => u.id === selectedUserId);
  const isAdmin = selectedUser?.roles.includes('admin');

  // Initialize local permissions when user or permissions change
  useEffect(() => {
    if (selectedUserId && !permissionsLoading) {
      const permMap: Record<string, boolean> = {};
      
      // Initialize all permissions as false
      ALL_PERMISSION_KEYS.forEach(key => {
        permMap[key] = false;
      });
      
      // Set enabled permissions from database
      userPermissions.forEach(p => {
        permMap[p.permission_key] = p.is_enabled;
      });
      
      setLocalPermissions(permMap);
    }
  }, [selectedUserId, userPermissions, permissionsLoading]);

  const togglePermission = (key: string) => {
    setLocalPermissions(prev => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const toggleTabPermissions = (tabId: string, enabled: boolean) => {
    const tab = PERMISSION_TABS.find(t => t.id === tabId);
    if (!tab) return;
    
    const updates: Record<string, boolean> = {};
    tab.permissions.forEach(p => {
      updates[p.key] = enabled;
    });
    
    setLocalPermissions(prev => ({
      ...prev,
      ...updates,
    }));
  };

  const isTabFullyEnabled = (tabId: string) => {
    const tab = PERMISSION_TABS.find(t => t.id === tabId);
    if (!tab) return false;
    return tab.permissions.every(p => localPermissions[p.key]);
  };

  const isTabPartiallyEnabled = (tabId: string) => {
    const tab = PERMISSION_TABS.find(t => t.id === tabId);
    if (!tab) return false;
    const enabledCount = tab.permissions.filter(p => localPermissions[p.key]).length;
    return enabledCount > 0 && enabledCount < tab.permissions.length;
  };

  const toggleExpanded = (tabId: string) => {
    setExpandedTabs(prev => ({
      ...prev,
      [tabId]: !prev[tabId],
    }));
  };

  const handleSave = async () => {
    if (!selectedUserId) return;
    
    const permissions = Object.entries(localPermissions).map(([key, enabled]) => ({
      key,
      enabled,
    }));
    
    await bulkUpdate.mutateAsync({ userId: selectedUserId, permissions });
  };

  const selectAllPermissions = () => {
    const updates: Record<string, boolean> = {};
    ALL_PERMISSION_KEYS.forEach(key => {
      updates[key] = true;
    });
    setLocalPermissions(updates);
  };

  const clearAllPermissions = () => {
    const updates: Record<string, boolean> = {};
    ALL_PERMISSION_KEYS.forEach(key => {
      updates[key] = false;
    });
    setLocalPermissions(updates);
  };

  if (usersLoading) {
    return (
      <div className="flex justify-center items-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-primary" />
          <CardTitle>User Permissions Control</CardTitle>
        </div>
        <CardDescription>
          Configure granular access permissions for Manager and User roles. Admin users have all permissions by default.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* User Selection */}
        <div className="flex items-end gap-4">
          <div className="flex-1 space-y-2">
            <Label>Select User</Label>
            <Select value={selectedUserId} onValueChange={setSelectedUserId}>
              <SelectTrigger>
                <SelectValue placeholder="Select a user to configure permissions" />
              </SelectTrigger>
              <SelectContent>
                {nonAdminUsers.map((user) => (
                  <SelectItem key={user.id} value={user.id}>
                    <div className="flex items-center gap-2">
                      <span>{user.profile?.display_name || user.email || 'Unknown User'}</span>
                      <span className="text-xs text-muted-foreground">
                        ({user.roles.join(', ')})
                      </span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          {selectedUserId && (
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={selectAllPermissions}>
                Select All
              </Button>
              <Button variant="outline" size="sm" onClick={clearAllPermissions}>
                Clear All
              </Button>
            </div>
          )}
        </div>

        {/* Admin Notice */}
        {isAdmin && (
          <div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
            <p className="text-sm text-primary">
              Admin users have full access to all features. Permissions cannot be restricted for admin accounts.
            </p>
          </div>
        )}

        {/* No User Selected */}
        {!selectedUserId && (
          <div className="text-center py-12 text-muted-foreground">
            <Shield className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Select a user to configure their permissions</p>
          </div>
        )}

        {/* Permissions Grid */}
        {selectedUserId && !isAdmin && (
          <div className="space-y-4">
            {permissionsLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : (
              <>
                <div className="rounded-lg border">
                  <div className="grid grid-cols-[300px_1fr] bg-muted/50 p-3 font-medium text-sm border-b">
                    <div>Module / Tab</div>
                    <div>Permissions</div>
                  </div>
                  
                  {PERMISSION_TABS.map((tab) => (
                    <Collapsible
                      key={tab.id}
                      open={expandedTabs[tab.id] ?? true}
                      onOpenChange={() => toggleExpanded(tab.id)}
                    >
                      <div className="border-b last:border-b-0">
                        <div className="grid grid-cols-[300px_1fr] items-center p-3 hover:bg-muted/30 transition-colors">
                          {/* Tab Master Checkbox */}
                          <CollapsibleTrigger asChild>
                            <div className="flex items-center gap-3 cursor-pointer">
                              {expandedTabs[tab.id] ?? true ? (
                                <ChevronDown className="h-4 w-4 text-muted-foreground" />
                              ) : (
                                <ChevronRight className="h-4 w-4 text-muted-foreground" />
                              )}
                              <div className="flex items-center gap-2">
                                <Checkbox
                                  id={`tab-${tab.id}`}
                                  checked={isTabFullyEnabled(tab.id)}
                                  onCheckedChange={(checked) => {
                                    toggleTabPermissions(tab.id, !!checked);
                                  }}
                                  onClick={(e) => e.stopPropagation()}
                                  className="data-[state=checked]:bg-primary"
                                />
                                <Label 
                                  htmlFor={`tab-${tab.id}`}
                                  className="font-medium cursor-pointer"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  {tab.label}
                                </Label>
                                {isTabPartiallyEnabled(tab.id) && (
                                  <span className="text-xs text-muted-foreground">(partial)</span>
                                )}
                              </div>
                            </div>
                          </CollapsibleTrigger>

                          {/* Permission Count Summary */}
                          <div className="text-sm text-muted-foreground">
                            {tab.permissions.filter(p => localPermissions[p.key]).length} / {tab.permissions.length} permissions enabled
                          </div>
                        </div>

                        {/* Individual Permissions */}
                        <CollapsibleContent>
                          <div className="grid grid-cols-[300px_1fr] bg-muted/10 py-2">
                            <div></div>
                            <div className="flex flex-wrap gap-4 px-4 py-2">
                              {tab.permissions.map((permission) => (
                                <div
                                  key={permission.key}
                                  className="flex items-center gap-2 min-w-[180px]"
                                >
                                  <Checkbox
                                    id={permission.key}
                                    checked={localPermissions[permission.key] || false}
                                    onCheckedChange={() => togglePermission(permission.key)}
                                    className="data-[state=checked]:bg-primary/80"
                                  />
                                  <Label
                                    htmlFor={permission.key}
                                    className="text-sm cursor-pointer"
                                  >
                                    {permission.label}
                                  </Label>
                                </div>
                              ))}
                            </div>
                          </div>
                        </CollapsibleContent>
                      </div>
                    </Collapsible>
                  ))}
                </div>

                {/* Save Button */}
                <div className="flex justify-end">
                  <Button onClick={handleSave} disabled={bulkUpdate.isPending}>
                    {bulkUpdate.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                    <Save className="h-4 w-4 mr-2" />
                    Save Permissions
                  </Button>
                </div>
              </>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
