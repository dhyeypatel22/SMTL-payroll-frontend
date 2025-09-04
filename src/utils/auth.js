// src/utils/auth.js

const TOKEN_KEY = "adminToken";
const USER_KEY = "adminUser";

// Save token + minimal user info after login
export const login = (token, userEmail) => {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, userEmail);
};

// Remove token + user info on logout
export const logout = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
};

// Check if user is logged in
export const isAuthenticated = () => {
  return Boolean(localStorage.getItem(TOKEN_KEY));
};

// Get the current logged-in user
export const getUser = () => {
  return localStorage.getItem(USER_KEY);
};

// Build Authorization header for API calls
// src/utils/auth.js
// src/utils/auth.js
export const getAuthHeader = () => {
  const token = localStorage.getItem("adminToken");
  if (!token) {
    throw new Error("No token found. Please login again.");
  }
  return { Authorization: `Bearer ${token}` };
};
