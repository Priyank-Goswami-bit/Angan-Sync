const express = require('express');
const router = express.Router();
const Inventory = require('../models/Inventory');
const User = require('../models/User');
const { bulkSync, getSummary, getWorkerRecordsForCenter } = require('../controllers/syncController');
const auth = require('../middleware/auth');

router.get('/checker-records', getWorkerRecordsForCenter);

router.post('/add', auth, async (req, res) => {
    try {
        // Accept either snake_case or camelCase field names from clients
        const center_code = req.body.center_code || req.body.centerCode || req.body.center || '';
        const item_name = req.body.item_name || req.body.itemName || req.body.item || '';
        const batch_number = (req.body.batch_number || req.body.batch || req.body.kit_id || req.body.kitId || '').trim();
        const qty = Number(req.body.quantity_received_kg ?? req.body.quantitySend ?? req.body.quantity_received ?? req.body.quantity ?? 0) || 0;

        if (!center_code || !item_name) {
            return res.status(400).json({ success: false, message: 'center_code and item_name are required' });
        }

        let itemStock = await Inventory.findOne({ center_code, item_name });
        if (itemStock) {
            itemStock.total_received_kg = Number(itemStock.total_received_kg) + qty;
            itemStock.available_stock_kg = Number(itemStock.available_stock_kg) + qty;
            itemStock.last_updated = new Date();
            const savedInventory = await itemStock.save();
            try{
                const AuditLog = require('../models/AuditLog');
                const newAudit = new AuditLog({
                    kit_id: batch_number,
                    allocated_to_child_id: req.body.allocated_to_child_id || "",
                    child_name: req.body.child_name || "",
                    distributed_by_worker_id: req.user? req.user.id || req.user_id: null,
                    distributed_by_worker_name: req.user ? (req.user.name || req.user.username): (req.body.distributed_by_worker_name || "Unknow"),
                    item_name: item_name,
                    quantity_given_kg: qty,
                    center_code: center_code,
                    timestamp : new date()
                });
                await newAudit.save();
            } catch (auditError){
                console.error("Audit log error:", auditError);
            }
            return res.status(200).json({
                success: true,
                message: 'Stock updated for center',
                data: savedInventory,
            });
        } else {
            const newInventory = new Inventory({
                center_code: center_code,
                item_name: item_name,
                batch_number: batch_number,
                total_received_kg: qty,
                available_stock_kg: qty,
                last_updated: new Date(),
            });
            const savedInventory = await newInventory.save();
            return res.status(201).json({
                success: true,
                message: 'Record created for center',
                data: savedInventory,
            });
        }
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

router.post('/distribute', async (req, res) => {
    try {
        // Accept various field names from frontend
        const center_code = req.body.center_code || req.body.centerCode || req.body.center || '';
        const item_name = req.body.item_name || req.body.itemName || req.body.item || '';
        const qty = Number(req.body.quantity ?? req.body.quantity_given_kg ?? req.body.quantity_given ?? 1) || 1;

        if (!center_code || !item_name) {
            return res.status(400).json({ success: false, message: 'center_code and item_name are required' });
        }

        const itemStock = await Inventory.findOne({ center_code, item_name });

        if (!itemStock) {
            return res.status(404).json({ success: false, message: 'Stock record not found' });
        }

        if (Number(itemStock.available_stock_kg) < qty) {
            return res.status(400).json({ success: false, message: 'Insufficient stock' });
        }

        itemStock.available_stock_kg = Number(itemStock.available_stock_kg) - qty;
        itemStock.last_updated = new Date();
        const updatedInventory = await itemStock.save();
        return res.status(200).json({ success: true, message: 'Stock updated', data: updatedInventory });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
});

router.post('/', auth, bulkSync);
router.get('/', auth, getSummary);
router.post('/sync', auth, bulkSync);
router.get('/summary', auth, getSummary);

module.exports = router;
