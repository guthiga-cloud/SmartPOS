import { useState, useEffect, useMemo } from "react";
import { getAuditLogs } from "../../services/auditService";
import { getAdminSecurityLogs } from "../../services/authService";
import { getMediaUrl } from "../../api/axios";

function Audit() {
  const [activeTab, setActiveTab] = useState("OPERATIONAL"); // "OPERATIONAL" or "SECURITY"

  // Operational logs state
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedUserKey, setSelectedUserKey] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [actionFilter, setActionFilter] = useState("ALL");

  // Security logs state
  const [securityData, setSecurityData] = useState({ kpis: {}, results: [] });
  const [securityLoading, setSecurityLoading] = useState(false);
  const [securitySearch, setSecuritySearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState("ALL");
  const [eventTypeFilter, setEventTypeFilter] = useState("ALL");

  useEffect(() => {
    loadAuditLogs();
    loadSecurityLogs();
  }, []);

  const loadAuditLogs = async () => {
    setLoading(true);
    try {
      const data = await getAuditLogs();
      setLogs(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadSecurityLogs = async () => {
    setSecurityLoading(true);
    try {
      const params = {};
      if (securitySearch) params.search = securitySearch;
      if (severityFilter !== "ALL") params.severity = severityFilter;
      if (eventTypeFilter !== "ALL") params.event_type = eventTypeFilter;

      const data = await getAdminSecurityLogs(params);
      setSecurityData(data || { kpis: {}, results: [] });
    } catch (err) {
      console.error("Failed to load security logs:", err);
    } finally {
      setSecurityLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === "SECURITY") {
      const timer = setTimeout(() => {
        loadSecurityLogs();
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [securitySearch, severityFilter, eventTypeFilter, activeTab]);

  // Group logs by user for Operational Audit
  const userGroupedData = useMemo(() => {
    const map = {};
    logs.forEach((log) => {
      const key = log.user || "System / Automated";
      if (!map[key]) {
        map[key] = {
          username: key,
          fullName: log.user_full_name || key,
          role: log.user_role || "System",
          profilePicture: log.user_profile_picture,
          logs: [],
          totalLogs: 0,
          lastActivity: log.created_at,
          lastAction: log.action,
        };
      }
      map[key].logs.push(log);
      map[key].totalLogs += 1;
    });
    return Object.values(map);
  }, [logs]);

  // Filtered users list
  const filteredUsers = useMemo(() => {
    return userGroupedData.filter((u) => {
      const matchesSearch =
        u.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.role.toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;

      if (actionFilter !== "ALL") {
        const hasAction = u.logs.some((l) => l.action === actionFilter);
        if (!hasAction) return false;
      }

      return true;
    });
  }, [userGroupedData, searchQuery, actionFilter]);

  const selectedUserData = useMemo(() => {
    if (!selectedUserKey) return null;
    return userGroupedData.find((u) => u.username === selectedUserKey) || null;
  }, [userGroupedData, selectedUserKey]);

  const getSeverityBadge = (severity) => {
    switch (severity) {
      case "CRITICAL":
        return { bg: "#fee2e2", color: "#991b1b", border: "#f87171", icon: "🚨" };
      case "HIGH":
        return { bg: "#ffedd5", color: "#9a3412", border: "#fb923c", icon: "⚠️" };
      case "WARNING":
        return { bg: "#fef9c3", color: "#854d0e", border: "#facc15", icon: "⚡" };
      default:
        return { bg: "#e0f2fe", color: "#0369a1", border: "#7dd3fc", icon: "ℹ️" };
    }
  };

  return (
    <div>
      {/* Page Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, flexWrap: "wrap", gap: 16 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: "#0f172a" }}>System Audit & Security Center</h1>
          <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 14 }}>
            Comprehensive operational activity tracking and real-time security threat audit logs
          </p>
        </div>

        {/* Tab Switcher */}
        <div style={{ display: "flex", backgroundColor: "#e2e8f0", padding: 4, borderRadius: 10, gap: 4 }}>
          <button
            onClick={() => setActiveTab("OPERATIONAL")}
            style={{
              padding: "8px 16px",
              borderRadius: 8,
              border: "none",
              backgroundColor: activeTab === "OPERATIONAL" ? "#ffffff" : "transparent",
              color: activeTab === "OPERATIONAL" ? "#0f172a" : "#64748b",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
              boxShadow: activeTab === "OPERATIONAL" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            📋 Operational Audit Trail
          </button>
          <button
            onClick={() => setActiveTab("SECURITY")}
            style={{
              padding: "8px 16px",
              borderRadius: 8,
              border: "none",
              backgroundColor: activeTab === "SECURITY" ? "#0284c7" : "transparent",
              color: activeTab === "SECURITY" ? "#ffffff" : "#64748b",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
              boxShadow: activeTab === "SECURITY" ? "0 2px 4px rgba(2, 132, 199, 0.2)" : "none",
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            🛡️ Security Threat Logs
            {securityData.kpis?.security_alerts > 0 && (
              <span
                style={{
                  backgroundColor: "#ef4444",
                  color: "#ffffff",
                  fontSize: 11,
                  padding: "1px 6px",
                  borderRadius: 10,
                  fontWeight: 800,
                }}
              >
                {securityData.kpis.security_alerts}
              </span>
            )}
          </button>
        </div>
      </div>

      {activeTab === "SECURITY" ? (
        /* ========================================================================= */
        /* TAB 2: REAL-TIME SECURITY THREAT LOGS & KPI CARDS                         */
        /* ========================================================================= */
        <div>
          {/* KPI Summary Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16, marginBottom: 24 }}>
            <div style={{ backgroundColor: "#ffffff", padding: 18, borderRadius: 12, border: "1px solid #e2e8f0", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>Total Security Events</div>
              <div style={{ fontSize: 28, fontWeight: 800, color: "#0f172a", marginTop: 6 }}>
                {securityData.kpis?.total_events || 0}
              </div>
              <div style={{ fontSize: 11, color: "#10b981", marginTop: 4, fontWeight: 600 }}>24/7 Monitored</div>
            </div>

            <div style={{ backgroundColor: "#ffffff", padding: 18, borderRadius: 12, border: "1px solid #fed7aa", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#ea580c", textTransform: "uppercase" }}>Security Alerts</div>
              <div style={{ fontSize: 28, fontWeight: 800, color: "#c2410c", marginTop: 6 }}>
                {securityData.kpis?.security_alerts || 0}
              </div>
              <div style={{ fontSize: 11, color: "#ea580c", marginTop: 4, fontWeight: 600 }}>Warning / High / Critical</div>
            </div>

            <div style={{ backgroundColor: "#ffffff", padding: 18, borderRadius: 12, border: "1px solid #fecaca", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#dc2626", textTransform: "uppercase" }}>Locked Accounts</div>
              <div style={{ fontSize: 28, fontWeight: 800, color: "#991b1b", marginTop: 6 }}>
                {securityData.kpis?.locked_accounts || 0}
              </div>
              <div style={{ fontSize: 11, color: "#dc2626", marginTop: 4, fontWeight: 600 }}>Active Brute-Force Lockouts</div>
            </div>

            <div style={{ backgroundColor: "#ffffff", padding: 18, borderRadius: 12, border: "1px solid #e2e8f0", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>Blocked Registrations</div>
              <div style={{ fontSize: 28, fontWeight: 800, color: "#475569", marginTop: 6 }}>
                {securityData.kpis?.blocked_registrations || 0}
              </div>
              <div style={{ fontSize: 11, color: "#64748b", marginTop: 4, fontWeight: 600 }}>Exceeded Device / IP limit</div>
            </div>
          </div>

          {/* Search & Filter Bar */}
          <div
            style={{
              backgroundColor: "#ffffff",
              padding: 16,
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              marginBottom: 20,
              display: "flex",
              gap: 12,
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", flex: 1 }}>
              <input
                type="text"
                placeholder="🔍 Search security logs by User, IP, Action, or Description..."
                value={securitySearch}
                onChange={(e) => setSecuritySearch(e.target.value)}
                style={{
                  padding: "9px 14px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                  minWidth: 260,
                  flex: 1,
                }}
              />

              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                style={{
                  padding: "9px 14px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                  backgroundColor: "#ffffff",
                  fontWeight: 600,
                }}
              >
                <option value="ALL">All Severities</option>
                <option value="INFO">Info</option>
                <option value="WARNING">Warning</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>

              <select
                value={eventTypeFilter}
                onChange={(e) => setEventTypeFilter(e.target.value)}
                style={{
                  padding: "9px 14px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                  backgroundColor: "#ffffff",
                  fontWeight: 600,
                }}
              >
                <option value="ALL">All Event Types</option>
                <option value="ACCOUNT_LOCKED">Account Locked</option>
                <option value="FAILED_LOGIN">Failed Login</option>
                <option value="REGISTRATION_BLOCKED">Registration Blocked</option>
                <option value="SPOOFED_FILE_UPLOAD">Spoofed File Upload</option>
                <option value="BOT_BLOCKED">Bot Blocked</option>
                <option value="USER_LOGIN">User Login</option>
                <option value="USER_LOGOUT">User Logout</option>
                <option value="USER_REGISTERED">User Registered</option>
                <option value="PASSWORD_RESET">Password Reset</option>
              </select>
            </div>

            <button
              onClick={loadSecurityLogs}
              disabled={securityLoading}
              style={{
                padding: "9px 16px",
                backgroundColor: "#0f172a",
                color: "#ffffff",
                border: "none",
                borderRadius: 8,
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              🔄 {securityLoading ? "Refreshing..." : "Refresh Logs"}
            </button>
          </div>

          {/* Security Events Table */}
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              overflow: "hidden",
              boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
            }}
          >
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 13 }}>
              <thead>
                <tr style={{ backgroundColor: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
                  <th style={{ padding: "12px 16px", color: "#475569", fontWeight: 700 }}>Timestamp</th>
                  <th style={{ padding: "12px 16px", color: "#475569", fontWeight: 700 }}>Severity</th>
                  <th style={{ padding: "12px 16px", color: "#475569", fontWeight: 700 }}>Event Type</th>
                  <th style={{ padding: "12px 16px", color: "#475569", fontWeight: 700 }}>User</th>
                  <th style={{ padding: "12px 16px", color: "#475569", fontWeight: 700 }}>Client IP</th>
                  <th style={{ padding: "12px 16px", color: "#475569", fontWeight: 700 }}>Description</th>
                </tr>
              </thead>
              <tbody>
                {securityData.results?.map((evt) => {
                  const badge = getSeverityBadge(evt.severity);
                  return (
                    <tr key={evt.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "12px 16px", color: "#64748b", whiteSpace: "nowrap", fontSize: 12 }}>
                        {new Date(evt.created_at).toLocaleString()}
                      </td>
                      <td style={{ padding: "12px 16px" }}>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                            padding: "3px 8px",
                            borderRadius: 6,
                            backgroundColor: badge.bg,
                            color: badge.color,
                            border: `1px solid ${badge.border}`,
                            fontWeight: 800,
                            fontSize: 11,
                          }}
                        >
                          {badge.icon} {evt.severity}
                        </span>
                      </td>
                      <td style={{ padding: "12px 16px", fontWeight: 700, color: "#0f172a" }}>
                        {evt.event_type}
                      </td>
                      <td style={{ padding: "12px 16px" }}>
                        <div style={{ fontWeight: 600, color: "#0f172a" }}>{evt.username}</div>
                        {evt.user_email !== "-" && (
                          <div style={{ fontSize: 11, color: "#64748b" }}>{evt.user_email}</div>
                        )}
                      </td>
                      <td style={{ padding: "12px 16px", fontFamily: "monospace", color: "#0284c7", fontWeight: 600 }}>
                        {evt.ip_address || "Unknown"}
                      </td>
                      <td style={{ padding: "12px 16px", color: "#334155", maxWidth: 380, lineHeight: 1.4 }}>
                        {evt.description}
                        {evt.device_fingerprint && (
                          <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 2, fontFamily: "monospace" }}>
                            Device ID: {evt.device_fingerprint.slice(0, 14)}...
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}

                {(!securityData.results || securityData.results.length === 0) && (
                  <tr>
                    <td colSpan="6" style={{ padding: 40, textAlign: "center", color: "#94a3b8" }}>
                      {securityLoading ? "Loading security events..." : "No security event records matching the criteria."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* ========================================================================= */
        /* TAB 1: OPERATIONAL AUDIT TRAIL LOGS (EXISTING USER DRILL-DOWN)            */
        /* ========================================================================= */
        <div>
          {selectedUserData ? (
            /* INDIVIDUAL USER AUDIT LOG HISTORY DRILL-DOWN */
            <div>
              {/* Back Header */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
                <button
                  onClick={() => setSelectedUserKey(null)}
                  style={{
                    padding: "8px 16px",
                    backgroundColor: "#0f172a",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: 8,
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  ← Back to All System Users
                </button>
                <span style={{ fontSize: 13, color: "#64748b", fontWeight: 600 }}>
                  Showing {selectedUserData.logs.length} Audit Entries
                </span>
              </div>

              {/* User Profile Card Banner */}
              <div
                style={{
                  backgroundColor: "#ffffff",
                  padding: 20,
                  borderRadius: 12,
                  border: "1px solid #e2e8f0",
                  marginBottom: 24,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 16,
                  boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <div
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: "50%",
                      overflow: "hidden",
                      backgroundColor: "#e0f2fe",
                      border: "2px solid #0284c7",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: 700,
                      fontSize: 20,
                      color: "#0284c7",
                      flexShrink: 0,
                    }}
                  >
                    {selectedUserData.profilePicture ? (
                      <img
                        src={getMediaUrl(selectedUserData.profilePicture)}
                        alt={selectedUserData.username}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                    ) : (
                      selectedUserData.username.substring(0, 2).toUpperCase()
                    )}
                  </div>
                  <div>
                    <h2 style={{ margin: 0, fontSize: 18, color: "#0f172a", fontWeight: 700 }}>
                      {selectedUserData.fullName}
                    </h2>
                    <div style={{ display: "flex", gap: 8, marginTop: 4, alignItems: "center" }}>
                      <span style={{ fontSize: 13, color: "#64748b" }}>@{selectedUserData.username}</span>
                      <span
                        style={{
                          backgroundColor: "#e0f2fe",
                          color: "#0284c7",
                          padding: "2px 8px",
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        {selectedUserData.role}
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Last System Action</div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "#0f172a", marginTop: 2 }}>
                    {selectedUserData.lastAction}
                  </div>
                  <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 2 }}>
                    {new Date(selectedUserData.lastActivity).toLocaleString()}
                  </div>
                </div>
              </div>

              {/* Logs Timeline Table */}
              <div
                style={{
                  backgroundColor: "#ffffff",
                  borderRadius: 12,
                  border: "1px solid #e2e8f0",
                  overflow: "hidden",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                }}
              >
                <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 13 }}>
                  <thead>
                    <tr style={{ backgroundColor: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
                      <th style={{ padding: "12px 16px", color: "#475569", fontWeight: 700 }}>Timestamp</th>
                      <th style={{ padding: "12px 16px", color: "#475569", fontWeight: 700 }}>Action</th>
                      <th style={{ padding: "12px 16px", color: "#475569", fontWeight: 700 }}>Details & Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedUserData.logs.map((log) => (
                      <tr key={log.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                        <td style={{ padding: "12px 16px", color: "#64748b", whiteSpace: "nowrap", fontSize: 12 }}>
                          {new Date(log.created_at).toLocaleString()}
                        </td>
                        <td style={{ padding: "12px 16px" }}>
                          <span
                            style={{
                              backgroundColor: "#f1f5f9",
                              color: "#0f172a",
                              padding: "4px 8px",
                              borderRadius: 6,
                              fontWeight: 700,
                              fontSize: 11,
                            }}
                          >
                            {log.action}
                          </span>
                        </td>
                        <td style={{ padding: "12px 16px", color: "#334155" }}>{log.description}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* USER DIRECTORY GRID */
            <div>
              {/* Controls */}
              <div
                style={{
                  backgroundColor: "#ffffff",
                  padding: 16,
                  borderRadius: 12,
                  border: "1px solid #e2e8f0",
                  marginBottom: 24,
                  display: "flex",
                  gap: 16,
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <div style={{ display: "flex", gap: 12, flex: 1, minWidth: 260 }}>
                  <input
                    type="text"
                    placeholder="Search by username, full name, or role..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{
                      flex: 1,
                      padding: "8px 12px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  />

                  <select
                    value={actionFilter}
                    onChange={(e) => setActionFilter(e.target.value)}
                    style={{
                      padding: "8px 12px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      backgroundColor: "#ffffff",
                    }}
                  >
                    <option value="ALL">All Actions</option>
                    <option value="LOGIN">Login</option>
                    <option value="LOGOUT">Logout</option>
                    <option value="SALE">Sale</option>
                    <option value="CHECKIN">Check In</option>
                    <option value="CHECKOUT">Check Out</option>
                    <option value="APPROVE">Approve</option>
                    <option value="PRODUCT">Product</option>
                    <option value="STOCK">Stock</option>
                  </select>
                </div>

                <div style={{ fontSize: 13, color: "#64748b", fontWeight: 600 }}>
                  Showing {filteredUsers.length} Users
                </div>
              </div>

              {/* User Cards Grid */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 16 }}>
                {filteredUsers.map((u) => (
                  <div
                    key={u.username}
                    onClick={() => setSelectedUserKey(u.username)}
                    style={{
                      backgroundColor: "#ffffff",
                      borderRadius: 12,
                      border: "1px solid #e2e8f0",
                      padding: 18,
                      cursor: "pointer",
                      transition: "all 0.2s ease",
                      boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
                        <div
                          style={{
                            width: 44,
                            height: 44,
                            borderRadius: "50%",
                            overflow: "hidden",
                            backgroundColor: "#e0f2fe",
                            border: "1px solid #bae6fd",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontWeight: 700,
                            color: "#0284c7",
                            flexShrink: 0,
                          }}
                        >
                          {u.profilePicture ? (
                            <img src={getMediaUrl(u.profilePicture)} alt={u.username} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                          ) : (
                            u.username.substring(0, 2).toUpperCase()
                          )}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 16, color: "#0f172a" }}>{u.fullName}</div>
                          <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                            @{u.username} • <span style={{ color: "#2563eb", fontWeight: 700 }}>{u.role}</span>
                          </div>
                        </div>
                      </div>

                      <div style={{ padding: "10px 12px", backgroundColor: "#f8fafc", borderRadius: 8, marginBottom: 16, fontSize: 12 }}>
                        <div style={{ color: "#64748b", fontWeight: 600 }}>Latest Activity:</div>
                        <div style={{ fontWeight: 700, color: "#0f172a", marginTop: 2 }}>
                          {u.lastAction} • {new Date(u.lastActivity).toLocaleString()}
                        </div>
                      </div>
                    </div>

                    <div style={{ borderTop: "1px solid #f1f5f9", paddingTop: 12, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: 13, color: "#64748b", fontWeight: 600 }}>
                        {u.totalLogs} {u.totalLogs === 1 ? "Logged Event" : "Logged Events"}
                      </span>
                      <button
                        style={{
                          padding: "6px 12px",
                          backgroundColor: "#0f172a",
                          color: "#ffffff",
                          border: "none",
                          borderRadius: 6,
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        View User Logs →
                      </button>
                    </div>
                  </div>
                ))}

                {filteredUsers.length === 0 && (
                  <div style={{ padding: 40, textAlign: "center", color: "#94a3b8", gridColumn: "1 / -1" }}>
                    No audit trail records found matching criteria.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default Audit;
