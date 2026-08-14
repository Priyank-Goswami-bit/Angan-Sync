const mongoose = require('mongoose');

const inventorySchema = new mongoose.Schema({
  item_name: { type: String, required: true, trim: true },
  total_received_kg: { type: Number, required: true, min: 0, default: 0 },
  available_stock_kg: { type: Number, required: true, min: 0, default: 0 },
  center_code: { type: String, required: true, trim: true },
  batch_number: { type:String, trim: true, default: "" },
  last_updated: { type: Date, default: Date.now },
}, { timestamps: true });

module.exports = mongoose.model('Inventory', inventorySchema, 'inventories');
