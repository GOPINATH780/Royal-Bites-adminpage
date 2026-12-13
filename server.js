
require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const cors = require('cors');

const app = express();

app.use(cors());
app.use(express.json());


// ================================
// MONGODB CONNECTION
// ================================

mongoose.connect(process.env.MONGODB_URI)
    .then(() => console.log('MongoDB Connected Successfully'))
    .catch(error => console.log('MongoDB Connection Error:', error));


// ================================
// ADMIN MODEL
// ================================

const adminSchema = new mongoose.Schema({
    name: String,
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true
    }
}, { timestamps: true });

const Admin = mongoose.model('Admin', adminSchema, 'admins');


// ================================
// USER MODEL
// EXISTING USERS COLLECTION
// ================================

const userSchema = new mongoose.Schema({}, {
    strict: false
});

const User = mongoose.model('User', userSchema, 'users');


// ================================
// ORDER MODEL
// EXISTING ORDERS COLLECTION
// ================================

const orderSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }
}, {
    strict: false
});

const Order = mongoose.model('Order', orderSchema, 'orders');


// ================================
// CONTACT MODEL
// EXISTING CONTACTS COLLECTION
// ================================

const contactSchema = new mongoose.Schema({}, {
    strict: false
});

const Contact = mongoose.model(
    'Contact',
    contactSchema,
    'contacts'
);

// ================================
// AUTOMATIC CANCEL PENDING PAYMENTS
// ================================

async function cancelExpiredOrders() {
    try {
        const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);

        const result = await Order.updateMany(
            {
                paymentStatus: 'Pending',
                date: { $lt: twoHoursAgo },
                status: { $nin: ['Delivered', 'Cancelled'] }
            },
            {
                $set: { status: 'Cancelled' }
            }
        );

        if (result.modifiedCount > 0) {
            console.log(
                `${result.modifiedCount} unpaid order(s) cancelled automatically.`
            );
        }

    } catch (error) {
        console.error('Automatic Cancellation Error:', error);
    }
}

// Wait for MongoDB connection, then check immediately and every minute.
mongoose.connection.asPromise()
    .then(async () => {
        await cancelExpiredOrders();

        setInterval(cancelExpiredOrders, 60 * 1000);

        console.log('Automatic order cancellation is active.');
    })
    .catch(error => {
        console.error('Cancellation Scheduler Error:', error);
    });



// ================================
// ADMIN REGISTRATION
// ================================

app.post('/api/admin/register', async (req, res) => {
    try {

        const { name, email, password, confirmPassword } = req.body;

        if (!name || !email || !password || !confirmPassword) {
            return res.status(400).json({
                success: false,
                message: 'Please fill in all fields.'
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: 'Password must contain at least 8 characters.'
            });
        }

        if (password !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: 'Passwords do not match.'
            });
        }

        const existingAdmin = await Admin.findOne({
            email: email.trim().toLowerCase()
        });

        if (existingAdmin) {
            return res.status(409).json({
                success: false,
                message: 'Admin email already exists.'
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newAdmin = new Admin({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            password: hashedPassword
        });

        await newAdmin.save();

        console.log('Admin Registered:', newAdmin.email);

        res.status(201).json({
            success: true,
            message: 'Admin registered successfully.'
        });

    } catch (error) {

        console.error('Admin Registration Error:', error);

        res.status(500).json({
            success: false,
            message: 'Registration failed.'
        });
    }
});


// ================================
// ADMIN LOGIN
// ================================

app.post('/api/admin/login', async (req, res) => {
    try {

        const { email, password } = req.body;

        const admin = await Admin.findOne({
            email: email?.trim().toLowerCase()
        });

        if (!admin || !(await bcrypt.compare(password || '', admin.password))) {
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        const token = jwt.sign(
            {
                adminId: admin._id.toString(),
                role: 'admin'
            },
            process.env.JWT_SECRET,
            { expiresIn: '1d' }
        );

        res.json({
            message: 'Login successful.',
            token,
            admin: {
                name: admin.name,
                email: admin.email
            }
        });

    } catch (error) {

        console.error('Login Error:', error);

        res.status(500).json({
            message: 'Login failed.'
        });
    }
});


// ================================
// ADMIN AUTHENTICATION
// ================================

function authenticateAdmin(req, res, next) {

    const authHeader = req.headers.authorization;

    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({
            message: 'Admin token required.'
        });
    }

    try {

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        if (decoded.role !== 'admin' || !decoded.adminId) {
            return res.status(403).json({
                message: 'Admin access only.'
            });
        }

        req.admin = decoded;

        next();

    } catch (error) {

        return res.status(403).json({
            message: 'Invalid or expired token.'
        });
    }
}


// ================================
// FETCH EXISTING ORDERS
// ================================

app.get('/api/admin/orders', authenticateAdmin, async (req, res) => {
    try {

        const orders = await Order.find({})
            .populate('userId', 'name email phone address')
            .sort({ createdAt: -1 })
            .lean();

        res.json({
            success: true,
            orders
        });

    } catch (error) {

        console.error('Order Fetch Error:', error);

        res.status(500).json({
            success: false,
            message: 'Unable to fetch orders.'
        });
    }
});


// ================================
// FETCH CONTACT MESSAGES
// ================================

app.get('/api/admin/messages', authenticateAdmin, async (req, res) => {
    try {

        const messages = await Contact.find({})
            .sort({ submittedAt: -1, createdAt: -1 })
            .lean();

        res.json({
            success: true,
            messages
        });

    } catch (error) {

        console.error('Message Fetch Error:', error);

        res.status(500).json({
            success: false,
            message: 'Unable to fetch contact messages.'
        });
    }
});


// ================================
// UPDATE ORDER DELIVERY STATUS
// ================================

app.patch('/api/admin/orders/:id/deliver', authenticateAdmin, async (req, res) => {
    try {

        const order = await Order.findById(req.params.id);

        if (!order) {
            return res.status(404).json({
                success: false,
                message: 'Order not found.'
            });
        }

        console.log('Order ID:', order._id);
        console.log('Current Status:', order.status);

        if (order.status === 'Delivered') {
            return res.status(400).json({
                success: false,
                message: 'Order is already delivered.'
            });
        }

        if (order.status !== 'Processing') {
            return res.status(400).json({
                success: false,
                message: `Cannot deliver this order. Current status: ${order.status}`
            });
        }

        const updatedOrder = await Order.findByIdAndUpdate(
            req.params.id,
            { $set: { status: 'Delivered' } },
            { new: true, runValidators: true }
        );

        if (!updatedOrder || updatedOrder.status !== 'Delivered') {
            return res.status(500).json({
                success: false,
                message: 'Order status update failed.'
            });
        }

        console.log('Updated Status:', updatedOrder.status);

        return res.status(200).json({
            success: true,
            message: 'Order marked as delivered.',
            order: {
                _id: updatedOrder._id,
                status: updatedOrder.status
            }
        });

    } catch (error) {

        console.error('Delivery Update Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Unable to update delivery status.'
        });
    }
});


// ================================
// START SERVER
// ================================

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
    console.log(`Admin server running at http://localhost:${PORT}`);
});
