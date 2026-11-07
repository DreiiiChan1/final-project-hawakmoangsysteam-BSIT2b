const { initializeApp, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const User = require('../models/User');
const path = require('path');

// Safely Initialize Firebase Admin using the modern modular API
try {
  const serviceAccount = require(path.join(__dirname, '../serviceAccountKey.json'));
  
  initializeApp({
    credential: cert(serviceAccount)
  });
  
  console.log("✅ Firebase Admin initialized successfully");
} catch (error) {
  if (!/already exists/.test(error.message)) {
    console.error('❌ Firebase Admin initialization error:', error.message);
  }
}

exports.firebaseLogin = async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({ message: 'No token provided' });
    }

    // 1. Verify the token with Firebase
    const decodedToken = await getAuth().verifyIdToken(token);
    const { email, name } = decodedToken;

    // 2. Check if user exists in MongoDB
    let user = await User.findOne({ email });
    
    if (!user) {
      // Create new user if they don't exist
      const initials = (name || 'Google User').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
      
      user = new User({
        name: name || 'Google User',
        email: email,
        password: 'firebase-oauth-user', // Dummy password
        role: 'reporter', // Default role
        initials: initials
      });
      await user.save();
    }

    // 3. Send user data back to frontend
    res.status(200).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      initials: user.initials,
      // NEW: Tell frontend if they need to create a password
      needsPassword: user.password === 'firebase-oauth-user' 
    });

  } catch (error) {
    console.error('Firebase Auth Error:', error);
    res.status(401).json({ message: 'Invalid or expired token' });
  }
};