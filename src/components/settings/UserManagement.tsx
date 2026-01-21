import React, { useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { 
  useUsers, 
  useUpdateUserRole, 
  useLinkEmployeeToProfile, 
  useUpdateProfile, 
  useDeleteUser, 
  useCreateUser, 
  useImportUsers,
  UserWithRole,
  ImportResult
} from '@/hooks/useUserManagement';
import { useEmployees } from '@/hooks/useEmployees';
import { AppRole } from '@/types/database';
import { 
  Users, Shield, ShieldCheck, ShieldAlert, Loader2, Link, Building2, 
  UserPlus, Mail, Pencil, Trash2, Search, Check, ChevronsUpDown,
  Upload, FileSpreadsheet, AlertCircle, CheckCircle2
} from 'lucide-react';
import { toast } from 'sonner';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import * as XLSX from 'xlsx';

export function UserManagement() {
  const { data: users = [], isLoading, refetch } = useUsers();
  const { data: employees = [] } = useEmployees(true);
  const updateUserRole = useUpdateUserRole();
  const linkEmployee = useLinkEmployeeToProfile();
  const updateProfile = useUpdateProfile();
  const deleteUser = useDeleteUser();
  const createUser = useCreateUser();
  const importUsers = useImportUsers();
  
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [importResultDialogOpen, setImportResultDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [selectedEmployee, setSelectedEmployee] = useState<string>('');
  const [employeeSearchOpen, setEmployeeSearchOpen] = useState(false);
  const [employeeSearchQuery, setEmployeeSearchQuery] = useState('');
  const [userToEdit, setUserToEdit] = useState<UserWithRole | null>(null);
  const [userToDelete, setUserToDelete] = useState<UserWithRole | null>(null);
  const [editDisplayName, setEditDisplayName] = useState('');
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [importPreview, setImportPreview] = useState<any[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Search/filter state
  const [searchQuery, setSearchQuery] = useState('');
  
  // Create user form state
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserDisplayName, setNewUserDisplayName] = useState('');
  const [newUserRole, setNewUserRole] = useState<AppRole>('user');

  // Filter users based on search
  const filteredUsers = users.filter(user => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      user.email?.toLowerCase().includes(query) ||
      user.profile?.display_name?.toLowerCase().includes(query) ||
      user.employee?.name?.toLowerCase().includes(query) ||
      user.employee?.employee_id?.toLowerCase().includes(query)
    );
  });

  const getRoleBadge = (role: AppRole) => {
    switch (role) {
      case 'admin':
        return (
          <Badge className="bg-destructive/10 text-destructive border-destructive gap-1">
            <ShieldAlert className="h-3 w-3" />
            Admin
          </Badge>
        );
      case 'manager':
        return (
          <Badge className="bg-primary/10 text-primary border-primary gap-1">
            <ShieldCheck className="h-3 w-3" />
            Manager
          </Badge>
        );
      default:
        return (
          <Badge variant="secondary" className="gap-1">
            <Shield className="h-3 w-3" />
            User
          </Badge>
        );
    }
  };

  const handleRoleChange = async (userId: string, newRole: AppRole) => {
    await updateUserRole.mutateAsync({ userId, role: newRole });
  };

  const handleOpenLinkDialog = (userId: string, currentEmployeeId?: string) => {
    setSelectedUser(userId);
    setSelectedEmployee(currentEmployeeId || '__none__');
    setLinkDialogOpen(true);
  };

  const handleLinkEmployee = async () => {
    if (!selectedUser) return;
    const user = users.find(u => u.id === selectedUser);
    if (!user?.profile?.id) return;
    
    await linkEmployee.mutateAsync({
      profileId: user.profile.id,
      employeeId: selectedEmployee === '__none__' ? null : selectedEmployee,
    });
    setLinkDialogOpen(false);
  };

  const handleOpenEditDialog = (user: UserWithRole) => {
    setUserToEdit(user);
    setEditDisplayName(user.profile?.display_name || '');
    setEditDialogOpen(true);
  };

  const handleEditUser = async () => {
    if (!userToEdit?.profile?.id) return;
    await updateProfile.mutateAsync({
      profileId: userToEdit.profile.id,
      displayName: editDisplayName,
    });
    setEditDialogOpen(false);
    setUserToEdit(null);
  };

  const handleOpenDeleteDialog = (user: UserWithRole) => {
    setUserToDelete(user);
    setDeleteDialogOpen(true);
  };

  const handleDeleteUser = async () => {
    if (!userToDelete) return;
    await deleteUser.mutateAsync({ userId: userToDelete.id });
    setDeleteDialogOpen(false);
    setUserToDelete(null);
  };

  const handleCreateUser = async () => {
    if (!newUserEmail || !newUserPassword) {
      toast.error('Email and password are required');
      return;
    }

    if (newUserPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    try {
      await createUser.mutateAsync({
        email: newUserEmail,
        password: newUserPassword,
        displayName: newUserDisplayName || newUserEmail.split('@')[0],
        role: newUserRole,
      });
      
      setCreateDialogOpen(false);
      setNewUserEmail('');
      setNewUserPassword('');
      setNewUserDisplayName('');
      setNewUserRole('user');
    } catch (error: any) {
      console.error('Create user error:', error);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const jsonData = XLSX.utils.sheet_to_json(worksheet);

      // Map columns to expected format
      const mappedData = jsonData.map((row: any) => ({
        email: row.email || row.Email || row.EMAIL || '',
        password: row.password || row.Password || 'default123',
        display_name: row.display_name || row.name || row.Name || row.DisplayName || '',
        role: (row.role || row.Role || 'user').toLowerCase() as AppRole,
      }));

      setImportPreview(mappedData);
      setImportDialogOpen(true);
    } catch (error: any) {
      toast.error(`Error reading file: ${error.message}`);
    }

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleImport = async () => {
    if (importPreview.length === 0) return;

    try {
      const result = await importUsers.mutateAsync(importPreview);
      setImportResult(result);
      setImportDialogOpen(false);
      setImportResultDialogOpen(true);
      setImportPreview([]);
    } catch (error: any) {
      toast.error(`Import failed: ${error.message}`);
    }
  };

  const downloadTemplate = () => {
    const template = [
      { email: 'user@example.com', password: 'password123', display_name: 'John Doe', role: 'user' },
      { email: 'manager@example.com', password: 'password123', display_name: 'Jane Manager', role: 'manager' },
    ];
    
    const worksheet = XLSX.utils.json_to_sheet(template);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Users');
    XLSX.writeFile(workbook, 'user_import_template.xlsx');
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-12">
          <div className="flex items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-start justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              User Management
            </CardTitle>
            <CardDescription>
              Create new users, manage roles and link users to employee profiles. 
              <span className="block mt-1 text-xs">
                <strong>Admin:</strong> Full access to all features | 
                <strong> Manager:</strong> Full access | 
                <strong> User:</strong> Restricted access based on permissions
              </span>
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={handleFileSelect}
            />
            <Button variant="outline" onClick={downloadTemplate} className="gap-2">
              <FileSpreadsheet className="h-4 w-4" />
              Template
            </Button>
            <Button variant="outline" onClick={() => fileInputRef.current?.click()} className="gap-2">
              <Upload className="h-4 w-4" />
              Import
            </Button>
            <Button onClick={() => setCreateDialogOpen(true)} className="gap-2">
              <UserPlus className="h-4 w-4" />
              Create User
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {/* Search Bar */}
          <div className="mb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, email, or employee ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {filteredUsers.length === 0 ? (
            <div className="text-center py-12 space-y-4">
              <Users className="h-12 w-12 mx-auto text-muted-foreground/50" />
              <p className="text-muted-foreground">
                {searchQuery ? 'No users match your search.' : 'No users registered yet. Create your first user to get started.'}
              </p>
              {!searchQuery && (
                <Button onClick={() => setCreateDialogOpen(true)} variant="outline" className="gap-2">
                  <UserPlus className="h-4 w-4" />
                  Create First User
                </Button>
              )}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Linked Employee</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead>Current Role</TableHead>
                  <TableHead>Change Role</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.map((user) => {
                  const primaryRole = user.roles.includes('admin') 
                    ? 'admin' 
                    : user.roles.includes('manager') 
                      ? 'manager' 
                      : 'user';

                  return (
                    <TableRow key={user.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">
                            {user.profile?.display_name?.trim().replace(/\n/g, ' ') || 'No name'}
                          </p>
                          <p className="text-sm text-muted-foreground">{user.id.slice(0, 8)}...</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm">{user.email || '-'}</span>
                      </TableCell>
                      <TableCell>
                        {user.employee ? (
                          <div>
                            <p className="font-medium">{user.employee.name}</p>
                            <p className="text-sm text-muted-foreground">{user.employee.employee_id}</p>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">Not linked</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {user.employee?.branch?.name ? (
                          <div className="flex items-center gap-1">
                            <Building2 className="h-3 w-3 text-muted-foreground" />
                            {user.employee.branch.name}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>{getRoleBadge(primaryRole)}</TableCell>
                      <TableCell>
                        <Select
                          value={primaryRole}
                          onValueChange={(value) => handleRoleChange(user.id, value as AppRole)}
                          disabled={updateUserRole.isPending}
                        >
                          <SelectTrigger className="w-32">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="user">User</SelectItem>
                            <SelectItem value="manager">Manager</SelectItem>
                            <SelectItem value="admin">Admin</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            className="gap-1"
                            onClick={() => handleOpenLinkDialog(user.id, user.employee?.id)}
                          >
                            <Link className="h-3 w-3" />
                            Link
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => handleOpenEditDialog(user)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:bg-destructive/10"
                            onClick={() => handleOpenDeleteDialog(user)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create User Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5" />
              Create New User
            </DialogTitle>
            <DialogDescription>
              Create a new user account with email and password. You can assign a role and link to an employee profile.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email Address *</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="user@company.com"
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password *</Label>
              <Input
                id="password"
                type="password"
                placeholder="Minimum 6 characters"
                value={newUserPassword}
                onChange={(e) => setNewUserPassword(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="displayName">Display Name</Label>
              <Input
                id="displayName"
                type="text"
                placeholder="John Doe"
                value={newUserDisplayName}
                onChange={(e) => setNewUserDisplayName(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Assign Role</Label>
              <Select value={newUserRole} onValueChange={(v) => setNewUserRole(v as AppRole)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="user">
                    <div className="flex items-center gap-2">
                      <Shield className="h-4 w-4" />
                      User - Restricted access
                    </div>
                  </SelectItem>
                  <SelectItem value="manager">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4" />
                      Manager - Full access
                    </div>
                  </SelectItem>
                  <SelectItem value="admin">
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="h-4 w-4" />
                      Admin - Full access + User management
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="rounded-lg bg-muted/50 p-3 text-sm text-muted-foreground">
              <p>• User will be able to login immediately with the provided credentials</p>
              <p>• You can link them to an employee profile after creation</p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleCreateUser}
              disabled={createUser.isPending || !newUserEmail || !newUserPassword}
              className="gap-2"
            >
              {createUser.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <UserPlus className="h-4 w-4" />
              )}
              Create User
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Import Preview Dialog */}
      <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5" />
              Import Users Preview
            </DialogTitle>
            <DialogDescription>
              Review the users to be imported. {importPreview.length} user(s) found.
            </DialogDescription>
          </DialogHeader>

          <div className="max-h-[400px] overflow-auto border rounded-lg">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Display Name</TableHead>
                  <TableHead>Role</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {importPreview.map((user, index) => (
                  <TableRow key={index}>
                    <TableCell>{index + 1}</TableCell>
                    <TableCell>{user.email || <span className="text-destructive">Missing</span>}</TableCell>
                    <TableCell>{user.display_name || user.email?.split('@')[0] || '-'}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{user.role}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setImportDialogOpen(false);
              setImportPreview([]);
            }}>
              Cancel
            </Button>
            <Button 
              onClick={handleImport}
              disabled={importUsers.isPending || importPreview.length === 0}
              className="gap-2"
            >
              {importUsers.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              Import {importPreview.length} Users
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Import Result Dialog */}
      <Dialog open={importResultDialogOpen} onOpenChange={setImportResultDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-500" />
              Import Complete
            </DialogTitle>
          </DialogHeader>

          {importResult && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-green-50 dark:bg-green-950 rounded-lg p-4 text-center">
                  <p className="text-2xl font-bold text-green-600">{importResult.inserted}</p>
                  <p className="text-sm text-muted-foreground">Inserted</p>
                </div>
                <div className="bg-yellow-50 dark:bg-yellow-950 rounded-lg p-4 text-center">
                  <p className="text-2xl font-bold text-yellow-600">{importResult.skipped}</p>
                  <p className="text-sm text-muted-foreground">Skipped</p>
                </div>
                <div className="bg-red-50 dark:bg-red-950 rounded-lg p-4 text-center">
                  <p className="text-2xl font-bold text-red-600">{importResult.failed}</p>
                  <p className="text-sm text-muted-foreground">Failed</p>
                </div>
              </div>

              {importResult.errors.length > 0 && (
                <div className="border rounded-lg overflow-hidden">
                  <div className="bg-muted px-4 py-2 border-b">
                    <p className="text-sm font-medium flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 text-destructive" />
                      Errors ({importResult.errors.length})
                    </p>
                  </div>
                  <div className="max-h-[200px] overflow-auto">
                    {importResult.errors.map((error, index) => (
                      <div key={index} className="px-4 py-2 border-b last:border-b-0 text-sm">
                        <span className="font-medium">Row {error.row}:</span>{' '}
                        <span className="text-muted-foreground">{error.email}</span> -{' '}
                        <span className="text-destructive">{error.reason}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button onClick={() => {
              setImportResultDialogOpen(false);
              setImportResult(null);
            }}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Link Employee Dialog */}
      <Dialog open={linkDialogOpen} onOpenChange={setLinkDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Link Employee to User</DialogTitle>
            <DialogDescription>
              Select an employee to link to this user's profile. This enables the approval workflow 
              and associates the user with their employee record.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <Popover open={employeeSearchOpen} onOpenChange={setEmployeeSearchOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={employeeSearchOpen}
                  className="w-full justify-between"
                >
                  {selectedEmployee === '__none__' 
                    ? 'None (Unlink)' 
                    : selectedEmployee
                      ? employees.find(e => e.id === selectedEmployee)?.name + ' (' + employees.find(e => e.id === selectedEmployee)?.employee_id + ')'
                      : 'Search and select employee...'}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[400px] p-0" align="start">
                <Command>
                  <CommandInput 
                    placeholder="Search by name or employee ID..." 
                    value={employeeSearchQuery}
                    onValueChange={setEmployeeSearchQuery}
                  />
                  <CommandList>
                    <CommandEmpty>No employee found.</CommandEmpty>
                    <CommandGroup>
                      <CommandItem
                        value="__none__"
                        onSelect={() => {
                          setSelectedEmployee('__none__');
                          setEmployeeSearchOpen(false);
                        }}
                      >
                        <Check className={cn("mr-2 h-4 w-4", selectedEmployee === '__none__' ? "opacity-100" : "opacity-0")} />
                        None (Unlink)
                      </CommandItem>
                      {employees.map((emp) => (
                        <CommandItem
                          key={emp.id}
                          value={`${emp.name} ${emp.employee_id}`}
                          onSelect={() => {
                            setSelectedEmployee(emp.id);
                            setEmployeeSearchOpen(false);
                          }}
                        >
                          <Check className={cn("mr-2 h-4 w-4", selectedEmployee === emp.id ? "opacity-100" : "opacity-0")} />
                          <div className="flex flex-col">
                            <span>{emp.name}</span>
                            <span className="text-xs text-muted-foreground">{emp.employee_id} • {emp.designation || 'No designation'}</span>
                          </div>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>

            {selectedEmployee && selectedEmployee !== '__none__' && (
              <div className="rounded-lg border p-3 bg-muted/50">
                {(() => {
                  const emp = employees.find(e => e.id === selectedEmployee);
                  if (!emp) return null;
                  return (
                    <div className="space-y-1">
                      <p className="font-medium">{emp.name}</p>
                      <p className="text-sm text-muted-foreground">ID: {emp.employee_id}</p>
                      <p className="text-sm text-muted-foreground">
                        Designation: {emp.designation || 'N/A'}
                      </p>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setLinkDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleLinkEmployee}
              disabled={linkEmployee.isPending}
            >
              {linkEmployee.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : null}
              {selectedEmployee && selectedEmployee !== '__none__' ? 'Link Employee' : 'Unlink Employee'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit User Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Pencil className="h-5 w-5" />
              Edit User
            </DialogTitle>
            <DialogDescription>
              Update the user's display name.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="editDisplayName">Display Name</Label>
              <Input
                id="editDisplayName"
                type="text"
                placeholder="John Doe"
                value={editDisplayName}
                onChange={(e) => setEditDisplayName(e.target.value)}
              />
            </div>

            {userToEdit?.employee && (
              <div className="rounded-lg border p-3 bg-muted/50">
                <p className="text-sm text-muted-foreground">Linked Employee</p>
                <p className="font-medium">{userToEdit.employee.name}</p>
                <p className="text-sm text-muted-foreground">{userToEdit.employee.employee_id}</p>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleEditUser}
              disabled={updateProfile.isPending || !editDisplayName.trim()}
              className="gap-2"
            >
              {updateProfile.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Pencil className="h-4 w-4" />
              )}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete User Confirmation */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete User</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <strong>{userToDelete?.profile?.display_name || 'this user'}</strong>? 
              This will remove their profile and roles from the system. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteUser}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteUser.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Trash2 className="h-4 w-4 mr-2" />
              )}
              Delete User
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
