const express   = require('express');
const cors      = require('cors');
const dotenv    = require('dotenv');
const path      = require('path');
const connectDB = require('./config/db');

dotenv.config();
connectDB();

const app = express();

// Middleware
app.use(cors()); // Allows requests from any origin (fine for your setup)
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
const authRoutes         = require('./routes/authRoutes');

// API Endpoints
app.use('/api/lostItems',     lostItemRoutes);
app.use('/api/foundItems',    foundItemRoutes);
app.use('/api/users',         userRoutes);
app.use('/api/claims',        claimRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reports',       reportRoutes);
app.use('/api/matches',       matchRoutes);
app.use('/api/auth',          authRoutes);

// Serve the frontend (index.html loads at the root URL)
app.use(express.static(path.join(__dirname, '../frontend')));

// Catch-all route to serve index.html for any non-API requests (helps with client-side routing)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT} ✅`));