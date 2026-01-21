import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { API_CONFIG } from '@/lib/api/config';
import { AppRole, Profile, Employee } from '@/types/database';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  employee: Employee | null;
  roles: AppRole[];
  isLoading: boolean;
  isManager: boolean;
  isAdmin: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, displayName: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Mock user for local development - auto-authenticated
const DEV_MOCK_USER: User = {
  id: 'dev-user-001',
  email: 'dev@localhost.com',
  app_metadata: {},
  user_metadata: { display_name: 'Dev User' },
  aud: 'authenticated',
  created_at: new Date().toISOString(),
} as User;

const DEV_MOCK_SESSION: Session = {
  access_token: 'dev-token',
  refresh_token: 'dev-refresh',
  expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  token_type: 'bearer',
  user: DEV_MOCK_USER,
} as Session;

const DEV_MOCK_PROFILE: Profile = {
  id: 'dev-profile-001',
  user_id: 'dev-user-001',
  display_name: 'Dev User',
  employee_id: null,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // In local dev mode, start with mock user already authenticated
  const [user, setUser] = useState<User | null>(API_CONFIG.useLocalBackend ? DEV_MOCK_USER : null);
  const [session, setSession] = useState<Session | null>(API_CONFIG.useLocalBackend ? DEV_MOCK_SESSION : null);
  const [profile, setProfile] = useState<Profile | null>(API_CONFIG.useLocalBackend ? DEV_MOCK_PROFILE : null);
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [roles, setRoles] = useState<AppRole[]>(API_CONFIG.useLocalBackend ? ['admin'] : []);
  const [isLoading, setIsLoading] = useState(!API_CONFIG.useLocalBackend);

  const fetchUserData = async (userId: string) => {
    // Skip Supabase calls in local development
    if (API_CONFIG.useLocalBackend) {
      setProfile(DEV_MOCK_PROFILE);
      setRoles(['admin']);
      return;
    }

    try {
      // Fetch profile
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*, employee:employees(*)')
        .eq('user_id', userId)
        .maybeSingle();

      if (profileData) {
        setProfile(profileData as Profile);
        setEmployee(profileData.employee as Employee || null);
      }

      // Fetch roles
      const { data: rolesData } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId);

      if (rolesData) {
        setRoles(rolesData.map(r => r.role as AppRole));
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
    }
  };

  const refreshProfile = async () => {
    if (user) {
      await fetchUserData(user.id);
    }
  };

  useEffect(() => {
    // In local development with SQL Server, skip all Supabase auth
    if (API_CONFIG.useLocalBackend) {
      console.log('🔧 Development mode: Using mock authentication (auto-logged in)');
      // Already set in initial state, just ensure loading is done
      setIsLoading(false);
      return;
    }

    // Production: Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, newSession) => {
        setSession(newSession);
        setUser(newSession?.user ?? null);

        if (newSession?.user) {
          // Defer fetching to avoid blocking
          setTimeout(() => fetchUserData(newSession.user.id), 0);
        } else {
          setProfile(null);
          setEmployee(null);
          setRoles([]);
        }
        setIsLoading(false);
      }
    );

    // THEN get initial session
    supabase.auth.getSession().then(({ data: { session: initialSession } }) => {
      setSession(initialSession);
      setUser(initialSession?.user ?? null);
      
      if (initialSession?.user) {
        fetchUserData(initialSession.user.id);
      }
      setIsLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    // In local development, always succeed
    if (API_CONFIG.useLocalBackend) {
      console.log('🔧 Development mode: Simulating login');
      setUser(DEV_MOCK_USER);
      setSession(DEV_MOCK_SESSION);
      setProfile(DEV_MOCK_PROFILE);
      setRoles(['admin']);
      return { error: null };
    }

    const { error, data } = await supabase.auth.signInWithPassword({ email, password });
    
    if (error) {
      return { error: error as Error | null };
    }

    // Check if user is registered in user_roles (User Definition)
    if (data?.user) {
      const { data: rolesData, error: rolesError } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', data.user.id);

      if (rolesError || !rolesData || rolesData.length === 0) {
        // User not registered in User Definition - sign them out
        await supabase.auth.signOut();
        return { 
          error: new Error('Access denied. You are not registered in the system. Please contact administrator.') 
        };
      }
    }

    return { error: null };
  };

  const signUp = async (email: string, password: string, displayName: string) => {
    // In local development, always succeed
    if (API_CONFIG.useLocalBackend) {
      console.log('🔧 Development mode: Simulating signup');
      setUser(DEV_MOCK_USER);
      setSession(DEV_MOCK_SESSION);
      setProfile(DEV_MOCK_PROFILE);
      setRoles(['admin']);
      return { error: null };
    }

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: window.location.origin,
        data: { display_name: displayName },
      },
    });
    return { error: error as Error | null };
  };

  const signOut = async () => {
    // In local development, just clear state
    if (API_CONFIG.useLocalBackend) {
      console.log('🔧 Development mode: Simulating logout');
      setUser(null);
      setSession(null);
      setProfile(null);
      setEmployee(null);
      setRoles([]);
      return;
    }

    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setProfile(null);
    setEmployee(null);
    setRoles([]);
  };

  const isManager = roles.includes('manager') || roles.includes('admin');
  const isAdmin = roles.includes('admin');

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        employee,
        roles,
        isLoading,
        isManager,
        isAdmin,
        signIn,
        signUp,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
