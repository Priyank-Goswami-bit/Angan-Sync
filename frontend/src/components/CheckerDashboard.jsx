import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';

const CheckerDashboard = ({ apiBase, token, currentUser }) => {
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState('all');

  const loadData = async () => {
    if (!token) return;
    try {
      const response = await axios.get(`${apiBase}/audit/inventory/checker`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setData(response.data);
    } catch (error) {
      setData(null);
    }
  };

  useEffect(() => {
    loadData();
  }, [token]);

  useEffect(() => {
    if (currentUser?.center_code) {
      axios.get(`${apiBase}/sync/checker-records?centerCode=${currentUser.center_code}`)
        .then((response) => {
          if (response.data.success) {
            setData((prev) => ({
              ...(prev || {}),
              childRecords: response.data.children,
            }));
          }
        })
        .catch((error) => {
          console.error('There is an error fetching worker records', error);
        });
    }
  }, [currentUser, apiBase]);

  const effectiveFilter = filter === 'all' && currentUser?.center_code ? currentUser.center_code : filter;

  const filteredCenters = useMemo(() => {
    if (!data?.centers) return [];
    if (effectiveFilter === 'all') return data.centers;
    return data.centers.filter((item) => item.centerCode === effectiveFilter);
  }, [data, effectiveFilter]);

  const chartData = useMemo(() => {
    if (!data?.centers) return [];
    return data.centers.map((item) => ({
      name: item.centerCode,
      available: item.availableStock,
      pending: item.pendingKits,
      distributed: item.distributedKits,
    }));
  }, [data]);

  const filteredChildRecords = useMemo(() => {
    if (!data?.childRecords) return [];
    if (effectiveFilter === 'all') return data.childRecords;
    return data.childRecords.filter((item) => item.center_code === effectiveFilter);
  }, [data, effectiveFilter]);

  const filteredKitRecords = useMemo(() => {
    if (!data?.kitRecords) return [];
    if (effectiveFilter === 'all') return data.kitRecords;
    return data.kitRecords.filter((item) => item.centerCode === effectiveFilter);
  }, [data, effectiveFilter]);

  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-800">Checker dashboard</h2>
            <p className="text-sm text-slate-600">Monitor inventory movement and health-risk signals by center and district.</p>
          </div>
          <select value={filter} onChange={(event) => setFilter(event.target.value)} className="rounded-lg border border-slate-300 px-3 py-2">
            <option value="all">All centers</option>
            {(data?.centers || []).map((item) => (
              <option key={item.centerCode} value={item.centerCode}>{item.centerCode}</option>
            ))}
          </select>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-4">
          <div className="rounded-xl border border-slate-200 p-3">
            <p className="text-sm text-slate-500">Total available</p>
            <p className="mt-1 text-xl font-semibold text-slate-800">{data?.summary?.totalAvailableStock || 0} kg</p>
          </div>
          <div className="rounded-xl border border-slate-200 p-3">
            <p className="text-sm text-slate-500">Pending kits</p>
            <p className="mt-1 text-xl font-semibold text-slate-800">{data?.summary?.pendingKits || 0}</p>
          </div>
          <div className="rounded-xl border border-slate-200 p-3">
            <p className="text-sm text-slate-500">Child records</p>
            <p className="mt-1 text-xl font-semibold text-slate-800">{filteredChildRecords ? filteredChildRecords.length : 0}</p>
          </div>
          <div className="rounded-xl border border-slate-200 p-3">
            <p className="text-sm text-slate-500">Kit records</p>
            <p className="mt-1 text-xl font-semibold text-slate-800">{filteredKitRecords.length}</p>
          </div>
        </div>

        <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-600">
              <tr>
                <th className="px-3 py-2">Center</th>
                <th className="px-3 py-2">District</th>
                <th className="px-3 py-2">Available</th>
                <th className="px-3 py-2">Pending</th>
                <th className="px-3 py-2">Distributed</th>
              </tr>
            </thead>
            <tbody>
              {filteredCenters.map((item) => (
                <tr key={item.centerCode} className="border-t border-slate-100">
                  <td className="px-3 py-2 font-medium text-slate-700">{item.centerCode}</td>
                  <td className="px-3 py-2">{item.district || '—'}</td>
                  <td className="px-3 py-2">{item.availableStock} kg</td>
                  <td className="px-3 py-2">{item.pendingKits}</td>
                  <td className="px-3 py-2">{item.distributedKits}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="text-md font-semibold text-slate-800">Worker-saved records</h3>
            <p className="text-sm text-slate-600">Showing child and kit records entered by Anganwadi workers with matching district and center code.</p>
          </div>
          <p className="text-sm text-slate-500">
            {filteredChildRecords ? filteredChildRecords.length:0} child records · {data?.summary?.kitRecordsCount || 0} kit records
          </p>
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 p-4">
            <h4 className="text-sm font-semibold text-slate-800">Child records</h4>
            <div className="mt-3 space-y-3">
              {filteredChildRecords.length > 0 ? filteredChildRecords.slice(0, 6).map((item) => (
                <div key={item.id || item._id} className="rounded-xl border border-slate-200 p-4 bg-white shadow-sm">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2">
                    <p className="font-medium text-slate-800 text-base">{item.name || item.childName}</p>
                    <span className="text-xs text-slate-400">{(item.createdAt ? new Date(item.createdAt).toLocaleString(): '')}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-sm text-slate-600 mb-2">
                    <div>
                      <span className="font-semibold text-slate-500">Age: </span>
                      <span>{item.age !== undefined && item.age !== null? `${item.age}Yrs` : 'N/A'}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-slate-500">Weight: </span>
                      <span>{item.weight !== undefined && item.weight !== null? `${item.weight}kg` : 'N/A'}</span>
                    </div>
                      <div>
                        <span className="font-semibold text-slate-500">Height: </span>
                        <span>{item.height !== undefined && item.height !== null? `${item.height}cm` : 'N/A'}</span>
                      </div>

                      <div className="flex items-center gap-2 text-sm border-b border-slate-100 pb-2 mb-2">
                        <span className="font-semibold text-slate-500">Health Status: </span>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                          item.healthStatus === 'Healthy' 
                            ? 'bg-green-100 text-green-700'
                            : item.healthStatus === 'SAM' || item.healthStatus === 'MAM'
                            ? 'bg-amber-100 text-red-700'
                            : item.healthStatus === 'Normal'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-gray-100 text-gray-700'
                        }`}>
                          {item.healthStatus || 'N/A'}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600">Entered by: {item.recordedByName || 'Unknown'}</p>
                      <p className="mt-1 text-sm text-slate-600">Center Code: {item.center_code || '—'}</p>
                      <p className="text-sm text-slate-600">District: {item.district || '—'}</p>
                    </div> 
                    </div>
              )) : (
                <p className="text-sm text-slate-500">No child records for this center.</p>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 p-4">
            <h4 className="text-sm font-semibold text-slate-800">Kit records</h4>
            <div className="mt-3 space-y-3">
              {filteredKitRecords.length ? filteredKitRecords.slice (0,6).map((item) => (
                <div key={item.id || item._id} className="rounded-xl border border-slate-200 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium text-slate-700">Kit: {item.kitId || item.batchId || 'N/A'}</p>
                    <span className="text-xs text-slate-500">{new Date(item.timestamp).toLocaleString()}</span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">Center: {item.centerCode || '—'}</p>
                  <p className="text-sm text-slate-600">Child: {item.childName || item.childId || '—'}</p>
                  <p className="text-sm text-slate-600">Entered by: {item.workerName || 'Unknown'}</p>
                </div>
              )) : (
                <p className="text-sm text-slate-500">No kit records for this center.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CheckerDashboard;
