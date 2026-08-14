const express = require('express');
const {
  distributeInventory,
  getAuditReport,
  getLeakageAlerts,
  getInventoryDashboard,
  getCheckerDashboard,
} = require('../controllers/auditController');
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/auth');

const router = express.Router();

router.post('/inventory/distribute', auth, distributeInventory);
router.post('/inventory/stock', auth, requireRole(['admin_officer']), async (req, res) => {
  try {
    const Inventory = require('../models/Inventory');
    const { item_name, center_code, batch_number, quantity_received_kg, available_stock_kg, manufacture_date, expiry_date, status, notes } = req.body;

    if (!item_name || !center_code || !batch_number || !quantity_received_kg || !available_stock_kg) {
      return res.status(400).json({ message: 'Item, center, batch, and stock values are required.' });
    }

    const payload = {
      item_name,
      center_code,
      batch_number,
      total_received_kg: Number(quantity_received_kg),
      available_stock_kg: Number(available_stock_kg),
      manufacture_date: manufacture_date || null,
      expiry_date: expiry_date || null,
      status: status || 'Available',
      notes: notes || '',
      last_updated: new Date(),
    };

    const inventory = await Inventory.findOneAndUpdate(
      { center_code, item_name, batch_number },
      { $set: payload },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.status(201).json({ message: 'Stock entry saved successfully.', inventory });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});
router.get('/inventory/dashboard', auth, requireRole(['admin_officer']), getInventoryDashboard);
router.get('/inventory/checker', auth, requireRole(['admin_officer']), getCheckerDashboard);
router.get('/inventory/audit-report/:center_code', auth, requireRole(['admin_officer']), getAuditReport);
router.get('/alerts', auth, getLeakageAlerts);

module.exports = router;
