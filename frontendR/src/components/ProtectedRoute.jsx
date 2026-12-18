import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ role, children }) => {
  const { user, authReady } = useAuth();

  if (!authReady) return <div className="page-loading">Checking your account…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return children || <Outlet />;
};

export default ProtectedRoute;
