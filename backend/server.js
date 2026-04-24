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

app.use('/api/lostItems',     lostItemRoutes);
app.use('/api/foundItems',    foundItemRoutes);
app.use('/api/users',         userRoutes);
app.use('/api/claims',        claimRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reports',       reportRoutes);

// Test route
app.get('/', (req, res) => {
  res.send('CLFMS API is running...');
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT} ✅`));