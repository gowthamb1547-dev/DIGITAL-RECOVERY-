import axios from 'axios';
import { toast } from 'react-toastify';

// Configuration
const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';
const MAX_RETRIES = 3;
const RETRY_DELAY = 1000; // 1 second

// Create axios instance with default config
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000, // 15 seconds
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Request queue for handling 429 (Too Many Requests)
const requestQueue = [];
let isRefreshing = false;

// Request interceptor
apiClient.interceptors.request.use(
  (config) => {
    // Add timestamp to track request duration
    config.metadata = { startTime: new Date() };
    
    // Add auth token if available
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
apiClient.interceptors.response.use(
  (response) => {
    // Calculate response time
    const endTime = new Date();
    const duration = endTime - response.config.metadata.startTime;
    
    // Log successful requests in development
    if (import.meta.env.DEV) {
      console.log(
        `%c${response.config.method?.toUpperCase()} ${response.config.url}`,
        'color: green; font-weight: bold',
        `\nStatus: ${response.status}`,
        `\nTime: ${duration}ms`,
        '\nResponse:',
        response.data
      );
    }
    
    return response;
  },
  async (error) => {
    const originalRequest = error.config;
    
    // Log error in development
    if (import.meta.env.DEV) {
      console.error('API Error:', {
        url: originalRequest?.url,
        method: originalRequest?.method,
        status: error.response?.status,
        data: error.response?.data,
        config: originalRequest,
      });
    }

    // Handle network errors
    if (!error.response) {
      // Network error (no response from server)
      return Promise.reject({
        code: 'NETWORK_ERROR',
        message: 'Unable to connect to the server. Please check your internet connection.',
        originalError: error,
      });
    }

    const { status, data } = error.response;
    
    // Handle specific status codes
    switch (status) {
      case 400: // Bad Request
        return Promise.reject({
          code: 'BAD_REQUEST',
          message: data?.message || 'Invalid request data',
          errors: data?.errors,
          status,
        });

      case 401: // Unauthorized
        // Handle token refresh or redirect to login
        if (!originalRequest._retry) {
          originalRequest._retry = true;
          
          // Add request to queue while we refresh the token
          if (!isRefreshing) {
            isRefreshing = true;
            
            try {
              // Attempt to refresh the token
              await refreshToken();
              
              // Retry all queued requests
              while (requestQueue.length) {
                const queuedRequest = requestQueue.shift();
                queuedRequest.resolve(apiClient(queuedRequest.config));
              }
              
              // Retry the original request
              return apiClient(originalRequest);
            } catch (refreshError) {
              // If refresh fails, redirect to login
              window.location.href = '/login';
              return Promise.reject({
                code: 'UNAUTHORIZED',
                message: 'Your session has expired. Please log in again.',
                originalError: error,
              });
            } finally {
              isRefreshing = false;
            }
          } else {
            // If we're already refreshing, queue the request
            return new Promise((resolve, reject) => {
              requestQueue.push({
                config: originalRequest,
                resolve,
                reject,
              });
            });
          }
        }
        break;

      case 403: // Forbidden
        return Promise.reject({
          code: 'FORBIDDEN',
          message: data?.message || 'You do not have permission to perform this action',
          status,
        });

      case 404: // Not Found
        return Promise.reject({
          code: 'NOT_FOUND',
          message: data?.message || 'The requested resource was not found',
          status,
        });

      case 408: // Request Timeout
      case 429: // Too Many Requests
      case 500: // Internal Server Error
      case 502: // Bad Gateway
      case 503: // Service Unavailable
      case 504: // Gateway Timeout
        // Implement retry logic for these status codes
        if (!originalRequest._retryCount) {
          originalRequest._retryCount = 0;
        }
        
        if (originalRequest._retryCount < MAX_RETRIES) {
          originalRequest._retryCount++;
          const delay = RETRY_DELAY * Math.pow(2, originalRequest._retryCount - 1);
          
          return new Promise((resolve) => {
            setTimeout(() => {
              console.log(`Retrying request (${originalRequest._retryCount}/${MAX_RETRIES})...`);
              resolve(apiClient(originalRequest));
            }, delay);
          });
        }
        
        // If we've exceeded max retries, show an error
        return Promise.reject({
          code: 'MAX_RETRIES_EXCEEDED',
          message: 'The server is taking too long to respond. Please try again later.',
          status,
        });

      default:
        break;
    }

    // For all other errors, reject with the original error
    return Promise.reject({
      code: 'API_ERROR',
      message: data?.message || 'An unexpected error occurred',
      status,
      originalError: error,
    });
  }
);

// Helper function to refresh authentication token
async function refreshToken() {
  try {
    const refreshToken = localStorage.getItem('refreshToken');
    if (!refreshToken) {
      throw new Error('No refresh token available');
    }
    
    const response = await axios.post(`${API_BASE_URL}/auth/refresh`, {
      refreshToken,
    });
    
    const { accessToken, refreshToken: newRefreshToken } = response.data;
    
    // Update tokens in storage
    localStorage.setItem('authToken', accessToken);
    if (newRefreshToken) {
      localStorage.setItem('refreshToken', newRefreshToken);
    }
    
    return accessToken;
  } catch (error) {
    // Clear auth state on refresh failure
    localStorage.removeItem('authToken');
    localStorage.removeItem('refreshToken');
    throw error;
  }
}

// Export the enhanced client
export default apiClient;

// Helper function to handle API errors in components
export const handleApiError = (error, customMessage = null) => {
  console.error('API Error:', error);
  
  const errorMessage = customMessage || 
    error.message || 
    'An unexpected error occurred. Please try again later.';
  
  // Show error toast
  toast.error(errorMessage, {
    position: 'top-right',
    autoClose: 5000,
    hideProgressBar: false,
    closeOnClick: true,
    pauseOnHover: true,
    draggable: true,
  });
  
  // Return a rejected promise to allow chaining
  return Promise.reject(error);
};

// Helper function for making API requests with error handling
export const apiRequest = async (method, url, data = null, config = {}) => {
  try {
    const response = await apiClient({
      method,
      url,
      data,
      ...config,
    });
    return response.data;
  } catch (error) {
    return handleApiError(error);
  }
};

// Convenience methods
export const api = {
  get: (url, config = {}) => apiRequest('get', url, null, config),
  post: (url, data = null, config = {}) => apiRequest('post', url, data, config),
  put: (url, data = null, config = {}) => apiRequest('put', url, data, config),
  delete: (url, config = {}) => apiRequest('delete', url, null, config),
  patch: (url, data = null, config = {}) => apiRequest('patch', url, data, config),
};
