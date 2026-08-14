import{ API_BASE} from '../App';
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import NutritionForm from './NutritionForm';


const WorkerDashboard = ({
  onSaved,
  distributionForm,
  onDistributionChange,
  onDistributionSubmit,
  distributionMessage,
  isDistributionSubmitted,
  currentUser,
  apiBase,
  token,
}) => {
  const handleKitDistribution = async (centerCode, itemType,kitId,weight, token) => {
  try {
    if (!centerCode) {
      return { success: false, message: 'Center code was not found. Please login again.' };
    }

    const response = await axios.post(`${API_BASE}/sync/add`, {
      center_code: centerCode,
      item_name: itemType,
      batch_number: String(kitId),
      quantity: Number(weight),
      distributed_by_worker_name: currentUser?.name || currentUser?.username || 'worker'
    }, {
      headers: {
        Authorization: `Bearer ${token || localStorage.getItem('angan-token')}`
      }
    }
  );

    return {
      success: response.status >= 200 && response.status < 300 && (response.data?.success !== false),
      message: response.data?.message || 'Distribution step completed',
      data: response.data?.data,
    };
  } catch (error) {
    console.error(error);
    return { success: false, message: error.response?.data?.message || 'Error in kit distribution!' };
  }
};

const handleFormSubmit = async (e) => {
    e.preventDefault();
    const result = await handleKitDistribution(distributionForm.center_code || centerCodeFromUser,
      distributionForm.item_name || 'kit', distributionForm.kit_id || distributionForm.kitId,
      distributionForm.weight_of_kit || distributionForm.weight, token);
    if (!result || result.success === false) {
      alert(result?.message || 'Error in kit distribution!');
      return;
    }

    // proceed to save audit/distribution record and wait for its result
    const auditResult = await onDistributionSubmit?.(e);
    if (!auditResult || auditResult.success === false) {
      alert(auditResult?.message || 'Distribution successfully');
      return;
    }

    alert(auditResult.message || result.message || 'Kit distribution successful');
  };
  
  const [stock, setStock] = useState(null);

  useEffect(() => {
    const fetchInventory = async () => {
      try {
        const response = await axios.get(`${apiBase}/sync/stock/${currentUser?.center_code || currentUser?.centerCode}`);
        setStock(response.data);
      } catch (error) {
        console.error('There is a problem loading stock', error);
      }
    };

    if (currentUser?.center_code || currentUser?.centerCode) {
      fetchInventory();
    }
  }, [apiBase, currentUser]);

  const centerCodeFromUser =
    currentUser?.center_code || currentUser?.centerCode ||
    JSON.parse(localStorage.getItem('angan-user') || '{}')?.center_code ||
    JSON.parse(localStorage.getItem('angan-user') || '{}')?.centerCode ||
    '';

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-800">Child record data entry</h2>
        <p className="mt-1 text-sm text-slate-600">Enter child details for nutrition tracking and growth monitoring.</p>
        <div className="mt-4">
          <NutritionForm onSaved={onSaved} currentUser={currentUser} />
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-800">Kit distribution record</h2>
        <p className="mt-1 text-sm text-slate-600">Record kit allocations with child and kit details.</p>
        <form onSubmit={handleFormSubmit} className="mt-4 grid gap-3">
          <label className="text-sm font-medium text-slate-700">
            Child name
            <input
              name="child_name"
              value={distributionForm.child_name || ''}
              onChange={onDistributionChange}
              required
              placeholder="Enter child name"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </label>

          <label className="text-sm font-medium text-slate-700">
            Child ID
            <input
              name="allocated_to_child_id"
              value={distributionForm.allocated_to_child_id || ''}
              onChange={onDistributionChange}
              required
              placeholder="Child ID"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </label>

          <label className="text-sm font-medium text-slate-700">
            Kit ID
            <input
              name="kit_id"
              value={distributionForm.kit_id || ''}
              onChange={onDistributionChange}
              required
              placeholder="Kit ID"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </label>

          <label className="text-sm font-medium text-slate-700">
            Weight of kit (kg)
            <input
              type="number"
              step="0.01"
              name="quantity_given_kg"
              value={distributionForm.quantity_given_kg || ''}
              onChange={onDistributionChange}
              required
              placeholder="Weight in kg"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </label>

          <label className="text-sm font-medium text-slate-700">
            Center code
            <input
              name="center_code"
              value={distributionForm.center_code || currentUser?.center_code || currentUser?.centerCode || ''}
              onChange={onDistributionChange}
              required
              placeholder="Center code"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </label>

          <button
            type="submit"
            className="rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-white disabled:cursor-not-allowed disabled:bg-emerald-400"
          >
            {isDistributionSubmitted ? 'Submitted' : 'Submit'}
          </button>
          {distributionMessage ? <p className="text-sm text-slate-600">{distributionMessage}</p> : null}
        </form>
      </section>
    </div>
  );
};

export default WorkerDashboard;
