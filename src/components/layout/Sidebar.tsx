import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Users, 
  Calculator, 
  FileText, 
  Settings,
  TrendingUp,
  Columns,
  LogOut,
  Shield,
  UserX,
  CalendarDays,
  ChevronDown,
  GitBranch,
  Receipt,
  CreditCard,
  Wallet,
  UserCog,
  Lock,
  Sliders,
  Table2,
  LucideIcon
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';

interface NavItem {
  name: string;
  href?: string;
  icon: LucideIcon;
  children?: NavItem[];
}

const navigation: NavItem[] = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Employee Master Data', href: '/employees', icon: Users },
  { name: 'Attendance', href: '/attendance', icon: CalendarDays },
  { 
    name: 'Payroll Processing', 
    icon: Calculator,
    children: [
      { name: 'Process Payroll', href: '/payroll', icon: Receipt },
      { name: 'Staff Security Plan', href: '/security-installments', icon: Shield },
      { name: 'Provident Fund Loan', href: '/pf-loan', icon: CreditCard },
      { name: 'Advance Adjustment', href: '/advance-adjustment', icon: Wallet },
    ]
  },
  { name: 'Payslips', href: '/payslips', icon: FileText },
  { name: 'Final Settlements', href: '/settlements', icon: UserX },
  { name: 'Reports', href: '/reports', icon: TrendingUp },
  { 
    name: 'Settings', 
    icon: Settings,
    children: [
      { name: 'General', href: '/settings/general', icon: Sliders },
      { name: 'Tax Slabs', href: '/settings/tax-slabs', icon: Table2 },
      { name: 'Configuration', href: '/configuration', icon: GitBranch },
      { name: 'Custom Columns', href: '/custom-columns', icon: Columns },
    ]
  },
  { 
    name: 'User Management', 
    icon: UserCog,
    children: [
      { name: 'User Definition', href: '/users', icon: Users },
      { name: 'Permissions', href: '/permissions', icon: Lock },
    ]
  },
];

function NavItemComponent({ item, isExpanded, onHover, onLeave }: {
  item: NavItem;
  isExpanded: boolean;
  onHover: () => void;
  onLeave: () => void;
}) {
  const location = useLocation();
  
  const isActive = item.href ? location.pathname === item.href : false;
  const hasActiveChild = item.children?.some(child => location.pathname === child.href);
  const isParentActive = isActive || hasActiveChild;

  if (item.children) {
    return (
      <div 
        className="relative"
        onMouseEnter={onHover}
        onMouseLeave={onLeave}
      >
        <div
          className={cn(
            "flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-300 cursor-pointer",
            isParentActive
              ? "bg-sidebar-primary/10 text-sidebar-primary border-l-2 border-sidebar-primary"
              : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          )}
        >
          <div className="flex items-center gap-3">
            <item.icon className="h-5 w-5" />
            <span>{item.name}</span>
          </div>
          <ChevronDown 
            className={cn(
              "h-4 w-4 transition-transform duration-300",
              isExpanded ? "rotate-180" : ""
            )} 
          />
        </div>
        
        {/* Children with smooth accordion animation */}
        <div
          className={cn(
            "overflow-hidden transition-all duration-300 ease-in-out",
            isExpanded ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
          )}
        >
          <div className="ml-4 mt-1 space-y-1 border-l border-sidebar-border pl-3">
            {item.children.map((child) => {
              const isChildActive = location.pathname === child.href;
              
              return (
                <Link
                  key={child.name}
                  to={child.href!}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all duration-200",
                    isChildActive
                      ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                      : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
                  )}
                >
                  <child.icon className="h-4 w-4" />
                  <span>{child.name}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <Link
      to={item.href!}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
        isActive
          ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-md"
          : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
      )}
    >
      <item.icon className="h-5 w-5" />
      {item.name}
    </Link>
  );
}

export function Sidebar() {
  const [expandedItem, setExpandedItem] = useState<string | null>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, profile, signOut } = useAuth();

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  // Auto-expand parent if a child route is active
  React.useEffect(() => {
    for (const item of navigation) {
      if (item.children?.some(child => location.pathname === child.href)) {
        setExpandedItem(item.name);
        break;
      }
    }
  }, [location.pathname]);

  return (
    <aside className="fixed left-0 top-0 z-40 h-screen w-64 gradient-sidebar">
      <div className="flex h-full flex-col">
        {/* Logo */}
        <div className="flex h-16 items-center gap-3 px-6 border-b border-sidebar-border">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sidebar-primary">
            <span className="text-lg font-bold text-sidebar-primary-foreground">C&B</span>
          </div>
          <div>
            <h1 className="text-lg font-bold text-sidebar-foreground">C&B Processor</h1>
            <p className="text-xs text-sidebar-foreground/60">Payroll Management</p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
          {navigation.map((item) => (
            <NavItemComponent
              key={item.name}
              item={item}
              isExpanded={expandedItem === item.name}
              onHover={() => setExpandedItem(item.name)}
              onLeave={() => {
                // Keep expanded if child is active
                const hasActiveChild = item.children?.some(child => location.pathname === child.href);
                if (!hasActiveChild) {
                  setExpandedItem(null);
                }
              }}
            />
          ))}
        </nav>

        {/* Footer - Sign Out */}
        <div className="border-t border-sidebar-border p-4">
          <div className="mb-3 px-1">
            <p className="text-xs text-sidebar-foreground/60 truncate">{user?.email}</p>
            <p className="text-sm font-medium text-sidebar-foreground truncate">
              {profile?.display_name || 'User'}
            </p>
          </div>
          <button
            onClick={handleSignOut}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-foreground/80 transition-all duration-200 hover:bg-destructive/10 hover:text-destructive"
          >
            <LogOut className="h-5 w-5" />
            Sign Out
          </button>
        </div>
      </div>
    </aside>
  );
}
