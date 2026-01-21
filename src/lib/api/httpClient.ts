// HTTP Client for local Express backend
import { getApiUrl } from './config';

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
}

export async function apiRequest<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, headers = {} } = options;
  
  const config: RequestInit = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    credentials: 'include',
  };
  
  if (body) {
    config.body = JSON.stringify(body);
  }
  
  const url = getApiUrl(endpoint);
  
  let response: Response;
  try {
    response = await fetch(url, config);
  } catch (networkError) {
    console.error('Network error:', networkError);
    throw new Error(`Network error: Unable to connect to backend at ${url}. Make sure the backend server is running on port 5000.`);
  }
  
  // Try to parse response as JSON
  let data: unknown;
  let responseText: string = '';
  try {
    responseText = await response.text();
    data = responseText ? JSON.parse(responseText) : null;
  } catch (parseError) {
    console.error('JSON parse error:', parseError, 'Response text:', responseText);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}. Response: ${responseText.substring(0, 200)}`);
    }
    // If response is OK but not JSON, return empty object
    return {} as T;
  }
  
  if (!response.ok) {
    const errorData = data as { error?: string; message?: string } | null;
    const errorMessage = errorData?.error || errorData?.message || `HTTP ${response.status}: ${response.statusText}`;
    console.error('API error:', errorMessage, 'Full response:', data);
    throw new Error(errorMessage);
  }
  
  return data as T;
}

export const api = {
  get: <T>(endpoint: string) => apiRequest<T>(endpoint, { method: 'GET' }),
  post: <T>(endpoint: string, body: unknown) => apiRequest<T>(endpoint, { method: 'POST', body }),
  put: <T>(endpoint: string, body: unknown) => apiRequest<T>(endpoint, { method: 'PUT', body }),
  delete: <T>(endpoint: string) => apiRequest<T>(endpoint, { method: 'DELETE' }),
};
