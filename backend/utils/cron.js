const cron = require('node-cron');
const InventoryAudit = require('../models/InventoryAudit');

const startAuditCron = () => {
  cron.schedule('0 0 * * *', async () => {
    const staleAudits = await InventoryAudit.find({
      status: 'In-Transit',
      lastUpdatedAt: { $lte: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000) },
    });

    console.log(`Midnight audit found ${staleAudits.length} potential leakage alerts`);
  });
};

module.exports = startAuditCron;
