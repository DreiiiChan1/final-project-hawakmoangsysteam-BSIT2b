# 📦 CLFMS Backend

This is the backend server for the **Campus Lost and Found Management System (CLFMS)**, built using **Node.js, Express.js, and MongoDB Atlas**. It handles user authentication, lost and found item management, claims processing, notifications, and report generation.

---

# TECH STACK

* Node.js
* Express.js
* MongoDB Atlas + Mongoose
* dotenv (environment variable management)
* cors (cross-origin resource sharing)
* multer (image file uploads)
* nodemon (development auto-restart)

---

# Features

* Role-based login system (Admin, Staff, Reporter)
* Lost item reporting and management
* Found item logging and management
* Ownership claim submission and verification
* User account management
* Notification system
* Report generation
* Image upload support for items
* Full CRUD operations for all collections

---

## Folder Structure

```
/backend
├── /config
│   └── db.js
├── /controllers
│   ├── lostItemController.js
│   ├── foundItemController.js
│   ├── userController.js
│   ├── claimController.js
│   ├── notificationController.js
│   └── reportController.js
├── /models
│   ├── LostItem.js
│   ├── FoundItem.js
│   ├── User.js
│   ├── Claim.js
│   ├── Notification.js
│   ├── Report.js
│   ├── ItemMatch.js
│   └── OwnershipVerification.js
├── /routes
│   ├── lostItemRoutes.js
│   ├── foundItemRoutes.js
│   ├── userRoutes.js
│   ├── claimRoutes.js
│   ├── notificationRoutes.js
│   └── reportRoutes.js
├── /uploads
├── .env
├── .gitignore
├── package-lock.json
├── package.json
├── seed.js
└── server.js
```

---

# API ROUTES

## Lost Items
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/lostItems | Get all lost items |
| GET | /api/lostItems/:id | Get single lost item |
| POST | /api/lostItems | Report a new lost item |
| PUT | /api/lostItems/:id | Update item (e.g., mark as found) |
| DELETE | /api/lostItems/:id | Delete a lost item |

## Found Items
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/foundItems | Get all found items |
| GET | /api/foundItems/:id | Get single found item |
| POST | /api/foundItems | Log a new found item |
| PUT | /api/foundItems/:id | Update found item |
| DELETE | /api/foundItems/:id | Delete a found item |

## Users
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/users | Get all users |
| POST | /api/users | Create a new user |
| POST | /api/users/login | Login with email, password, role |
| PUT | /api/users/:id | Update user details |
| DELETE | /api/users/:id | Delete a user |

## Claims
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/claims | Get all claims |
| POST | /api/claims | Submit a new claim |
| PUT | /api/claims/:id | Update claim status |
| DELETE | /api/claims/:id | Delete a claim |

## Notifications
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/notifications | Get all notifications |
| POST | /api/notifications | Create a notification |
| PUT | /api/notifications/:id | Mark notification as read |
| DELETE | /api/notifications/:id | Delete a notification |

## Reports
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/reports | Get all reports |
| POST | /api/reports | Generate a new report |
| DELETE | /api/reports/:id | Delete a report |

---

# CURRENT MODELS

| Model | Description |
|-------|-------------|
| LostItem | Stores reported lost item records |
| FoundItem | Stores logged found item records |
| User | Stores user accounts with roles |
| Claim | Stores item ownership claim requests |
| Notification | Stores system notifications |
| Report | Stores generated admin reports |
| ItemMatch | Matches lost items with found items |
| OwnershipVerification | Verifies claim ownership by admin |

---

# DATABASE CONNECTION SETUP

## 📁 `/config/db.js`

```js
const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
};

module.exports = connectDB;
```

---

## 📁 `.env`

```
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@cluster0.gaetioq.mongodb.net/clfms?retryWrites=true&w=majority&appName=Cluster0
```

> ⚠️ Never upload your `.env` file to GitHub. Contact the Project Manager for the actual credentials.

---

# HOW TO RUN THE SERVER LOCALLY

## 1. Clone the repository

```
git clone https://github.com/DreiiiChan1/final-project-hawakmoangsysteam-BSIT2b.git
```

## 2. Go to the backend folder

```
cd final-project-hawakmoangsysteam-BSIT2b/backend
```

## 3. Install dependencies

```
npm install
```

## 4. Create your `.env` file

Create a `.env` file inside the `/backend` folder and add:

```
PORT=5000
MONGO_URI=your_mongodb_connection_string
```

## 5. Seed sample data (optional)

```
node seed.js
```

## 6. Start the server

```
npm run dev
```

---

## Server will run on:

```
http://localhost:5000
```

---

## Demo API Test

Open your browser and go to:

```
http://localhost:5000
```

You should see: `CLFMS API is running...`

---

# HAWAK MONG SYSTEAM

Campus Lost & Found Management System (BSIT-2B)

---
