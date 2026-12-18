import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { logoutUser } from '../services/api';

const AdminLayout = () => {
  const [collapsed, setCollapsed] = useState(false);
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logoutUser();
    } catch (error) {
      console.error('Failed to end the server session', error);
    }
    logout();
    navigate('/login');
  };

  return (
    <div className={`admin-layout ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <aside className="admin-sidebar">
        <div className="sidebar-heading">
          {!collapsed && <span>ADMIN WORKSPACE</span>}
          <button type="button" className="sidebar-collapse" onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            {collapsed ? '›' : '‹'}
          </button>
        </div>
        <nav className="sidebar-nav" aria-label="Admin dashboard">
          <NavLink end to="/admin" title="Dashboard"><span className="sidebar-icon">▦</span>{!collapsed && 'Dashboard'}</NavLink>
          <NavLink to="/admin/collections" title="All Collections"><span className="sidebar-icon">▤</span>{!collapsed && 'All Collections'}</NavLink>
          <NavLink to="/admin/cars/new" title="Add New Car"><span className="sidebar-icon">＋</span>{!collapsed && 'Add New Car'}</NavLink>
          <NavLink to="/admin/requests" title="Rental Requests"><span className="sidebar-icon">◷</span>{!collapsed && 'Rental Requests'}</NavLink>
          <NavLink to="/fleet" title="View Website"><span className="sidebar-icon">↗</span>{!collapsed && 'View Website'}</NavLink>
        </nav>
        <button type="button" className="sidebar-logout" title="Logout" onClick={handleLogout}>
          <span className="sidebar-icon">⇥</span>{!collapsed && 'Logout'}
        </button>
      </aside>
      <section className="admin-content"><Outlet /></section>
    </div>
  );
};

export default AdminLayout;
