import { Routes, Route, Navigate } from "react-router-dom";

import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";
import Profile from "../pages/auth/Profile";
import MainLayout from "../layouts/MainLayout";
import Dashboard from "../pages/dashboard/Dashboard";
import Products from "../pages/products/Products";
import Stock from "../pages/stock/Stock";
import Inventory from "../pages/inventory/Inventory";
import POS from "../pages/pos/POS";
import Receipt from "../pages/receipt/Receipt";
import Sales from "../pages/sales/Sales";
import Customers from "../pages/customers/Customers";
import Suppliers from "../pages/suppliers/Suppliers";
import Expenses from "../pages/expenses/Expenses";
import Reports from "../pages/reports/Reports";
import AdminEmployees from "../pages/admin/Employees";
import Attendance from "../pages/employees/Attendance";
import Audit from "../pages/audit/Audit";
import Settings from "../pages/settings/Settings";
import SessionTimeoutManager from "../components/SessionTimeoutManager";
import { getStoredToken, clearAuthSession } from "../utils/authStorage";

// Token & Session Validator Helper
const getValidToken = () => {
  const token = getStoredToken();
  if (!token || token === "undefined" || token === "null" || token.trim() === "") {
    clearAuthSession();
    return null;
  }
  return token;
};

// Root Redirect Helper
function RootRedirect() {
  const token = getValidToken();
  return token ? <Navigate to="/dashboard" replace /> : <Navigate to="/login" replace />;
}

// Protected Route Guard
function ProtectedRoute({ children }) {
  const token = getValidToken();
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public Auth Routes */}
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Protected Routes wrapped in MainLayout */}
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <SessionTimeoutManager>
              <MainLayout>
              <Routes>
                <Route path="dashboard" element={<Dashboard />} />
                <Route path="pos" element={<POS />} />
                <Route path="profile" element={<Profile />} />
                <Route path="products" element={<Products />} />
                <Route path="stock" element={<Stock />} />
                <Route path="inventory" element={<Inventory />} />
                <Route path="sales" element={<Sales />} />
                <Route path="receipt/:id" element={<Receipt />} />
                <Route path="customers" element={<Customers />} />
                <Route path="suppliers" element={<Suppliers />} />
                <Route path="expenses" element={<Expenses />} />
                <Route path="reports" element={<Reports />} />
                <Route path="admin/employees" element={<AdminEmployees />} />
                <Route path="attendance" element={<Attendance />} />
                <Route path="audit" element={<Audit />} />
                <Route path="settings" element={<Settings />} />
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Routes>
            </MainLayout>
          </SessionTimeoutManager>
        </ProtectedRoute>
      }
    />
  </Routes>
  );
}

export default AppRoutes;
