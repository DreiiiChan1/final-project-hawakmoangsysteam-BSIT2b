const express   = require('express');
const cors      = require('cors');
const dotenv    = require('dotenv');
const path      = require('path');
const connectDB = require('./config/db');

dotenv.config();
connectDB();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
const lostItemRoutes     = require('./routes/lostItemRoutes');
const foundItemRoutes    = require('./routes/foundItemRoutes');
const userRoutes         = require('./routes/userRoutes');
const claimRoutes        = require('./routes/claimRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const reportRoutes       = require('./routes/reportRoutes');
const matchRoutes        = require('./routes/matchRoutes');
const authRoutes         = require('./routes/authRoutes'); // <-- ADDED THIS LINE

// API Endpoints
app.use('/api/lostItems',     lostItemRoutes);
app.use('/api/foundItems',    foundItemRoutes);
app.use('/api/users',         userRoutes);
app.use('/api/claims',        claimRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reports',       reportRoutes);
app.use('/api/matches',       matchRoutes);
app.use('/api/auth',          authRoutes); // <-- ADDED THIS LINE

// Test route
app.get('/', (req, res) => {
  res.send('CLFMS API is running...');
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT} ✅`));