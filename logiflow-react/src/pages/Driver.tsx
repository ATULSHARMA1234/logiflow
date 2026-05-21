import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';

const API = 'http://localhost:5000/api';

interface RouteData { routeId: string; status: string; totalDistanceKm: number; estimatedDurationMin: number; waypoints: Waypoint[]; vehicleId: any; shipmentIds: any[] }
interface Waypoint { order: number; address: string; type: string; completed: boolean; shipmentId: string }
interface ShipmentData { _id: string; trackingNumber: string; origin: string; destination: string; status: string; currentLocation: string }

export const Driver: React.FC = () => {
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const isPending = searchParams.get('status') === 'pending';
  const needsRegistration = searchParams.get('status') === 'needs_registration';

  const [routes, setRoutes] = useState<RouteData[]>([]);
  const [shipments, setShipments] = useState<ShipmentData[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  useEffect(() => { if (!needsRegistration && !isPending) loadData(); else setLoading(false); }, [needsRegistration, isPending]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [rRes, sRes] = await Promise.all([
        fetch(`${API}/dispatch?status=active`).then(r => r.json()).catch(() => ({ data: [] })),
        fetch(`${API}/shipments`).then(r => r.json()).catch(() => ({ data: [] })),
      ]);
      setRoutes(rRes.data || []);
      setShipments(sRes.data || []);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const notify = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 4000); };

  const completeWaypoint = async (routeId: string, wpIndex: number) => {
    try {
      const res = await fetch(`${API}/dispatch/${routeId}/waypoints/${wpIndex}/complete`, { method: 'PUT', headers: { 'Content-Type': 'application/json' } });
      const data = await res.json();
      if (data.success) { notify(`Waypoint ${wpIndex + 1} completed!`); loadData(); }
      else notify('Error: ' + data.message);
    } catch { notify('Server error'); }
  };

  const updateShipmentStatus = async (trackingNumber: string, status: string) => {
    try {
      const res = await fetch(`${API}/shipments/${trackingNumber}/status`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status, location: 'Driver location' }) });
      const data = await res.json();
      if (data.success) { notify(`Status updated to "${status}"`); loadData(); }
      else notify('Error: ' + data.message);
    } catch { notify('Server error'); }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {toast && <div className="fixed top-4 right-4 z-50 bg-slate-900 text-white px-6 py-3 rounded-xl shadow-2xl text-sm font-medium">{toast}</div>}

      <header className="bg-white border-b border-slate-200">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/" className="text-2xl font-bold text-navy flex items-center gap-2">
            <svg className="w-8 h-8 text-electric" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
            LogiFlow Driver
          </Link>
          {!needsRegistration && !isPending && <button onClick={loadData} className="px-4 py-2 border border-slate-200 rounded-xl text-sm font-medium hover:bg-slate-50">↻ Refresh</button>}
        </div>
      </header>

      <main className="container mx-auto px-6 py-8">
        {needsRegistration ? (
          <div className="bg-white rounded-2xl p-8 shadow-sm border border-slate-200 max-w-3xl mx-auto">
            <h2 className="text-2xl font-bold text-navy mb-2">Vehicle & Document Registration</h2>
            <p className="text-slate-500 mb-8">Submit your documents for verification before receiving orders.</p>
            <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); window.location.href='/driver?status=pending'; }}>
              <div className="grid grid-cols-2 gap-4">
                {['Aadhaar Card','Driver License','Registration Certificate (RC)','Vehicle Insurance','PUC Certificate'].map((doc,i) => (
                  <div key={i} className={`border-2 border-dashed border-slate-200 rounded-xl p-4 text-center hover:border-electric transition-colors cursor-pointer bg-slate-50 ${i===4?'col-span-2':''}`}>
                    <div className="text-sm font-bold text-slate-700">{doc}</div>
                    <div className="text-xs text-slate-500 mt-1">Upload PDF / Image</div>
                  </div>
                ))}
              </div>
              <button type="submit" className="w-full py-4 bg-electric text-white rounded-xl font-bold hover:bg-blue-700">Submit for Verification</button>
            </form>
          </div>
        ) : isPending ? (
          <div className="bg-amber-50 rounded-2xl p-12 shadow-sm border border-amber-200 text-center max-w-2xl mx-auto">
            <div className="w-20 h-20 bg-amber-100 text-amber-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path></svg>
            </div>
            <h2 className="text-3xl font-black text-amber-800 mb-4">Account Locked</h2>
            <p className="text-lg text-amber-700 font-medium mb-6">Your documents are under review. Once verified, you can start accepting orders.</p>
            <div className="inline-block bg-amber-100 text-amber-800 font-bold px-4 py-2 rounded-lg text-sm">Status: Pending Verification</div>
          </div>
        ) : loading ? (
          <div className="text-center py-20"><div className="w-10 h-10 border-4 border-electric border-t-transparent rounded-full animate-spin mx-auto"></div></div>
        ) : (
          <>
            <h1 className="text-3xl font-black text-navy mb-2">Driver Dashboard</h1>
            <p className="text-slate-500 mb-8">Your assigned routes and deliveries</p>

            {/* Active Routes */}
            {routes.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 shadow-sm border border-slate-200 text-center mb-8">
                <div className="text-4xl mb-3">📭</div>
                <h3 className="text-xl font-bold text-navy mb-2">No Active Routes</h3>
                <p className="text-slate-500">You have no routes assigned. A dispatcher will assign you soon.</p>
              </div>
            ) : routes.map(route => (
              <div key={route.routeId} className="bg-white rounded-2xl shadow-sm border border-slate-200 mb-6 overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <span className="font-mono font-bold text-navy">{route.routeId}</span>
                    <span className={`ml-3 text-xs px-2 py-0.5 rounded-full font-bold ${route.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>{route.status}</span>
                  </div>
                  <div className="text-xs text-slate-500">{route.totalDistanceKm} km · ~{route.estimatedDurationMin} min</div>
                </div>
                <div className="p-6">
                  <h3 className="text-sm font-bold text-slate-600 uppercase tracking-wide mb-4">Waypoints</h3>
                  <div className="space-y-3">
                    {route.waypoints.map((wp, i) => (
                      <div key={i} className={`flex items-center justify-between p-4 rounded-xl border-2 transition-all ${wp.completed ? 'bg-green-50 border-green-200' : 'bg-slate-50 border-slate-200'}`}>
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${wp.completed ? 'bg-green-500 text-white' : 'bg-slate-200 text-slate-600'}`}>{wp.completed ? '✓' : i + 1}</div>
                          <div>
                            <div className="font-bold text-sm text-navy">{wp.address || `Stop ${i + 1}`}</div>
                            <div className="text-xs text-slate-500">{wp.type === 'pickup' ? '📦 Pickup' : '🏠 Delivery'}</div>
                          </div>
                        </div>
                        {!wp.completed && (
                          <button onClick={() => completeWaypoint(route.routeId, i)} className="px-4 py-2 bg-electric text-white rounded-lg text-xs font-bold hover:bg-blue-700 transition-colors">
                            Mark Done
                          </button>
                        )}
                        {wp.completed && <span className="text-xs text-green-600 font-bold">Completed ✓</span>}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}

            {/* My Shipments */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100">
                <h2 className="text-lg font-bold text-navy">All Shipments</h2>
              </div>
              <div className="divide-y divide-slate-50 max-h-80 overflow-y-auto">
                {shipments.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 text-sm">No shipments found</div>
                ) : shipments.map(s => (
                  <div key={s._id} className="px-6 py-3 flex items-center justify-between">
                    <div>
                      <span className="font-mono font-bold text-sm text-navy">{s.trackingNumber}</span>
                      <div className="text-xs text-slate-500">{s.origin} → {s.destination}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${s.status === 'delivered' ? 'bg-green-100 text-green-700' : s.status === 'in_transit' ? 'bg-blue-100 text-blue-700' : 'bg-yellow-100 text-yellow-700'}`}>{s.status}</span>
                      {s.status === 'picked_up' && <button onClick={() => updateShipmentStatus(s.trackingNumber, 'in_transit')} className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded font-bold hover:bg-blue-200">→ Transit</button>}
                      {s.status === 'in_transit' && <button onClick={() => updateShipmentStatus(s.trackingNumber, 'out_for_delivery')} className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded font-bold hover:bg-purple-200">→ Out</button>}
                      {s.status === 'out_for_delivery' && <button onClick={() => updateShipmentStatus(s.trackingNumber, 'delivered')} className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded font-bold hover:bg-green-200">→ Delivered</button>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
};
