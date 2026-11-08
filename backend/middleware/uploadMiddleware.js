const multer = require('multer');
const path = require('path');
const fs = require('fs'); // Import File System

// 1. Automatically create the 'uploads' folder if it doesn't exist
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
  console.log('📁 Created missing "uploads" directory.');
}

// 2. Configure Multer
const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, uploadDir); // Use the absolute path
  },
  filename(req, file, cb) {
    cb(null, `${Date.now()}-${file.originalname.replace(/\s+/g, '-')}`);
  }
});

const upload = multer({
  storage,
  fileFilter: function (req, file, cb) {
    const filetypes = /jpeg|jpg|png|webp/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);
    if (mimetype && extname) return cb(null, true);
    cb('Error: Images Only!');
  }
});

module.exports = upload;