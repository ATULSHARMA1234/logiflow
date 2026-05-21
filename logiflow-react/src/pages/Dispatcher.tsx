import React, { useState, useEffect } from 'react';

const API = 'http://localhost:5000/api';

interface PendingShipment {
  _id: string;
  trackingNumber: string;
  origin: string;
  destination: string;
  status: string;
  createdAt: string;
}

interface AvailableDriver {
  _id: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
}

interface AvailableVehicle {
  _id: string;
  vehicleId: string;
  type: string;
  licensePlate: string;
  specifications: { capacity: number };
}

interface RouteRecord {
  routeId: string;
  status: string;
  totalDistanceKm: number;
  estimatedDurationMin: number;
  shipmentIds: any[];
  driverId: any;
  vehicleId: any;
  createdAt: string;
}

export const Dispatcher: React.FC = () => {
  const [pendingShipments, setPendingShipments] = useState<PendingShipment[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [routes, setRoutes] = useState<RouteRecord[]>([]);
  const [drivers, setDrivers] = useState<AvailableDriver[]>([]);
  const [vehicles, setVehicles] = useState<AvailableVehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  // Assignment modal state
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [selectedDriver, setSelectedDriver] = useState('');
  const [selectedVehicle, setSelectedVehicle] = useState('');
  const [assigning, setAssigning] = useState(false);

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [resourcesRes, ordersRes] = await Promise.all([
        fetch(`${API}/dispatch/available-resources`).then(r => r.json()),
        fetch(`${API}/orders`).then(r => r.json()),
      ]);
      setDrivers(resourcesRes.data?.drivers || []);
      setVehicles(resourcesRes.data?.vehicles || []);
      setOrders(ordersRes.data || []);
    } catch (err) {
      console.error('Failed to load dispatch data:', err);
    }
    setLoading(false);
  };

  const openAssignModalForOrder = (order: any) => {
    setSelectedOrder(order);
    setSelectedDriver('');
    setSelectedVehicle('');
    setShowAssignModal(true);
  };

  const handleAssignOrderDropdown = async () => {
    if (!selectedDriver || !selectedVehicle) {
      showToast('Please select both a driver and vehicle');
      return;
    }
    setAssigning(true);
    const d = drivers.find(x => x._id === selectedDriver);
    const v = vehicles.find(x => x._id === selectedVehicle);
    const assignment = `Driver: ${d?.firstName} ${d?.lastName} | Vehicle: ${v?.licensePlate}`;
    
    await handleUpdateOrderStatus(selectedOrder.orderId, selectedOrder.status, assignment);
    
    setAssigning(false);
    setShowAssignModal(false);
    setSelectedOrder(null);
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const statusColor = (status: string) => {
    const colors: Record<string, string> = {
      planned: 'bg-blue-100 text-blue-800',
      active: 'bg-green-100 text-green-800',
      completed: 'bg-slate-100 text-slate-600',
      cancelled: 'bg-red-100 text-red-800',
    };
    return colors[status] || 'bg-slate-100 text-slate-600';
  };

  const handleUpdateOrderStatus = async (orderId: string, status: string, assignment?: string) => {
    try {
      const res = await fetch(`${API}/orders/${orderId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, assignment })
      });
      const data = await res.json();
      if (data.success) { showToast(`Order ${status}!`); loadAll(); }
      else showToast('Error: ' + data.message);
    } catch { showToast('Server error'); }
  };

  const handleAssignOrder = (order: any) => {
    openAssignModalForOrder(order);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-electric border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600 font-medium">Loading Dispatch Console...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Toast */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 bg-slate-900 text-white px-6 py-3 rounded-xl shadow-2xl animate-fade-in text-sm font-medium max-w-md">
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="bg-white border-b border-slate-200 px-6 py-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black text-navy">Dispatch Console</h1>
            <p className="text-slate-500 text-sm mt-1">Route optimization & fleet assignment</p>
          </div>
          <div className="flex gap-3">
            <button onClick={loadAll} className="px-4 py-2 border border-slate-200 rounded-xl text-sm font-medium hover:bg-slate-50 transition-colors">
              ↻ Refresh
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
          {[
            { label: 'Active Orders', value: orders.filter(o => o.status === 'Confirmed' || o.status === 'Picked Up' || o.status === 'In Transit').length, color: 'text-green-600', bg: 'bg-green-50' },
            { label: 'Available Drivers', value: drivers.length, color: 'text-blue-600', bg: 'bg-blue-50' },
            { label: 'Available Vehicles', value: vehicles.length, color: 'text-purple-600', bg: 'bg-purple-50' },
          ].map((stat, i) => (
            <div key={i} className={`${stat.bg} rounded-2xl p-5 border border-opacity-50`}>
              <div className={`text-3xl font-black ${stat.color}`}>{stat.value}</div>
              <div className="text-sm text-slate-600 font-medium mt-1">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Dispatch Orders Section */}
        <div className="mt-8 bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-lg font-bold text-navy">Active Service Orders (Dispatch Queue)</h2>
            <span className="text-xs bg-blue-100 text-blue-700 px-3 py-1 rounded-full font-bold">{orders.filter(o => o.status === 'Confirmed' || o.status === 'Picked Up' || o.status === 'In Transit').length} Active</span>
          </div>
          <div className="divide-y divide-slate-50 max-h-96 overflow-y-auto">
            {orders.filter(o => o.status === 'Confirmed' || o.status === 'Picked Up' || o.status === 'In Transit').length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-sm">No active orders requiring dispatch/updates.</div>
            ) : orders.filter(o => o.status === 'Confirmed' || o.status === 'Picked Up' || o.status === 'In Transit').map(o => (
              <div key={o._id} className="px-6 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono font-bold text-sm text-navy">{o.orderId}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${o.type === 'ocean-freight' ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700'}`}>{o.type.replace('-', ' ')}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${o.status === 'Delivered' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>{o.status}</span>
                  </div>
                  <div className="text-xs text-slate-500">
                    {o.type === 'ocean-freight' ? `${o.details?.originPort} → ${o.details?.destinationPort}` : 
                     o.type === 'last-mile' ? `${o.details?.pickupAddress} → ${o.details?.dropoffAddress}` : 
                     o.type === 'warehouse' ? `Space: ${o.details?.spaceRequested} sq ft` : ''}
                  </div>
                  {o.details?.assignment ? (
                    <div className="text-xs text-electric font-semibold mt-1">Assigned Route/Driver: {o.details.assignment}</div>
                  ) : (
                    <div className="text-xs text-red-500 font-semibold mt-1">Unassigned</div>
                  )}
                  <div className="text-[10px] text-slate-400 mt-1">Created: {new Date(o.createdAt).toLocaleString()}</div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => handleAssignOrder(o)} className="text-[10px] bg-slate-800 text-white px-3 py-1 rounded-lg font-bold hover:bg-slate-900">Assign Route/Driver</button>
                  {o.status === 'Confirmed' && <button onClick={() => handleUpdateOrderStatus(o.orderId, 'Picked Up')} className="text-[10px] bg-orange-500 text-white px-3 py-1 rounded-lg font-bold hover:bg-orange-600">Pick Up</button>}
                  {o.status === 'Picked Up' && <button onClick={() => handleUpdateOrderStatus(o.orderId, 'In Transit')} className="text-[10px] bg-blue-600 text-white px-3 py-1 rounded-lg font-bold hover:bg-blue-700">In Transit</button>}
                  {o.status === 'In Transit' && <button onClick={() => handleUpdateOrderStatus(o.orderId, 'Delivered')} className="text-[10px] bg-purple-600 text-white px-3 py-1 rounded-lg font-bold hover:bg-purple-700">Deliver</button>}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Assignment Modal */}
      {showAssignModal && selectedOrder && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="bg-electric px-6 py-5 text-white">
              <h3 className="text-xl font-black">Assign Driver & Vehicle</h3>
              <p className="text-blue-100 text-sm mt-1">Order: {selectedOrder.orderId}</p>
            </div>

            <div className="p-6 space-y-5">
              {/* Driver Selection */}
              <div>
                <label className="block text-sm font-bold text-navy mb-2">Select Available Driver</label>
                <select 
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-electric font-medium text-slate-700"
                  value={selectedDriver}
                  onChange={(e) => setSelectedDriver(e.target.value)}
                >
                  <option value="">-- Choose a Driver --</option>
                  {drivers.map(d => (
                    <option key={d._id} value={d._id}>{d.firstName} {d.lastName} ({d.phone})</option>
                  ))}
                </select>
              </div>

              {/* Vehicle Selection */}
              <div>
                <label className="block text-sm font-bold text-navy mb-2">Select Available Vehicle</label>
                <select 
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-electric font-medium text-slate-700"
                  value={selectedVehicle}
                  onChange={(e) => setSelectedVehicle(e.target.value)}
                >
                  <option value="">-- Choose a Vehicle --</option>
                  {vehicles.map(v => (
                    <option key={v._id} value={v._id}>{v.vehicleId} - {v.type} ({v.licensePlate})</option>
                  ))}
                </select>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => setShowAssignModal(false)}
                  className="flex-1 py-3 border border-slate-200 rounded-xl font-bold text-sm text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAssignOrderDropdown}
                  disabled={assigning || !selectedDriver || !selectedVehicle}
                  className="flex-1 py-3 bg-electric text-white rounded-xl font-bold text-sm hover:bg-blue-700 transition-colors disabled:opacity-40"
                >
                  {assigning ? 'Assigning...' : 'Assign to Order'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
