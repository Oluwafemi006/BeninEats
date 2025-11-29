// Configuration file for API and environment settings

// Detect environment and set API URL accordingly
const getApiBaseUrl = () => {
  // For development: use localhost
  // For device testing: replace with your computer's IP
  // Example: '192.168.1.100'
  
  const DEV_IP = '10.11.167.229';  // Change this to your PC's IP for device testing
  const PORT = '8000';
  const API_VERSION = 'api';

  return `http://${DEV_IP}:${PORT}/${API_VERSION}`;
};

export const API_BASE_URL = getApiBaseUrl();

// Environment settings
export const APP_CONFIG = {
  API_BASE_URL,
  DEBUG: true,
  TIMEOUT: 10000, // 10 seconds
  RETRY_ATTEMPTS: 3,
  RETRY_DELAY: 1000, // 1 second
};

// Development notes
export const DEVELOPMENT_NOTES = {
  // For testing on physical device:
  // 1. Find your PC's IP: ifconfig (macOS/Linux) or ipconfig (Windows)
  // 2. Replace 'localhost' with your IP in getApiBaseUrl()
  // 3. Make sure device and PC are on same network
  // 4. Backend must have your IP in ALLOWED_HOSTS
  example_device_ip: '192.168.1.100',
};

export default APP_CONFIG;
