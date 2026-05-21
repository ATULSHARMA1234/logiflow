import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

const API = 'http://localhost:5000/api';

interface Vehicle { _id: string; vehicleId: string; type: string; licensePlate: string; status: string; make: string; specifications: { capacity: number } }
interface DriverUser { _id: string; firstName: string; lastName: string; email: string; phone: string; role: string }
interface ShipmentItem { _id: string; trackingNumber: string; origin: string; destination: string; status: string; createdAt: string }

export const Manager: React.FC = () => {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<DriverUser[]>([]);
  const [pendingShipments, setPendingShipments] = useState<ShipmentItem[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [showAddDriver, setShowAddDriver] = useState(false);
  const [showAddShipment, setShowAddShipment] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [vRes, dRes, sRes, oRes] = await Promise.all([
        fetch(`${API}/fleet/vehicles`).then(r => r.json()).catch(() => ({ data: [] })),
        fetch(`${API}/admin/users?role=driver`).then(r => r.json()).catch(() => ({ data: [] })),
        fetch(`${API}/dispatch/pending-shipments`).then(r => r.json()).catch(() => ({ data: [] })),
        fetch(`${API}/orders`).then(r => r.json()).catch(() => ({ data: [] })),
      ]);
      setVehicles(vRes.data || []);
      setDrivers(dRes.data || []);
      setPendingShipments(sRes.data || []);
      setOrders(oRes.data || []);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  const notify = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 4000); };

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const f = e.target as HTMLFormElement;
    const body = {
      vehicleId: (f.elements.namedItem('vid') as HTMLInputElement).value.toUpperCase(),
      type: (f.elements.namedItem('vtype') as HTMLSelectElement).value,
      make: (f.elements.namedItem('vmake') as HTMLInputElement).value,
      vehicleModel: (f.elements.namedItem('vmodel') as HTMLInputElement).value,
      year: Number((f.elements.namedItem('vyear') as HTMLInputElement).value),
      licensePlate: (f.elements.namedItem('vlp') as HTMLInputElement).value.toUpperCase(),
      specifications: {
        capacity: Number((f.elements.namedItem('vcap') as HTMLInputElement).value),
        dimensions: { length: 400, width: 200, height: 200 },
        fuelType: (f.elements.namedItem('vfuel') as HTMLSelectElement).value,
      },
      currentLocation: { lat: 19.076, lng: 72.877, address: 'Mumbai Depot', timestamp: new Date() },
      status: 'Active',
    };
    try {
      const res = await fetch(`${API}/fleet/vehicles`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json();
      if (data.success || data.data) { notify('Vehicle added!'); setShowAddVehicle(false); loadAll(); }
      else notify('Error: ' + (data.message || data.error || 'Failed'));
    } catch { notify('Server error'); }
    setSubmitting(false);
  };

  const handleAddDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const f = e.target as HTMLFormElement;
    const body = {
      firstName: (f.elements.namedItem('dfn') as HTMLInputElement).value,
      lastName: (f.elements.namedItem('dln') as HTMLInputElement).value,
      email: (f.elements.namedItem('dem') as HTMLInputElement).value,
      phone: (f.elements.namedItem('dph') as HTMLInputElement).value,
      password: (f.elements.namedItem('dpw') as HTMLInputElement).value,
      role: 'driver',
    };
    try {
      const res = await fetch(`${API}/auth/register`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json();
      if (data.success) { notify('Driver registered!'); setShowAddDriver(false); loadAll(); }
      else notify('Error: ' + (data.message || 'Failed'));
    } catch { notify('Server error'); }
    setSubmitting(false);
  };

  const handleUpdateOrderStatus = async (orderId: string, status: string, assignment?: string) => {
    try {
      const res = await fetch(`${API}/orders/${orderId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, assignment })
      });
      const data = await res.json();
      if (data.success) { notify(`Order ${status}!`); loadAll(); }
      else notify('Error: ' + data.message);
    } catch { notify('Server error'); }
  };

  const handleAcceptOrder = (order: any) => {
    // Just confirm the order. Driver assignment is now done in Dispatch.
    handleUpdateOrderStatus(order.orderId, 'Confirmed');
  };

  const handleDeleteDriver = async (driverId: string) => {
    if (!window.confirm('Are you sure you want to remove this driver?')) return;
    try {
      const res = await fetch(`${API}/admin/users/${driverId}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) { notify('Driver removed'); loadAll(); }
      else notify('Error: ' + data.message);
    } catch { notify('Server error'); }
  };

  const handleAddShipment = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const f = e.target as HTMLFormElement;
    const body = {
      trackingNumber: `SHP-${Date.now().toString(36).toUpperCase()}`,
      sender: (f.elements.namedItem('ssender') as HTMLInputElement).value,
      recipient: (f.elements.namedItem('srecip') as HTMLInputElement).value,
      origin: (f.elements.namedItem('sorigin') as HTMLInputElement).value,
      destination: (f.elements.namedItem('sdest') as HTMLInputElement).value,
      currentLocation: (f.elements.namedItem('sorigin') as HTMLInputElement).value,
      status: 'Pending',
      progress: 0,
      estimatedDelivery: new Date(Date.now() + 5 * 86400000),
      updates: [{ time: new Date(), location: (f.elements.namedItem('sorigin') as HTMLInputElement).value, status: 'Shipment created by manager' }],
    };
    try {
      const res = await fetch(`${API}/shipments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json();
      if (data.success) { notify(`Shipment ${data.data.trackingNumber} created!`); setShowAddShipment(false); loadAll(); }
      else notify('Error: ' + (data.message || 'Failed'));
    } catch { notify('Server error'); }
    setSubmitting(false);
  };

  if (loading) return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center">
      <div className="w-10 h-10 border-4 border-electric border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      {toast && <div className="fixed top-4 right-4 z-50 bg-slate-900 text-white px-6 py-3 rounded-xl shadow-2xl text-sm font-medium max-w-md">{toast}</div>}

      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/" className="text-2xl font-bold text-navy flex items-center gap-2">
            <svg className="w-8 h-8 text-electric" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
            LogiFlow
          </Link>
          <nav className="flex items-center gap-4 text-sm font-medium">
            <Link to="/dispatcher" className="text-slate-600 hover:text-electric">Dispatch Console</Link>
          </nav>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-black text-navy">Manager Portal</h1>
            <p className="text-slate-500 text-sm mt-1">Manage fleet, drivers, and operations</p>
          </div>
          <button onClick={loadAll} className="px-4 py-2 border border-slate-200 rounded-xl text-sm font-medium hover:bg-slate-50">↻ Refresh</button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Vehicles', value: vehicles.length, color: 'text-blue-600', bg: 'bg-blue-50' },
            { label: 'Drivers', value: drivers.length, color: 'text-green-600', bg: 'bg-green-50' },
            { label: 'Pending Orders', value: orders.filter(o => o.status === 'Pending').length, color: 'text-orange-600', bg: 'bg-orange-50' },
            { label: 'Active Shipments', value: pendingShipments.length, color: 'text-purple-600', bg: 'bg-purple-50' },
          ].map((s, i) => (
            <div key={i} className={`${s.bg} rounded-2xl p-5`}>
              <div className={`text-3xl font-black ${s.color}`}>{s.value}</div>
              <div className="text-sm text-slate-600 font-medium mt-1">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <button onClick={() => setShowAddVehicle(true)} className="px-4 py-3 bg-electric text-white rounded-xl font-bold text-sm hover:bg-blue-700 shadow-lg">+ Add Vehicle</button>
          <button onClick={() => setShowAddDriver(true)} className="px-4 py-3 bg-green-600 text-white rounded-xl font-bold text-sm hover:bg-green-700 shadow-lg">+ Add Driver</button>
          <button onClick={() => setShowAddShipment(true)} className="px-4 py-3 bg-orange-500 text-white rounded-xl font-bold text-sm hover:bg-orange-600 shadow-lg">+ Add Shipment</button>
          <Link to="/dispatcher" className="px-4 py-3 bg-purple-600 text-white rounded-xl font-bold text-sm hover:bg-purple-700 shadow-lg text-center">Open Dispatch</Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Fleet */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-lg font-bold text-navy">Fleet Vehicles</h2>
              <span className="text-xs bg-blue-100 text-blue-700 px-3 py-1 rounded-full font-bold">{vehicles.length}</span>
            </div>
            <div className="divide-y divide-slate-50 max-h-80 overflow-y-auto">
              {vehicles.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-sm">No vehicles yet. Click "+ Add Vehicle" to add one.</div>
              ) : vehicles.map(v => (
                <div key={v._id} className="px-6 py-3 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-sm text-navy">{v.vehicleId} — {v.type}</div>
                    <div className="text-xs text-slate-500">{v.licensePlate} · {v.make} · {v.specifications?.capacity}kg</div>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${v.status === 'active' || v.status === 'available' ? 'bg-green-100 text-green-700' : v.status === 'in_transit' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'}`}>{v.status}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Drivers */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-lg font-bold text-navy">Registered Drivers</h2>
              <span className="text-xs bg-green-100 text-green-700 px-3 py-1 rounded-full font-bold">{drivers.length}</span>
            </div>
            <div className="divide-y divide-slate-50 max-h-80 overflow-y-auto">
              {drivers.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-sm">No drivers yet. Click "+ Add Driver" to register one.</div>
              ) : drivers.map(d => (
                <div key={d._id} className="px-6 py-3 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-sm text-navy">{d.firstName} {d.lastName}</div>
                    <div className="text-xs text-slate-500">{d.email} · {d.phone}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-bold">{d.role}</span>
                    <button onClick={() => handleDeleteDriver(d._id)} className="text-red-500 hover:text-red-700 p-1" title="Remove Driver">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Pending Bookings & Shipments */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden lg:col-span-2">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-lg font-bold text-navy">Pending Bookings & Shipments</h2>
              <span className="text-xs bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full font-bold">{orders.filter(o => o.status === 'Pending').length} Pending</span>
            </div>
            <div className="divide-y divide-slate-50 max-h-64 overflow-y-auto">
              {orders.filter(o => o.status === 'Pending').length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-sm">No pending bookings.</div>
              ) : orders.filter(o => o.status === 'Pending').map(o => (
                <div key={o._id} className="px-6 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono font-bold text-sm text-navy">{o.orderId}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${o.type === 'ocean-freight' ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700'}`}>{o.type.replace('-', ' ')}</span>
                      <span className="text-[10px] bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full font-bold">{o.status}</span>
                    </div>
                    <div className="text-xs text-slate-500">
                      {o.type === 'ocean-freight' ? `${o.details?.originPort} → ${o.details?.destinationPort}` : 
                       o.type === 'last-mile' ? `${o.details?.pickupAddress} → ${o.details?.dropoffAddress}` : 
                       o.type === 'warehouse' ? `Space: ${o.details?.spaceRequested} sq ft` : ''}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1">Created: {new Date(o.createdAt).toLocaleString()}</div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleAcceptOrder(o)} className="text-[10px] bg-green-600 text-white px-3 py-1 rounded-lg font-bold hover:bg-green-700">Accept</button>
                    <button onClick={() => handleUpdateOrderStatus(o.orderId, 'Rejected')} className="text-[10px] bg-red-600 text-white px-3 py-1 rounded-lg font-bold hover:bg-red-700">Reject</button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Service Orders (Ocean Freight & Last-Mile) */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden lg:col-span-2">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-lg font-bold text-navy">Active Service Orders (Last-Mile & Ocean)</h2>
              <span className="text-xs bg-blue-100 text-blue-700 px-3 py-1 rounded-full font-bold">{orders.filter(o => o.status !== 'Pending' && o.status !== 'Rejected' && o.status !== 'Delivered').length} Active</span>
            </div>
            <div className="divide-y divide-slate-50 max-h-80 overflow-y-auto">
              {orders.filter(o => o.status !== 'Pending' && o.status !== 'Rejected' && o.status !== 'Delivered').length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-sm">No active service orders found.</div>
              ) : orders.filter(o => o.status !== 'Pending' && o.status !== 'Rejected' && o.status !== 'Delivered').map(o => (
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
                    {o.details?.assignment && (
                      <div className="text-xs text-electric font-semibold mt-1">Assigned: {o.details.assignment}</div>
                    )}
                    <div className="text-[10px] text-slate-400 mt-1">Created: {new Date(o.createdAt).toLocaleString()}</div>
                  </div>
                  <div className="flex gap-2">
                    {/* Status updates have been moved to Dispatcher */}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Delivered Orders */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden lg:col-span-2">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-lg font-bold text-navy">Delivered Orders</h2>
              <span className="text-xs bg-green-100 text-green-700 px-3 py-1 rounded-full font-bold">{orders.filter(o => o.status === 'Delivered').length} Delivered</span>
            </div>
            <div className="divide-y divide-slate-50 max-h-64 overflow-y-auto">
              {orders.filter(o => o.status === 'Delivered').length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-sm">No delivered orders yet.</div>
              ) : orders.filter(o => o.status === 'Delivered').map(o => (
                <div key={o._id} className="px-6 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono font-bold text-sm text-navy">{o.orderId}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${o.type === 'ocean-freight' ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700'}`}>{o.type.replace('-', ' ')}</span>
                      <span className="text-[10px] bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-bold">Delivered</span>
                    </div>
                    <div className="text-xs text-slate-500">
                      {o.type === 'ocean-freight' ? `${o.details?.originPort} → ${o.details?.destinationPort}` : 
                       o.type === 'last-mile' ? `${o.details?.pickupAddress} → ${o.details?.dropoffAddress}` : 
                       o.type === 'warehouse' ? `Space: ${o.details?.spaceRequested} sq ft` : ''}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1">Delivered on: {new Date(o.updatedAt || o.createdAt).toLocaleString()}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>

      {/* Add Vehicle Modal */}
      {showAddVehicle && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="bg-electric px-6 py-5 text-white"><h3 className="text-xl font-black">Add Vehicle</h3></div>
            <form onSubmit={handleAddVehicle} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-xs font-bold text-navy mb-1">Vehicle ID (XXX-123)</label><input name="vid" required placeholder="TRK-001" pattern="[A-Za-z]{3}-\d{3}" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" /></div>
                <div><label className="block text-xs font-bold text-navy mb-1">Type</label>
                  <select name="vtype" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"><option value="Truck">Truck</option><option value="Van">Van</option><option value="Aircraft">Aircraft</option><option value="Cargo Ship">Cargo Ship</option></select>
                </div>
                <div><label className="block text-xs font-bold text-navy mb-1">Make</label><input name="vmake" required placeholder="Tata" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" /></div>
                <div><label className="block text-xs font-bold text-navy mb-1">Model</label><input name="vmodel" required placeholder="Ace Gold" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" /></div>
                <div><label className="block text-xs font-bold text-navy mb-1">Year</label><input name="vyear" type="number" required placeholder="2024" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" /></div>
                <div><label className="block text-xs font-bold text-navy mb-1">License Plate</label><input name="vlp" required placeholder="MH-12-AB-1234" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" /></div>
                <div><label className="block text-xs font-bold text-navy mb-1">Capacity (kg)</label><input name="vcap" type="number" required placeholder="5000" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" /></div>
                <div><label className="block text-xs font-bold text-navy mb-1">Fuel Type</label>
                  <select name="vfuel" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"><option value="Diesel">Diesel</option><option value="Petrol">Petrol</option><option value="Electric">Electric</option><option value="CNG">CNG</option></select>
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowAddVehicle(false)} className="flex-1 py-3 border border-slate-200 rounded-xl font-bold text-sm text-slate-600">Cancel</button>
                <button type="submit" disabled={submitting} className="flex-1 py-3 bg-electric text-white rounded-xl font-bold text-sm disabled:opacity-50">{submitting ? 'Adding...' : 'Add Vehicle'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Driver Modal */}
      {showAddDriver && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="bg-green-600 px-6 py-5 text-white"><h3 className="text-xl font-black">Register Driver</h3></div>
            <form onSubmit={handleAddDriver} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-xs font-bold text-navy mb-1">First Name</label><input name="dfn" required placeholder="Rahul" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" /></div>
                <div><label className="block text-xs font-bold text-navy mb-1">Last Name</label><input name="dln" required placeholder="Sharma" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" /></div>
                <div><label className="block text-xs font-bold text-navy mb-1">Email</label><input name="dem" type="email" required placeholder="rahul@logiflow.com" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" /></div>
                <div><label className="block text-xs font-bold text-navy mb-1">Phone</label><input name="dph" required placeholder="+91 9876543210" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" /></div>
                <div className="col-span-2"><label className="block text-xs font-bold text-navy mb-1">Password</label><input name="dpw" type="password" required minLength={6} placeholder="Min 6 characters" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" /></div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowAddDriver(false)} className="flex-1 py-3 border border-slate-200 rounded-xl font-bold text-sm text-slate-600">Cancel</button>
                <button type="submit" disabled={submitting} className="flex-1 py-3 bg-green-600 text-white rounded-xl font-bold text-sm disabled:opacity-50">{submitting ? 'Registering...' : 'Register Driver'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Shipment Modal */}
      {showAddShipment && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="bg-orange-500 px-6 py-5 text-white"><h3 className="text-xl font-black">Create Shipment</h3></div>
            <form onSubmit={handleAddShipment} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-xs font-bold text-navy mb-1">Sender</label><input name="ssender" required placeholder="Acme Corp" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" /></div>
                <div><label className="block text-xs font-bold text-navy mb-1">Recipient</label><input name="srecip" required placeholder="Tech Solutions" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" /></div>
                <div><label className="block text-xs font-bold text-navy mb-1">Origin</label><input name="sorigin" required placeholder="Mumbai, MH" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" /></div>
                <div><label className="block text-xs font-bold text-navy mb-1">Destination</label><input name="sdest" required placeholder="Delhi, DL" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm" /></div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowAddShipment(false)} className="flex-1 py-3 border border-slate-200 rounded-xl font-bold text-sm text-slate-600">Cancel</button>
                <button type="submit" disabled={submitting} className="flex-1 py-3 bg-orange-500 text-white rounded-xl font-bold text-sm disabled:opacity-50">{submitting ? 'Creating...' : 'Create Shipment'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
