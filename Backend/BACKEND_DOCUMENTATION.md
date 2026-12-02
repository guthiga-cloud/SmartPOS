# ⚙️ Smart POS - Backend Architecture & File Documentation

Welcome to the **Smart POS Backend Documentation**. This document details the server architecture, Django REST Framework (DRF) apps, PostgreSQL database models, JWT security features, API endpoints, media/static storage, data flow, custom management commands, and production deployment scripts.

---

## 🛠️ Technology Stack

- **Framework**: Python 3.11 + Django 5.x + Django REST Framework (DRF)
- **Database**: Neon PostgreSQL (Cloud-hosted PostgreSQL with SSL connections via `dj-database-url`) / Local SQLite fallback
- **Authentication**: SimpleJWT (JSON Web Tokens) with custom serializers for role-based auto-approvals
- **Storage Layer**: 
  - **Static Files**: Custom WhiteNoise `SafeCompressedStaticFilesStorage` in `core/storage.py` (prevents missing map/sourcemap `FileNotFoundError` build failures)
  - **Media Assets (Images/DPs)**: Cloudinary API Storage (`MediaCloudinaryStorage`) when API keys are present, with automatic `FileSystemStorage` local fallback
- **Deployment Platform**: Render (`build.sh`, Gunicorn WSGI server)

---

## 📂 Folder & File Structure Overview

```
Backend/
├── config/                     # Django Project Configuration Root
│   ├── __init__.py
│   ├── asgi.py
│   ├── settings.py             # Database settings, CORS rules, SimpleJWT config, SSL headers & static files
│   ├── urls.py                 # Core API route registry & media file serving views
│   └── wsgi.py                 # WSGI entry point for Gunicorn web server
├── accounts/                   # Authentication & User Management App
│   ├── management/commands/
│   │   └── seed_users.py       # Auto-seeds Super Admin (Jst_morgan) & Admin (Dan_Kaga) on deployment
│   ├── models.py               # Custom User model (extending AbstractUser), Role & Permission models
│   ├── serializers.py          # ApprovedUserTokenObtainPairSerializer, UserSerializer, RoleSerializer
│   ├── urls.py                 # Auth endpoints (/login/, /register/, /profile/, /users/)
│   └── views.py                # Login, signup approval, suspension, lockdown & password change views
├── audit/                      # System Audit Logs App
│   ├── models.py               # AuditLog model (action, user, IP address, timestamp, details)
│   ├── urls.py
│   └── views.py                # Activity log querying API endpoints
├── core/                       # Shared Utilities & Base Exception Handlers
│   ├── exceptions.py           # Custom exception handler wrapping errors into structured JSON responses
│   ├── permissions.py          # Custom DRF permission classes (IsSuperAdmin, IsAdmin, IsApprovedUser)
│   └── storage.py              # SafeCompressedStaticFilesStorage & SafeCompressedManifestStaticFilesStorage
├── customers/                  # Customer Directory App
│   ├── models.py               # Customer model (name, phone, email, total_spent, loyalty_points)
│   ├── serializers.py
│   ├── urls.py
│   └── views.py
├── dashboard/                  # Dashboard Analytics App
│   ├── urls.py
│   └── views.py                # Real-time metrics API (total revenue, sales count, low stock count, expenses)
├── employees/                  # Employee Shift Attendance App
│   ├── models.py               # Attendance model (user, check_in_time, check_out_time, status)
│   ├── serializers.py
│   ├── urls.py
│   └── views.py                # Check-in, check-out, and shift duration calculation APIs
├── expenses/                   # Financial Expense Tracker App
│   ├── models.py               # Expense model (title, category, amount, description, recorded_by)
│   ├── serializers.py
│   ├── urls.py
│   └── views.py
├── inventory/                  # Stock Receiving & Movements App
│   ├── models.py               # StockIn model (product, supplier, quantity, cost_price, notes)
│   ├── serializers.py
│   ├── urls.py
│   └── views.py                # Receiving stock intake API (increments product stock_quantity)
├── products/                   # Product Catalog & Category App
│   ├── models.py               # Product model (name, brand, cost_price, selling_price, stock_quantity) & Category
│   ├── serializers.py
│   ├── urls.py
│   └── views.py                # Product CRUD operations, restock API & low stock threshold filters
├── reports/                    # Financial Reports & Export App
│   ├── urls.py
│   └── views.py                # Summary reports (Sales, Expenses, Net Profit) & CSV export file generator
├── sales/                      # Point of Sale Transactions App
│   ├── models.py               # Sale transaction model (invoice_number, payment_method, total_amount) & SaleItem
│   ├── serializers.py          # SaleSerializer (automatically deducts product stock_quantity upon checkout)
│   ├── urls.py
│   └── views.py                # Checkout, sale history & receipt retrieval APIs
├── suppliers/                  # Supplier/Vendor Contacts App
│   ├── models.py               # Supplier model (name, phone, email, address)
│   ├── serializers.py
│   ├── urls.py
│   └── views.py
├── build.sh                    # Render deployment build script (pip install, collectstatic, migrate, seed_users)
├── manage.py                   # Django CLI management executable
├── set_passwords.py            # Utility script to set default system passwords
├── Procfile                    # Gunicorn execution command for Render
└── requirements.txt            # Python package dependencies
```

