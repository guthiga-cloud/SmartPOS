import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation, Outlet } from "react-router-dom";
import { logout, getProfile } from "../services/authService";
import { getStoreSettings } from "../services/settingsService";
import { getMediaUrl } from "../api/axios";
import MaintenanceOverlay from "../components/MaintenanceOverlay";

import { getStoredUser } from "../utils/authStorage";

function MainLayout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [storeSettings, setStoreSettings] = useState(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [imgError, setImgError] = useState(false);

  // Accordion state for navigation sections
  const [openSections, setOpenSections] = useState({
    operations: true,
    inventory: true,
    finance: true,
    staff: true,
    system: true,
    account: true,
  });

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (!mobile) setIsMobileOpen(false);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    const storedUser = getStoredUser();
    if (storedUser) {
      setUser(storedUser);
    }

    getProfile().then((data) => {
      if (data) {
        setUser((prev) => ({ ...prev, ...data }));
      }
    }).catch((err) => console.error(err));

    const fetchSettings = () => {
      getStoreSettings().then((settings) => {
        if (settings) {
          setStoreSettings(settings);
          if (settings.primary_color) {
            document.documentElement.style.setProperty("--primary-color", settings.primary_color);
          }
          if (settings.sidebar_color) {
            document.documentElement.style.setProperty("--sidebar-bg", settings.sidebar_color);
          }
          if (settings.font_family) {
            document.body.style.fontFamily = `'${settings.font_family}', system-ui, sans-serif`;
          }
        }
      }).catch((err) => console.error(err));
    };

    fetchSettings();
    const intervalId = setInterval(fetchSettings, 3000);

    return () => {
      clearInterval(intervalId);
    };
  }, []);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
    } catch (e) {
      console.error(e);
    } finally {
      navigate("/login");
    }
  };

  const getRoleName = () => {
    if (!user) return "Employee";
    if (typeof user.role === "string") return user.role;
    if (user.role && typeof user.role === "object" && user.role.name) return user.role.name;
    if (user.role_name) return user.role_name;
    return "Employee";
  };

  const role = getRoleName();
  const isAdminOrSuper = role === "Super Admin" || role === "Admin";
  const isSuperAdmin = role === "Super Admin";

  const toggleSection = (sectionKey) => {
    setOpenSections((prev) => ({ ...prev, [sectionKey]: !prev[sectionKey] }));
  };

  // Grouped Navigation Sections as requested by user
  const navGroups = [
    {
      key: "operations",
      title: "OPERATIONS",
      icon: "⚡",
      items: [
        { path: "/dashboard", label: "Dashboard", icon: "📊", roles: ["Super Admin", "Admin", "Employee"] },
        { path: "/pos", label: "Sales", icon: "🛒", roles: ["Super Admin", "Admin", "Employee"] },
        { path: "/sales", label: "Sales History", icon: "🧾", roles: ["Super Admin", "Admin", "Employee"] },
      ],
    },
    {
      key: "inventory",
      title: "STOCK & INVENTORY",
      icon: "📦",
      items: [
        { path: "/stock", label: "Stock", icon: "📦", roles: ["Super Admin", "Admin", "Employee"] },
        { path: "/inventory", label: "Inventory", icon: "📊", roles: ["Super Admin", "Admin", "Employee"] },
      ],
    },
    {
      key: "finance",
      title: "FINANCE & REPORTING",
      icon: "💸",
      items: [
        { path: "/reports", label: "Reports & Analytics", icon: "📈", roles: ["Super Admin", "Admin"] },
      ],
    },
    {
      key: "staff",
      title: "STAFF & SECURITY",
      icon: "🛡️",
      items: [
        { path: "/admin/employees", label: "Employee Approvals", icon: "🛡️", roles: ["Super Admin", "Admin"] },
        { path: "/attendance", label: "Attendance", icon: "⏱️", roles: ["Super Admin", "Admin"] },
        { path: "/audit", label: "Audit Logs", icon: "📋", roles: ["Super Admin"] },
      ],
    },
    {
      key: "system",
      title: "SYSTEM",
      icon: "⚙️",
      items: [
        { path: "/settings", label: "Store Settings", icon: "⚙️", roles: ["Super Admin"] },
      ],
    },
    {
      key: "account",
      title: "ACCOUNT",
      icon: "👤",
      items: [
        { path: "/profile", label: "My Profile", icon: "👤", roles: ["Super Admin", "Admin", "Employee"] },
      ],
    },
  ];

  const sidebarWidth = isCollapsed ? 76 : 265;
  const isMaintenanceActive = storeSettings?.is_maintenance_mode;

  if (isMaintenanceActive && !isSuperAdmin) {
    return <MaintenanceOverlay message={storeSettings?.maintenance_message} storeName={storeSettings?.store_name} />;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
      {isMaintenanceActive && isSuperAdmin && (
        <div
          style={{
            backgroundColor: "#fef3c7",
            borderBottom: "2px solid #f59e0b",
            color: "#b45309",
            padding: "10px 20px",
            fontWeight: 800,
            fontSize: 13,
            textAlign: "center",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            zIndex: 1000,
          }}
        >
          <span>🚧 SYSTEM MAINTENANCE MODE IS ACTIVE:</span> Non-SuperAdmin staff members are currently locked out of the POS system.
        </div>
      )}
      <div style={{ display: "flex", flex: 1, minHeight: "100vh", backgroundColor: "#f0f9ff" }}>
        {/* Mobile Backdrop Overlay */}
        {isMobile && isMobileOpen && (
          <div
            onClick={() => setIsMobileOpen(false)}
            style={{
              position: "fixed",
              inset: 0,
              backgroundColor: "rgba(15, 23, 42, 0.6)",
              backdropFilter: "blur(4px)",
              zIndex: 9998,
            }}
          />
        )}

        {/* Collapsible / Off-Canvas Mobile Sidebar */}
        <aside
          style={{
            width: isMobile ? 260 : sidebarWidth,
            position: isMobile ? "fixed" : "relative",
            top: 0,
            bottom: 0,
            left: isMobile ? (isMobileOpen ? 0 : -280) : 0,
            zIndex: isMobile ? 9999 : 1,
            backgroundColor: storeSettings?.sidebar_color || "var(--sidebar-bg, #0f172a)",
            color: "#f8fafc",
            display: "flex",
            flexDirection: "column",
            transition: isMobile
              ? "left 0.25s cubic-bezier(0.4, 0, 0.2, 1)"
              : "width 0.25s cubic-bezier(0.4, 0, 0.2, 1)",
            overflowX: "hidden",
            boxShadow: "4px 0 14px rgba(0,0,0,0.15)",
          }}
        >
        {/* Brand Header */}
        <div style={{ padding: isCollapsed ? "16px 12px" : "20px", borderBottom: "1px solid #1e293b", display: "flex", alignItems: "center", gap: 12, justifyContent: isCollapsed ? "center" : "flex-start" }}>
          <img
            src="/logo.png"
            alt="Immanutech Logo"
            style={{ width: 42, height: 42, objectFit: "contain", borderRadius: 8, backgroundColor: "#ffffff", padding: 4, flexShrink: 0 }}
          />
          {!isCollapsed && (
            <div style={{ whiteSpace: "nowrap", overflow: "hidden" }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, letterSpacing: -0.5, color: "#ffffff" }}>Immanutech</h3>
              <span style={{ fontSize: 11, color: "#38bdf8", fontWeight: 600 }}>Limited</span>
            </div>
          )}
        </div>

        {/* Grouped Navigation */}
        <nav style={{ flex: 1, padding: "16px 10px", overflowY: "auto" }}>
          {navGroups.map((group) => {
            const accessibleItems = group.items.filter((item) => {
              if (isSuperAdmin) return true;
              return item.roles.some((r) => r.toLowerCase() === role.toLowerCase());
            });
            if (accessibleItems.length === 0) return null;

            const isOpen = openSections[group.key];

            return (
              <div key={group.key} style={{ marginBottom: 16 }}>
                {/* Group Section Header */}
                {!isCollapsed ? (
                  <div
                    onClick={() => toggleSection(group.key)}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "6px 10px",
                      cursor: "pointer",
                      color: "#64748b",
                      fontSize: 11,
                      fontWeight: 700,
                      letterSpacing: 0.8,
                      userSelect: "none",
                    }}
                  >
                    <span>{group.title}</span>
                    <span style={{ fontSize: 10, transition: "transform 0.2s ease", transform: isOpen ? "rotate(0deg)" : "rotate(-90deg)" }}>
                      ▼
                    </span>
                  </div>
                ) : (
                  <div style={{ textAlign: "center", color: "#64748b", fontSize: 14, margin: "8px 0 4px" }} title={group.title}>
                    {group.icon}
                  </div>
                )}

                {/* Section Items */}
                {(isOpen || isCollapsed) && (
                  <div style={{ marginTop: 4 }}>
                    {accessibleItems.map((link) => {
                      const active = location.pathname === link.path;
                      return (
                        <Link
                          key={link.path}
                          to={link.path}
                          onClick={() => {
                            if (isMobile) setIsMobileOpen(false);
                          }}
                          title={isCollapsed ? link.label : ""}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 12,
                            padding: isCollapsed ? "12px" : "10px 14px",
                            borderRadius: 8,
                            marginBottom: 4,
                            textDecoration: "none",
                            fontWeight: active ? 600 : 400,
                            fontSize: 14,
                            color: active ? "#ffffff" : "#94a3b8",
                            backgroundColor: active ? "#0284c7" : "transparent",
                            boxShadow: active ? "0 4px 6px -1px rgba(2, 132, 199, 0.3)" : "none",
                            justifyContent: isCollapsed ? "center" : "flex-start",
                            transition: "all 0.15s ease",
                          }}
                        >
                          <span style={{ fontSize: 18, flexShrink: 0 }}>{link.icon}</span>
                          {!isCollapsed && <span style={{ whiteSpace: "nowrap" }}>{link.label}</span>}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* User Profile & Logout footer */}
        <div style={{ padding: isCollapsed ? "12px 8px" : "16px", borderTop: "1px solid #1e293b", backgroundColor: "#070a12" }}>
          {!isCollapsed ? (
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
              <div style={{ width: 36, height: 36, borderRadius: "50%", backgroundColor: "#0284c7", color: "#ffffff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 14, flexShrink: 0, overflow: "hidden" }}>
                {user?.profile_picture && !imgError ? (
                  <img src={getMediaUrl(user.profile_picture)} alt="DP" onError={() => setImgError(true)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                ) : (
                  user?.username ? user.username.substring(0, 2).toUpperCase() : "US"
                )}
              </div>
              <div style={{ flex: 1, overflow: "hidden" }}>
                <div style={{ fontSize: 14, fontWeight: 600, color: "#f8fafc", whiteSpace: "nowrap", textOverflow: "ellipsis", overflow: "hidden" }}>
                  {user?.username || "Logged User"}
                </div>
                <span
                  style={{
                    display: "inline-block",
                    padding: "2px 8px",
                    borderRadius: 12,
                    fontSize: 11,
                    fontWeight: 700,
                    backgroundColor: isSuperAdmin ? "#dc2626" : isAdminOrSuper ? "#eab308" : "#22c55e",
                    color: isSuperAdmin ? "#ffffff" : isAdminOrSuper ? "#422006" : "#ffffff",
                  }}
                >
                  {role}
                </span>
              </div>
            </div>
          ) : (
            <div style={{ textAlignment: "center", marginBottom: 10, display: "flex", justifyContent: "center" }} title={`${user?.username} (${role})`}>
              <div style={{ width: 34, height: 34, borderRadius: "50%", backgroundColor: "#0284c7", color: "#ffffff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 13, overflow: "hidden" }}>
                {user?.profile_picture && !imgError ? (
                  <img src={getMediaUrl(user.profile_picture)} alt="DP" onError={() => setImgError(true)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                ) : (
                  user?.username ? user.username.substring(0, 2).toUpperCase() : "US"
                )}
              </div>
            </div>
          )}

          <button
            onClick={handleLogout}
            disabled={loggingOut}
            title={isCollapsed ? "Logout Shift" : ""}
            style={{
              width: "100%",
              padding: isCollapsed ? "10px 0" : "8px 12px",
              borderRadius: 6,
              border: "1px solid #ef4444",
              backgroundColor: "#ef4444",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              boxShadow: "0 2px 4px rgba(239, 68, 68, 0.2)",
            }}
          >
            🔒 {!isCollapsed && (loggingOut ? "Signing Out..." : "Logout")}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        {/* Navbar Header with Sidebar Toggle Button */}
        <header style={{ height: 64, backgroundColor: "#ffffff", borderBottom: "2px solid #e0f2fe", padding: isMobile ? "0 12px" : "0 24px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {/* Sidebar Toggle Open/Close Button */}
            <button
              onClick={() => isMobile ? setIsMobileOpen(!isMobileOpen) : setIsCollapsed(!isCollapsed)}
              title={isMobile ? "Toggle Navigation Drawer" : isCollapsed ? "Expand Sidebar Menu" : "Collapse Sidebar Menu"}
              style={{
                width: 38,
                height: 38,
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                backgroundColor: "#f8fafc",
                color: "#0f172a",
                fontSize: 18,
                fontWeight: 700,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transition: "all 0.15s ease",
              }}
            >
              ☰
            </button>

            {/* Global Back Navigation Button */}
            <button
              onClick={() => navigate(-1)}
              title="Go Back to Previous Page"
              style={{
                padding: "8px 12px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                backgroundColor: "#ffffff",
                color: "#0f172a",
                fontSize: 13,
                fontWeight: 800,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 4,
                boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
              }}
            >
              ← <span style={{ display: isMobile ? "none" : "inline" }}>Back</span>
            </button>

            <div style={{ fontWeight: 700, color: "#0f172a", fontSize: isMobile ? 13 : 15, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: isMobile ? 180 : 350 }}>
              {isMobile ? user?.username : `Welcome, ${user?.username}`}
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          </div>
        </header>

        {/* Page Content container */}
        <main style={{ flex: 1, padding: 24, overflowY: "auto" }}>
          {children || <Outlet />}
        </main>
      </div>
    </div>
  </div>
  );
}

export default MainLayout;
