const Inventory = require('../models/Inventory');
const AuditLog = require('../models/AuditLog');
const InventoryAudit = require('../models/InventoryAudit');
const ChildRecord = require('../models/ChildRecord');

exports.distributeInventory = async (req, res) => {
  try {
    const { kit_id, allocated_to_child_id, child_name, item_name, quantity_given_kg, center_code } = req.body;
    const distributed_by_worker_id = req.user?.id || req.body.distributed_by_worker_id;

    if (!kit_id || !allocated_to_child_id || !item_name || !quantity_given_kg || !center_code || !distributed_by_worker_id) {
      return res.status(400).json({ message: 'All distribution fields are required' });
    }

    if (Number(quantity_given_kg) <= 0) {
      return res.status(400).json({ message: 'Quantity must be greater than zero' });
    }

    const inventory = await Inventory.findOne({ center_code, item_name }).lean();
    if (!inventory || inventory.available_stock_kg < Number(quantity_given_kg)) {
      return res.status(400).json({ message: 'Insufficient stock available for this distribution' });
    }

    const checksum = `${kit_id}:${allocated_to_child_id}:${item_name}:${quantity_given_kg}`;

    const auditLog = await AuditLog.create({
      kit_id,
      allocated_to_child_id,
      child_name,
      distributed_by_worker_id,
      distributed_by_worker_name: req.user?.name || req.body.distributed_by_worker_name || '',
      item_name,
      quantity_given_kg: Number(quantity_given_kg),
      timestamp: new Date(),
      checksum,
      center_code,
    });

    await InventoryAudit.create({
      batchId: kit_id,
      itemType: item_name,
      quantityDistributed: Number(quantity_given_kg),
      centerId: center_code,
      childName: child_name,
      childId: allocated_to_child_id,
      kitId: kit_id,
      weightKg: Number(quantity_given_kg),
      status: 'Distributed',
      lastUpdatedAt: new Date(),
      createdAt: new Date(),
      isSynced: true,
    });

    const result = await Inventory.updateOne(
      {
        batch_number: String(kit_id).trim(),
        center_code: center_code.trim()
      },
      {
        $inc:{available_stock_kg: -Number(quantity_given_kg)},
        $set: {last_updated: new Date()}
      }
    );
    if(result.matchedCount === 0){
      return res.status(404).json({message :"Stock record not found"});
    }

    res.status(201).json({ message: 'Distribution recorded successfully', auditLog });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getAuditReport = async (req, res) => {
  try {
    const { center_code } = req.params;

    const [report, inventory] = await Promise.all([
      AuditLog.aggregate([
        { $match: { center_code } },
        { $group: { _id: '$item_name', total_distributed_kg: { $sum: '$quantity_given_kg' } } },
        { $sort: { total_distributed_kg: -1 } },
      ]),
      Inventory.find({ center_code }).lean(),
    ]);

    const discrepancies = inventory.map((item) => {
      const matching = report.find((entry) => entry._id === item.item_name);
      const distributed = matching?.total_distributed_kg || 0;
      return {
        item_name: item.item_name,
        total_received_kg: item.total_received_kg,
        available_stock_kg: item.available_stock_kg,
        total_distributed_kg: distributed,
        discrepancy_kg: item.available_stock_kg - (item.total_received_kg - distributed),
      };
    });

    res.json({ center_code, report, discrepancies });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getLeakageAlerts = async (req, res) => {
  try {
    const alerts = await InventoryAudit.find({
      status: 'In-Transit',
      lastUpdatedAt: { $lte: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000) },
    }).sort({ lastUpdatedAt: 1 });
    res.json(alerts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getInventoryDashboard = async (req, res) => {
  try {
    const [inventoryEntries, auditLogs] = await Promise.all([
      Inventory.find().sort({ last_updated: -1 }).lean(),
      AuditLog.find().sort({ timestamp: -1 }).limit(20).lean(),
    ]);

    const summary = {
      totalAvailableStock: inventoryEntries.reduce((sum, entry) => sum + (entry.available_stock_kg || 0), 0),
      distributedKits: auditLogs.length,
      pendingKits: inventoryEntries.filter((entry) => (entry.available_stock_kg || 0) <= 0).length,
      centersTracked: new Set(inventoryEntries.map((entry) => entry.center_code)).size,
      centerSummary: inventoryEntries.map((entry) => ({
        centerCode: entry.center_code,
        availableStock: entry.available_stock_kg || 0,
        pendingKits: (entry.available_stock_kg || 0) <= 0 ? 1 : 0,
        distributedKits: auditLogs.filter((log) => log.center_code === entry.center_code).length,
      })),
    };

    res.json({ summary, auditLogs });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getCheckerDashboard = async (req, res) => {
  try {
    const [inventoryEntries, childRecords, kitLogs] = await Promise.all([
      Inventory.find().sort({ last_updated: -1 }).lean(),
      ChildRecord.find().sort({ createdAt: -1 }).lean(),
      AuditLog.find().sort({ timestamp: -1 }).limit(100).lean(),
    ]);

    const centers = inventoryEntries.map((entry) => ({
      centerCode: entry.center_code,
      district: entry.center_code?.split('-')[0] || 'Unknown',
      availableStock: entry.available_stock_kg || 0,
      pendingKits: (entry.available_stock_kg || 0) <= 0 ? 1 : 0,
      distributedKits: childRecords.filter((record) => record.center_code === entry.center_code).length,
    }));

    const summary = {
      totalAvailableStock: inventoryEntries.reduce((sum, entry) => sum + (entry.available_stock_kg || 0), 0),
      childRecordsCount: childRecords.length,
      kitRecordsCount: kitLogs.length,
    };

    const filteredChildRecords = childRecords
      .filter((record) => record.center_code && record.district)
      .map((record) => ({
        id: record._id,
        name: record.name,
        center_code: record.center_code,
        district: record.district,
        recordedByName: record.recordedByName || record.recordedBy || 'Unknown',
        createdAt: record.createdAt,
      }));

    const kitRecords = kitLogs
      .filter((record) => record.center_code)
      .map((record) => ({
        id: record._id,
        kitId: record.kit_id,
        childId: record.allocated_to_child_id,
        childName: record.child_name,
        centerCode: record.center_code,
        workerName: record.distributed_by_worker_name || record.distributed_by_worker_id || 'Unknown',
        timestamp: record.timestamp,
      }));

    res.json({ summary, centers, childRecords: filteredChildRecords, kitRecords });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
