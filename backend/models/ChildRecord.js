const mongoose = require('mongoose');

const childRecordSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  age: { type: Number, required: true },
  weight: { type: Number, required: true },
  height: { type: Number, required: true },
  healthStatus: { type: String, enum: ['SAM', 'MAM', 'Healthy'], required: true },
  center_code: { type: String, trim: true },
  district: { type: String, trim: true },
  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  recordedByName: { type: String, trim: true },
  createdAt: { type: Date, default: Date.now },
  isSynced: { type: Boolean, default: false },
});

module.exports = mongoose.model('ChildRecord', childRecordSchema);
