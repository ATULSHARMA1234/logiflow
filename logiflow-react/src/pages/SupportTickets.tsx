import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

const API = 'http://localhost:5000/api';

interface Ticket {
  ticketId: string;
  subject: string;
  description: string;
  status: string;
  priority: string;
  shipmentId?: { trackingNumber?: string };
  messages: Array<{ senderRole: string; content: string; timestamp: string }>;
  createdAt: string;
}

export const SupportTickets: React.FC = () => {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewTicket, setShowNewTicket] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [creating, setCreating] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    loadTickets();
  }, []);

  const loadTickets = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/tickets`).then(r => r.json());
      setTickets(res.data || []);
    } catch (err) {
      console.error('Failed to load tickets:', err);
    }
    setLoading(false);
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    const form = e.target as HTMLFormElement;
    const subject = (form.elements.namedItem('subject') as HTMLInputElement).value;
    const description = (form.elements.namedItem('description') as HTMLTextAreaElement).value;
    const priority = (form.elements.namedItem('priority') as HTMLSelectElement).value;

    try {
      const res = await fetch(`${API}/tickets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject, description, priority }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`Ticket ${data.data.ticketId} created!`);
        setShowNewTicket(false);
        loadTickets();
      }
    } catch {
      showToast('Failed to create ticket');
    }
    setCreating(false);
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const statusBadge = (status: string) => {
    const colors: Record<string, string> = {
      open: 'bg-orange-100 text-orange-700',
      in_progress: 'bg-blue-100 text-blue-700',
      resolved: 'bg-green-100 text-green-700',
      closed: 'bg-slate-100 text-slate-500',
    };
    return colors[status] || 'bg-slate-100 text-slate-500';
  };

  const priorityBadge = (p: string) => {
    const colors: Record<string, string> = {
      low: 'bg-slate-100 text-slate-600',
      medium: 'bg-blue-100 text-blue-700',
      high: 'bg-orange-100 text-orange-700',
      critical: 'bg-red-100 text-red-700',
    };
    return colors[p] || 'bg-slate-100 text-slate-600';
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {toast && (
        <div className="fixed top-4 right-4 z-50 bg-slate-900 text-white px-6 py-3 rounded-xl shadow-2xl text-sm font-medium">{toast}</div>
      )}

      {/* Header */}
      <div className="bg-white border-b border-slate-200 px-6 py-6">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div>
            <Link to="/customer" className="text-sm text-slate-500 hover:text-electric font-medium mb-2 inline-block">← Back to Dashboard</Link>
            <h1 className="text-3xl font-black text-navy">Support Center</h1>
          </div>
          <button onClick={() => setShowNewTicket(true)} className="px-5 py-2.5 bg-electric text-white rounded-xl font-bold text-sm hover:bg-blue-700 transition-colors shadow-lg">
            + New Ticket
          </button>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-8">
        {loading ? (
          <div className="text-center py-20 text-slate-400">Loading tickets...</div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Ticket List */}
            <div className="lg:col-span-2">
              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100">
                  <h2 className="text-lg font-bold text-navy">My Tickets</h2>
                </div>
                <div className="divide-y divide-slate-50">
                  {tickets.length === 0 ? (
                    <div className="p-12 text-center text-slate-400">
                      <div className="text-4xl mb-3">🎫</div>
                      <p className="font-medium">No support tickets yet</p>
                      <p className="text-sm mt-1">Create a ticket if you need help with a shipment</p>
                    </div>
                  ) : (
                    tickets.map(t => (
                      <div
                        key={t.ticketId}
                        onClick={() => setSelectedTicket(t)}
                        className={`px-6 py-4 cursor-pointer transition-colors ${selectedTicket?.ticketId === t.ticketId ? 'bg-blue-50 border-l-4 border-electric' : 'hover:bg-slate-50 border-l-4 border-transparent'}`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-mono text-xs text-slate-400">{t.ticketId}</span>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${statusBadge(t.status)}`}>{t.status}</span>
                        </div>
                        <div className="font-bold text-sm text-navy">{t.subject}</div>
                        <div className="flex items-center gap-2 mt-2">
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${priorityBadge(t.priority)}`}>{t.priority}</span>
                          <span className="text-xs text-slate-400">{new Date(t.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Ticket Detail or Summary */}
            <div>
              {selectedTicket ? (
                <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                  <div className="px-6 py-4 border-b border-slate-100">
                    <div className="font-mono text-xs text-slate-400 mb-1">{selectedTicket.ticketId}</div>
                    <h3 className="font-bold text-navy">{selectedTicket.subject}</h3>
                  </div>
                  <div className="p-6 space-y-4 max-h-96 overflow-y-auto">
                    {selectedTicket.messages.map((msg, i) => (
                      <div key={i} className={`p-3 rounded-xl text-sm ${msg.senderRole === 'customer' ? 'bg-blue-50 text-blue-900' : 'bg-slate-50 text-slate-700'}`}>
                        <div className="font-bold text-xs mb-1 capitalize">{msg.senderRole}</div>
                        <div>{msg.content}</div>
                        <div className="text-xs text-slate-400 mt-1">{new Date(msg.timestamp).toLocaleString()}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8 text-center text-slate-400">
                  <div className="text-4xl mb-3">📋</div>
                  <p className="font-medium">Select a ticket</p>
                  <p className="text-sm mt-1">Click on a ticket to view details</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* New Ticket Modal */}
      {showNewTicket && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="bg-gradient-to-r from-navy to-slate-800 px-6 py-5 text-white">
              <h3 className="text-xl font-black">New Support Ticket</h3>
              <p className="text-blue-200 text-sm mt-1">Tell us what you need help with</p>
            </div>
            <form onSubmit={handleCreateTicket} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-bold text-navy mb-2">Subject</label>
                <input name="subject" type="text" required placeholder="Brief description of the issue" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block text-sm font-bold text-navy mb-2">Description</label>
                <textarea name="description" required rows={4} placeholder="Provide details about your issue..." className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl resize-none"></textarea>
              </div>
              <div>
                <label className="block text-sm font-bold text-navy mb-2">Priority</label>
                <select name="priority" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <option value="low">Low</option>
                  <option value="medium" selected>Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowNewTicket(false)} className="flex-1 py-3 border border-slate-200 rounded-xl font-bold text-sm text-slate-600 hover:bg-slate-50">
                  Cancel
                </button>
                <button type="submit" disabled={creating} className="flex-1 py-3 bg-electric text-white rounded-xl font-bold text-sm hover:bg-blue-700 disabled:opacity-50">
                  {creating ? 'Creating...' : 'Submit Ticket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
