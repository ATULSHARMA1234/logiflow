import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../utils/api';

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: string;
}

interface WarehouseStats {
  total: number;
  totalCapacity: number;
  averageUtilization: number;
  available: number;
}

export const Dashboard: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [warehouseStats, setWarehouseStats] = useState<WarehouseStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'orders' | 'profile'>('overview');
  const [orders, setOrders] = useState<any[]>([]);
  
  // Profile editing state
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({ firstName: '', lastName: '', phone: '' });

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    const userData = localStorage.getItem('user');
    
    if (!token || !userData) {
      window.location.href = '/';
      return;
    }

    try {
      const parsedUser = JSON.parse(userData);
      setUser(parsedUser);
      setProfileForm({ 
        firstName: parsedUser.firstName || '', 
        lastName: parsedUser.lastName || '', 
        phone: parsedUser.phone || '' 
      });
      loadDashboardData();
    } catch (error) {
      console.error('Error parsing user data:', error);
      window.location.href = '/';
    }
  }, []);

  const loadDashboardData = async () => {
    try {
      const token = localStorage.getItem('authToken');
      const warehouseResponse = await fetch('http://localhost:5000/api/warehouse/warehouses/stats', {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (warehouseResponse.ok) {
        const warehouseData = await warehouseResponse.json();
        setWarehouseStats(warehouseData.data);
      }

      // Fetch user's orders
      const ordersRes = await api.getOrders();
      if (ordersRes.success) {
        setOrders(ordersRes.data);
      }

      // Fetch full profile
      const profileRes = await api.getProfile();
      if (profileRes.success) {
        const fullUser = profileRes.data;
        setUser(fullUser);
        setProfileForm({ 
          firstName: fullUser.firstName || '', 
          lastName: fullUser.lastName || '', 
          phone: fullUser.phone || '' 
        });
      }

    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    window.location.href = '/';
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.updateProfile(profileForm);
      if (res.success) {
        setUser(res.data);
        localStorage.setItem('user', JSON.stringify(res.data));
        setEditingProfile(false);
      } else {
        window.alert(res.message || 'Failed to update profile');
      }
    } catch (err) {
      console.error(err);
      window.alert('Error updating profile');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-electric mx-auto mb-4"></div>
          <p className="text-slate-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pt-24">
      {/* Main Content */}
      <main className="container mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-navy mb-2">
            Welcome back, {user?.firstName}! 
          </h1>
          <p className="text-slate-600">
            Manage your logistics operations and profile.
          </p>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 mb-8">
          <button 
            className={`px-6 py-3 font-medium text-sm transition-colors ${activeTab === 'overview' ? 'border-b-2 border-electric text-electric' : 'text-slate-500 hover:text-slate-700'}`}
            onClick={() => setActiveTab('overview')}
          >
            Overview
          </button>
          <button 
            className={`px-6 py-3 font-medium text-sm transition-colors ${activeTab === 'orders' ? 'border-b-2 border-electric text-electric' : 'text-slate-500 hover:text-slate-700'}`}
            onClick={() => setActiveTab('orders')}
          >
            Order History
          </button>
          <button 
            className={`px-6 py-3 font-medium text-sm transition-colors ${activeTab === 'profile' ? 'border-b-2 border-electric text-electric' : 'text-slate-500 hover:text-slate-700'}`}
            onClick={() => setActiveTab('profile')}
          >
            Profile
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {/* Warehouse Stats */}
              <div className="bg-white rounded-xl shadow-sm p-6 border border-slate-200">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path>
                    </svg>
                  </div>
                  <span className="text-sm text-slate-500">Warehouses</span>
                </div>
                <h3 className="text-2xl font-bold text-navy mb-1">{warehouseStats?.total || 0}</h3>
                <p className="text-sm text-slate-600">Total Facilities</p>
                <div className="mt-3">
                  <div className="text-xs text-slate-600">
                    Avg Utilization: {warehouseStats?.averageUtilization?.toFixed(1) || 0}%
                  </div>
                  <div className="text-xs text-green-600">
                    Available: {warehouseStats?.available || 0}
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="bg-white rounded-xl shadow-sm p-6 border border-slate-200">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path>
                    </svg>
                  </div>
                  <span className="text-sm text-slate-500">Actions</span>
                </div>
                <h3 className="text-lg font-bold text-navy mb-3">Quick Actions</h3>
                <div className="space-y-2">
                  <Link to="/book-warehouse" className="block w-full text-center px-3 py-2 bg-electric hover:bg-blue-700 text-white text-sm rounded-lg transition-colors">
                    Book Warehouse
                  </Link>
                  <Link to="/book-ocean-freight" className="block w-full text-center px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm rounded-lg transition-colors">
                    Ocean Freight
                  </Link>
                  <Link to="/book-last-mile" className="block w-full text-center px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm rounded-lg transition-colors">
                    Last Mile Delivery
                  </Link>
                </div>
              </div>

              {/* Recent Activity */}
              <div className="bg-white rounded-xl shadow-sm p-6 border border-slate-200">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                    </svg>
                  </div>
                  <span className="text-sm text-slate-500">Activity</span>
                </div>
                <h3 className="text-lg font-bold text-navy mb-3">Recent Orders</h3>
                <div className="space-y-2 text-sm">
                  {orders.slice(0, 3).map(order => (
                    <div key={order._id} className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <div className={`w-2 h-2 rounded-full ${order.status === 'Pending' ? 'bg-orange-500' : 'bg-green-500'}`}></div>
                        <span className="text-slate-600 font-medium">{order.type}</span>
                      </div>
                      <span className="text-xs text-slate-400">{new Date(order.createdAt).toLocaleDateString()}</span>
                    </div>
                  ))}
                  {orders.length === 0 && <span className="text-slate-500 text-xs">No recent orders</span>}
                </div>
              </div>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2">
                <div className="bg-white rounded-xl shadow-sm p-6 border border-slate-200">
                  <h2 className="text-xl font-bold text-navy mb-4">Logistics Services</h2>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Link to="/book-warehouse" className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-6 text-center hover:shadow-lg transition-all group">
                      <div className="w-12 h-12 bg-green-500 text-white rounded-lg flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"></path>
                        </svg>
                      </div>
                      <h3 className="font-semibold text-navy mb-1">Smart Warehousing</h3>
                      <p className="text-sm text-slate-600">Book warehouse space for your inventory</p>
                    </Link>
                    <Link to="/book-ocean-freight" className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-6 text-center hover:shadow-lg transition-all group">
                      <div className="w-12 h-12 bg-blue-500 text-white rounded-lg flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"></path>
                        </svg>
                      </div>
                      <h3 className="font-semibold text-navy mb-1">Ocean Freight</h3>
                      <p className="text-sm text-slate-600">International shipping solutions</p>
                    </Link>
                    <Link to="/book-last-mile" className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-6 text-center hover:shadow-lg transition-all group">
                      <div className="w-12 h-12 bg-purple-500 text-white rounded-lg flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                        </svg>
                      </div>
                      <h3 className="font-semibold text-navy mb-1">Last Mile Delivery</h3>
                      <p className="text-sm text-slate-600">Final delivery to your customers</p>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab === 'orders' && (
          <div className="bg-white rounded-xl shadow-sm p-6 border border-slate-200">
            <h2 className="text-xl font-bold text-navy mb-4">My Orders</h2>
            {orders.length === 0 ? (
              <p className="text-slate-500">You haven't placed any orders yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Order ID</th>
                      <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Type</th>
                      <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Date</th>
                      <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">Action</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-slate-200">
                    {orders.map((order) => (
                      <tr key={order._id}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-navy">{order.orderId}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600 capitalize">{order.type}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600">
                          {new Date(order.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${
                            order.status === 'Pending' ? 'bg-orange-100 text-orange-800' :
                            order.status === 'Confirmed' ? 'bg-blue-100 text-blue-800' :
                            order.status === 'Picked Up' ? 'bg-yellow-100 text-yellow-800' :
                            order.status === 'Delivered' ? 'bg-green-100 text-green-800' :
                            'bg-slate-100 text-slate-800'
                          }`}>
                            {order.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          {(order.status === 'Confirmed' || order.status === 'Picked Up' || order.status === 'In Transit' || order.status === 'Delivered') ? (
                            <Link to={`/customer?tracking=${order.orderId}`} className="text-electric hover:underline">Track</Link>
                          ) : (
                            <span className="text-slate-400">Awaiting Confirmation</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden max-w-3xl">
            <div className="p-8">
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center space-x-6">
                  <div className="w-24 h-24 bg-electric text-white rounded-full flex items-center justify-center text-4xl font-bold">
                    {user?.firstName?.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-navy">{user?.firstName} {user?.lastName}</h2>
                    <p className="text-slate-500">{user?.email}</p>
                    <span className="inline-block mt-2 px-3 py-1 bg-slate-100 text-slate-700 rounded-full text-xs font-semibold capitalize">
                      {user?.role} Account
                    </span>
                  </div>
                </div>
                {!editingProfile && (
                  <button 
                    onClick={() => setEditingProfile(true)}
                    className="px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    Edit Profile
                  </button>
                )}
              </div>

              {editingProfile ? (
                <form onSubmit={handleProfileSave} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">First Name</label>
                      <input 
                        type="text" 
                        required
                        value={profileForm.firstName}
                        onChange={e => setProfileForm({...profileForm, firstName: e.target.value})}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-electric focus:border-electric"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Last Name</label>
                      <input 
                        type="text" 
                        required
                        value={profileForm.lastName}
                        onChange={e => setProfileForm({...profileForm, lastName: e.target.value})}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-electric focus:border-electric"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-slate-700 mb-2">Phone Number</label>
                      <input 
                        type="text" 
                        value={profileForm.phone}
                        onChange={e => setProfileForm({...profileForm, phone: e.target.value})}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-electric focus:border-electric"
                      />
                    </div>
                  </div>
                  <div className="flex space-x-4 pt-4 border-t border-slate-100">
                    <button 
                      type="submit"
                      className="px-6 py-3 bg-electric text-white font-bold rounded-xl hover:bg-blue-700 transition-colors"
                    >
                      Save Changes
                    </button>
                    <button 
                      type="button"
                      onClick={() => {
                        setEditingProfile(false);
                        setProfileForm({ firstName: user?.firstName || '', lastName: user?.lastName || '', phone: user?.phone || '' });
                      }}
                      className="px-6 py-3 border border-slate-300 text-slate-700 font-medium rounded-xl hover:bg-slate-50 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-6 pt-4 border-t border-slate-100">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <p className="text-sm text-slate-500 mb-1">First Name</p>
                      <p className="font-medium text-navy">{user?.firstName}</p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-500 mb-1">Last Name</p>
                      <p className="font-medium text-navy">{user?.lastName}</p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-500 mb-1">Email Address</p>
                      <p className="font-medium text-navy">{user?.email}</p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-500 mb-1">Phone Number</p>
                      <p className="font-medium text-navy">{user?.phone || 'Not provided'}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
