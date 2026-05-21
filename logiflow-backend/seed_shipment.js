const mongoose = require('mongoose');

async function seed() {
  await mongoose.connect('mongodb://localhost:27017/logiflow');
  
  const ShipmentSchema = new mongoose.Schema({
    trackingNumber: { type: String, required: true, unique: true },
    sender: { type: String, required: true },
    recipient: { type: String, required: true },
    status: { type: String, required: true, default: 'Pending' },
    origin: { type: String, required: true },
    destination: { type: String, required: true },
    currentLocation: { type: String, required: true },
    estimatedDelivery: { type: Date, required: true },
    progress: { type: Number, required: true, default: 0 },
    updates: [
      {
        time: { type: Date, default: Date.now },
        location: { type: String, required: true },
        status: { type: String, required: true }
      }
    ]
  }, { timestamps: true });
  
  // Use models safely if already defined
  const Shipment = mongoose.models.Shipment || mongoose.model('Shipment', ShipmentSchema);
  
  const mockShipment = {
    trackingNumber: 'SHP-001',
    sender: 'Acme Corp',
    recipient: 'John Doe',
    status: 'In Transit',
    origin: 'Mumbai',
    destination: 'Bangalore',
    currentLocation: 'Pune Hub',
    estimatedDelivery: new Date(Date.now() + 86400000 * 2), // +2 days
    progress: 45,
    updates: [
      { time: new Date(Date.now() - 86400000 * 2), location: 'Mumbai HQ', status: 'Package picked up' },
      { time: new Date(Date.now() - 86400000), location: 'Navi Mumbai', status: 'Dispatched to Pune' },
      { time: new Date(), location: 'Pune Hub', status: 'In Transit' }
    ]
  };
  
  // upsert
  await Shipment.findOneAndUpdate({ trackingNumber: mockShipment.trackingNumber }, mockShipment, { upsert: true });
  console.log('Seeded SHP-001 successfully');
  
  await mongoose.disconnect();
}

seed().catch(console.error);
