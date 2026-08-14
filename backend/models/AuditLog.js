const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  kit_id: { type: String, required: true, trim: true },
  allocated_to_child_id: { type: String, required: true, trim: true },
  child_name: { type: String, trim: true },
  distributed_by_worker_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  distributed_by_worker_name: { type: String, trim: true, default:"" },
  item_name: { type: String, required: true, trim: true },
  quantity_given_kg: { type: Number, required: true, min: 0 },
  timestamp: { type: Date, default: Date.now },
  checksum: { type: String, required: true, trim: true },
  center_code: { type: String, required: true, trim: true },
}, { timestamps: true });

module.exports = mongoose.model('AuditLog', auditLogSchema);
