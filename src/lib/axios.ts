import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'https://localhost:5001/api',
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    const isAnonymous = config.url?.endsWith('/auth/login');

    if (token && !isAnonymous) {
      config.headers.Authorization = `Bearer ${token}`;
    } else {
      // Root tenant is used for Back Office Portal super-admin login
      config.headers['X-Tenant-ID'] = 'root';
    }

    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const isLoginRequest = error.config?.url?.includes('/auth/login');
      if (!isLoginRequest) {
        localStorage.removeItem('token');
        localStorage.removeItem('adminEmail');
        window.location.replace('/login');
        return new Promise(() => {});
      }
    }
    return Promise.reject(error);
  }
);

export function getApiErrorMessage(
  error: unknown,
  fallback = 'Something went wrong. Please try again.'
): string {
  const err = error as {
    response?: {
      data?: {
        metadata?: { message?: string };
        messages?: string[];
        message?: string;
        errors?: Record<string, string[]>;
      };
    };
    message?: string;
  };

  if (err?.response?.data?.metadata?.message) {
    return err.response.data.metadata.message;
  }
  if (err?.response?.data?.messages?.[0]) {
    return err.response.data.messages[0];
  }
  if (err?.response?.data?.message) {
    return err.response.data.message;
  }
  if (err?.response?.data?.errors) {
    const firstFieldErrors = Object.values(err.response.data.errors)[0];
    if (firstFieldErrors?.[0]) {
      return firstFieldErrors[0];
    }
  }
  return err?.message || fallback;
}

export default api;
