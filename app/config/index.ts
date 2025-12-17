// app/config/index.ts
import {
  API_URL,
  CUSTOMER_API_URL,
  SOCKET_URL,
  NODE_ENV,
} from '@env';

// Log the environment (for debugging)
console.log('🌍 Environment:', NODE_ENV);
console.log('🔗 API URL:', API_URL);
console.log('🔗 Customer API URL:', CUSTOMER_API_URL);
console.log('🔗 Socket URL:', SOCKET_URL);

const TUNNEL_URL = 'https://tiffine-customer-backend.onrender.com';

// Validate environment variables
const validateEnv = () => {
  const required = [API_URL, CUSTOMER_API_URL, SOCKET_URL];
  if (required.some(v => !v)) {
    console.warn('⚠️ Some environment variables are missing!');
  }
};

validateEnv();

// Export configuration
export const config = {
  apiUrl: TUNNEL_URL,
  customerApiUrl: `${TUNNEL_URL}/api`,
  socketUrl: TUNNEL_URL,
  isDevelopment: false,
};

// Export individual variables for convenience
export const API_URL_VALUE = config.apiUrl;
export const CUSTOMER_API_URL_VALUE = config.customerApiUrl;
export const SOCKET_URL_VALUE = config.socketUrl;
export const IS_DEVELOPMENT = config.isDevelopment;
