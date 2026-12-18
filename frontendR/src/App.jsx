import React, { useLayoutEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';

// Pages
import Home from './pages/Home';
import About from './pages/About';
import Contact from './pages/Contact';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import Fleet from './pages/Fleet';
import CarDetails from './pages/CarDetails';
import BookingForm from './pages/BookingForm';
import UserDashboard from './pages/UserDashboard';
import MyDocuments from './pages/MyDocuments';
import MyProfile from './pages/MyProfile';
import Wishlist from './pages/Wishlist';
import AdminLayout from './components/AdminLayout';
import AdminDashboard from './pages/AdminDashboard';
import AdminCollections from './pages/AdminCollections';
import AdminCarForm from './pages/AdminCarForm';
import AdminRequests from './pages/AdminRequests';
import ProtectedRoute from './components/ProtectedRoute';
import './pages/Rental.css';

const ContactScrollHandler = () => {
  const { pathname, hash, key } = useLocation();

  useLayoutEffect(() => {
    if (pathname === '/' && hash === '#contact-footer') {
      const frame = window.requestAnimationFrame(() => {
        document.getElementById('contact-footer')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      return () => window.cancelAnimationFrame(frame);
    }

    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    const frame = window.requestAnimationFrame(() => {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [pathname, hash, key]);

  return null;
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <ContactScrollHandler />
        <Navbar />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/fleet" element={<Fleet />} />
            <Route path="/fleet/:id" element={<CarDetails />} />
            <Route path="/cars/:id" element={<CarDetails />} />
            <Route element={<ProtectedRoute role="USER" />}>
              <Route path="/cars/:id/book" element={<BookingForm />} />
              <Route path="/user-dashboard" element={<UserDashboard />} />
              <Route path="/documents" element={<MyDocuments />} />
              <Route path="/profile" element={<MyProfile />} />
              <Route path="/wishlist" element={<Wishlist />} />
            </Route>
            <Route path="/admin" element={<ProtectedRoute role="ADMIN" />}>
              <Route element={<AdminLayout />}>
                <Route index element={<AdminDashboard />} />
                <Route path="collections" element={<AdminCollections />} />
                <Route path="cars/new" element={<AdminCarForm />} />
                <Route path="cars/:id/edit" element={<AdminCarForm />} />
                <Route path="requests" element={<AdminRequests />} />
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <Footer />
      </Router>
    </AuthProvider>
  );
}

export default App;
