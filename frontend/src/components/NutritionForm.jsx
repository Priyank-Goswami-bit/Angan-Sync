import { useState } from 'react';
import { saveLocalChildRecord } from '../services/db';

const NutritionForm = ({ onSaved, currentUser }) => {
  const [form, setForm] = useState({ name: '', age: '', weight: '', height: '' });
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('');

  const calculateStatus = (weight, height) => {
    const bmi = weight / ((height / 100) ** 2);
    if (bmi < 11.5) return 'SAM';
    if (bmi < 12.5) return 'MAM';
    return 'Healthy';
  };

  const handleChange = (field, value) => {
    const next = { ...form, [field]: value };
    setForm(next);
    if (next.weight && next.height) {
      setStatus(calculateStatus(Number(next.weight), Number(next.height)));
    } else {
      setStatus('');
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const record = {
      name: form.name,
      age: Number(form.age),
      weight: Number(form.weight),
      height: Number(form.height),
      healthStatus: calculateStatus(Number(form.weight), Number(form.height)),
      center_code: currentUser?.center_code || '',
      district: currentUser?.district || '',
      recordedBy: currentUser?.id || currentUser?._id || '',
      recordedByName: currentUser?.name || '',
    };

    await saveLocalChildRecord(record);
    setMessage(`Saved ${record.name} locally as ${record.healthStatus}. It will sync when the connection is available.`);
    setForm({ name: '', age: '', weight: '', height: '' });
    onSaved?.();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <input className="w-full rounded-xl border border-slate-300 p-2" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
      <input className="w-full rounded-xl border border-slate-300 p-2" type="number" placeholder="Age" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} required />
      <input className="w-full rounded-xl border border-slate-300 p-2" type="number" placeholder="Weight (kg)" value={form.weight} onChange={(e) => handleChange('weight', e.target.value)} required />
      <input className="w-full rounded-xl border border-slate-300 p-2" type="number" placeholder="Height (cm)" value={form.height} onChange={(e) => handleChange('height', e.target.value)} required />
      {status && (
        <div className={`inline-flex w-fit rounded-full px-3 py-1 text-sm font-semibold ${status === 'SAM' ? 'bg-red-100 text-red-700' : status === 'MAM' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
          WHO Status: {status}
        </div>
      )}
      <button className="rounded-xl bg-teal-600 px-4 py-2 font-medium text-white" type="submit">Save Offline</button>
      {message && <p className="text-sm text-slate-600">{message}</p>}
    </form>
  );
};

export default NutritionForm;
