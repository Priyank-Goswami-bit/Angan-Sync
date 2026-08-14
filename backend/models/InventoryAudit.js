const mongoose = require('mongoose');

const inventoryAuditSchema = new mongoose.Schema({
  batchId: { type: String, trim: true },
  itemType: { type: String, trim: true },
  quantityDistributed: { type: Number, default: 0 },
  centerId: { type: String, trim: true },
  childName: { type: String, trim: true },
  childId: { type: String, trim: true },
  kitId: { type: String, trim: true },
  weightKg: { type: Number, default: 0 },
  status: { type: String, enum: ['In-Transit', 'Received', 'Distributed'], default: 'In-Transit' },
  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  recordedByName: { type: String, trim: true },
  lastUpdatedAt: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now },
  isSynced: { type: Boolean, default: false },
});

module.exports = mongoose.model('InventoryAudit', inventoryAuditSchema);
