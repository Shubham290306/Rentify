import React, { useEffect, useState } from 'react';
import { getCar, imageUrl, saveCar } from '../services/api';

const initialCar = {
  name: '', brand: '', category: 'SUV', fuelType: 'Petrol', transmission: 'Automatic',
  hourlyRate: '', dailyRate: '', weeklyRate: '', description: '', imageUrl: '', available: true,
};

const CarForm = ({ carId, onSaved }) => {
  const [values, setValues] = useState(initialCar);
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState('');
  const [loading, setLoading] = useState(Boolean(carId));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!carId) return;
    getCar(carId).then((car) => {
      setValues({ ...car, available: car.available !== false });
      setPreview(imageUrl(car.imageUrl));
    }).catch((requestError) => {
      setError(requestError.response?.data?.message || 'Could not load this car.');
    }).finally(() => setLoading(false));
  }, [carId]);

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setValues((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleImage = (event) => {
    const selected = event.target.files?.[0] || null;
    setImage(selected);
    if (selected) setPreview(URL.createObjectURL(selected));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    const body = new FormData();
    Object.entries(values).forEach(([key, value]) => body.append(key, String(value ?? '')));
    if (image) body.append('image', image);
    try {
      await saveCar(body, carId);
      onSaved();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not save this car. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="page-loading">Loading car details…</div>;

  return (
    <form className="panel car-form" onSubmit={handleSubmit}>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="form-grid">
        <div className="form-group"><label className="form-label" htmlFor="car-name">Car name</label>
          <input id="car-name" className="form-input" name="name" value={values.name} onChange={handleChange} required /></div>
        <div className="form-group"><label className="form-label" htmlFor="car-brand">Brand</label>
          <input id="car-brand" className="form-input" list="rentify-brands" name="brand" value={values.brand} onChange={handleChange} required />
          <datalist id="rentify-brands">{['BMW', 'Audi', 'Mercedes-Benz', 'Porsche', 'Mahindra', 'Toyota', 'Hyundai', 'Tata', 'Volkswagen'].map((brand) => <option key={brand} value={brand} />)}</datalist>
        </div>
        <div className="form-group"><label className="form-label" htmlFor="car-category">Category</label>
          <select id="car-category" className="form-input" name="category" value={values.category} onChange={handleChange}>
            {['SUV', 'Sedan', 'Sports', 'Luxury', 'Hatchback'].map((value) => <option key={value}>{value}</option>)}
          </select></div>
        <div className="form-group"><label className="form-label" htmlFor="car-fuel">Fuel type</label>
          <select id="car-fuel" className="form-input" name="fuelType" value={values.fuelType} onChange={handleChange}>
            {['Petrol', 'Diesel', 'Electric', 'Hybrid'].map((value) => <option key={value}>{value}</option>)}
          </select></div>
        <div className="form-group"><label className="form-label" htmlFor="car-transmission">Transmission</label>
          <select id="car-transmission" className="form-input" name="transmission" value={values.transmission} onChange={handleChange}>
            {['Automatic', 'Manual'].map((value) => <option key={value}>{value}</option>)}
          </select></div>
        {[['hourlyRate', 'Hourly rate (₹)'], ['dailyRate', 'Daily rate (₹)'], ['weeklyRate', 'Weekly rate (₹)']].map(([name, label]) => (
          <div className="form-group" key={name}><label className="form-label" htmlFor={name}>{label}</label>
            <input id={name} className="form-input" type="number" name={name} min="0" step="0.01" value={values[name]} onChange={handleChange} required /></div>
        ))}
        <div className="form-group form-span"><label className="form-label" htmlFor="car-description">Description</label>
          <textarea id="car-description" className="form-input form-textarea" name="description" rows="3" value={values.description || ''} onChange={handleChange} /></div>
        <div className="form-group form-span"><label className="form-label" htmlFor="car-image">Car image upload</label>
          <input id="car-image" className="form-input file-input" type="file" accept="image/png,image/jpeg,image/webp" onChange={handleImage} />
          <span className="form-hint">JPEG, PNG or WebP, up to 5 MB.</span></div>
        <div className="form-group form-span"><label className="form-label" htmlFor="car-image-url">Or image URL</label>
          <input id="car-image-url" className="form-input" name="imageUrl" type="url" placeholder="https://…" value={values.imageUrl || ''} onChange={(event) => { handleChange(event); if (!image) setPreview(event.target.value); }} /></div>
        <label className="availability-toggle"><input type="checkbox" name="available" checked={Boolean(values.available)} onChange={handleChange} /> Available for rental</label>
        {preview && <div className="image-preview-wrap"><span className="form-label">Image preview</span><img className="image-preview" src={preview} alt="Car preview" /></div>}
      </div>
      <div className="form-actions"><button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : carId ? 'Save changes' : 'Add car'}</button></div>
    </form>
  );
};

export default CarForm;
