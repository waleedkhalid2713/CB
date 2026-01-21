// API Configuration - Environment-based database switching
// Uses SQL Server (via Express backend) locally, Supabase in production

const isDevelopment = import.meta.env.DEV;
const localApiUrl = import.meta.env.VITE_LOCAL_API_URL;
const hasLocalBackendUrl = !!localApiUrl && localApiUrl.length > 0;

// Use local backend if in development AND local API URL is configured
export const API_CONFIG = {
  // Use local Express backend in development when VITE_LOCAL_API_URL is set
  useLocalBackend: isDevelopment && hasLocalBackendUrl,
  
  // Local Express backend URL
  localApiUrl: localApiUrl || 'http://localhost:5000/api',
  
  // Check if we're in development mode
  isDevelopment,
  
  // Supabase should be disabled in local dev
  supabaseDisabled: isDevelopment && hasLocalBackendUrl,
};

export const getApiUrl = (endpoint: string): string => {
  return `${API_CONFIG.localApiUrl}${endpoint}`;
};

// Log configuration in development for debugging
if (isDevelopment) {
  console.log('🔧 API Configuration:', {
    useLocalBackend: API_CONFIG.useLocalBackend,
    localApiUrl: API_CONFIG.localApiUrl,
    isDevelopment: API_CONFIG.isDevelopment,
    supabaseDisabled: API_CONFIG.supabaseDisabled,
    envValue: localApiUrl,
  });
}
