# 🚀 Complaint Management System

A full-stack **Complaint Management System** built using modern web technologies.
It allows users to register complaints, track their status, and enables admins to manage and resolve them efficiently.

---

## 📌 Features

* 🔐 User Authentication (JWT आधारित secure login/register)
* 📝 Create & Manage Complaints
* 📊 Admin Dashboard
* 🔄 Complaint Status Tracking (Pending / In Progress / Resolved)
* 🔍 Filter & Search Complaints
* 🌐 RESTful API Integration
* ⚡ Responsive UI

---

## 🛠️ Tech Stack

### Frontend

* React
* Axios
* CSS / Tailwind (optional)

### Backend

* Node.js
* Express.js

### Database

* MongoDB Atlas

### Authentication

* JWT (JSON Web Tokens)

---

## 📁 Project Structure

```
Complaint-System/
│
├── frontend/          # React Frontend
│
├── backend/           # Node.js Backend
│   ├── config/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   └── server.js
│
└── README.md
```

---

## ⚙️ Installation & Setup

### 🔹 1. Clone the Repository

```bash
git clone https://github.com/your-username/complaint-system.git
cd complaint-system
```

---

### 🔹 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file inside `backend/`:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=StrongPassword123
CORS_ORIGIN=http://localhost:3000
NODE_ENV=development
```

Run backend:

```bash
npm run dev
```

---

### 🔹 3. Frontend Setup

```bash
cd frontend
npm install
npm start
```

Create `.env` inside `frontend/`:

```env
REACT_APP_API_URL=http://localhost:5000
```

---

## 🌐 API Endpoints (Sample)

| Method | Endpoint            | Description             |
| ------ | ------------------- | ----------------------- |
| POST   | /api/auth/register  | Register user           |
| POST   | /api/auth/login     | Login user              |
| GET    | /api/complaints     | Get all complaints      |
| POST   | /api/complaints     | Create complaint        |
| PUT    | /api/complaints/:id | Update complaint status |

---

## 🚀 Deployment

### Frontend

* Deploy on Vercel or Netlify

### Backend

* Deploy on Render or Railway

### Environment Variables (Production)

```
MONGODB_URI=your_production_db
JWT_SECRET=your_secret
CORS_ORIGIN=https://your-frontend-domain
NODE_ENV=production
```

---

## 🔐 Security Best Practices

* 🔑 Store secrets in environment variables
* 🔒 Hash passwords using bcrypt
* 🚫 Never commit `.env` files
* 🛡️ Use CORS and Helmet middleware
* ⏱️ Add rate limiting for APIs

---

## 📸 Screenshots (Optional)

*Add screenshots of your UI here*

---

## 📚 Future Improvements

* 📱 Mobile App Integration
* 🔔 Email Notifications
* 📊 Analytics Dashboard
* 📎 File Upload Support
* 🤖 AI-based Complaint Classification

---

## 🤝 Contributing

Contributions are welcome!

1. Fork the repo
2. Create a new branch
3. Commit your changes
4. Push and create a PR

---

## 📄 License

This project is licensed under the MIT License.

---

## 👨‍💻 Author

**Vaibhav Pratap Singh Rajawat**
B.Tech Data Science

---

## ⭐ Support

If you like this project, give it a ⭐ on GitHub!
