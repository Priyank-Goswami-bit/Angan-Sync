import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';

const initialForm = {
  item_name: 'Fortified Rice',
  center_code: '',
  batch_number: '',
  quantity_received_kg: '',
  available_stock_kg: '',
  manufacture_date: '',
  expiry_date: '',
  status: 'Available',
  notes: '',
};

const InventoryDashboard = ({ apiBase, token, currentUser }) => {
  const [form, setForm] = useState(initialForm);
  const [summary, setSummary] = useState(null);
  const [message, setMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const loadSummary = async () => {
    if (!token) return;
    try {
      const response = await axios.get(`${apiBase}/audit/inventory/dashboard`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setSummary(response.data);
    } catch (error) {
      setSummary(null);
    }
  };

  useEffect(() => {
    loadSummary();
  }, [token]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSaving(true);
    setMessage('');

    try {
      const payload = {
        ...form,
        quantity_received_kg: Number(form.quantity_received_kg),
        available_stock_kg: Number(form.available_stock_kg),
        center_code: form.center_code.trim() || currentUser?.center_code || '',
        notes: form.notes.trim(),
      };

      await axios.post(`${apiBase}/sync/add`, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setMessage('Inventory entry saved successfully.');
      setForm(initialForm);
      loadSummary();
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to save stock entry.');
    } finally {
      setIsSaving(false);
    }
  };

  const cards = useMemo(() => {
    if (!summary?.summary) return [];
    const data = summary.summary;
    return [
      { label: 'Available stock', value: `${data.totalAvailableStock} kg`, tone: 'emerald' },
      { label: 'Distributed kits', value: data.distributedKits, tone: 'sky' },
      { label: 'Pending kits', value: data.pendingKits, tone: 'amber' },
      { label: 'Centers tracked', value: data.centersTracked, tone: 'violet' },
    ];
  }, [summary]);

  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-800">Inventory data entry</h2>
            <p className="text-sm text-slate-600">Record stock received, stock available, expiry details, and kit movement by center.</p>
          </div>
          <div className="rounded-full bg-teal-50 px-3 py-1 text-sm font-semibold text-teal-700">
            Admin officer view
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 grid gap-3 md:grid-cols-2">
          <label className="text-sm font-medium text-slate-700">
            Item name
            <input name="item_name" value={form.item_name} onChange={handleChange} required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Center code
            <input name="center_code" value={form.center_code} onChange={handleChange} required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Batch / kit number
            <input name="batch_number" value={form.batch_number} onChange={handleChange} required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Status
            <select name="status" value={form.status} onChange={handleChange} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2">
              <option value="Available">Available</option>
              <option value="Pending">Pending</option>
              <option value="Distributed">Distributed</option>
            </select>
          </label>
          <label className="text-sm font-medium text-slate-700">
            Quantity Send (kg)
            <input type="number" step="0.01" name="quantity_received_kg" value={form.quantity_received_kg} onChange={handleChange} required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Available stock (kg)
            <input type="number" step="0.01" name="available_stock_kg" value={form.available_stock_kg} onChange={handleChange} required className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Manufacture date
            <input type="date" name="manufacture_date" value={form.manufacture_date} onChange={handleChange} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Expiry date
            <input type="date" name="expiry_date" value={form.expiry_date} onChange={handleChange} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>
          <label className="text-sm font-medium text-slate-700 md:col-span-2">
            Notes
            <textarea name="notes" value={form.notes} onChange={handleChange} rows="3" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
          </label>
          <div className="md:col-span-2 flex flex-wrap items-center gap-3">
            <button type="submit" disabled={isSaving} className="rounded-lg bg-teal-600 px-4 py-2 font-semibold text-white disabled:cursor-not-allowed disabled:bg-teal-400">
              {isSaving ? 'Saving…' : 'Save stock entry'}
            </button>
            {message ? <p className="text-sm text-slate-600">{message}</p> : null}
          </div>
        </form>
      </div>

      <div className="grid gap-3 md:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-sm text-slate-500">{card.label}</p>
            <p className="mt-2 text-xl font-semibold text-slate-800">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="text-md font-semibold text-slate-800">Center stock status</h3>
          <div className="mt-3 overflow-hidden rounded-xl border border-slate-200">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-left text-slate-600">
                <tr>
                  <th className="px-3 py-2">Center</th>
                  <th className="px-3 py-2">Available</th>
                  <th className="px-3 py-2">Pending</th>
                  <th className="px-3 py-2">Distributed</th>
                </tr>
              </thead>
              <tbody>
                {(summary?.summary?.centerSummary || []).map((item) => (
                  <tr key={item.centerCode} className="border-t border-slate-100">
                    <td className="px-3 py-2 font-medium text-slate-700">{item.centerCode}</td>
                    <td className="px-3 py-2">{item.availableStock} kg</td>
                    <td className="px-3 py-2">{item.pendingKits}</td>
                    <td className="px-3 py-2">{item.distributedKits}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
};

export default InventoryDashboard;
