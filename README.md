# 🍽️ DE-Rego Restaurant — Full-Stack SaaS Platform

> A high-performance restaurant ordering platform capable of **10,000+ orders during rush hour**.

---

## 📁 Project Structure

```
de-rego/
├── frontend/               ← Node.js + HTML/CSS/JS (deploy to Vercel)
│   ├── index.html          ← Landing Page
│   ├── menu.html           ← Menu Page (filter, search, paginate)
│   ├── cart.html           ← Cart + Paystack Checkout
│   ├── auth.html           ← Login / Register
│   ├── dashboard.html      ← Admin Dashboard
│   ├── server.js           ← Node.js Express server
│   ├── package.json
│   ├── css/
│   │   ├── style.css       ← Main stylesheet
│   │   └── dashboard.css   ← Dashboard styles
│   └── js/
│       ├── app.js          ← Core: API client, Cart, Toast, Formatters
│       ├── index.js        ← Home page logic
│       ├── menu.js         ← Menu filtering & pagination
│       ├── cart.js         ← Cart & Paystack payment
│       ├── auth.js         ← Login/Register
│       └── dashboard.js    ← Admin dashboard + live orders
│
├── backend/                ← Python Django + DRF (deploy to Railway/Render)
│   ├── derego/
│   │   ├── settings.py     ← Django settings (Redis, PostgreSQL, JWT)
│   │   └── urls.py         ← URL routing
│   ├── users/              ← Custom User model + Auth views
│   ├── menu/               ← Menu items & categories
│   ├── orders/             ← Order creation & management
│   ├── payments/           ← Paystack integration + webhooks
│   ├── requirements.txt
│   └── .env.example        ← Environment variables template
│
├── scripts/
│   └── init_db.sql         ← PostgreSQL schema + seed data
│
└── vercel.json             ← Vercel deployment configuration
```

---

## 🚀 Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | HTML5, CSS3, Vanilla JS | UI pages |
| **Server** | Node.js + Express | Serve static files |
| **Backend** | Python 3.11, Django 4.2 | REST API |
| **API** | Django REST Framework | JSON endpoints |
| **Auth** | JWT (SimpleJWT) | Secure authentication |
| **Database** | PostgreSQL 15 | Primary data store |
| **Cache** | Redis | Menu cache + sessions |
| **Queue** | Celery + Redis | Async emails/tasks |
| **Payment** | Paystack | Nigerian payments |
| **Deployment** | Vercel (frontend) + Railway (backend) | Hosting |

---

## ⚡ High-Performance Architecture (10,000 Orders/Rush Hour)

### Capacity Calculation
- **10,000 orders / rush hour** = ~2.78 orders/second
- Each order creates ~3–5 DB writes (order + items + payment)
- Target: **~14 DB writes/second**

### Performance Features
| Feature | Implementation |
|---------|---------------|
| DB Connection Pooling | PgBouncer (100 connections) |
| Caching | Redis (menu cached 5 min) |
| Async Processing | Celery for emails/notifications |
| Bulk Inserts | `bulk_create()` for order items |
| DB Indexing | 15+ indexes on hot query paths |
| Pagination | All list endpoints paginated |
| Throttling | Rate limiting per IP + user |
| Gunicorn | 4 workers × 2 threads = 8 concurrent |

---

## 🛠️ Setup Instructions

### Prerequisites
- Python 3.11+
- Node.js 18+
- PostgreSQL 15+
- Redis 7+

---

### 1. Clone & Setup

```bash
git clone https://github.com/yourusername/de-rego.git
cd de-rego
```

---

### 2. Database Setup (PostgreSQL)

```bash
# Create database
psql -U postgres -f scripts/init_db.sql

# Or manually:
createdb derego_db
```

---

### 3. Backend Setup (Django)

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate        # macOS/Linux
# venv\Scripts\activate         # Windows

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env with your database, Redis, and Paystack credentials

# Run migrations
python manage.py migrate

# Create admin user
python manage.py createsuperuser

# Start development server
python manage.py runserver 8000
```

**API available at:** `http://localhost:8000/api/v1/`

---