---

## 💾 Data Storage Architecture & System Workflow

### 1. Relational Data Storage (Neon PostgreSQL & SQLite)
- **Production Storage**: Connects to **Neon PostgreSQL** via `DATABASE_URL` with SSL enforcement (`ssl_require=True`).
- **Data Persistence**: All transactional data (users, roles, sales receipts, inventory counts, audit logs, expenses, customer loyalty points) is stored relationally.
- **Database Safety**: Recommits or deployments **do not modify or delete** database contents. Data persists permanently across deployments.

### 2. Media Asset Storage (Cloudinary & Local Fallback)
- **Cloudinary Integration**: Used for user profile photos (DPs) and product images when environment variables (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`) are present.
- **Automatic Fallback**: If Cloudinary credentials are missing, Django automatically falls back to `FileSystemStorage` (`media/` directory).
- **Error Handling**: `UserSerializer.update()` safely intercepts image upload errors (e.g. invalid signature) so user text updates (names, phone, email) save cleanly even if an image upload fails.

### 3. Static Assets & Safe WhiteNoise Storage (`core/storage.py`)
- **Safe WhiteNoise Storage**: Implements `SafeCompressedStaticFilesStorage` to post-process static CSS/JS files during `collectstatic`.
- **Fault-Tolerant Compression**: Automatically skips missing sourcemap references (e.g., `bootstrap-theme.min.css.map` from DRF), preventing build crashes during Render deployment.

---

## 🔒 Initial Seed Credentials & Authentication

Initial system seed accounts are configured via `python manage.py seed_users` using environment variables (never hardcoded in source control):

| Account Role | Env Username Variable | Employee ID | Env Password Variable |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `SUPERADMIN_USERNAME` | `SUPER001` | `SUPERADMIN_PASSWORD` |
| **Admin** | `ADMIN_USERNAME` | `ADMIN001` | `ADMIN_PASSWORD` |

- Set `SUPERADMIN_PASSWORD` and `ADMIN_PASSWORD` in your Render Environment Variables (or local `.env` file).
- **Auto-Approval**: Super Admin users are automatically verified, activated, and assigned `Super Admin` privileges upon login.

---

## ⚙️ Automatic Inventory & Audit Workflows

- **Sales Checkout (`sales/serializers.py`)**: Completing a sale automatically reduces `Product.stock_quantity` by the sold quantity.
- **Stock Receiving (`inventory/views.py`)**: Recording incoming inventory stock automatically increases `Product.stock_quantity`.
- **System Audit Log (`audit/models.py`)**: Security actions (logins, password changes, account approvals, emergency lockdown) create immutable log entries recording the user, action, timestamp, and details.

---

## 🚀 Deployment & Management Commands

```bash
# Run database migrations
python manage.py migrate

# Seed initial system SuperAdmin and Admin accounts
python manage.py seed_users

# Run static file collection safely
python manage.py collectstatic --noinput

# Start local Django development server
python manage.py runserver
```
