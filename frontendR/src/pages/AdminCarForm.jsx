import React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import CarForm from '../components/CarForm';

const AdminCarForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  return (
    <div className="rental-page">
      <div className="page-heading">
        <div><span className="section-kicker">FLEET MANAGEMENT</span><h1>{id ? 'Edit car' : 'Add a new car'}</h1>
          <p>Manage vehicle details, rates and availability in your fleet.</p></div>
        <Link className="btn btn-outline" to="/admin/collections">Back to collections</Link>
      </div>
      <CarForm
        carId={id}
        onSaved={() => navigate('/admin/collections', {
          state: { successMessage: id ? 'Car updated successfully.' : 'New car added successfully.' }
        })}
      />
    </div>
  );
};

export default AdminCarForm;
