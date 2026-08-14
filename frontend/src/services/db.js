import Dexie from 'dexie';

export const db = new Dexie('angan-sync-db');

db.version(3).stores({
  childRecords: '++id, name, age, weight, height, healthStatus, center_code, district, createdAt, isSynced',
  inventoryAudits: '++id, batchId, itemType, quantityDistributed, centerId, childName, childId, kitId, weightKg, status, lastUpdatedAt, isSynced',
});

export const saveLocalChildRecord = async (record) => {
  const payload = {
    ...record,
    createdAt: new Date(),
    isSynced: false,
  };

  const id = await db.childRecords.add(payload);
  return { ...payload, id };
};

export const saveLocalInventoryAudit = async (audit) => {
  const payload = {
    ...audit,
    lastUpdatedAt: new Date(),
    isSynced: false,
  };

  const id = await db.inventoryAudits.add(payload);
  return { ...payload, id };
};

export const getPendingLocalData = async () => {
  const allChildRecords = await db.childRecords.toArray();
  const allInventoryAudits = await db.inventoryAudits.toArray();

  return {
    childRecords: allChildRecords.filter((item) => item.isSynced === false),
    inventoryAudits: allInventoryAudits.filter((item) => item.isSynced === false),
  };
};

export const markSynced = async (childRecords = [], inventoryAudits = []) => {
  if (childRecords.length) {
    await db.childRecords.bulkPut(childRecords.map((item) => ({ ...item, isSynced: true })));
  }

  if (inventoryAudits.length) {
    await db.inventoryAudits.bulkPut(inventoryAudits.map((item) => ({ ...item, isSynced: true })));
  }
};