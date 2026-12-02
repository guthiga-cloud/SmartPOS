# 🖥️ Smart POS - Frontend Architecture & File Documentation

Welcome to the **Smart POS Frontend Documentation**. This document details the React SPA architecture, component structure, state management, HTTP communication with the Django backend, data storage mechanisms, security rules, and deployment instructions.

---

## 🛠️ Technology Stack & Libraries

- **Framework**: React 18 + Vite (Fast HMR & Optimized Production Bundles)
- **Routing**: React Router DOM v7 (SPA Client-Side Navigation)
- **HTTP Client**: Axios (with custom Request/Response Interceptors)
- **Styling**: Vanilla CSS with Design Tokens & CSS Custom Variables (`index.css`)
- **State & Alerts**: Context API (`AuthContext`, `ToastContext`), Custom Hooks (`useToast`, `useAuth`)
- **Storage**: `sessionStorage` (for tab-isolated JWT authentication)
- **Deployment Platform**: Netlify (`netlify.toml` SPA redirects)

---

## 📂 Folder & File Structure Overview

```
Frontend/
├── public/                     # Static assets served at root (logos, background images, favicon)
│   ├── bg.png                  # Login/Register glassmorphism background banner
│   ├── logo.png                # Immanutech Limited corporate logo
│   └── favicon.ico
├── src/
│   ├── api/                    # Central HTTP Axios Client & Interceptors
│   │   └── axios.js            # Base URL, JWT bearer headers, error handlers, HTTPS conversion
│   ├── components/             # Reusable UI overlays & System Monitors
│   │   ├── MaintenanceOverlay.jsx # Maintenance lock screen for non-superadmin users
│   │   └── SessionTimeoutManager.jsx # Auto 15m inactivity timer & 60s warning countdown modal
│   ├── context/                # React Context Providers for global state
│   │   ├── AuthContext.jsx     # User authentication state provider
│   │   └── ToastContext.jsx    # Toast notification banners & modal confirmation dialog system
│   ├── layouts/                # Wrapper Layouts
│   │   └── MainLayout.jsx      # Primary App Dashboard Shell (Sidebar, Header, Profile Avatar, Navigation)
│   ├── pages/                  # Application Feature Views
│   │   ├── admin/Employees.jsx # User management, roles, approval workflow & emergency lockdown
│   │   ├── audit/Audit.jsx     # Immutable system activity & transaction audit logs
│   │   ├── auth/               # Authentication Pages
│   │   │   ├── Login.jsx       # Sign in page with error handling & maintenance warnings
│   │   │   ├── Profile.jsx     # User profile details, avatar upload & password change
│   │   │   └── Register.jsx    # New employee self-registration request form
│   │   ├── customers/Customers.jsx # Customer directory & loyalty tracking
│   │   ├── dashboard/Dashboard.jsx # High-level sales metrics, graphs, low stock alerts & analytics
│   │   ├── employees/Attendance.jsx # Employee shift check-in / check-out tracker & duration metrics
│   │   ├── expenses/Expenses.jsx   # Expense recording, categorization & budget tracking
│   │   ├── inventory/Inventory.jsx # Stock movements, check-ins & supplier orders
│   │   ├── pos/POS.jsx         # Point of Sale cashier interface (cart, cash/M-Pesa payment, stock checks)
│   │   ├── products/           # Catalog management
│   │   │   ├── AddProduct.jsx  # Dedicated product entry form
│   │   │   └── Products.jsx    # Main product catalog grid, search, low stock filter & category modals
│   │   ├── receipt/Receipt.jsx # Thermal receipt printable view & M-Pesa transaction details
│   │   ├── reports/Reports.jsx # Financial summary reports & CSV export generation
│   │   ├── sales/Sales.jsx     # Sales transaction history & refund logs
│   │   ├── settings/Settings.jsx # Store settings, currency, theme presets & database purge
│   │   └── stock/Stock.jsx     # Stock intake, restock modal & category creation
│   ├── routes/
│   │   └── AppRoutes.jsx       # Route definitions, ProtectedRoute guard & SessionTimeout wrapper
│   ├── services/               # API Data Service Layer (DRF Endpoints Mapping)
│   │   ├── attendanceService.js
│   │   ├── auditService.js
│   │   ├── authService.js
│   │   ├── customerService.js
│   │   ├── dashboardService.js
│   │   ├── expenseService.js
│   │   ├── inventoryService.js
│   │   ├── productService.js
│   │   ├── receiptService.js
│   │   ├── reportService.js
│   │   ├── saleService.js
│   │   ├── settingsService.js
│   │   └── supplierService.js
│   ├── utils/
│   │   └── authStorage.js      # Strict sessionStorage helper for tab-close auto logout
│   ├── App.jsx                 # Main application wrapper with ToastProvider
│   ├── index.css               # Global CSS variables, scrollbars & reset styles
│   └── main.jsx                # React DOM entry point wrapped in StrictMode & AuthProvider
├── .env.production             # Production environment variables (Render backend URL)
├── netlify.toml                # Netlify SPA redirect rules (`/*` -> `/index.html`)
├── package.json                # Project dependencies & npm build scripts
└── vite.config.js              # Vite build configurations & plugins
```

---

## ⚡ Data Flow & System Execution Guide

### 1. HTTP Client & Interceptors (`src/api/axios.js`)
- **Base URL Resolution**: Pulls `VITE_API_BASE_URL` (defaults to `https://backend-immanutech.onrender.com/api/`).
- **Authorization Header**: Automatically attaches `Authorization: Bearer <access_token>` to every request.
- **Multipart Form Handling**: Automatically removes default `Content-Type` headers for `FormData` submissions (profile picture uploads, product images) so browsers construct boundary parameters correctly.
- **JWT Token Refresh**: Intercepts `401 Unauthorized` responses and automatically requests a fresh access token using the stored `refresh` token.
- **Maintenance Enforcement**: Listens for HTTP `503` or `403 Maintenance` responses from the backend and locks non-superadmin sessions into Maintenance Mode.

### 2. Client-Side Data Storage & Tab Isolation (`src/utils/authStorage.js`)
- **Session Isolation**: Auth tokens (`access`, `refresh`) and user metadata (`loggedInUser`) are saved in `sessionStorage`.
- **Tab-Close Safety**: Closing a browser tab automatically destroys session data, requiring re-authentication upon opening a new tab.
- **Inactivity Timeout (`SessionTimeoutManager.jsx`)**: Tracks user mouse/keyboard activity. Displays a 60-second warning modal at 14 minutes and logs out automatically at 15 minutes of inactivity.

### 3. POS Cashier Checkout & Receipt Data Flow
1. **Cart Operations**: Products are selected and added to local cart state in [`POS.jsx`](file:///c:/Users/Jst_morgan/Desktop/AntiGravity/Smart%20POS/Frontend/src/pages/pos/POS.jsx).
2. **Checkout Submission**: `POS.jsx` sends the order payload to `POST /api/sales/checkout/`.
3. **Backend Processing**: The backend validates stock levels, creates `Sale` and `SaleItem` records, deducts `Product.stock_quantity`, and returns receipt metadata.
4. **Receipt Generation**: Navigates to `/receipt/:saleId` ([`Receipt.jsx`](file:///c:/Users/Jst_morgan/Desktop/AntiGravity/Smart%20POS/Frontend/src/pages/receipt/Receipt.jsx)) for thermal printing.

---

## 🚀 Build & Deployment Commands

```bash
# Install dependencies
npm install

# Run local development server
npm run dev

# Build production bundle
npm run build
```
