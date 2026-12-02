import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { login } from "../../services/authService";
import { getStoreSettings } from "../../services/settingsService";

function Login() {
  const navigate = useNavigate();
  const [usernameOrEmail, setUsernameOrEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [maintenanceSettings, setMaintenanceSettings] = useState(null);

  useEffect(() => {
    getStoreSettings().then((data) => {
      if (data && data.is_maintenance_mode) {
        setMaintenanceSettings(data);
      }
    }).catch((err) => console.error(err));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login(usernameOrEmail, password);
      navigate("/dashboard");
    } catch (err) {
      console.error("Login error:", err);
      let msg = "Login failed. Please check your credentials.";
      if (!err.response) {
        msg = "Unable to connect to server. Please verify network connection or server status.";
      } else {
        const d = err.response.data;
        if (typeof d === "string") {
          msg = d;
        } else if (d?.errors?.detail) {
          msg = d.errors.detail;
        } else if (d?.detail) {
          msg = d.detail;
        } else if (d?.message) {
          msg = d.message;
        } else if (d?.errors) {
          if (typeof d.errors === "string") {
            msg = d.errors;
          } else if (typeof d.errors === "object") {
            const firstVal = Object.values(d.errors)[0];
            msg = Array.isArray(firstVal) ? firstVal.join(" ") : String(firstVal);
          }
        } else if (d?.error) {
          msg = d.error;
        }
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundImage: "url('/bg.png')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
        fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
        padding: 20,
      }}
    >
      {/* Semi-transparent overlay to ensure contrast and modern look */}
      <div
        style={{
          width: "100%",
          maxWidth: 420,
          padding: "44px 36px",
          backgroundColor: "rgba(255, 255, 255, 0.95)",
          backdropFilter: "blur(12px)",
          borderRadius: 20,
          border: "3px solid #e0f2fe",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.4)",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          {/* Logo Frame Container */}
          <div
            style={{
              width: 90,
              height: 90,
              margin: "0 auto 16px",
              padding: 8,
              borderRadius: 18,
              backgroundColor: "#ffffff",
              boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1)",
              border: "2px solid #f0f9ff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <img
              src="/logo.png"
              alt="Immanutech Limited Logo"
              style={{ width: "100%", height: "100%", objectFit: "contain" }}
            />
          </div>

          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: "#0f172a", letterSpacing: "-0.5px" }}>
            Immanutech Limited
          </h2>
        </div>

        {maintenanceSettings?.is_maintenance_mode && (
          <div
            style={{
              padding: "16px 18px",
              borderRadius: 14,
              backgroundColor: "#fef3c7",
              color: "#92400e",
              fontSize: 13,
              marginBottom: 20,
              border: "1.5px solid #f59e0b",
              lineHeight: 1.5,
              boxShadow: "0 4px 12px rgba(245, 158, 11, 0.15)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              <span style={{ fontSize: 16 }}>🔧</span>
              <strong style={{ fontSize: 14, color: "#b45309" }}>We'll Be Right Back!</strong>
            </div>
            <div style={{ fontWeight: 600, color: "#78350f", marginBottom: 8 }}>
              Our system is currently undergoing scheduled maintenance.
            </div>
            <div style={{ fontSize: 12, color: "#92400e" }}>
              ⚡ <strong>Improving Performance & Security.</strong> Please check back shortly.
            </div>
            <div style={{ fontSize: 11, fontWeight: 800, marginTop: 8, color: "#b45309" }}>
              Only SuperAdmin accounts can sign in during maintenance.
            </div>
          </div>
        )}

        {error && (
          <div
            style={{
              padding: "12px 16px",
              borderRadius: 10,
              backgroundColor: "#fee2e2",
              color: "#dc2626",
              fontSize: 13,
              fontWeight: 600,
              marginBottom: 20,
              border: "1px solid #fca5a5",
            }}
          >
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 20 }}>
            <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
              Username or Email
            </label>
            <input
              type="text"
              required
              value={usernameOrEmail}
              onChange={(e) => setUsernameOrEmail(e.target.value)}
              placeholder="Enter username or email address"
              style={{
                width: "100%",
                padding: "12px 14px",
                borderRadius: 10,
                border: "1px solid #cbd5e1",
                fontSize: 14,
                outline: "none",
                boxSizing: "border-box",
                backgroundColor: "#ffffff",
              }}
            />
          </div>

          <div style={{ marginBottom: 26 }}>
            <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              style={{
                width: "100%",
                padding: "12px 14px",
                borderRadius: 10,
                border: "1px solid #cbd5e1",
                fontSize: 14,
                outline: "none",
                boxSizing: "border-box",
                backgroundColor: "#ffffff",
              }}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              width: "100%",
              padding: "14px",
              borderRadius: 10,
              border: "none",
              backgroundColor: "#0284c7",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: 15,
              cursor: "pointer",
              boxShadow: "0 4px 6px -1px rgba(2, 132, 199, 0.3)",
              transition: "all 0.15s ease",
            }}
          >
            {loading ? "Authenticating..." : "Sign In to System"}
          </button>
        </form>

        <div style={{ marginTop: 24, textAlign: "center", fontSize: 13, color: "#64748b" }}>
          New Employee?{" "}
          <Link to="/register" style={{ color: "#0284c7", fontWeight: 700, textDecoration: "none" }}>
            Register New Account
          </Link>
        </div>
      </div>
    </div>
  );
}

export default Login;
