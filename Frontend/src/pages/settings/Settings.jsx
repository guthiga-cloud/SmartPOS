import { useState, useEffect } from "react";
import { getStoreSettings, updateStoreSettings, purgeSystemData } from "../../services/settingsService";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";

function Settings() {
  const { showToast } = useToast();
  const { user } = useAuth();
  const isSuperAdmin = user?.is_superuser || user?.role?.name === "Super Admin" || user?.role === "Super Admin";

  const [activeTab, setActiveTab] = useState("store");
  const [form, setForm] = useState({
    store_name: "",
    phone: "",
    email: "",
    address: "",
    tax: 0,
    currency: "KES",
    receipt_footer: "",
    primary_color: "#0284c7",
    sidebar_color: "#0f172a",
    font_family: "Inter",
    is_maintenance_mode: false,
    maintenance_message: "The POS system is currently undergoing scheduled maintenance. Please check back shortly.",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // System Data Reset States
  const [purgeRange, setPurgeRange] = useState("all_time");
  const [purgeDataType, setPurgeDataType] = useState("all");
  const [purgeStartDate, setPurgeStartDate] = useState("");
  const [purgeEndDate, setPurgeEndDate] = useState("");
  const [showPurgeModal, setShowPurgeModal] = useState(false);
  const [purgePassword, setPurgePassword] = useState("");
  const [purging, setPurging] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const data = await getStoreSettings();
      if (data) {
        setForm((prev) => ({ ...prev, ...data }));
        applySystemTheme(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const applySystemTheme = (settings) => {
    if (settings.primary_color) {
      document.documentElement.style.setProperty("--primary-color", settings.primary_color);
    }
    if (settings.sidebar_color) {
      document.documentElement.style.setProperty("--sidebar-bg", settings.sidebar_color);
    }
    if (settings.font_family) {
      document.body.style.fontFamily = `'${settings.font_family}', system-ui, sans-serif`;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await updateStoreSettings({ ...form, tax: 0 });
      if (updated) {
        applySystemTheme(updated);
      }
      showToast("Store Settings & Configurations Saved Successfully!", "success");
    } catch (err) {
      console.error("Save settings error:", err);
      const serverMsg = err.response?.data?.detail || err.response?.data?.error || (err.response?.data ? JSON.stringify(err.response.data) : null);
      showToast(serverMsg ? `Failed to update store settings: ${serverMsg}` : "Failed to update store settings. Please check server logs.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleExecutePurge = async (e) => {
    e.preventDefault();
    if (!purgePassword) return;
    setPurging(true);
    try {
      const res = await purgeSystemData({
        range: purgeRange,
        data_type: purgeDataType,
        start_date: purgeStartDate,
        end_date: purgeEndDate,
        password: purgePassword,
      });
      showToast(res.message || "Database records cleaned successfully!", "success");
      setShowPurgeModal(false);
      setPurgePassword("");
    } catch (err) {
      console.error(err);
      const msg = err.response?.data?.detail || "Failed to execute database cleanup.";
      showToast(msg, "error");
    } finally {
      setPurging(false);
    }
  };

  const primaryPresets = [
    { label: "Ocean Blue", color: "#0284c7" },
    { label: "Emerald Green", color: "#059669" },
    { label: "Royal Purple", color: "#7c3aed" },
    { label: "Indigo", color: "#4f46e5" },
    { label: "Amber Orange", color: "#d97706" },
    { label: "Teal", color: "#0d9488" },
    { label: "Crimson Red", color: "#dc2626" },
  ];

  const sidebarPresets = [
    { label: "Slate Dark", color: "#0f172a" },
    { label: "Navy Blue", color: "#1e293b" },
    { label: "Midnight", color: "#111827" },
    { label: "Deep Forest", color: "#042f2e" },
    { label: "Deep Indigo", color: "#1e1b4b" },
  ];

  const fontFamilies = [
    { label: "Inter (Modern Clean)", value: "Inter" },
    { label: "Roboto (Classic Standard)", value: "Roboto" },
    { label: "Outfit (Geometric Elegant)", value: "Outfit" },
    { label: "Open Sans (Neutral)", value: "Open Sans" },
    { label: "System UI (Browser Default)", value: "system-ui" },
  ];

  const tabs = [
    { id: "store", label: "🏬 Business Details" },
    { id: "receipt", label: "🧾 Receipt Setup" },
    ...(isSuperAdmin
      ? [
          { id: "appearance", label: "🎨 Color & Fonts" },
          { id: "maintenance", label: `🚧 Maintenance Mode ${form.is_maintenance_mode ? "⚠️" : ""}` },
          { id: "reset", label: "🗑️ Data Reset & Cleanup" },
        ]
      : []),
  ];

  const currentIndex = tabs.findIndex((t) => t.id === activeTab);
  const prevTab = currentIndex > 0 ? tabs[currentIndex - 1] : null;
  const nextTab = currentIndex < tabs.length - 1 ? tabs[currentIndex + 1] : null;

  if (loading) {
    return <div style={{ padding: 40, textAlign: "center", color: "#64748b", fontWeight: 600 }}>Loading Store Configurations...</div>;
  }

  return (
    <div style={{ maxWidth: 760, paddingBottom: 60 }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 900, color: "#0f172a", letterSpacing: "-0.5px" }}>
          Store Settings & System Control
        </h1>
        <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 14 }}>
          Navigate through setting groups using the category buttons below
        </p>
      </div>

      {/* Grouped Navigation Buttons */}
      <div style={{ display: "flex", gap: 10, marginBottom: 24, flexWrap: "wrap", borderBottom: "2px solid #e2e8f0", paddingBottom: 14 }}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            style={{
              padding: "10px 20px",
              borderRadius: 10,
              border: "none",
              backgroundColor:
                activeTab === tab.id
                  ? tab.id === "maintenance" && form.is_maintenance_mode
                    ? "#dc2626"
                    : "#0284c7"
                  : tab.id === "maintenance" && form.is_maintenance_mode
                  ? "#fef2f2"
                  : "#f1f5f9",
              color:
                activeTab === tab.id
                  ? "#ffffff"
                  : tab.id === "maintenance" && form.is_maintenance_mode
                  ? "#dc2626"
                  : "#475569",
              fontWeight: 800,
              fontSize: 13,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 6,
              boxShadow: activeTab === tab.id ? "0 2px 8px rgba(2, 132, 199, 0.25)" : "none",
              transition: "all 0.15s ease",
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        {/* ==================== GROUP 1: BUSINESS DETAILS ==================== */}
        {activeTab === "store" && (
          <div style={{ backgroundColor: "#ffffff", padding: 28, borderRadius: 16, border: "1px solid #e2e8f0", boxShadow: "0 2px 6px rgba(0,0,0,0.02)" }}>
            <h3 style={{ margin: "0 0 18px", fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
              🏬 Business Profile & Location
            </h3>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#334155", marginBottom: 6 }}>Store / Business Name</label>
              <input type="text" required value={form.store_name} onChange={(e) => setForm({ ...form, store_name: e.target.value })} style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid #cbd5e1", boxSizing: "border-box" }} />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#334155", marginBottom: 6 }}>Phone Number</label>
                <input type="text" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid #cbd5e1", boxSizing: "border-box" }} />
              </div>

              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#334155", marginBottom: 6 }}>Email Address</label>
                <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid #cbd5e1", boxSizing: "border-box" }} />
              </div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#334155", marginBottom: 6 }}>Physical Address</label>
              <textarea rows="2" required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid #cbd5e1", boxSizing: "border-box" }} />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#334155", marginBottom: 6 }}>Default System Currency</label>
              <input type="text" required value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid #cbd5e1", boxSizing: "border-box" }} />
            </div>
          </div>
        )}

        {/* ==================== GROUP 2: RECEIPT SETUP ==================== */}
        {activeTab === "receipt" && (
          <div style={{ backgroundColor: "#ffffff", padding: 28, borderRadius: 16, border: "1px solid #e2e8f0", boxShadow: "0 2px 6px rgba(0,0,0,0.02)" }}>
            <h3 style={{ margin: "0 0 18px", fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
              🧾 Receipt & Thermal Ticket Customization
            </h3>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#334155", marginBottom: 6 }}>Receipt Footer Message</label>
              <textarea rows="3" value={form.receipt_footer} onChange={(e) => setForm({ ...form, receipt_footer: e.target.value })} placeholder="e.g. Thank you for shopping with us! Please come again." style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid #cbd5e1", boxSizing: "border-box", fontSize: 13 }} />
            </div>

            <div style={{ padding: 16, backgroundColor: "#f8fafc", borderRadius: 10, border: "1px solid #e2e8f0", fontSize: 13, color: "#64748b" }}>
              ℹ️ Receipt headers automatically display your <strong>Store Name</strong>, <strong>Phone</strong>, and <strong>Address</strong> configured under Business Details.
            </div>
          </div>
        )}

        {/* ==================== GROUP 3: COLOR & FONTS (SUPERADMIN ONLY) ==================== */}
        {activeTab === "appearance" && isSuperAdmin && (
          <div style={{ backgroundColor: "#ffffff", padding: 28, borderRadius: 16, border: "1px solid #e2e8f0", boxShadow: "0 2px 6px rgba(0,0,0,0.02)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                  🎨 System Color Scheme & Font Typography
                </h3>
                <p style={{ margin: "2px 0 0", fontSize: 12, color: "#64748b" }}>Customize primary colors, sidebar background theme, and text fonts across the entire POS</p>
              </div>
              <span style={{ fontSize: 11, backgroundColor: "#f0f9ff", color: "#0284c7", padding: "4px 10px", borderRadius: 12, fontWeight: 800 }}>
                SuperAdmin Only
              </span>
            </div>

            {/* Primary Accent Color */}
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#334155", marginBottom: 8 }}>
                Primary Accent Color
              </label>
              <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 10 }}>
                <input
                  type="color"
                  value={form.primary_color}
                  onChange={(e) => setForm({ ...form, primary_color: e.target.value })}
                  style={{ width: 44, height: 44, padding: 0, border: "none", borderRadius: 8, cursor: "pointer" }}
                />
                <input
                  type="text"
                  value={form.primary_color}
                  onChange={(e) => setForm({ ...form, primary_color: e.target.value })}
                  style={{ width: 110, padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 13, fontWeight: 700 }}
                />
              </div>

              {/* Color Presets */}
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {primaryPresets.map((preset) => (
                  <button
                    key={preset.color}
                    type="button"
                    onClick={() => setForm({ ...form, primary_color: preset.color })}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "6px 12px",
                      borderRadius: 20,
                      border: form.primary_color === preset.color ? "2px solid #0f172a" : "1px solid #e2e8f0",
                      backgroundColor: "#f8fafc",
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    <span style={{ width: 12, height: 12, borderRadius: "50%", backgroundColor: preset.color }}></span>
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Sidebar Background Color */}
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#334155", marginBottom: 8 }}>
                Sidebar Background Color
              </label>
              <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 10 }}>
                <input
                  type="color"
                  value={form.sidebar_color}
                  onChange={(e) => setForm({ ...form, sidebar_color: e.target.value })}
                  style={{ width: 44, height: 44, padding: 0, border: "none", borderRadius: 8, cursor: "pointer" }}
                />
                <input
                  type="text"
                  value={form.sidebar_color}
                  onChange={(e) => setForm({ ...form, sidebar_color: e.target.value })}
                  style={{ width: 110, padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 13, fontWeight: 700 }}
                />
              </div>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {sidebarPresets.map((preset) => (
                  <button
                    key={preset.color}
                    type="button"
                    onClick={() => setForm({ ...form, sidebar_color: preset.color })}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "6px 12px",
                      borderRadius: 20,
                      border: form.sidebar_color === preset.color ? "2px solid #0f172a" : "1px solid #e2e8f0",
                      backgroundColor: "#f8fafc",
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    <span style={{ width: 12, height: 12, borderRadius: "50%", backgroundColor: preset.color }}></span>
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Font Family Selection */}
            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#334155", marginBottom: 8 }}>
                System Font Family
              </label>
              <select
                value={form.font_family}
                onChange={(e) => setForm({ ...form, font_family: e.target.value })}
                style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 14, fontWeight: 600 }}
              >
                {fontFamilies.map((font) => (
                  <option key={font.value} value={font.value}>
                    {font.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* ==================== GROUP 4: MAINTENANCE MODE (SUPERADMIN ONLY) ==================== */}
        {activeTab === "maintenance" && isSuperAdmin && (
          <div
            style={{
              backgroundColor: form.is_maintenance_mode ? "#fef2f2" : "#ffffff",
              padding: 28,
              borderRadius: 16,
              border: `2px solid ${form.is_maintenance_mode ? "#ef4444" : "#e2e8f0"}`,
              boxShadow: "0 2px 6px rgba(0,0,0,0.02)",
              transition: "all 0.3s ease",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: form.is_maintenance_mode ? "#991b1b" : "#0f172a", display: "flex", alignItems: "center", gap: 8 }}>
                  🚧 System Maintenance & Lockout Control
                </h3>
                <p style={{ margin: "2px 0 0", fontSize: 12, color: form.is_maintenance_mode ? "#b91c1c" : "#64748b" }}>
                  Instantly logout all users except SuperAdmin and lock system for maintenance updates
                </p>
              </div>

              {/* Maintenance Toggle Switch */}
              <label style={{ display: "flex", alignItems: "center", cursor: "pointer", gap: 10 }}>
                <span style={{ fontSize: 13, fontWeight: 800, color: form.is_maintenance_mode ? "#dc2626" : "#475569" }}>
                  {form.is_maintenance_mode ? "MAINTENANCE ACTIVE" : "SYSTEM ONLINE"}
                </span>
                <input
                  type="checkbox"
                  checked={form.is_maintenance_mode}
                  onChange={(e) => setForm({ ...form, is_maintenance_mode: e.target.checked })}
                  style={{ width: 22, height: 22, cursor: "pointer", accentColor: "#dc2626" }}
                />
              </label>
            </div>

            <div style={{ padding: "12px 16px", borderRadius: 10, backgroundColor: form.is_maintenance_mode ? "#fee2e2" : "#fef3c7", border: `1px solid ${form.is_maintenance_mode ? "#fca5a5" : "#fde68a"}`, color: form.is_maintenance_mode ? "#991b1b" : "#92400e", fontSize: 13, fontWeight: 600, marginBottom: 16 }}>
              ⚡ <strong>Instant Session Clearance:</strong> When activated and saved, all standard staff members (Admins, Cashiers, Employees) currently inside the system will be immediately logged out across all devices and shifts will be checked out automatically.
            </div>

            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: form.is_maintenance_mode ? "#991b1b" : "#334155", marginBottom: 6 }}>
                Maintenance Notice Message
              </label>
              <textarea
                rows="3"
                value={form.maintenance_message}
                onChange={(e) => setForm({ ...form, maintenance_message: e.target.value })}
                placeholder="Message displayed to staff members when system is undergoing maintenance..."
                style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid #cbd5e1", boxSizing: "border-box", fontSize: 13 }}
              />
            </div>
          </div>
        )}

        {/* ==================== GROUP 5: SYSTEM DATA RESET & CLEANUP (SUPERADMIN ONLY) ==================== */}
        {activeTab === "reset" && isSuperAdmin && (
          <div style={{ backgroundColor: "#ffffff", padding: 28, borderRadius: 16, border: "2px solid #fee2e2", boxShadow: "0 2px 6px rgba(0,0,0,0.02)" }}>
            <div style={{ marginBottom: 20 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900, color: "#dc2626", display: "flex", alignItems: "center", gap: 8 }}>
                🗑️ Selective System Data Reset & Cleanup
              </h3>
              <p style={{ margin: "4px 0 0", fontSize: 13, color: "#64748b" }}>
                Purge specific historical records (sales, expenses, shifts, or audit logs) by time period or perform a complete database reset.
              </p>
            </div>

            {/* Time Period Filter Selector */}
            <div style={{ marginBottom: 18 }}>
              <label style={{ display: "block", fontSize: 13, fontWeight: 800, color: "#334155", marginBottom: 6 }}>
                📅 Select Time Period to Clean
              </label>
              <select
                value={purgeRange}
                onChange={(e) => setPurgeRange(e.target.value)}
                style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 14, fontWeight: 700, backgroundColor: "#f8fafc" }}
              >
                <option value="all_time">💥 All Time (Full Database Wipe)</option>
                <option value="today">📅 Today</option>
                <option value="yesterday">📅 Yesterday</option>
                <option value="this_week">📅 This Week</option>
                <option value="last_week">📅 Last Week</option>
                <option value="this_month">📅 This Month</option>
                <option value="last_month">📅 Last Month</option>
                <option value="this_year">📅 This Year</option>
                <option value="last_year">📅 Last Year</option>
                <option value="custom">📅 Custom Date Range...</option>
              </select>
            </div>

            {/* Custom Date Range Picker */}
            {purgeRange === "custom" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 18, backgroundColor: "#eff6ff", padding: 14, borderRadius: 10, border: "1px solid #bfdbfe" }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#1d4ed8", marginBottom: 4 }}>From Start Date</label>
                  <input
                    type="date"
                    value={purgeStartDate}
                    onChange={(e) => setPurgeStartDate(e.target.value)}
                    style={{ width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid #93c5fd", fontSize: 13 }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#1d4ed8", marginBottom: 4 }}>To End Date</label>
                  <input
                    type="date"
                    value={purgeEndDate}
                    onChange={(e) => setPurgeEndDate(e.target.value)}
                    style={{ width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid #93c5fd", fontSize: 13 }}
                  />
                </div>
              </div>
            )}

            {/* Target Category Selector */}
            <div style={{ marginBottom: 24 }}>
              <label style={{ display: "block", fontSize: 13, fontWeight: 800, color: "#334155", marginBottom: 6 }}>
                📁 Select Data Category to Clean
              </label>
              <select
                value={purgeDataType}
                onChange={(e) => setPurgeDataType(e.target.value)}
                style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 14, fontWeight: 700, backgroundColor: "#f8fafc" }}
              >
                <option value="all">🔥 All Categories (Sales, Expenses, Shifts & Audit Logs)</option>
                <option value="sales">💰 Sales Transactions & Receipts Only</option>
                <option value="expenses">💸 Operational Expenses Only</option>
                <option value="shifts">⏱️ Employee Shift & Attendance Logs Only</option>
                <option value="audit">📜 System Audit Activity Logs Only</option>
              </select>
            </div>

            <div style={{ padding: "14px 16px", borderRadius: 10, backgroundColor: "#fef2f2", border: "1px solid #fca5a5", color: "#991b1b", fontSize: 13, marginBottom: 20, lineHeight: 1.5 }}>
              ⚠️ <strong>Permanent Action Warning:</strong> Deleting data for <strong>{purgeRange.replace("_", " ").toUpperCase()}</strong> will permanently remove matching records from the Django database. Store settings, custom themes, and user accounts will remain untouched.
            </div>

            <button
              type="button"
              onClick={() => setShowPurgeModal(true)}
              style={{
                width: "100%",
                padding: "14px",
                backgroundColor: "#dc2626",
                color: "#ffffff",
                border: "none",
                borderRadius: 10,
                fontWeight: 900,
                fontSize: 15,
                cursor: "pointer",
                boxShadow: "0 4px 12px rgba(220, 38, 38, 0.25)",
              }}
            >
              🔥 Execute Selective System Data Reset
            </button>
          </div>
        )}

        {/* Navigation & Save Action Bar */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, borderTop: "1px solid #e2e8f0", paddingTop: 20 }}>
          <div style={{ display: "flex", gap: 10 }}>
            {prevTab && (
              <button
                type="button"
                onClick={() => setActiveTab(prevTab.id)}
                style={{
                  padding: "12px 18px",
                  borderRadius: 10,
                  backgroundColor: "#ffffff",
                  color: "#475569",
                  border: "1px solid #cbd5e1",
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                ◀ {prevTab.label.split(" ")[1] || prevTab.label}
              </button>
            )}
            {nextTab && (
              <button
                type="button"
                onClick={() => setActiveTab(nextTab.id)}
                style={{
                  padding: "12px 18px",
                  borderRadius: 10,
                  backgroundColor: "#eff6ff",
                  color: "#0284c7",
                  border: "1px solid #bfdbfe",
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                {nextTab.label.split(" ")[1] || nextTab.label} ▶
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={saving}
            style={{
              padding: "14px 28px",
              borderRadius: 10,
              backgroundColor: form.primary_color || "#0284c7",
              color: "#fff",
              border: "none",
              fontWeight: 800,
              fontSize: 15,
              cursor: "pointer",
              boxShadow: "0 4px 12px rgba(2, 132, 199, 0.25)",
            }}
          >
            {saving ? "Saving Changes..." : "💾 Save Settings"}
          </button>
        </div>
      </form>

      {/* System Reset Password Authorization Modal */}
      {showPurgeModal && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(15, 23, 42, 0.65)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 99999 }}>
          <div style={{ backgroundColor: "#ffffff", padding: 28, borderRadius: 20, width: "100%", maxWidth: 480, boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)" }}>
            <h2 style={{ margin: "0 0 8px", fontSize: 18, fontWeight: 900, color: "#dc2626" }}>🔥 Authorize System Data Cleanup</h2>
            <p style={{ fontSize: 13, color: "#64748b", margin: "0 0 16px", lineHeight: 1.5 }}>
              Confirm deleting <strong>{purgeDataType.toUpperCase()}</strong> records for <strong>{purgeRange.replace("_", " ").toUpperCase()}</strong>. Enter your SuperAdmin account password to authorize.
            </p>

            <form onSubmit={handleExecutePurge}>
              <input
                type="password"
                required
                value={purgePassword}
                onChange={(e) => setPurgePassword(e.target.value)}
                placeholder="Enter SuperAdmin password..."
                style={{ width: "100%", padding: "12px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 14, marginBottom: 20, boxSizing: "border-box" }}
              />

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button
                  type="button"
                  onClick={() => { setShowPurgeModal(false); setPurgePassword(""); }}
                  style={{ padding: "10px 16px", borderRadius: 8, border: "1px solid #cbd5e1", backgroundColor: "#ffffff", color: "#475569", fontWeight: 700, cursor: "pointer" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={purging}
                  style={{ padding: "10px 18px", borderRadius: 8, border: "none", backgroundColor: "#dc2626", color: "#ffffff", fontWeight: 800, cursor: purging ? "not-allowed" : "pointer" }}
                >
                  {purging ? "Wiping Data..." : "Confirm & Execute Reset"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Settings;
