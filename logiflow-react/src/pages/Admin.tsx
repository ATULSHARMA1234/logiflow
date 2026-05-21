import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../utils/api';

export const Admin: React.FC = () => {
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toast, setToast] = useState('');
  const [user, setUser] = useState<any>(null);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [managerId, setManagerId] = useState('MGR-' + Math.floor(Math.random() * 900 + 100));
  const [managerPassword, setManagerPassword] = useState('Logi*' + Math.random().toString(36).slice(2, 7));
  const [users, setUsers] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);

  const fetchData = async () => {
    try {
      const [whRes, uRes, vRes, oRes] = await Promise.all([
        api.getWarehouses(),
        fetch('http://localhost:5000/api/admin/users').then(r => r.json()),
        fetch('http://localhost:5000/api/fleet/vehicles').then(r => r.json()),
        fetch('http://localhost:5000/api/orders').then(r => r.json()),
      ]);
      if (whRes.success) setWarehouses(whRes.data);
      if (uRes.success) setUsers(uRes.data);
      if (vRes.success) setVehicles(vRes.data);
      if (oRes.success) setOrders(oRes.data);
    } catch (err) {
      console.error('Failed to fetch data', err);
    }
  };

  const regeneratePassword = () => {
    setManagerPassword('Logi*' + Math.random().toString(36).slice(2, 7));
    showToastNotification('Password regenerated!');
  };

  useEffect(() => {
    // Check authentication
    const token = localStorage.getItem('authToken');
    const userData = localStorage.getItem('user');
    
    if (!token || !userData) {
      window.location.href = '/';
      return;
    }

    try {
      const parsedUser = JSON.parse(userData);
      if (parsedUser.role !== 'admin') {
        window.location.href = '/';
        return;
      }
      setUser(parsedUser);
      console.log('Admin portal loaded');
      fetchData();
    } catch (error) {
      window.location.href = '/';
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    window.location.href = '/';
  };

  const showToastNotification = (message: string) => {
    setToastMessage(message);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3500);
  };

  return (
    <div className="bg-slate-50 text-slate-800 flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-navy text-white flex flex-col transition-all">
        <div className="h-20 flex items-center px-6 border-b border-slate-800">
          <Link to="/admin" className="text-2xl font-bold flex items-center gap-2">
            <svg className="w-6 h-6 text-electric" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path>
            </svg>
            LogiFlow <span className="text-xs text-electric border border-electric rounded px-1 ml-1">ADMIN</span>
          </Link>
        </div>
        <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
          <Link to="/overview" className="flex items-center gap-3 px-4 py-3 bg-electric/20 text-electric rounded-xl transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"></path>
            </svg>
            Overview
          </Link>
          <Link to="/personnel" className="flex items-center gap-3 px-4 py-3 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"></path>
            </svg>
            Personnel
          </Link>
          <Link to="/revenue-hub" className="flex items-center gap-3 px-4 py-3 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path>
            </svg>
            Revenue Hub
          </Link>
          <Link to="/global-fleet-map" className="flex items-center gap-3 px-4 py-3 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
            Global Fleet Map
          </Link>
        </nav>
        <div className="p-4 border-t border-slate-800">
          <div className="flex items-center gap-3 p-3 bg-slate-800 rounded-xl">
            <img src="https://ui-avatars.com/api/?name=Admin+User&background=2563EB&color=fff" className="w-10 h-10 rounded-lg" alt="Admin" />
            <div className="flex-1 overflow-hidden">
              <p className="text-sm font-semibold text-white truncate">Super Admin</p>
              <p className="text-xs text-slate-400 truncate">admin@logiflow.com</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Header */}
        <header className="h-20 bg-white border-b border-slate-200 flex items-center justify-between px-8">
          <div>
            <h1 className="text-2xl font-bold text-navy">Global Command Center</h1>
            <p className="text-sm text-slate-500">Updated live reporting</p>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={fetchData}
              className="px-4 py-2 border border-slate-200 rounded-xl text-sm font-medium hover:bg-slate-50 transition-colors"
            >
              ↻ Refresh
            </button>
            <button
              onClick={handleLogout}
              className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white text-sm font-bold rounded-xl transition-colors"
            >
              Logout
            </button>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {/* Stats Cards */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-blue-100 text-electric rounded-xl flex items-center justify-center">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"></path>
                  </svg>
                </div>
                <span className="text-xs font-medium text-blue-600 bg-blue-100 px-2 py-1 rounded-full">Live</span>
              </div>
              <div className="text-3xl font-bold text-navy mb-1">{orders.filter(o => o.status !== 'Delivered' && o.status !== 'Rejected').length}</div>
              <div className="text-sm text-slate-600">Active Shipments</div>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-green-100 text-green-600 rounded-xl flex items-center justify-center">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"></path>
                  </svg>
                </div>
                <span className="text-xs font-medium text-green-600 bg-green-100 px-2 py-1 rounded-full">Total</span>
              </div>
              <div className="text-3xl font-bold text-navy mb-1">{users.filter(u => u.role === 'driver').length}</div>
              <div className="text-sm text-slate-600">Registered Drivers</div>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-purple-100 text-purple-600 rounded-xl flex items-center justify-center">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
                  </svg>
                </div>
                <span className="text-xs font-medium text-purple-600 bg-purple-100 px-2 py-1 rounded-full">Total</span>
              </div>
              <div className="text-3xl font-bold text-navy mb-1">{users.length}</div>
              <div className="text-sm text-slate-600">Total Users</div>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 bg-orange-100 text-orange-600 rounded-xl flex items-center justify-center">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"></path>
                  </svg>
                </div>
                <span className="text-xs font-medium text-orange-600 bg-orange-100 px-2 py-1 rounded-full">Fleet</span>
              </div>
              <div className="text-3xl font-bold text-navy mb-1">{vehicles.length}</div>
              <div className="text-sm text-slate-600">Active Vehicles</div>
            </div>
          </div>

          {/* Dynamic Data Lists */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            {/* System Users List */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-navy">System Users</h2>
                <span className="text-xs bg-slate-100 text-slate-600 px-3 py-1 rounded-full font-bold">{users.length} Total</span>
              </div>
              <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto pr-2">
                {users.length === 0 ? (
                  <div className="text-center text-slate-400 py-8 text-sm">No users found.</div>
                ) : users.map(user => (
                  <div key={user._id} className="py-3 flex items-center justify-between hover:bg-slate-50 transition-colors rounded px-2">
                    <div>
                      <div className="font-bold text-sm text-navy">{user.firstName} {user.lastName}</div>
                      <div className="text-xs text-slate-500">{user.email} • {user.phone}</div>
                    </div>
                    <span className={`text-[10px] px-2 py-1 rounded-full font-bold uppercase ${
                      user.role === 'admin' ? 'bg-red-100 text-red-700' :
                      user.role === 'manager' ? 'bg-purple-100 text-purple-700' :
                      user.role === 'driver' ? 'bg-green-100 text-green-700' :
                      'bg-blue-100 text-blue-700'
                    }`}>
                      {user.role}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Active Shipments List */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-navy">Ongoing Shipments</h2>
                <span className="text-xs bg-blue-100 text-blue-700 px-3 py-1 rounded-full font-bold">
                  {orders.filter(o => o.status !== 'Delivered' && o.status !== 'Rejected').length} Active
                </span>
              </div>
              <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto pr-2">
                {orders.filter(o => o.status !== 'Delivered' && o.status !== 'Rejected').length === 0 ? (
                  <div className="text-center text-slate-400 py-8 text-sm">No active shipments found.</div>
                ) : orders.filter(o => o.status !== 'Delivered' && o.status !== 'Rejected').map(o => (
                  <div key={o._id} className="py-3 flex flex-col justify-center hover:bg-slate-50 transition-colors rounded px-2">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono font-bold text-sm text-navy">{o.orderId}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                        o.status === 'In Transit' ? 'bg-blue-100 text-blue-700' : 
                        o.status === 'Picked Up' ? 'bg-orange-100 text-orange-700' : 
                        'bg-yellow-100 text-yellow-700'
                      }`}>
                        {o.status}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500">
                      {o.type === 'ocean-freight' ? `${o.details?.originPort} → ${o.details?.destinationPort}` : 
                       o.type === 'last-mile' ? `${o.details?.pickupAddress} → ${o.details?.dropoffAddress}` : 
                       o.type === 'warehouse' ? `Space: ${o.details?.spaceRequested} sq ft` : ''}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1">Booked on: {new Date(o.createdAt).toLocaleString()}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Warehouse Fleet Management */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 mb-8">
            <h2 className="text-xl font-bold text-navy mb-2">Warehouse Fleet Management</h2>
            <p className="text-sm text-slate-500 mb-6">Monitor and establish new Smart Warehouses globally.</p>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Add New Warehouse */}
              <div className="bg-slate-50 rounded-xl p-6 border border-slate-100">
                <h3 className="text-lg font-bold text-navy mb-4">Add New Facility</h3>
                <form 
                  onSubmit={async (e) => { 
                    e.preventDefault(); 
                    const form = e.target as HTMLFormElement;
                    const wName = (form.elements.namedItem('wName') as HTMLInputElement).value;
                    const wLoc = (form.elements.namedItem('wLoc') as HTMLInputElement).value;
                    const wCap = parseInt((form.elements.namedItem('wCap') as HTMLInputElement).value, 10);
                    
                    const newWh = {
                      name: wName,
                      address: wLoc,
                      capacity: wCap,
                      coordinates: { lat: 17.3850, lng: 78.4867 }, // Dummy default coordinates
                      operatingHours: { open: "09:00", close: "18:00", days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"] }
                    };
                    
                    try {
                      const res = await fetch('http://localhost:5000/api/warehouse/warehouses', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(newWh)
                      });
                      const data = await res.json();
                      if (data.success) {
                        fetchData();
                        form.reset();
                        showToastNotification('New warehouse facility securely added to the network.');
                      } else {
                        showToastNotification('Failed to add warehouse: ' + data.message);
                      }
                    } catch (err) {
                      console.error('Error adding warehouse:', err);
                      showToastNotification('Error adding warehouse.');
                    }
                  }}
                  className="space-y-4"
                >
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Facility Name</label>
                    <input name="wName" type="text" required className="block w-full px-3 py-2 border border-slate-300 rounded-lg shadow-sm focus:ring-electric focus:border-electric sm:text-sm" placeholder="e.g. Hyderabad Main Hub" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Location</label>
                    <input name="wLoc" type="text" required className="block w-full px-3 py-2 border border-slate-300 rounded-lg shadow-sm focus:ring-electric focus:border-electric sm:text-sm" placeholder="e.g. Hyderabad, TS" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Total Capacity (sq ft)</label>
                    <input name="wCap" type="number" required min="1000" className="block w-full px-3 py-2 border border-slate-300 rounded-lg shadow-sm focus:ring-electric focus:border-electric sm:text-sm" placeholder="50000" />
                  </div>
                  <button type="submit" className="w-full py-2 px-4 rounded-lg text-sm font-bold text-white bg-green-600 hover:bg-green-700 transition-colors">
                    Establish Facility
                  </button>
                </form>
              </div>

              {/* Active Warehouses List */}
              <div className="bg-white rounded-xl border border-slate-100 overflow-hidden">
                <div className="bg-slate-50 px-4 py-3 border-b border-slate-100 font-bold text-sm text-slate-700">
                  Active Facilities Grid
                </div>
                <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                  {warehouses.map((wh) => {
                    const availableSpace = Math.floor(wh.capacity * (1 - wh.currentUtilization / 100));
                    return (
                    <div key={wh._id} className="p-4 hover:bg-slate-50 transition-colors">
                      <div className="flex justify-between items-start mb-1">
                        <div className="font-bold text-navy text-sm">{wh.name}</div>
                        <span className="text-xs font-mono bg-slate-200 text-slate-600 px-2 py-0.5 rounded">{wh._id.substring(0, 8)}</span>
                      </div>
                      <div className="text-xs text-slate-500 mb-3">{wh.address}</div>
                      
                      <div className="w-full bg-slate-200 rounded-full h-1.5 mb-1.5">
                        <div className="bg-electric h-1.5 rounded-full" style={{ width: `${wh.currentUtilization}%` }}></div>
                      </div>
                      <div className="flex justify-between text-xs font-medium">
                        <span className="text-electric">{availableSpace.toLocaleString()} sq ft free</span>
                        <span className="text-slate-500">{wh.capacity.toLocaleString()} total</span>
                      </div>
                    </div>
                  )})}
                </div>
              </div>
            </div>
          </div>


        </div>
      </main>

      {/* Toast Notification */}
      {showToast && (
        <div className="fixed bottom-4 right-4 bg-navy text-white px-6 py-4 rounded-xl shadow-xl flex items-center gap-3 transform transition-all duration-300 translate-y-0 opacity-100">
          <svg className="w-6 h-6 text-electric" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
          </svg>
          <div>
            <div className="font-semibold">System Alert</div>
            <div className="text-sm text-slate-300">{toastMessage}</div>
          </div>
        </div>
      )}
    </div>
  );
};