### 4. Frontend Setup (Node.js)

```bash
cd frontend

# Install dependencies
npm install

# Start server
npm start
# OR for development with auto-reload:
npm run dev
```

**Frontend available at:** `http://localhost:3000`

---

### 5. Update API URL

In `frontend/js/app.js`, update:
```javascript
const CONFIG = {
  API_BASE: 'http://localhost:8000/api/v1',    // Development
  // API_BASE: 'https://your-api.railway.app/api/v1',  // Production
  PAYSTACK_PUBLIC_KEY: 'pk_test_your_key_here',
};
```

---

## 🌐 Deployment

### Frontend → Vercel

```bash
# Install Vercel CLI
npm install -g vercel

# Login
vercel login

# Deploy from project root
vercel --prod
```

### Backend → Railway

1. Create account at [railway.app](https://railway.app)
2. Connect your GitHub repo
3. Add environment variables from `.env.example`
4. Railway auto-deploys on push

### Backend → Render (Alternative)

1. Create account at [render.com](https://render.com)
2. New Web Service → Connect GitHub
3. Build Command: `pip install -r requirements.txt && python manage.py migrate`
4. Start Command: `gunicorn derego.wsgi:application --workers 4 --threads 2`

---

## 🔑 API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/register/` | Register new user |
| POST | `/api/v1/auth/login/` | Login → get JWT tokens |
| POST | `/api/v1/auth/refresh/` | Refresh access token |
| POST | `/api/v1/auth/logout/` | Invalidate refresh token |

### Menu
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/menu/items/` | List all menu items |
| GET | `/api/v1/menu/items/?category=mains` | Filter by category |
| GET | `/api/v1/menu/items/?search=jollof` | Search items |
| GET | `/api/v1/menu/items/featured/` | Get featured items |
| POST | `/api/v1/menu/items/` | Create item (admin only) |
| PATCH | `/api/v1/menu/items/{id}/` | Update item (admin only) |

### Orders
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/orders/` | Create order |
| GET | `/api/v1/orders/{id}/` | Get order details |
| GET | `/api/v1/orders/my/` | Get user's orders |
| PATCH | `/api/v1/orders/{id}/update_status/` | Update status (admin) |

### Payments
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/payments/initiate/` | Start Paystack transaction |
| POST | `/api/v1/payments/verify/` | Verify payment |
| POST | `/api/v1/payments/webhook/` | Paystack webhook |

### Admin
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/admin/dashboard/` | KPI stats |
| GET | `/api/v1/admin/orders/` | All orders |
| GET | `/api/v1/admin/customers/` | All customers |

---

## 💳 Paystack Setup

1. Create account at [paystack.com](https://paystack.com)
2. Go to **Settings → Developer**
3. Copy your **Test/Live Keys**
4. Add to `.env`:
   ```
   PAYSTACK_SECRET_KEY=sk_live_xxxx
   PAYSTACK_PUBLIC_KEY=pk_live_xxxx
   ```
5. Set webhook URL: `https://your-api.railway.app/api/v1/payments/webhook/`

---

## 🔐 Security Features

- JWT access tokens (1 hour) + refresh tokens (7 days)
- Paystack webhook signature verification (HMAC SHA-512)
- Rate limiting (100 req/min anon, 300/min authenticated)
- CORS protection
- SQL injection prevention via Django ORM
- XSS protection headers
- HTTPS enforced in production
- Sensitive data never logged

---

## 📊 Pages & Features

| Page | URL | Features |
|------|-----|----------|
| **Home** | `/` | Hero, categories, featured dishes, reviews, contact |
| **Menu** | `/menu` | Search, filter by category/price/dietary, sort, pagination |
| **Cart** | `/cart` | Add/remove items, quantity, promo codes, 3-step checkout |
| **Auth** | `/auth` | Login, register, password strength, JWT |
| **Dashboard** | `/dashboard` | Live orders, KPIs, revenue chart, menu management |

---

## 📧 Support

- Email: hello@derego.com
- Documentation: This README
- Issues: GitHub Issues

---

*Built with ❤️ for food lovers everywhere.*
