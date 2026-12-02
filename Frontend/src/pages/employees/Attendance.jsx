import { useState, useEffect, useMemo } from "react";
import { getAttendanceHistory, checkIn, checkOut } from "../../services/attendanceService";
import { getMediaUrl } from "../../api/axios";
import { useToast } from "../../context/ToastContext";
import { getStoredUser } from "../../utils/authStorage";

function Attendance() {
  const { showToast } = useToast();
  const [attendanceList, setAttendanceList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [selectedUserKey, setSelectedUserKey] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL"); // ALL, ON_SHIFT, OFF_DUTY

  useEffect(() => {
    const stored = getStoredUser();
    if (stored) {
      setCurrentUser(stored);
    }
    loadAttendance();
  }, []);

  const loadAttendance = async () => {
    setLoading(true);
    try {
      const data = await getAttendanceHistory();
      setAttendanceList(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleManualCheckIn = async () => {
    try {
      await checkIn();
      showToast("Manual Shift Check-In Recorded!", "success");
      loadAttendance();
    } catch (err) {
      showToast(err.response?.data?.error || "Check-in failed.", "error");
    }
  };

  const handleManualCheckOut = async () => {
    try {
      await checkOut();
      showToast("Manual Shift Check-Out Recorded!", "success");
      loadAttendance();
    } catch (err) {
      showToast(err.response?.data?.error || "Check-out failed.", "error");
    }
  };

  const calculateDuration = (checkInStr, checkOutStr) => {
    if (!checkInStr) return "N/A";
    const start = new Date(checkInStr);
    const end = checkOutStr ? new Date(checkOutStr) : new Date();
    const diffMs = end - start;
    if (diffMs <= 0) return "0 mins";
    const mins = Math.floor(diffMs / (1000 * 60));
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    if (!checkOutStr) {
      return `${hrs > 0 ? `${hrs}h ` : ""}${remMins}m (In Progress)`;
    }
    return `${hrs > 0 ? `${hrs}h ` : ""}${remMins}m`;
  };

  const role = currentUser?.role || "Employee";
  const isAdminOrSuper = role === "Super Admin" || role === "Admin";

  // Group logs by employee
  const userGroupedData = useMemo(() => {
    const map = {};
    attendanceList.forEach((log) => {
      const key = log.employee_name || "Unknown";
      if (!map[key]) {
        map[key] = {
          username: key,
          fullName: log.employee_full_name || key,
          role: log.employee_role || "Employee",
          profilePicture: log.employee_profile_picture,
          logs: [],
          activeShift: null,
          totalShifts: 0,
        };
      }
      map[key].logs.push(log);
      map[key].totalShifts += 1;
      if (log.is_active && !map[key].activeShift) {
        map[key].activeShift = log;
      }
    });

    return Object.values(map);
  }, [attendanceList]);

  // Filtered users for Admin view
  const filteredUsers = useMemo(() => {
    return userGroupedData.filter((u) => {
      const matchesSearch =
        u.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.role.toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;

      if (statusFilter === "ON_SHIFT" && !u.activeShift) return false;
      if (statusFilter === "OFF_DUTY" && u.activeShift) return false;

      return true;
    });
  }, [userGroupedData, searchQuery, statusFilter]);

  const selectedUserData = useMemo(() => {
    if (!selectedUserKey) return null;
    return userGroupedData.find((u) => u.username === selectedUserKey) || null;
  }, [userGroupedData, selectedUserKey]);

  if (loading) {
    return (
      <div style={{ padding: 40, textAlign: "center", color: "#64748b", fontWeight: 600 }}>
        Loading Attendance Records...
      </div>
    );
  }

  return (
    <div>
      {/* Page Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24, flexWrap: "wrap", gap: 16 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: "#0f172a" }}>
            {isAdminOrSuper ? "Employee Attendance Management" : "My Attendance & Shift Logs"}
          </h1>
          <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 14 }}>
            {role === "Super Admin"
              ? "Super Admin Access: Select any user account (Super Admin, Admin, or Employee) to view their attendance history"
              : role === "Admin"
              ? "Admin Access: Select an employee to view their detailed shift check-in / check-out log history"
              : "Automated shift tracking: Check-in triggers on login, check-out triggers on logout"}
          </p>
        </div>
      </div>

      {/* Info Notice */}
      <div style={{ padding: "12px 16px", backgroundColor: "#eff6ff", borderRadius: 10, border: "1px solid #bfdbfe", color: "#1d4ed8", fontSize: 13, fontWeight: 600, marginBottom: 24 }}>
        ⚡ Automated Attendance System: Logging into the POS portal automatically checks in an employee's shift. Logging out checks them out automatically.
      </div>

      {/* ADMIN & SUPERADMIN VIEW */}
      {isAdminOrSuper ? (
        <div>
          {selectedUserData ? (
            /* DETAILED LOG HISTORY FOR SELECTED USER */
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
                  ← Back to All Staff Members
                </button>
                <span style={{ fontSize: 13, color: "#64748b", fontWeight: 600 }}>
                  Showing {selectedUserData.logs.length} Log Entries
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
                  justify: "space-between",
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
                      justify: "center",
                      fontWeight: 700,
                      fontSize: 20,
                      color: "#0284c7",
                      flexShrink: 0,
                    }}
                  >
                    {selectedUserData.profilePicture ? (
                      <img src={getMediaUrl(selectedUserData.profilePicture)} alt={selectedUserData.username} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    ) : (
                      selectedUserData.username.substring(0, 2).toUpperCase()
                    )}
                  </div>
                  <div>
                    <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: "#0f172a" }}>
                      {selectedUserData.fullName}
                    </h2>
                    <div style={{ fontSize: 13, color: "#64748b", marginTop: 2 }}>
                      @{selectedUserData.username} • <span style={{ color: "#2563eb", fontWeight: 700 }}>{selectedUserData.role}</span>
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>CURRENT SHIFT STATUS</div>
                    <span
                      style={{
                        display: "inline-block",
                        marginTop: 4,
                        padding: "4px 12px",
                        borderRadius: 12,
                        fontSize: 12,
                        fontWeight: 700,
                        backgroundColor: selectedUserData.activeShift ? "#dcfce7" : "#f1f5f9",
                        color: selectedUserData.activeShift ? "#15803d" : "#64748b",
                      }}
                    >
                      {selectedUserData.activeShift ? "🟢 Currently On Shift" : "⚪ Off Duty"}
                    </span>
                  </div>

                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>TOTAL SHIFTS</div>
                    <div style={{ fontSize: 20, fontWeight: 700, color: "#0f172a", marginTop: 2 }}>
                      {selectedUserData.totalShifts}
                    </div>
                  </div>
                </div>
              </div>

              {/* Logs Table for Selected User */}
              <div style={{ backgroundColor: "#fff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 14 }}>
                  <thead>
                    <tr style={{ backgroundColor: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
                      <th style={{ padding: 14 }}># Log ID</th>
                      <th style={{ padding: 14 }}>Check-In Time</th>
                      <th style={{ padding: 14 }}>Check-Out Time</th>
                      <th style={{ padding: 14 }}>Shift Duration</th>
                      <th style={{ padding: 14 }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedUserData.logs.map((a, idx) => (
                      <tr key={a.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                        <td style={{ padding: 14, fontWeight: 600, color: "#64748b" }}>#{selectedUserData.logs.length - idx}</td>
                        <td style={{ padding: 14, fontWeight: 600, color: "#0f172a" }}>
                          📅 {new Date(a.check_in).toLocaleString()}
                        </td>
                        <td style={{ padding: 14 }}>
                          {a.check_out ? `🏁 ${new Date(a.check_out).toLocaleString()}` : <span style={{ color: "#15803d", fontWeight: 700 }}>Active Shift (In Progress)</span>}
                        </td>
                        <td style={{ padding: 14, fontWeight: 600, color: "#0369a1" }}>
                          ⏱️ {calculateDuration(a.check_in, a.check_out)}
                        </td>
                        <td style={{ padding: 14 }}>
                          <span
                            style={{
                              padding: "4px 10px",
                              borderRadius: 12,
                              fontSize: 12,
                              fontWeight: 700,
                              backgroundColor: a.is_active ? "#dcfce7" : "#f1f5f9",
                              color: a.is_active ? "#15803d" : "#475569",
                            }}
                          >
                            {a.is_active ? "🟢 Active Shift" : "✅ Completed"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* ALL USERS LIST CARDS VIEW FOR ADMIN */
            <div>
              {/* Filter and Search Bar */}
              <div style={{ display: "flex", gap: 16, backgroundColor: "#fff", padding: 16, borderRadius: 12, border: "1px solid #e2e8f0", marginBottom: 24, flexWrap: "wrap" }}>
                <input
                  type="text"
                  placeholder="🔍 Search user by Name, Username, or Role..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{ flex: 1, minWidth: 240, padding: "9px 14px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 14, outline: "none" }}
                />

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  style={{ padding: "9px 14px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 14, outline: "none" }}
                >
                  <option value="ALL">All Staff Members ({userGroupedData.length})</option>
                  <option value="ON_SHIFT">🟢 Currently On Shift</option>
                  <option value="OFF_DUTY">⚪ Currently Off Duty</option>
                </select>
              </div>

              {/* Grid of Users */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 20 }}>
                {filteredUsers.map((u) => (
                  <div
                    key={u.username}
                    onClick={() => setSelectedUserKey(u.username)}
                    style={{
                      backgroundColor: "#ffffff",
                      borderRadius: 12,
                      border: u.activeShift ? "2px solid #86efac" : "1px solid #e2e8f0",
                      padding: 20,
                      cursor: "pointer",
                      transition: "all 0.2s ease",
                      boxShadow: "0 2px 4px rgba(0,0,0,0.03)",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.boxShadow = "0 8px 16px rgba(0,0,0,0.08)")}
                    onMouseLeave={(e) => (e.currentTarget.style.boxShadow = "0 2px 4px rgba(0,0,0,0.03)")}
                  >
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                          <div
                            style={{
                              width: 48,
                              height: 48,
                              borderRadius: "50%",
                              overflow: "hidden",
                              backgroundColor: "#e0f2fe",
                              border: "2px solid #0284c7",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontWeight: 700,
                              fontSize: 18,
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
                      </div>

                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", backgroundColor: "#f8fafc", borderRadius: 8, marginBottom: 16 }}>
                        <span style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Shift Status:</span>
                        <span
                          style={{
                            padding: "3px 10px",
                            borderRadius: 12,
                            fontSize: 11,
                            fontWeight: 700,
                            backgroundColor: u.activeShift ? "#dcfce7" : "#f1f5f9",
                            color: u.activeShift ? "#15803d" : "#64748b",
                          }}
                        >
                          {u.activeShift ? "🟢 On Shift" : "⚪ Off Duty"}
                        </span>
                      </div>
                    </div>

                    <div style={{ borderTop: "1px solid #f1f5f9", paddingTop: 12, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontSize: 13, color: "#64748b", fontWeight: 600 }}>
                        {u.totalShifts} {u.totalShifts === 1 ? "Shift Log" : "Shift Logs"}
                      </span>
                      <button
                        style={{
                          padding: "6px 12px",
                          backgroundColor: "#0284c7",
                          color: "#ffffff",
                          border: "none",
                          borderRadius: 6,
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        View Logs History →
                      </button>
                    </div>
                  </div>
                ))}

                {filteredUsers.length === 0 && (
                  <div style={{ padding: 40, textAlign: "center", color: "#94a3b8", gridColumn: "1 / -1" }}>
                    No staff members match selected filter.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* REGULAR EMPLOYEE SINGLE VIEW */
        <div style={{ backgroundColor: "#fff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden" }}>
          <div style={{ padding: 16, borderBottom: "1px solid #e2e8f0", backgroundColor: "#f8fafc", fontWeight: 700, color: "#0f172a" }}>
            My Shift Check-In & Check-Out Log History
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 14 }}>
            <thead>
              <tr style={{ backgroundColor: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
                <th style={{ padding: 14 }}>Check-In Time</th>
                <th style={{ padding: 14 }}>Check-Out Time</th>
                <th style={{ padding: 14 }}>Duration</th>
                <th style={{ padding: 14 }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {attendanceList.map((a) => (
                <tr key={a.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: 14, fontWeight: 600 }}>📅 {new Date(a.check_in).toLocaleString()}</td>
                  <td style={{ padding: 14 }}>{a.check_out ? `🏁 ${new Date(a.check_out).toLocaleString()}` : <span style={{ color: "#16a34a", fontWeight: 700 }}>Active Shift</span>}</td>
                  <td style={{ padding: 14, fontWeight: 600, color: "#0369a1" }}>⏱️ {calculateDuration(a.check_in, a.check_out)}</td>
                  <td style={{ padding: 14 }}>
                    <span style={{
                      padding: "4px 10px",
                      borderRadius: 12,
                      fontSize: 12,
                      fontWeight: 700,
                      backgroundColor: a.is_active ? "#dcfce7" : "#f1f5f9",
                      color: a.is_active ? "#166534" : "#475569",
                    }}>
                      {a.is_active ? "Active Shift" : "Completed"}
                    </span>
                  </td>
                </tr>
              ))}
              {attendanceList.length === 0 && (
                <tr>
                  <td colSpan="4" style={{ padding: 30, textAlign: "center", color: "#94a3b8" }}>No attendance logs recorded yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default Attendance;
