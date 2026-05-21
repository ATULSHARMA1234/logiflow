import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

const API = 'http://localhost:5000/api';

interface ShipmentData { _id: string; trackingNumber: string; sender: string; origin: string; destination: string; status: string; progress: number; estimatedDelivery: string }

export const Overview: React.FC = () => {
  const [shipments, setShipments] = useState<ShipmentData[]>([]);
  const [vehicleCount, setVehicleCount] = useState(0);
  const [activeVehicles, setActiveVehicles] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [sRes, vRes] = await Promise.all([
          fetch(`${API}/shipments`).then(r => r.json()).catch(() => ({ data: [] })),
          fetch(`${API}/fleet/vehicles`).then(r => r.json()).catch(() => ({ data: [] })),
        ]);
        setShipments(sRes.data || []);
        const vehicles = vRes.data || [];
        setVehicleCount(vehicles.length);
        setActiveVehicles(vehicles.filter((v: any) => v.status === 'Active' || v.status === 'Available' || v.status === 'In Transit').length);
      } catch (e) { console.error(e); }
      setLoading(false);
    };
    load();
  }, []);

  const delivered = shipments.filter(s => s.status === 'delivered').length;
  const onTimeRate = shipments.length > 0 ? Math.round((delivered / Math.max(shipments.length, 1)) * 100) : 0;

  const getStatusColor = (status: string) => {
    const c: Record<string, string> = {
      'in_transit': 'text-blue-600 bg-blue-100', 'In Transit': 'text-blue-600 bg-blue-100',
      'delivered': 'text-green-600 bg-green-100', 'Delivered': 'text-green-600 bg-green-100',
      'Pending': 'text-yellow-600 bg-yellow-100', 'pending_pickup': 'text-orange-600 bg-orange-100',
      'picked_up': 'text-indigo-600 bg-indigo-100', 'out_for_delivery': 'text-purple-600 bg-purple-100',
      'quote_accepted': 'text-cyan-600 bg-cyan-100', 'delayed': 'text-red-600 bg-red-100',
      'cancelled': 'text-slate-500 bg-slate-100',
    };
    return c[status] || 'text-slate-600 bg-slate-100';
  };

  if (loading) {
    return (
      <main className="pt-24 pb-12"><div className="container mx-auto px-6 text-center py-12">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-electric"></div>
        <p className="mt-4 text-slate-600">Loading dashboard...</p>
      </div></main>
    );
  }

  return (
    <main className="pt-24 pb-12 bg-slate-50">
      <div className="container mx-auto px-6">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-navy mb-2">Overview Dashboard</h1>
          <p className="text-slate-600 text-lg">Real-time logistics operations from your database</p>
        </div>

        {/* Key Metrics from DB */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {[
            { title: 'Total Shipments', value: shipments.length.toString(), icon: '📦', color: 'blue', bg: 'bg-blue-50' },
            { title: 'Delivered', value: delivered.toString(), icon: '✅', color: 'green', bg: 'bg-green-50' },
            { title: 'Fleet Vehicles', value: vehicleCount.toString(), icon: '🚛', color: 'purple', bg: 'bg-purple-50' },
            { title: 'Active Vehicles', value: activeVehicles.toString(), icon: '🔵', color: 'orange', bg: 'bg-orange-50' },
          ].map((m, i) => (
            <div key={i} className={`${m.bg} rounded-2xl p-6 border border-slate-100`}>
              <div className="text-2xl mb-2">{m.icon}</div>
              <div className="text-3xl font-black text-navy">{m.value}</div>
              <div className="text-sm text-slate-600 font-medium mt-1">{m.title}</div>
            </div>
          ))}
        </div>

        {/* Active Shipments Table */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200">
          <div className="p-6 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-xl font-bold text-navy">All Shipments</h3>
            <Link to="/global-fleet-map" className="text-electric hover:text-blue-600 font-medium text-sm">View Fleet Map →</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Tracking #</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Sender</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Route</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Progress</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {shipments.length === 0 ? (
                  <tr><td colSpan={5} className="px-6 py-8 text-center text-slate-400">No shipments yet. Create one from the Manager portal.</td></tr>
                ) : shipments.map(s => (
                  <tr key={s._id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 text-sm font-mono font-bold text-navy">{s.trackingNumber}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">{s.sender || '—'}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">{s.origin} → {s.destination}</td>
                    <td className="px-6 py-4"><span className={`px-2 py-1 text-xs font-bold rounded-full ${getStatusColor(s.status)}`}>{s.status}</span></td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="flex-1"><div className="w-full bg-slate-200 rounded-full h-2"><div className="bg-electric h-2 rounded-full" style={{ width: `${s.progress || 0}%` }}></div></div></div>
                        <span className="text-xs text-slate-500">{s.progress || 0}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  );
};
