import { useState, useEffect } from "react";
import { getProfile, changePassword } from "../../services/authService";
import api, { getMediaUrl } from "../../api/axios";
import { useToast } from "../../context/ToastContext";

function Profile() {
  const { showToast } = useToast();
  const [profile, setProfile] = useState({
    username: "",
    email: "",
    first_name: "",
    last_name: "",
    phone_number: "",
    employee_id: "",
    role_name: "",
    profile_picture: null,
    visible_password: "",
  });

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  const [passwordForm, setPasswordForm] = useState({
    old_password: "",
    new_password: "",
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    setLoading(true);
    try {
      const data = await getProfile();
      setProfile(data);
      if (data.profile_picture) {
        setPreviewUrl(getMediaUrl(data.profile_picture));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      formData.append("username", profile.username);
      formData.append("email", profile.email);
      formData.append("first_name", profile.first_name || "");
      formData.append("last_name", profile.last_name || "");
      formData.append("phone_number", profile.phone_number || "");

      if (selectedFile) {
        formData.append("profile_picture", selectedFile);
      }

      const res = await api.put("accounts/profile/", formData);

      showToast("Profile details & Profile Photo (DP) updated successfully!", "success");
      setProfile(res.data);
      setSelectedFile(null);
      if (res.data.profile_picture) {
        setPreviewUrl(getMediaUrl(res.data.profile_picture));
      }

      const stored = sessionStorage.getItem("loggedInUser") || localStorage.getItem("loggedInUser");
      if (stored) {
        const parsed = JSON.parse(stored);
        const updated = {
          ...parsed,
          username: res.data.username,
          email: res.data.email,
          profile_picture: res.data.profile_picture,
        };
        sessionStorage.setItem("loggedInUser", JSON.stringify(updated));
        sessionStorage.setItem("user", JSON.stringify(updated));
      }
    } catch (err) {
      console.error("Profile update error:", err.response?.data);
      const errorsObj = err.response?.data;
      let errorMsg = "Failed to update profile.";
      if (errorsObj) {
        if (typeof errorsObj === "string") {
          errorMsg = errorsObj;
        } else if (typeof errorsObj === "object") {
          const messages = Object.entries(errorsObj).map(
            ([field, errs]) => `${field}: ${Array.isArray(errs) ? errs.join(", ") : errs}`
          );
          errorMsg = messages.join("\n");
        }
      }
      showToast(errorMsg, "error");
    }
  };

  const role = profile.role_name || "";
  const isAdminOrSuperAdmin = role === "Super Admin" || role === "Admin";

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    try {
      await changePassword(passwordForm);
      showToast("Password changed successfully! Signing out...", "success");
      setTimeout(() => {
        localStorage.removeItem("access");
        localStorage.removeItem("refresh");
        localStorage.removeItem("loggedInUser");
        window.location.href = "/login";
      }, 1500);
    } catch (err) {
      const errMsg = err.response?.data?.old_password?.[0] || err.response?.data?.detail || "Failed to change password. Verify your current password.";
      showToast(errMsg, "error");
    }
  };

  if (loading) {
    return <div style={{ padding: 40, textAlign: "center", color: "#64748b" }}>Loading Profile Details...</div>;
  }

  return (
    <div style={{ maxWidth: 640 }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: "#0f172a" }}>My User Profile</h1>
        <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 14 }}>Upload your profile photo (DP), update contact details, and manage account security</p>
      </div>

      {/* Profile Photo (DP) & Info Form */}
      <div style={{ backgroundColor: "#fff", padding: 28, borderRadius: 12, border: "1px solid #e2e8f0", marginBottom: 24 }}>
        <h3 style={{ margin: "0 0 20px", fontSize: 16, fontWeight: 700, color: "#0f172a" }}>Profile Photo (DP) & Personal Details</h3>

        {!isAdminOrSuperAdmin && (
          <div style={{ padding: "10px 14px", backgroundColor: "#f8fafc", borderRadius: 8, border: "1px solid #e2e8f0", color: "#64748b", fontSize: 12, fontWeight: 600, marginBottom: 20 }}>
            🔒 Note: Username, Email, Name, and Phone Number are managed by Admins. You can update your Profile Photo (DP) and change your Password.
          </div>
        )}

        <form onSubmit={handleProfileSubmit}>
          {/* Avatar Upload Section */}
          <div style={{ display: "flex", alignItems: "center", gap: 20, marginBottom: 24, padding: 16, backgroundColor: "#f8fafc", borderRadius: 12, border: "1px solid #e2e8f0" }}>
            <div style={{ width: 80, height: 80, borderRadius: "50%", overflow: "hidden", backgroundColor: "#e0f2fe", display: "flex", alignItems: "center", justifyContent: "center", border: "2px solid #0284c7" }}>
              {previewUrl ? (
                <img src={previewUrl} alt="Employee DP" onError={() => setPreviewUrl(null)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              ) : (
                <span style={{ fontSize: 36 }}>👤</span>
              )}
            </div>

            <div>
              <label style={{ display: "inline-block", padding: "8px 16px", backgroundColor: "#0284c7", color: "#fff", borderRadius: 8, fontWeight: 700, fontSize: 13, cursor: "pointer", marginBottom: 6 }}>
                📷 Upload Profile Photo (DP)
                <input type="file" accept="image/*" onChange={handleFileChange} style={{ display: "none" }} />
              </label>
              <div style={{ fontSize: 12, color: "#64748b" }}>Allowed formats: PNG, JPG, JPEG (Max 5MB)</div>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#334155", marginBottom: 6 }}>Username</label>
              <input type="text" required disabled={!isAdminOrSuperAdmin} value={profile.username} onChange={(e) => setProfile({ ...profile, username: e.target.value })} style={{ width: "100%", padding: "10px 12px", borderRadius: 6, border: "1px solid #cbd5e1", backgroundColor: !isAdminOrSuperAdmin ? "#f8fafc" : "#fff", color: !isAdminOrSuperAdmin ? "#64748b" : "#0f172a", boxSizing: "border-box" }} />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#334155", marginBottom: 6 }}>Email Address</label>
              <input type="email" required disabled={!isAdminOrSuperAdmin} value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} style={{ width: "100%", padding: "10px 12px", borderRadius: 6, border: "1px solid #cbd5e1", backgroundColor: !isAdminOrSuperAdmin ? "#f8fafc" : "#fff", color: !isAdminOrSuperAdmin ? "#64748b" : "#0f172a", boxSizing: "border-box" }} />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#334155", marginBottom: 6 }}>First Name</label>
              <input type="text" disabled={!isAdminOrSuperAdmin} value={profile.first_name || ""} onChange={(e) => setProfile({ ...profile, first_name: e.target.value })} style={{ width: "100%", padding: "10px 12px", borderRadius: 6, border: "1px solid #cbd5e1", backgroundColor: !isAdminOrSuperAdmin ? "#f8fafc" : "#fff", color: !isAdminOrSuperAdmin ? "#64748b" : "#0f172a", boxSizing: "border-box" }} />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#334155", marginBottom: 6 }}>Last Name</label>
              <input type="text" disabled={!isAdminOrSuperAdmin} value={profile.last_name || ""} onChange={(e) => setProfile({ ...profile, last_name: e.target.value })} style={{ width: "100%", padding: "10px 12px", borderRadius: 6, border: "1px solid #cbd5e1", backgroundColor: !isAdminOrSuperAdmin ? "#f8fafc" : "#fff", color: !isAdminOrSuperAdmin ? "#64748b" : "#0f172a", boxSizing: "border-box" }} />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 24 }}>
            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#334155", marginBottom: 6 }}>Phone Number</label>
              <input type="text" disabled={!isAdminOrSuperAdmin} value={profile.phone_number || ""} onChange={(e) => setProfile({ ...profile, phone_number: e.target.value })} style={{ width: "100%", padding: "10px 12px", borderRadius: 6, border: "1px solid #cbd5e1", backgroundColor: !isAdminOrSuperAdmin ? "#f8fafc" : "#fff", color: !isAdminOrSuperAdmin ? "#64748b" : "#0f172a", boxSizing: "border-box" }} />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#334155", marginBottom: 6 }}>Employee ID & Role</label>
              <input type="text" disabled value={`${profile.employee_id || "N/A"} (${profile.role_name || "Employee"})`} style={{ width: "100%", padding: "10px 12px", borderRadius: 6, border: "1px solid #cbd5e1", backgroundColor: "#f8fafc", color: "#64748b", boxSizing: "border-box" }} />
            </div>
          </div>

          <button type="submit" style={{ padding: "10px 20px", borderRadius: 8, backgroundColor: "#0284c7", color: "#fff", border: "none", fontWeight: 700, fontSize: 14, cursor: "pointer" }}>
            Save Profile Photo & Details Changes
          </button>
        </form>
      </div>

      {/* Change Password Form */}
      <div style={{ backgroundColor: "#fff", padding: 28, borderRadius: 12, border: "1px solid #e2e8f0" }}>
        <h3 style={{ margin: "0 0 20px", fontSize: 16, fontWeight: 700, color: "#0f172a" }}>Security & Password</h3>
        <form onSubmit={handlePasswordSubmit}>
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#334155", marginBottom: 6 }}>Current Password</label>
            <input type="password" required value={passwordForm.old_password} onChange={(e) => setPasswordForm({ ...passwordForm, old_password: e.target.value })} style={{ width: "100%", padding: "10px 12px", borderRadius: 6, border: "1px solid #cbd5e1", boxSizing: "border-box" }} />
          </div>

          <div style={{ marginBottom: 24 }}>
            <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#334155", marginBottom: 6 }}>New Password</label>
            <input type="password" required value={passwordForm.new_password} onChange={(e) => setPasswordForm({ ...passwordForm, new_password: e.target.value })} style={{ width: "100%", padding: "10px 12px", borderRadius: 6, border: "1px solid #cbd5e1", boxSizing: "border-box" }} />
          </div>

          <button type="submit" style={{ padding: "10px 20px", borderRadius: 8, backgroundColor: "#0f172a", color: "#fff", border: "none", fontWeight: 700, fontSize: 14, cursor: "pointer" }}>
            Update Password
          </button>
        </form>
      </div>
    </div>
  );
}

export default Profile;
