import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getDashboard, imageUrl } from '../services/api';

const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDashboard().then(setData).catch((requestError) => {
      setError(requestError.response?.data?.message || 'Could not load dashboard statistics.');
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="page-loading">Loading dashboard…</div>;
  if (error) return <div className="alert alert-error">{error}</div>;
  if (!data) return null;

  const stats = [
    { label: 'Total cars', value: data.totalCars, icon: '▰', tone: 'blue' },
    { label: 'Available cars', value: data.availableCars, icon: '✓', tone: 'lime' },
    { label: 'Total bookings', value: data.totalBookings, icon: '▧', tone: 'violet' },
    { label: 'Pending requests', value: data.pendingRequests, icon: '◷', tone: 'orange' },
  ];

  return (
    <div className="rental-page admin-dashboard">
      <div className="page-heading">
        <div><span className="section-kicker">RENTIFY ADMIN</span><h1>Dashboard</h1>
          <p>Here’s what’s happening across your fleet today.</p></div>
        <Link className="btn btn-primary" to="/admin/cars/new">＋ Add a car</Link>
      </div>
      <div className="stats-grid">
        {stats.map((item) => <article className="stat-card" key={item.label}>
          <span className={`stat-icon ${item.tone}`}>{item.icon}</span>
          <div><span>{item.label}</span><strong>{item.value}</strong></div>
        </article>)}
      </div>
      <div className="quick-actions">
        <h2>Quick actions</h2>
        <div className="action-links">
          <Link to="/admin/cars/new">＋ Add new car</Link>
          <Link to="/admin/collections">↗ Manage collections</Link>
          <Link to="/admin/requests">◷ Review rental requests</Link>
          <Link to="/admin/requests?view=documents">▤ Review document requests</Link>
        </div>
      </div>
      <div className="dashboard-columns">
        <section className="panel">
          <div className="panel-heading"><div><h2>Recent rental requests</h2><p>Latest customer activity</p></div>
            <Link to="/admin/requests">View all</Link></div>
          {data.recentBookings.length ? <div className="compact-list">
            {data.recentBookings.map((booking) => <div className="compact-row" key={booking.id}>
              <div className="compact-avatar">{booking.customerName?.charAt(0) || 'R'}</div>
              <div className="compact-main"><strong>{booking.customerName}</strong><span>{booking.car.name} · {booking.rentalDuration.toLowerCase()} · Payment: {booking.paymentStatus || 'UNPAID'}</span></div>
              <span className={`status-badge ${booking.status.toLowerCase()}`}>{booking.status}</span>
            </div>)}
          </div> : <p className="empty-state">No rental requests yet.</p>}
        </section>
        <section className="panel">
          <div className="panel-heading"><div><h2>Recently added cars</h2><p>Newest vehicles in your fleet</p></div>
            <Link to="/admin/collections">View all</Link></div>
          {data.recentCars.length ? <div className="compact-list">
            {data.recentCars.map((car) => <div className="compact-row" key={car.id}>
              <img className="compact-car-image" src={imageUrl(car.imageUrl) || 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=160&q=75'} alt="" />
              <div className="compact-main"><strong>{car.name}</strong><span>{car.brand} · {car.category}</span></div>
              <span className={`availability ${car.available ? 'available' : 'unavailable'}`}>{car.available ? 'Available' : 'Unavailable'}</span>
            </div>)}
          </div> : <p className="empty-state">No cars in the fleet yet. Add your first car to get started.</p>}
        </section>
      </div>
    </div>
  );
};

export default AdminDashboard;
