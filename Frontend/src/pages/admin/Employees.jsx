import { useState, useEffect } from "react";
import {
  getUsers,
  approveUser,
  rejectUser,
  suspendUser,
  enableUser,
  deleteUser,
  emergencyLockdown,
} from "../../services/authService";
import api, { getMediaUrl } from "../../api/axios";
import { useToast } from "../../context/ToastContext";

import { getStoredUser } from "../../utils/authStorage";

function Employees() {
  const { showToast, showConfirm } = useToast();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [editingUser, setEditingUser] = useState(null);
  const [roles, setRoles] = useState([]);
  const [editForm, setEditForm] = useState({
    username: "",
    email: "",
    first_name: "",
    last_name: "",
    phone_number: "",
    role_id: "",
  });

  useEffect(() => {
    const stored = getStoredUser();
    if (stored) {
      setCurrentUser(stored);
    }
    loadUsers();
    fetchRoles();
  }, []);

  const isSuperAdmin = currentUser?.role === "Super Admin";

  const fetchRoles = async () => {
    try {
      const res = await api.get("accounts/roles/");
      setRoles(res.data);
    } catch (e) {
      console.error("Failed to load roles:", e);
    }
  };

  const openEditModal = (user) => {
    setEditingUser(user);
    setEditForm({
      username: user.username || "",
      email: user.email || "",
      first_name: user.first_name || "",
      last_name: user.last_name || "",
      phone_number: user.phone_number || "",
      role_id: user.role?.id || user.role || "",
    });
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingUser) return;
    try {
      const payload = {
        username: editForm.username,
        email: editForm.email,
        first_name: editForm.first_name,
        last_name: editForm.last_name,
        phone_number: editForm.phone_number,
      };
      if (editForm.role_id) {
        payload.role_id = editForm.role_id;
      }

      await api.patch(`accounts/users/${editingUser.id}/`, payload);
      showToast(`Details for '${editForm.username}' updated successfully!`, "success");
      setEditingUser(null);
      loadUsers();
    } catch (err) {
      console.error(err);
      const errorsObj = err.response?.data;
      let errorMsg = "Failed to update employee details.";
      if (errorsObj && typeof errorsObj === "object") {
        const messages = Object.entries(errorsObj).map(
          ([field, errs]) => `${field}: ${Array.isArray(errs) ? errs.join(", ") : errs}`
        );
        errorMsg = messages.join("\n");
      }
      showToast(`Update Failed: ${errorMsg}`, "error");
    }
  };

  const loadUsers = async () => {
    setLoading(true);
    try {
      const data = await getUsers(search);
      setUsers(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchChange = async (e) => {
    setSearch(e.target.value);
    const data = await getUsers(e.target.value);
    setUsers(data);
  };

  const handleApprove = (id, username) => {
    showConfirm({
      title: "Approve Account Request",
      message: `Are you sure you want to approve account registration for '${username}'?`,
      confirmText: "Approve User",
      onConfirm: async () => {
        try {
          await approveUser(id);
          showToast(`Account '${username}' Approved Successfully!`, "success");
          loadUsers();
        } catch (err) {
          showToast("Failed to approve user.", "error");
        }
      },
    });
  };

  const handleReject = (id, username) => {
    showConfirm({
      title: "Reject Account Request",
      message: `Are you sure you want to reject account registration for '${username}'?`,
      confirmText: "Reject Request",
      isDanger: true,
      onConfirm: async () => {
        try {
          await rejectUser(id);
          showToast(`Account '${username}' Rejected.`, "warning");
          loadUsers();
        } catch (err) {
          showToast("Failed to reject user.", "error");
        }
      },
    });
  };

  const handleResetPassword = async (id, username) => {
    const newPwd = window.prompt(`🔑 ADMIN RESET PASSWORD:\n\nEnter new password for employee '${username}':`);
    if (newPwd && newPwd.trim()) {
      try {
        await api.post(`accounts/users/${id}/reset_password/`, { new_password: newPwd.trim() });
        showToast(`Password for '${username}' reset to '${newPwd.trim()}'`, "success");
        loadUsers();
      } catch (err) {
        console.error(err);
        showToast("Failed to reset password.", "error");
      }
    }
  };

  const handleSuspend = (id, username) => {
    showConfirm({
      title: "Suspend Account",
      message: `SECURITY ACTION: Are you sure you want to SUSPEND access for '${username}'?`,
      confirmText: "Suspend Account",
      isDanger: true,
      onConfirm: async () => {
        try {
          await suspendUser(id);
          showToast(`Account '${username}' Suspended / Disabled.`, "warning");
          loadUsers();
        } catch (err) {
          const msg = err.response?.data?.error || err.response?.data?.detail || "Failed to suspend user.";
          showToast(msg, "error");
        }
      },
    });
  };

  const handleEnable = (id, username) => {
    showConfirm({
      title: "Re-activate Account",
      message: `Re-activate access for '${username}'?`,
      confirmText: "Re-activate User",
      onConfirm: async () => {
        try {
          await enableUser(id);
          showToast(`Account '${username}' Re-activated Successfully!`, "success");
          loadUsers();
        } catch (err) {
          showToast("Failed to enable user.", "error");
        }
      },
    });
  };

  const handleDelete = (id, username) => {
    showConfirm({
      title: "Permanent Delete Warning",
      message: `PERMANENT DELETE WARNING: Are you sure you want to permanently delete account '${username}'?`,
      confirmText: "Delete Permanently",
      isDanger: true,
      onConfirm: async () => {
        try {
          await deleteUser(id);
          showToast(`Account '${username}' Deleted permanently.`, "warning");
          loadUsers();
        } catch (err) {
          const msg = err.response?.data?.error || err.response?.data?.detail || "Failed to delete user.";
          showToast(msg, "error");
        }
      },
    });
  };

  const handleEmergencyLockdown = () => {
    showConfirm({
      title: "🚨 Emergency System Lockdown",
      message: "CRITICAL SECURITY ACTION: You are initiating an EMERGENCY LOCKDOWN. This will immediately SUSPEND and DISABLE all non-Super Admin accounts.",
      confirmText: "Execute Lockdown",
      isDanger: true,
      onConfirm: async () => {
        try {
          const res = await emergencyLockdown();
          showToast(`EMERGENCY LOCKDOWN COMPLETED! ${res.message}`, "error", 6000);
          loadUsers();
        } catch (err) {
          showToast("Failed to execute emergency lockdown.", "error");
        }
      },
    });
  };

  const filteredUsers = users.filter((u) => {
    if (!isSuperAdmin) {
      const uRole = u.role_name || u.role?.name || "Employee";
      if (uRole === "Super Admin" || uRole === "Admin") return false;
    }
    if (statusFilter !== "ALL" && u.status !== statusFilter) return false;
    return true;
  });

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: "#0f172a" }}>
            {isSuperAdmin ? "Employee & Admin Account Control" : "Employee Account Approvals & Control"}
          </h1>
          <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 14 }}>
            {isSuperAdmin
              ? "Super Admin Control: Full management access across all Super Admins, Admins, and Employees"
              : "Admin Control: Review and approve new employee accounts and manage staff status"}
          </p>
        </div>

        {isSuperAdmin && (
          <button
            onClick={handleEmergencyLockdown}
            style={{
              padding: "10px 18px",
              backgroundColor: "#dc2626",
              color: "#ffffff",
              border: "none",
              borderRadius: 8,
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 8,
              boxShadow: "0 4px 6px -1px rgba(220, 38, 38, 0.3)",
            }}
          >
            🚨 Emergency System Lockdown
          </button>
        )}
      </div>

      {/* Search & Filter Bar */}
      <div style={{ display: "flex", gap: 16, backgroundColor: "#fff", padding: 16, borderRadius: 12, border: "1px solid #e2e8f0", marginBottom: 20 }}>
        <input
          type="text"
          placeholder="🔍 Search by Username, Email, Name, or Employee ID..."
          value={search}
          onChange={handleSearchChange}
          style={{ flex: 1, padding: "8px 14px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 14 }}
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{ padding: "8px 14px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 14 }}
        >
          <option value="ALL">All Account Statuses</option>
          <option value="PENDING">PENDING (Approval Needed)</option>
          <option value="APPROVED">APPROVED (Active)</option>
          <option value="DISABLED">SUSPENDED / DISABLED</option>
          <option value="REJECTED">REJECTED</option>
        </select>
      </div>

      <div style={{ backgroundColor: "#fff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 14 }}>
          <thead>
            <tr style={{ backgroundColor: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
              <th style={{ padding: 14 }}>User / Profile Photo (DP)</th>
              <th style={{ padding: 14 }}>Email & Phone</th>
              {isSuperAdmin && <th style={{ padding: 14 }}>Current Password (Super Admin Only)</th>}
              <th style={{ padding: 14 }}>Role</th>
              <th style={{ padding: 14 }}>Status</th>
              <th style={{ padding: 14 }}>Management Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map((u) => {
              const uRole = u.role_name || "Employee";
              const isUserSuperAdmin = uRole === "Super Admin";

              return (
                <tr key={u.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: 14 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <div style={{ width: 42, height: 42, borderRadius: "50%", overflow: "hidden", backgroundColor: "#e0f2fe", border: "2px solid #0284c7", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                        {u.profile_picture ? (
                          <img src={getMediaUrl(u.profile_picture)} alt={u.username} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        ) : (
                          <span style={{ fontSize: 20 }}>👤</span>
                        )}
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, color: "#0f172a" }}>{u.username}</div>
                        <div style={{ fontSize: 12, color: "#64748b" }}>{u.first_name} {u.last_name} ({u.employee_id || "No ID"})</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: 14 }}>
                    <div>{u.email}</div>
                    <div style={{ fontSize: 12, color: "#64748b" }}>{u.phone_number || "No Phone"}</div>
                  </td>
                  {isSuperAdmin && (
                    <td style={{ padding: 14 }}>
                      <span style={{ padding: "4px 8px", borderRadius: 6, backgroundColor: u.visible_password ? "#f1f5f9" : "#fef3c7", fontSize: 13, fontWeight: 700, fontFamily: "monospace", color: u.visible_password ? "#0284c7" : "#d97706" }}>
                        🔑 {u.visible_password || "No Pwd Set (Reset Pwd)"}
                      </span>
                    </td>
                  )}
                  <td style={{ padding: 14 }}>
                    <span style={{
                      padding: "3px 10px",
                      borderRadius: 12,
                      fontSize: 12,
                      fontWeight: 700,
                      backgroundColor: isUserSuperAdmin ? "#fee2e2" : uRole === "Admin" ? "#fef3c7" : "#eff6ff",
                      color: isUserSuperAdmin ? "#991b1b" : uRole === "Admin" ? "#92400e" : "#1d4ed8",
                    }}>
                      {uRole}
                    </span>
                  </td>
                  <td style={{ padding: 14 }}>
                    <span style={{
                      padding: "3px 10px",
                      borderRadius: 12,
                      fontSize: 12,
                      fontWeight: 700,
                      backgroundColor: u.status === "APPROVED" ? "#dcfce7" : u.status === "PENDING" ? "#fef3c7" : "#fee2e2",
                      color: u.status === "APPROVED" ? "#166534" : u.status === "PENDING" ? "#92400e" : "#991b1b",
                    }}>
                      {u.status === "DISABLED" ? "SUSPENDED" : u.status}
                    </span>
                  </td>
                  <td style={{ padding: 14 }}>
                    <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                      <button
                        onClick={() => openEditModal(u)}
                        style={{ padding: "6px 10px", backgroundColor: "#0284c7", color: "#fff", border: "none", borderRadius: 6, fontWeight: 600, cursor: "pointer", fontSize: 12 }}
                      >
                        ✏️ Edit Details
                      </button>

                      {isSuperAdmin && (
                        <button onClick={() => handleResetPassword(u.id, u.username)} style={{ padding: "6px 10px", backgroundColor: "#0f172a", color: "#fff", border: "none", borderRadius: 6, fontWeight: 600, cursor: "pointer", fontSize: 12 }}>
                          🔑 Reset Pwd
                        </button>
                      )}

                      {u.status === "PENDING" && (
                        <>
                          <button onClick={() => handleApprove(u.id, u.username)} style={{ padding: "6px 10px", backgroundColor: "#16a34a", color: "#fff", border: "none", borderRadius: 6, fontWeight: 600, cursor: "pointer", fontSize: 12 }}>
                            ✅ Approve
                          </button>
                          <button onClick={() => handleReject(u.id, u.username)} style={{ padding: "6px 10px", backgroundColor: "#d97706", color: "#fff", border: "none", borderRadius: 6, fontWeight: 600, cursor: "pointer", fontSize: 12 }}>
                            ❌ Reject
                          </button>
                        </>
                      )}

                      {u.status === "APPROVED" && !isUserSuperAdmin && (
                        <button onClick={() => handleSuspend(u.id, u.username)} style={{ padding: "6px 10px", backgroundColor: "#d97706", color: "#fff", border: "none", borderRadius: 6, fontWeight: 600, cursor: "pointer", fontSize: 12 }}>
                          Control: Suspend
                        </button>
                      )}

                      {(u.status === "DISABLED" || u.status === "REJECTED") && (
                        <button onClick={() => handleEnable(u.id, u.username)} style={{ padding: "6px 10px", backgroundColor: "#2563eb", color: "#fff", border: "none", borderRadius: 6, fontWeight: 600, cursor: "pointer", fontSize: 12 }}>
                          ▶️ Re-Activate
                        </button>
                      )}

                      {!isUserSuperAdmin && (
                        <button onClick={() => handleDelete(u.id, u.username)} style={{ padding: "6px 10px", backgroundColor: "#ef4444", color: "#fff", border: "none", borderRadius: 6, fontWeight: 600, cursor: "pointer", fontSize: 12 }}>
                          🗑️ Delete
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {filteredUsers.length === 0 && (
              <tr>
                <td colSpan="6" style={{ padding: 30, textAlign: "center", color: "#94a3b8" }}>No user accounts found matching selected criteria.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* EDIT EMPLOYEE DETAILS MODAL */}
      {editingUser && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(15, 23, 42, 0.6)",
            display: "flex",
            alignItems: "center",
            justify: "center",
            zIndex: 9999,
            padding: 20,
          }}
        >
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: 12,
              padding: 24,
              maxWidth: 520,
              width: "100%",
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "#0f172a" }}>
                ✏️ Edit Staff Account ({editingUser.username})
              </h2>
              <button
                onClick={() => setEditingUser(null)}
                style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "#64748b" }}
              >
                ✖
              </button>
            </div>

            <form onSubmit={handleEditSubmit}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>Username</label>
                  <input
                    type="text"
                    required
                    value={editForm.username}
                    onChange={(e) => setEditForm({ ...editForm, username: e.target.value })}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid #cbd5e1", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>Email Address</label>
                  <input
                    type="email"
                    required
                    value={editForm.email}
                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid #cbd5e1", boxSizing: "border-box" }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>First Name</label>
                  <input
                    type="text"
                    value={editForm.first_name}
                    onChange={(e) => setEditForm({ ...editForm, first_name: e.target.value })}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid #cbd5e1", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>Last Name</label>
                  <input
                    type="text"
                    value={editForm.last_name}
                    onChange={(e) => setEditForm({ ...editForm, last_name: e.target.value })}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid #cbd5e1", boxSizing: "border-box" }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 20 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>Phone Number</label>
                  <input
                    type="text"
                    value={editForm.phone_number}
                    onChange={(e) => setEditForm({ ...editForm, phone_number: e.target.value })}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid #cbd5e1", boxSizing: "border-box" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>Assigned Role</label>
                  <select
                    value={editForm.role_id}
                    onChange={(e) => setEditForm({ ...editForm, role_id: e.target.value })}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid #cbd5e1", boxSizing: "border-box" }}
                  >
                    <option value="">Select Role</option>
                    {roles.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  style={{ padding: "8px 16px", backgroundColor: "#f1f5f9", color: "#475569", border: "none", borderRadius: 6, fontWeight: 600, cursor: "pointer" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ padding: "8px 18px", backgroundColor: "#0284c7", color: "#ffffff", border: "none", borderRadius: 6, fontWeight: 700, cursor: "pointer" }}
                >
                  Save Account Details
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Employees;
