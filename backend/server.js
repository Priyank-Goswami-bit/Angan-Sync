const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const startAuditCron = require('./utils/cron');
const authRoutes = require('./routes/authRoutes');
const syncRoutes = require('./routes/syncRoutes');
const auditRoutes = require('./routes/auditRoutes');
const verifyToken = require('./middleware/authMiddleware');


dotenv.config();
const app = express();

app.use(cors({
    origin: 'http://localhost:5173',
    credentials : true
}));
app.use(express.json());

app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/sync', syncRoutes);
app.use('/api/audit',auditRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/sync', syncRoutes);
app.use('/api/v1/audit', auditRoutes);

app.get('/api/dashboard', verifyToken,(req,res) => {
    res.json({message: 'secure dashboard data', user: req.user});
})

connectDB();
startAuditCron();

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
