const ChildRecord = require('../models/ChildRecord');
const InventoryAudit = require('../models/InventoryAudit');

const normalizeChildRecord = (record) => {
  const { id, _id, createdAt, isSynced, ...payload } = record || {};
  return payload;
};

const normalizeInventoryAudit = (audit) => {
  const { id, _id, createdAt, isSynced, ...payload } = audit || {};
  return payload;
};

exports.bulkSync = async (req, res) => {
  try {
    const { childRecords = [], inventoryAudits = [] } = req.body;

    const upsertedChildren = [];
    for (const record of childRecords) {
      const payload = normalizeChildRecord(record);
      let existing = null;

      if (payload._id || payload.id) {
        existing = await ChildRecord.findById(payload._id || payload.id);
      }

      if (!existing && payload.name && payload.age != null && payload.weight != null && payload.height != null) {
        existing = await ChildRecord.findOne({
          name: payload.name,
          age: payload.age,
          weight: payload.weight,
          height: payload.height,
        });
      }

      if (existing) {
        existing.name = payload.name || existing.name;
        existing.age = payload.age ?? existing.age;
        existing.weight = payload.weight ?? existing.weight;
        existing.height = payload.height ?? existing.height;
        existing.healthStatus = payload.healthStatus || existing.healthStatus;
        existing.center_code = payload.center_code || existing.center_code;
        existing.district = payload.district || existing.district;
        existing.isSynced = true;
        await existing.save();
        upsertedChildren.push(existing);
      } else {
        const created = await ChildRecord.create({
          ...payload,
          isSynced: true,
        });
        upsertedChildren.push(created);
      }
    }

    const upsertedAudits = [];
    for (const audit of inventoryAudits) {
      const payload = normalizeInventoryAudit(audit);
      const lookupKey = payload.kitId || payload.batchId || payload.kit_id;
      if (!lookupKey) continue;

      const existing = await InventoryAudit.findOne({ $or: [{ kitId: lookupKey }, { batchId: lookupKey }] });
      if (existing) {
        existing.batchId = payload.batchId || payload.kitId || existing.batchId;
        existing.itemType = payload.itemType || existing.itemType;
        existing.quantityDistributed = payload.quantityDistributed ?? existing.quantityDistributed;
        existing.centerId = payload.centerId || existing.centerId;
        existing.childName = payload.childName || existing.childName;
        existing.childId = payload.childId || existing.childId;
        existing.kitId = payload.kitId || payload.batchId || existing.kitId;
        existing.weightKg = payload.weightKg ?? payload.quantityDistributed ?? existing.weightKg;
        existing.status = payload.status || existing.status;
        existing.lastUpdatedAt = new Date();
        existing.isSynced = true;
        await existing.save();
        upsertedAudits.push(existing);
      } else {
        const created = await InventoryAudit.create({
          ...payload,
          batchId: payload.batchId || payload.kitId,
          kitId: payload.kitId || payload.batchId,
          quantityDistributed: payload.quantityDistributed ?? payload.weightKg ?? 0,
          centerId: payload.centerId || payload.center_code,
          status: payload.status || 'Distributed',
          lastUpdatedAt: new Date(),
          isSynced: true,
        });
        upsertedAudits.push(created);
      }
    }

    res.json({ success: true, childRecords: upsertedChildren, inventoryAudits: upsertedAudits });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getSummary = async (req, res) => {
  try {
    const children = await ChildRecord.find().sort({ createdAt: -1 });
    const audits = await InventoryAudit.find().sort({ lastUpdatedAt: -1 });
    res.json({ children, audits });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getWorkerRecordsForCenter = async (req, res) => {
  try {
    const { centerCode } = req.query;

    if (!centerCode) {
      return res.status(400).json({ success: false, message: 'centerCode is required' });
    }

    const childrenDetail = await ChildRecord.find({ center_code: centerCode });
    res.status(200).json({
      success: true,
      children: childrenDetail,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server Error', error: error.message });
  }
};