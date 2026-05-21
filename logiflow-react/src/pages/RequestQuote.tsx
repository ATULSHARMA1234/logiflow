import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const API = 'http://localhost:5000/api';

interface QuoteResult {
  quoteId: string;
  distanceKm: number;
  estimatedCost: number;
  breakdown: {
    baseFee: number;
    distanceCharge: number;
    weightSurcharge: number;
    priorityMultiplier: number;
    tax: number;
  };
  expiresAt: string;
}

interface ConversionResult {
  trackingNumber: string;
  status: string;
  origin: string;
  destination: string;
  estimatedDelivery: string;
}

export const RequestQuote: React.FC = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState<'form' | 'result' | 'confirmed'>('form');
  const [loading, setLoading] = useState(false);
  const [quote, setQuote] = useState<QuoteResult | null>(null);
  const [shipment, setShipment] = useState<ConversionResult | null>(null);
  const [error, setError] = useState('');

  const handleQuoteRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const form = e.target as HTMLFormElement;
    const originAddr = (form.elements.namedItem('originAddress') as HTMLInputElement).value;
    const destAddr = (form.elements.namedItem('destAddress') as HTMLInputElement).value;
    const weight = Number((form.elements.namedItem('weight') as HTMLInputElement).value);
    const length = Number((form.elements.namedItem('length') as HTMLInputElement).value);
    const width = Number((form.elements.namedItem('width') as HTMLInputElement).value);
    const height = Number((form.elements.namedItem('height') as HTMLInputElement).value);
    const priority = (form.elements.namedItem('priority') as HTMLSelectElement).value;

    try {
      const res = await fetch(`${API}/quotes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          origin: { address: originAddr, lat: 19.076, lng: 72.877 },
          destination: { address: destAddr, lat: 28.613, lng: 77.209 },
          weight,
          dimensions: { length, width, height },
          priority,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setQuote(data.data);
        setStep('result');
      } else {
        setError(data.message || 'Failed to generate quote');
      }
    } catch {
      setError('Failed to connect to server');
    }
    setLoading(false);
  };

  const handleAcceptQuote = async () => {
    if (!quote) return;
    setLoading(true);
    setError('');

    try {
      const res = await fetch(`${API}/quotes/${quote.quoteId}/accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (data.success) {
        setShipment(data.data.shipment);
        setStep('confirmed');
      } else {
        setError(data.message || 'Failed to accept quote');
      }
    } catch {
      setError('Failed to connect to server');
    }
    setLoading(false);
  };

  // ─── STEP 3: Order Confirmed ──────────────────────────
  if (step === 'confirmed' && shipment) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-3xl p-12 shadow-xl border border-slate-100 max-w-lg text-center">
          <div className="w-20 h-20 bg-green-100 text-green-500 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
          </div>
          <h2 className="text-3xl font-bold text-navy mb-2">Shipment Created!</h2>
          <p className="text-slate-600 mb-6">Your quote has been converted into a live shipment order. A dispatcher will assign it to a route shortly.</p>

          <div className="bg-slate-50 rounded-2xl p-5 text-left mb-6 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Tracking Number</span>
              <span className="font-mono font-bold text-electric">{shipment.trackingNumber}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Status</span>
              <span className="font-medium text-green-600">{shipment.status}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Route</span>
              <span className="text-slate-700">{shipment.origin} → {shipment.destination}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Est. Delivery</span>
              <span className="text-slate-700">{new Date(shipment.estimatedDelivery).toLocaleDateString()}</span>
            </div>
          </div>

          <div className="flex gap-3">
            <button onClick={() => navigate('/customer')} className="flex-1 px-4 py-3 bg-electric text-white rounded-xl font-bold hover:bg-blue-700 transition-colors">
              Track Shipment
            </button>
            <button onClick={() => { setStep('form'); setQuote(null); }} className="flex-1 px-4 py-3 border border-slate-200 rounded-xl font-bold text-slate-600 hover:bg-slate-50 transition-colors">
              New Quote
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ─── STEP 2: Quote Result ─────────────────────────────
  if (step === 'result' && quote) {
    return (
      <div className="min-h-screen bg-slate-50 py-12 px-6">
        <div className="max-w-2xl mx-auto">
          <div className="mb-6">
            <button onClick={() => setStep('form')} className="text-sm font-bold text-slate-500 hover:text-electric flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path></svg>
              Modify Quote
            </button>
          </div>

          <div className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden">
            <div className="bg-gradient-to-r from-electric to-blue-700 p-8 text-white">
              <p className="text-blue-200 text-sm font-bold mb-1">YOUR INSTANT QUOTE</p>
              <div className="text-5xl font-black">₹{quote.estimatedCost.toLocaleString()}</div>
              <p className="text-blue-200 text-sm mt-2">Quote ID: {quote.quoteId} · Valid for 7 days</p>
            </div>

            <div className="p-8">
              {error && (
                <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">{error}</div>
              )}

              <h3 className="text-sm font-bold text-navy mb-4 uppercase tracking-wide">Cost Breakdown</h3>
              <div className="space-y-3 mb-8">
                {[
                  { label: 'Base Fee', value: quote.breakdown.baseFee },
                  { label: `Distance (${quote.distanceKm} km × ₹10/km)`, value: quote.breakdown.distanceCharge },
                  { label: 'Weight Surcharge', value: quote.breakdown.weightSurcharge },
                  { label: `Priority Multiplier`, value: `×${quote.breakdown.priorityMultiplier}` },
                  { label: 'GST (18%)', value: quote.breakdown.tax },
                ].map((item, i) => (
                  <div key={i} className="flex justify-between text-sm border-b border-slate-50 pb-2">
                    <span className="text-slate-500">{item.label}</span>
                    <span className="font-medium text-slate-700">{typeof item.value === 'number' ? `₹${item.value.toLocaleString()}` : item.value}</span>
                  </div>
                ))}
                <div className="flex justify-between text-lg font-bold pt-2">
                  <span className="text-navy">Total</span>
                  <span className="text-electric">₹{quote.estimatedCost.toLocaleString()}</span>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={handleAcceptQuote}
                  disabled={loading}
                  className="flex-1 py-4 bg-green-600 text-white rounded-xl font-bold text-lg hover:bg-green-700 transition-colors disabled:opacity-50 shadow-lg hover:shadow-xl"
                >
                  {loading ? 'Processing...' : '✓ Accept Quote & Create Order'}
                </button>
              </div>
              <p className="text-xs text-slate-400 text-center mt-3">Accepting will create a formal shipment request</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ─── STEP 1: Quote Request Form ───────────────────────
  return (
    <div className="min-h-screen bg-slate-50 py-12 px-6">
      <div className="max-w-3xl mx-auto">
        <div className="mb-8">
          <Link to="/customer" className="text-sm font-bold text-slate-500 hover:text-electric flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path></svg>
            Back to Dashboard
          </Link>
        </div>

        <div className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden">
          <div className="bg-gradient-to-r from-navy to-slate-800 p-8 text-white">
            <h1 className="text-3xl font-black mb-2">Get Instant Quote</h1>
            <p className="text-blue-200">Enter shipment details for an instant price estimate</p>
          </div>

          <div className="p-8">
            {error && (
              <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">{error}</div>
            )}

            <form onSubmit={handleQuoteRequest} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-navy mb-2">Origin City / Address</label>
                  <input name="originAddress" type="text" required placeholder="e.g. Mumbai, MH" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-electric focus:border-electric" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-navy mb-2">Destination City / Address</label>
                  <input name="destAddress" type="text" required placeholder="e.g. Delhi, DL" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-electric focus:border-electric" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-navy mb-2">Package Weight (kg)</label>
                <input name="weight" type="number" required min="1" placeholder="250" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-electric focus:border-electric" />
              </div>

              <div>
                <label className="block text-sm font-bold text-navy mb-2">Package Dimensions (cm)</label>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <input name="length" type="number" required min="1" placeholder="Length" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-electric focus:border-electric" />
                  </div>
                  <div>
                    <input name="width" type="number" required min="1" placeholder="Width" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-electric focus:border-electric" />
                  </div>
                  <div>
                    <input name="height" type="number" required min="1" placeholder="Height" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-electric focus:border-electric" />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-navy mb-2">Priority Level</label>
                <select name="priority" required className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-electric focus:border-electric">
                  <option value="low">Low (×0.9 discount)</option>
                  <option value="medium" selected>Medium (Standard)</option>
                  <option value="high">High (×1.5)</option>
                  <option value="urgent">Urgent (×2.0)</option>
                </select>
              </div>

              <button type="submit" disabled={loading} className="w-full py-4 bg-electric text-white rounded-xl font-bold text-lg hover:bg-blue-700 transition-colors disabled:opacity-50 shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all">
                {loading ? 'Calculating...' : 'Get Instant Quote →'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
