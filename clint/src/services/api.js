import axios from 'axios';

// Create a centralized Axios instance
const api = axios.create({
  // Use the live server URL. 
  // If you are developing locally, you can swap this back to 'http://localhost:3000'
  baseURL: 'https://backend-game.brainbloom.fun/api', 
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor: Automatically attach the JWT token to every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default api;