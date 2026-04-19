import axios from 'axios';

// Default to the backend's PORT in `backend/.env` and `server.js`.
// Override via `REACT_APP_API_URL` if needed.
const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5001/api';

const api = axios.create({ baseURL: API_BASE });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('lvsf_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('lvsf_token');
      localStorage.removeItem('lvsf_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
