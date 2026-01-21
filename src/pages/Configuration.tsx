import React, { useState } from 'react';
import { MainLayout } from '@/components/layout/MainLayout';
import { PageHeader } from '@/components/shared/PageHeader';
import { ExportDropdown } from '@/components/shared/ExportDropdown';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { 
  useBranches, 
  useCreateBranch, 
  useUpdateBranch, 
  useDeleteBranch 
} from '@/hooks/useBranches';
import { 
  useCategories, 
  useCreateCategory, 
  useUpdateCategory, 
  useDeleteCategory 
} from '@/hooks/useCategories';
import { Branch, SalaryCategory } from '@/types/database';
import { Plus, Edit, Trash2, Building, Tag, Save, X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { ExcelImport, ImportConfig } from '@/components/import/ExcelImport';
import { useBulkImportBranches, useBulkImportCategories } from '@/hooks/useBulkImport';
import { exportToCSV, exportToPDF, transformBranchesForExport } from '@/lib/exportUtils';
import { toast } from 'sonner';

export default function Configuration() {
  const { data: branches = [], isLoading: loadingBranches } = useBranches();
  const { data: categories = [], isLoading: loadingCategories } = useCategories();
  
  const createBranch = useCreateBranch();
  const updateBranch = useUpdateBranch();
  const deleteBranch = useDeleteBranch();
  
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const deleteCategory = useDeleteCategory();
  
  const bulkImportBranches = useBulkImportBranches();
  const bulkImportCategories = useBulkImportCategories();
  
  // Branch state
  const [branchDialogOpen, setBranchDialogOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  const [branchName, setBranchName] = useState('');
  const [branchCode, setBranchCode] = useState('');
  const [branchActive, setBranchActive] = useState(true);
  const [deleteBranchId, setDeleteBranchId] = useState<string | null>(null);
  
  // Category state
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<SalaryCategory | null>(null);
  const [categoryName, setCategoryName] = useState('');
  const [categoryDescription, setCategoryDescription] = useState('');
  const [categoryActive, setCategoryActive] = useState(true);
  const [deleteCategoryId, setDeleteCategoryId] = useState<string | null>(null);
  
  // Import configurations
  const branchImportConfig: ImportConfig = {
    title: 'Import Branches',
    description: 'Upload an Excel file to bulk import branches. Existing branches with the same name will be updated.',
    templateColumns: [
      { header: 'Name', example: 'Head Office', required: true },
      { header: 'Code', example: 'HO', required: false },
      { header: 'Active', example: 'Yes', required: false },
    ],
    columnMappings: [
      { excelHeader: 'Name', dbField: 'name', required: true },
      { excelHeader: 'Code', dbField: 'code', required: false },
      { 
        excelHeader: 'Active', 
        dbField: 'is_active', 
        required: false,
        transform: (val) => val === 'Yes' || val === 'yes' || val === true || val === 1
      },
    ],
    validateRow: (row) => {
      if (!row.name || String(row.name).trim() === '') {
        return 'Name is required';
      }
      return null;
    },
  };
  
  const categoryImportConfig: ImportConfig = {
    title: 'Import Salary Categories',
    description: 'Upload an Excel file to bulk import salary categories. Existing categories with the same name will be updated.',
    templateColumns: [
      { header: 'Name', example: 'Teaching', required: true },
      { header: 'Description', example: 'Full-time teaching staff', required: false },
      { header: 'Active', example: 'Yes', required: false },
    ],
    columnMappings: [
      { excelHeader: 'Name', dbField: 'name', required: true },
      { excelHeader: 'Description', dbField: 'description', required: false },
      { 
        excelHeader: 'Active', 
        dbField: 'is_active', 
        required: false,
        transform: (val) => val === 'Yes' || val === 'yes' || val === true || val === 1
      },
    ],
    validateRow: (row) => {
      if (!row.name || String(row.name).trim() === '') {
        return 'Name is required';
      }
      return null;
    },
  };
  
  // Branch handlers
  const openBranchDialog = (branch?: Branch) => {
    if (branch) {
      setEditingBranch(branch);
      setBranchName(branch.name);
      setBranchCode(branch.code || '');
      setBranchActive(branch.is_active);
    } else {
      setEditingBranch(null);
      setBranchName('');
      setBranchCode('');
      setBranchActive(true);
    }
    setBranchDialogOpen(true);
  };
  
  const saveBranch = async () => {
    if (!branchName.trim()) return;
    
    if (editingBranch) {
      await updateBranch.mutateAsync({
        id: editingBranch.id,
        name: branchName.trim(),
        code: branchCode.trim() || null,
        is_active: branchActive,
      });
    } else {
      await createBranch.mutateAsync({
        name: branchName.trim(),
        code: branchCode.trim() || null,
        is_active: branchActive,
      });
    }
    
    setBranchDialogOpen(false);
  };
  
  const confirmDeleteBranch = async () => {
    if (deleteBranchId) {
      await deleteBranch.mutateAsync(deleteBranchId);
      setDeleteBranchId(null);
    }
  };
  
  // Category handlers
  const openCategoryDialog = (category?: SalaryCategory) => {
    if (category) {
      setEditingCategory(category);
      setCategoryName(category.name);
      setCategoryDescription(category.description || '');
      setCategoryActive(category.is_active);
    } else {
      setEditingCategory(null);
      setCategoryName('');
      setCategoryDescription('');
      setCategoryActive(true);
    }
    setCategoryDialogOpen(true);
  };
  
  const saveCategory = async () => {
    if (!categoryName.trim()) return;
    
    if (editingCategory) {
      await updateCategory.mutateAsync({
        id: editingCategory.id,
        name: categoryName.trim(),
        description: categoryDescription.trim() || null,
        is_active: categoryActive,
      });
    } else {
      await createCategory.mutateAsync({
        name: categoryName.trim(),
        description: categoryDescription.trim() || null,
        is_active: categoryActive,
      });
    }
    
    setCategoryDialogOpen(false);
  };
  
  const confirmDeleteCategory = async () => {
    if (deleteCategoryId) {
      await deleteCategory.mutateAsync(deleteCategoryId);
      setDeleteCategoryId(null);
    }
  };

  const handleExportBranchesCSV = () => {
    const data = transformBranchesForExport(branches);
    exportToCSV(data, 'Branches');
    toast.success('Branches exported to CSV');
  };

  const handleExportBranchesPDF = () => {
    const data = transformBranchesForExport(branches);
    exportToPDF(data, 'Branches', 'Branches');
    toast.success('Branches exported to PDF');
  };

  const handleExportCategoriesCSV = () => {
    const data = categories.map(c => ({
      'Name': c.name,
      'Description': c.description || '',
      'Status': c.is_active ? 'Active' : 'Inactive',
    }));
    exportToCSV(data, 'Salary_Categories');
    toast.success('Categories exported to CSV');
  };

  const handleExportCategoriesPDF = () => {
    const data = categories.map(c => ({
      'Name': c.name,
      'Description': c.description || '',
      'Status': c.is_active ? 'Active' : 'Inactive',
    }));
    exportToPDF(data, 'Salary Categories', 'Salary_Categories');
    toast.success('Categories exported to PDF');
  };

  return (
    <MainLayout>
      <div className="space-y-6 animate-fade-in">
        <PageHeader 
          title="Configuration"
          description="Manage branches and salary categories"
        />

        <Tabs defaultValue="branches" className="space-y-6">
          <TabsList>
            <TabsTrigger value="branches" className="gap-2">
              <Building className="h-4 w-4" />
              Branches
            </TabsTrigger>
            <TabsTrigger value="categories" className="gap-2">
              <Tag className="h-4 w-4" />
              Salary Categories
            </TabsTrigger>
          </TabsList>

          {/* Branches Tab */}
          <TabsContent value="branches">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Branches</CardTitle>
                  <CardDescription>
                    Manage company branches for payroll organization
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  <ExportDropdown
                    onExportCSV={handleExportBranchesCSV}
                    onExportPDF={handleExportBranchesPDF}
                    disabled={branches.length === 0}
                  />
                  <ExcelImport
                    config={branchImportConfig}
                    onImport={async (data) => {
                      await bulkImportBranches.mutateAsync(data as any);
                    }}
                    buttonLabel="Import"
                    buttonVariant="outline"
                    buttonSize="sm"
                  />
                  <Button onClick={() => openBranchDialog()} className="gap-2">
                    <Plus className="h-4 w-4" />
                    Add Branch
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {loadingBranches ? (
                  <p className="text-muted-foreground">Loading...</p>
                ) : branches.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">
                    No branches configured. Add your first branch to get started.
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Branch Name</TableHead>
                        <TableHead>Code</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {branches.map((branch) => (
                        <TableRow key={branch.id}>
                          <TableCell className="font-medium">{branch.name}</TableCell>
                          <TableCell>{branch.code || '-'}</TableCell>
                          <TableCell>
                            <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${
                              branch.is_active 
                                ? 'bg-success/10 text-success' 
                                : 'bg-muted text-muted-foreground'
                            }`}>
                              {branch.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openBranchDialog(branch)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setDeleteBranchId(branch.id)}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Categories Tab */}
          <TabsContent value="categories">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Salary Categories</CardTitle>
                  <CardDescription>
                    Define employee categories (e.g., Teaching, Non-Teaching, Visiting)
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  <ExportDropdown
                    onExportCSV={handleExportCategoriesCSV}
                    onExportPDF={handleExportCategoriesPDF}
                    disabled={categories.length === 0}
                  />
                  <ExcelImport
                    config={categoryImportConfig}
                    onImport={async (data) => {
                      await bulkImportCategories.mutateAsync(data as any);
                    }}
                    buttonLabel="Import"
                    buttonVariant="outline"
                    buttonSize="sm"
                  />
                  <Button onClick={() => openCategoryDialog()} className="gap-2">
                    <Plus className="h-4 w-4" />
                    Add Category
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {loadingCategories ? (
                  <p className="text-muted-foreground">Loading...</p>
                ) : categories.length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">
                    No categories configured. Add your first category to get started.
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Category Name</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {categories.map((category) => (
                        <TableRow key={category.id}>
                          <TableCell className="font-medium">{category.name}</TableCell>
                          <TableCell>{category.description || '-'}</TableCell>
                          <TableCell>
                            <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${
                              category.is_active 
                                ? 'bg-success/10 text-success' 
                                : 'bg-muted text-muted-foreground'
                            }`}>
                              {category.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openCategoryDialog(category)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setDeleteCategoryId(category.id)}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Branch Dialog */}
        <Dialog open={branchDialogOpen} onOpenChange={setBranchDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingBranch ? 'Edit Branch' : 'Add Branch'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="branchName">Branch Name *</Label>
                <Input
                  id="branchName"
                  value={branchName}
                  onChange={(e) => setBranchName(e.target.value)}
                  placeholder="e.g., Head Office, Lahore Branch"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="branchCode">Branch Code</Label>
                <Input
                  id="branchCode"
                  value={branchCode}
                  onChange={(e) => setBranchCode(e.target.value)}
                  placeholder="e.g., HO, LHR"
                />
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  id="branchActive"
                  checked={branchActive}
                  onCheckedChange={setBranchActive}
                />
                <Label htmlFor="branchActive">Active</Label>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setBranchDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={saveBranch} disabled={!branchName.trim()}>
                <Save className="h-4 w-4 mr-2" />
                Save
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Category Dialog */}
        <Dialog open={categoryDialogOpen} onOpenChange={setCategoryDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {editingCategory ? 'Edit Category' : 'Add Category'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="categoryName">Category Name *</Label>
                <Input
                  id="categoryName"
                  value={categoryName}
                  onChange={(e) => setCategoryName(e.target.value)}
                  placeholder="e.g., Teaching, Non-Teaching, Visiting"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="categoryDescription">Description</Label>
                <Input
                  id="categoryDescription"
                  value={categoryDescription}
                  onChange={(e) => setCategoryDescription(e.target.value)}
                  placeholder="Optional description"
                />
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  id="categoryActive"
                  checked={categoryActive}
                  onCheckedChange={setCategoryActive}
                />
                <Label htmlFor="categoryActive">Active</Label>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCategoryDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={saveCategory} disabled={!categoryName.trim()}>
                <Save className="h-4 w-4 mr-2" />
                Save
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Branch Confirmation */}
        <AlertDialog open={!!deleteBranchId} onOpenChange={() => setDeleteBranchId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Branch?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently delete this branch. Employees assigned to this branch 
                will need to be reassigned.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={confirmDeleteBranch}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Delete Category Confirmation */}
        <AlertDialog open={!!deleteCategoryId} onOpenChange={() => setDeleteCategoryId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Category?</AlertDialogTitle>
              <AlertDialogDescription>
                This will permanently delete this category. Employees assigned to this category 
                will need to be reassigned.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={confirmDeleteCategory}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </MainLayout>
  );
}
