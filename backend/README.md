# CLFMS Backend

## Campus Lost & Found Management System
### BSIT 2B — Final Project

---

## ⚙️ Tech Stack
- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** MongoDB Atlas (Mongoose)
- **Tools:** Nodemon, dotenv, cors

---

## 📁 Folder Structure
backend/
├── config/
│   └── db.js                  # MongoDB connection setup
├── controllers/
│   ├── lostItemController.js  # Lost/Found item logic
│   ├── userController.js      # User management logic
│   └── claimController.js     # Claims logic
├── models/
│   ├── LostItem.js            # Lost item schema
│   ├── User.js                # User schema
│   └── Claim.js               # Claim schema
├── routes/
│   ├── lostItemRoutes.js      # Lost item API routes
│   ├── userRoutes.js          # User API routes
│   └── claimRoutes.js         # Claim API routes
├── uploads/                   # Uploaded item images
├── .env                       # Environment variables (not uploaded)
├── seed.js                    # Sample data seeder
├── package.json
└── server.js                  # Main entry point

---

## 🔌 Connection Setup

1. Create a `.env` file in the `/backend` folder:

```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@cluster0.gaetioq.mongodb.net/clfms?retryWrites=true&w=majority&appName=Cluster0
```

2. Replace `<username>` and `<password>` with your MongoDB Atlas credentials.

> ⚠️ Never upload your `.env` file to GitHub!

---

## 🚀 How to Run Locally

### Step 1 — Install dependencies
```bash
cd backend
npm install
```

### Step 2 — Create your `.env` file
Ask the project manager for the MongoDB connection string.

### Step 3 — Seed sample data (optional)
```bash
node seed.js
```

### Step 4 — Start the server
```bash
npm run dev
```

### Step 5 — Verify it's running
Open your browser and go to:
http://localhost:5000

You should see: `CLFMS API is running...`

---

## 📡 API Routes

### Lost Items — `/api/lostItems`

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/lostItems` | Get all lost/found items |
| GET | `/api/lostItems/:id` | Get single item by ID |
| POST | `/api/lostItems` | Report a new lost/found item |
| PUT | `/api/lostItems/:id` | Update item (e.g., mark as found) |
| DELETE | `/api/lostItems/:id` | Delete an item |

### Users — `/api/users`

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users` | Get all users |
| POST | `/api/users` | Create a new user |
| POST | `/api/users/login` | Login with email, password, role |
| PUT | `/api/users/:id` | Update user details |
| DELETE | `/api/users/:id` | Delete a user |

### Claims — `/api/claims`

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/claims` | Get all claims |
| POST | `/api/claims` | Submit a new claim |
| PUT | `/api/claims/:id` | Update claim status |
| DELETE | `/api/claims/:id` | Delete a claim |

---

## 🗄️ Models

### LostItem
| Field | Type | Required | Default |
|-------|------|----------|---------|
| itemName | String | ✅ | - |
| description | String | ✅ | - |
| location | String | ✅ | - |
| reportedBy | String | ✅ | - |
| contactNo | String | ✅ | - |
| status | String | ❌ | `lost` |
| image | String | ❌ | `null` |
| date | Date | ❌ | Now |

### User
| Field | Type | Required | Default |
|-------|------|----------|---------|
| name | String | ✅ | - |
| email | String | ✅ | - |
| password | String | ✅ | - |
| role | String | ❌ | `reporter` |
| initials | String | ❌ | - |
| createdAt | Date | ❌ | Now |

### Claim
| Field | Type | Required | Default |
|-------|------|----------|---------|
| itemId | ObjectId | ✅ | - |
| itemName | String | ✅ | - |
| claimantName | String | ✅ | - |
| contact | String | ✅ | - |
| proof | String | ❌ | - |
| status | String | ❌ | `pending` |
| createdAt | Date | ❌ | Now |

---

## 👥 Team

| Role | Name |
|------|------|
| Project Manager / GitHub Manager | John Andrei Viajar |
| Front-End Developer | Mark Rodriguez |
| Back-End Developer | Henriech Ymir Belista |
| Database Manager | Reyson Asgar |
| Tester & Debugger | Lance Joshua Arevalo |