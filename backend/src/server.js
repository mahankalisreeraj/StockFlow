
const pool = require('./config/db');

const express = require('express');
const cors = require('cors');
require('dotenv').config();

const categoryRoutes = require('./routes/categoryRoutes');
const productRoutes = require('./routes/productRoutes');
const customerRoutes = require('./routes/customerRoutes');
const supplierRoutes = require('./routes/supplierRoutes');
const purchaseRoutes = require('./routes/purchaseRoutes');
const salesRoutes = require('./routes/salesRoutes');
const stockRoutes = require('./routes/stockRouter');
const authRouter = require('./routes/authRoutes');
const userRouter = require('./routes/userRoutes');
const dashboardRouter = require('./routes/dashboardRoutes');
const businessSettingsRouter = require('./routes/businessSettingsRoutes');
const userChangeRequestRouter = require('./routes/userChangeRequestRoutes');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/purchases', purchaseRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/stock',stockRoutes);
app.use('/api/auth',authRouter);
app.use('/api/users', userRouter);
app.use('/api/dashboard',dashboardRouter);
app.use('/api/settings',businessSettingsRouter);
app.use('/api/user-change-requests',userChangeRequestRouter)

// Test route
app.get('/', (req, res) => {
    res.send('StockFlow API is running!');
});

app.get('/db-test', async (req, res) => {
    try {
        const result = await pool.query('SELECT NOW()');

        res.json({
            message: 'Database connected successfully!',
            time: result.rows[0].now
        });
    } catch (error) {
        console.error('Database connection failed:', error.message);

        res.status(500).json({
            message: 'Database connection failed'
        });
    }
});

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
