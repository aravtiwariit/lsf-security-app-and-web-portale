# 🛡️ Lakshya Vidhee Security Force — Management System

A full-stack web + mobile application for managing security personnel, clients, billing, attendance, and live location tracking.

---

## 🗂️ Project Structure

```
lvsf/
├── backend/          ← Node.js + Express + MongoDB API
├── frontend/         ← React TypeScript Web App
└── README.md
```

---

## ⚙️ Prerequisites

Make sure you have the following installed:

| Tool | Version | Download |
|------|---------|----------|
| Node.js | v18+ | https://nodejs.org |
| MongoDB | v6+ | https://www.mongodb.com/try/download/community |
| npm | v9+ | Comes with Node.js |

---

## 🚀 Quick Start

### Step 1 — Start MongoDB

Make sure MongoDB is running locally:
```bash
# Windows
net start MongoDB

# macOS (with Homebrew)
brew services start mongodb-community

# Linux
sudo systemctl start mongod
```

### Step 2 — Setup Backend

```bash
cd backend
npm install
npm run dev
```

Backend runs at: **http://localhost:5001**

### Step 3 — Seed Admin Account

Open a browser or Postman and send:
```
POST http://localhost:5001/api/auth/seed-admin
```

This creates the default admin:
- **Email:** admin@lvsf.com
- **Password:** Admin@123

### Step 4 — Setup Frontend

```bash
cd frontend

npm start
```

Frontend runs at: **http://localhost:3000**

---

## 🔑 Default Login

| Email | Password | Role |
|-------|----------|------|
| admin@lvsf.com | Admin@123 | Admin |

---

## 👥 Role Permissions

| Feature | Admin | Manager | Rounder Supervisor | Employee |
|---------|-------|---------|-------------------|----------|
| Payments | ✅ Full | ❌ | ❌ | View Own |
| Add User | ✅ | ❌ | ❌ | ❌ |
| Add Employee | ✅ | ✅ | ✅ | ❌ |
| Add Client | ✅ | ✅ | ✅ | ❌ |
| Billing (PDF) | ✅ | ❌ | ❌ | ❌ |
| Attendance | ✅ | ✅ | ✅ | View Own |
| Live Map | ✅ | ✅ | ✅ | ❌ |
| Live Location (Share) | ❌ | ✅ | ✅ | ✅ |
| Feed | ✅ | ✅ | ✅ | ✅ |
| Profile | ✅ | ✅ | ✅ | ✅ |

---

## 📄 Adding Company Signature & Stamp to Bills

In `backend/routes/billing.js`, find the comments:

```javascript
// TODO: Replace signature/stamp with actual images when available
// To add signature: doc.image('path/to/signature.png', 380, y, { width: 150 })
// To add stamp: doc.image('path/to/stamp.png', 50, y, { width: 100 })
```

**To add your signature & stamp:**
1. Save your signature image as `backend/assets/signature.png`
2. Save your stamp image as `backend/assets/stamp.png`
3. Replace the TODO comments with:
```javascript
doc.image(path.join(__dirname, '../assets/signature.png'), 380, y, { width: 150 })
doc.image(path.join(__dirname, '../assets/stamp.png'), 50, y, { width: 100 })
```

---

## 📱 Live Location — Background Mode

For mobile PWA background location (when app is closed/minimized), the app uses the browser's `navigator.geolocation` with high accuracy. The location is sent every 30 seconds.

**On Android:** Add the site to home screen as a PWA for better background support.

---

## 🔧 Environment Variables

### Backend `.env`
```env
PORT=5001
MONGODB_URI=mongodb://localhost:27017/lvsf_db
JWT_SECRET=your_secret_key_here_change_this
JWT_EXPIRES_IN=365d
```

---

## 🌐 API Endpoints

| Method | Endpoint | Description |
|--------|---------|-------------|
| POST | /api/auth/login | Login |
| GET | /api/auth/me | Current user |
| POST | /api/auth/seed-admin | Create admin (first run) |
| GET | /api/users | List users (admin) |
| POST | /api/users | Add user (admin) |
| GET | /api/employees | List employees |
| POST | /api/employees | Add employee |
| GET | /api/clients | List clients |
| POST | /api/clients | Add client |
| GET | /api/attendance | Get attendance |
| POST | /api/attendance/bulk | Bulk mark attendance |
| GET | /api/payments | Get all payments (admin) |
| POST | /api/payments/:userId | Add payment |
| POST | /api/billing/generate | Generate client bill PDF |
| POST | /api/billing/temporary | Generate temp bill PDF |
| GET | /api/location | Get live locations |
| POST | /api/location/update | Update own location |
| GET | /api/feed | Get feed posts |
| POST | /api/feed | Create post |
| POST | /api/feed/:id/like | Like/unlike |
| POST | /api/feed/:id/comment | Add comment |
| DELETE | /api/feed/:id | Delete post |

---

## 🐛 Common Issues

**MongoDB connection failed:**
- Make sure MongoDB is running
- Check the MONGODB_URI in .env

**Port already in use:**
- Change PORT in backend/.env
- For frontend, it will auto-ask to use another port

**npm install fails:**
- Try `npm install --legacy-peer-deps`

---

## 📞 Company Details (Pre-configured in Bills)

- **Phone:** 9699520007
- **Website:** [laksyagroups.com](https://www.lakshyagroups.com/)
- **Address:** Parashuram Plaza, Shop No 101, Above Chandrabhaga Marriage Hall, Pisawali, Kalyan (E) 421306
