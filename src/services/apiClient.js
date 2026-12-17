import axios from 'axios';

const apiBaseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000';
const accessTokenKey = 'multipay_merchant_token';
const refreshTokenKey = 'multipay_refresh_token';
const userKey = 'multipay_user';
const refreshableAuthErrors = new Set([
  'Authentication required',
  'Invalid access token',
  'Invalid or expired access token',
  'User no longer exists',
]);

const apiClient = axios.create({
  baseURL: apiBaseURL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

const authClient = axios.create({
  baseURL: apiBaseURL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

let refreshPromise = null;

function getStoredUserId() {
  try {
    const user = JSON.parse(localStorage.getItem(userKey) || 'null');
    return typeof user?.id === 'string' ? user.id : null;
  } catch {
    return null;
  }
}

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(accessTokenKey);
  config._authUserId = getStoredUserId();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

function expireSession(expectedRefreshToken) {
  if (
    expectedRefreshToken &&
    localStorage.getItem(refreshTokenKey) !== expectedRefreshToken
  ) {
    return;
  }

  localStorage.removeItem(accessTokenKey);
  localStorage.removeItem(refreshTokenKey);
  localStorage.removeItem(userKey);
  window.dispatchEvent(new Event('multipay-auth-change'));
  if (window.location.pathname !== '/login') {
    window.location.replace('/login');
  }
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const authError = error.response?.data?.error;
    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      !refreshableAuthErrors.has(authError)
    ) {
      return Promise.reject(error);
    }

    if (
      originalRequest._authUserId &&
      getStoredUserId() !== originalRequest._authUserId
    ) {
      return Promise.reject(error);
    }

    if (originalRequest._authRetry) {
      expireSession(localStorage.getItem(refreshTokenKey));
      return Promise.reject(error);
    }

    const currentAccessToken = localStorage.getItem(accessTokenKey);
    const authorization =
      typeof originalRequest.headers?.get === 'function'
        ? originalRequest.headers.get('Authorization')
        : originalRequest.headers?.Authorization;
    const failedAccessToken =
      typeof authorization === 'string'
        ? authorization.replace(/^Bearer\s+/i, '')
        : null;

    if (
      currentAccessToken &&
      failedAccessToken &&
      currentAccessToken !== failedAccessToken
    ) {
      originalRequest._authRetry = true;
      originalRequest.headers.Authorization = `Bearer ${currentAccessToken}`;
      return apiClient(originalRequest);
    }

    const refreshToken = localStorage.getItem(refreshTokenKey);
    if (!refreshToken) {
      expireSession(null);
      return Promise.reject(error);
    }

    originalRequest._authRetry = true;
    if (!refreshPromise) {
      refreshPromise = authClient
        .post('/api/auth/refresh', { refreshToken })
        .then(({ data }) => {
          if (
            typeof data?.accessToken !== 'string' ||
            typeof data?.refreshToken !== 'string'
          ) {
            throw new Error('The authentication server returned an invalid refresh response.');
          }
          if (localStorage.getItem(refreshTokenKey) !== refreshToken) {
            throw new Error('The authentication session changed during refresh.');
          }

          localStorage.setItem(accessTokenKey, data.accessToken);
          localStorage.setItem(refreshTokenKey, data.refreshToken);
          if (data.user) {
            localStorage.setItem(userKey, JSON.stringify(data.user));
          }
          return data.accessToken;
        })
        .catch((refreshError) => {
          if (refreshError.response?.status === 401) {
            expireSession(refreshToken);
          }
          throw refreshError;
        })
        .finally(() => {
          refreshPromise = null;
        });
    }

    try {
      const accessToken = await refreshPromise;
      if (localStorage.getItem(accessTokenKey) !== accessToken) {
        return Promise.reject(error);
      }
      originalRequest.headers.Authorization = `Bearer ${accessToken}`;
      return apiClient(originalRequest);
    } catch (refreshError) {
      return Promise.reject(refreshError);
    }
  }
);

export default apiClient;
