import axios from 'axios';

export const AUTH_TOKEN_KEY = 'rentify_token';

const api = axios.create({
  baseURL: 'http://localhost:8080',
  withCredentials: true
});

const getRequestPath = (config) => {
  try {
    return new URL(config.url, config.baseURL || api.defaults.baseURL).pathname;
  } catch {
    return config.url || '';
  }
};

const isProtectedPath = (path) =>
  /^\/users\/me(?:\/|$)/.test(path) ||
  /^\/api\/(?:admin|bookings|razorpay|wishlist|documents)(?:\/|$)/.test(path);

api.interceptors.request.use((config) => {
  const path = getRequestPath(config);
  if (isProtectedPath(path)) {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && isProtectedPath(getRequestPath(error.config || {}))) {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      localStorage.removeItem('rentify_user');
      window.dispatchEvent(new Event('rentify:unauthorized'));
    }
    return Promise.reject(error);
  }
);

// Authentication API methods
export const registerUser = async (data) => {
  const response = await api.post('/users/add', data);
  return response.data;
};

export const loginUser = async (data) => {
  const response = await api.post('/users/login', data);
  return response.data;
};

export const loginAdmin = async (data) => {
  const response = await api.post('/admin/login', data);
  return response.data;
};

export const forgotPassword = async (email) => {
  const response = await api.post('/users/forgotpassword', { email });
  return response.data;
};

export const verifyOtp = async (email, otp) => {
  const response = await api.post('/users/verifyotp', { email, otp });
  return response.data;
};

export const resetPassword = async (email, otp, newPassword) => {
  const response = await api.post('/users/resetpassword', { email, otp, newPassword });
  return response.data;
};

export const logoutUser = async () => {
  const response = await api.post('/auth/logout');
  return response.data;
};

export const getCurrentUser = async () => (await api.get('/users/me')).data.user;
export const updateCurrentUser = async (data) => (await api.put('/users/me', data)).data.user;
export const getCars = async () => (await api.get('/api/cars')).data;
export const getCar = async (id) => (await api.get(`/api/cars/${id}`)).data;
export const getAvailableCarIds = async (pickupDate, rentalDuration, durationCount = 1) =>
  (await api.get('/api/cars/availability', {
    params: { pickupDate, rentalDuration, durationCount }
  })).data;
export const getAvailableCarIdsForPeriod = async (pickupDate, pickupTime, returnDate, returnTime) =>
  (await api.get('/api/cars/availability/period', {
    params: { pickupDate, pickupTime, returnDate, returnTime }
  })).data;
export const getCarPeriodAvailability = async (carId, pickupDate, pickupTime, returnDate, returnTime) =>
  (await api.get(`/api/cars/${carId}/availability/period`, {
    params: { pickupDate, pickupTime, returnDate, returnTime }
  })).data;
export const getAdminCars = async () => (await api.get('/api/admin/cars')).data;
export const saveCar = async (data, id) => {
  const response = id
    ? await api.put(`/api/admin/cars/${id}`, data)
    : await api.post('/api/admin/cars', data);
  return response.data;
};
export const deleteCar = async (id) => api.delete(`/api/admin/cars/${id}`);
export const getDashboard = async () => (await api.get('/api/admin/dashboard')).data;
export const getAdminBookings = async (status = 'ALL') =>
  (await api.get('/api/admin/bookings', { params: { status } })).data;
export const updateBookingStatus = async (id, status, reason = '') =>
  (await api.patch(`/api/admin/bookings/${id}/status`, { status, reason })).data;
export const getLicenseImage = async (id) =>
  (await api.get(`/api/admin/bookings/${id}/license`, { responseType: 'blob' })).data;
export const createBooking = async (data) => (await api.post('/api/bookings', data)).data;
export const createRazorpayOrder = async (bookingId) =>
  (await api.post(`/api/razorpay/bookings/${bookingId}/order`)).data;
export const verifyRazorpayPayment = async (bookingId, paymentDetails) =>
  (await api.post(`/api/razorpay/bookings/${bookingId}/verify`, paymentDetails)).data;
export const markRazorpayPaymentFailed = async (bookingId, orderId, paymentId) =>
  (await api.post(`/api/razorpay/bookings/${bookingId}/failed`, { orderId, paymentId })).data;
export const getMyBookings = async () => (await api.get('/api/bookings/mine')).data;
export const cancelBooking = async (id) => (await api.patch(`/api/bookings/${id}/cancel`)).data;
export const getMyDocuments = async () => (await api.get('/api/documents/mine')).data;
export const submitDocuments = async (data) =>
  (await api.post('/api/documents', data)).data;
export const updateMyDocuments = async (id, data) =>
  (await api.put(`/api/documents/${id}`, data)).data;
export const deleteMyDocument = async (id) => api.delete(`/api/documents/${id}`);
export const getAdminDocuments = async (status = 'PENDING') =>
  (await api.get('/api/admin/documents', { params: { status } })).data;
export const reviewDocuments = async (id, status, reason = '') =>
  (await api.patch(`/api/admin/documents/${id}/verification`, { status, reason })).data;
export const getPrivateDocument = async (id, type, admin = false) => {
  const endpoint = admin
    ? `/api/admin/documents/${id}/files/${type}`
    : `/api/documents/${id}/files/${type}`;
  return (await api.get(endpoint, { responseType: 'blob' })).data;
};
export const getWishlist = async () => (await api.get('/api/wishlist')).data;
export const addToWishlist = async (carId) => api.post(`/api/wishlist/${carId}`);
export const removeFromWishlist = async (carId) => api.delete(`/api/wishlist/${carId}`);

export const imageUrl = (url) => {
  if (!url) return '';
  return url.startsWith('http') ? url : `http://localhost:8080${url}`;
};

export default api;
