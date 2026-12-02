import { useState, useEffect, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import { registerEmployee, checkRegistrationEligibility } from "../../services/authService";
import { getDeviceFingerprint } from "../../utils/deviceFingerprint";

function Register() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    first_name: "",
    last_name: "",
    employee_id: "",
    phone_number: "",
    password: "",
  });

  const [deviceFingerprint, setDeviceFingerprint] = useState("");
  const [checkingEligibility, setCheckingEligibility] = useState(true);
  const [registrationLocked, setRegistrationLocked] = useState(false);
  const [lockReason, setLockReason] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  // 1. Pre-Flight Device & IP Eligibility Check
  useEffect(() => {
    async function initCheck() {
      try {
        const fp = await getDeviceFingerprint();
        setDeviceFingerprint(fp);

        const res = await checkRegistrationEligibility(fp);
        if (res && res.eligible === false) {
          setRegistrationLocked(true);
          setLockReason(
            res.detail || "Maximum registration limit (2 accounts) reached for this device or network."
          );
        }
      } catch (err) {
        console.error("Eligibility pre-check error:", err);
      } finally {
        setCheckingEligibility(false);
      }
    }
    initCheck();
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // 2. Real-Time Password Strength Verification
  const passwordChecks = useMemo(() => {
    const pwd = formData.password || "";
    return {
      length: pwd.length >= 8,
      uppercase: /[A-Z]/.test(pwd),
      lowercase: /[a-z]/.test(pwd),
      number: /[0-9]/.test(pwd),
      special: /[!@#$%^&*(),.?":{}|<>_\-+=~/\[\]\\]/.test(pwd),
    };
  }, [formData.password]);

  const strengthScore = useMemo(() => {
    return Object.values(passwordChecks).filter(Boolean).length;
  }, [passwordChecks]);

  const strengthMeta = useMemo(() => {
    if (!formData.password) return { label: "None", color: "#cbd5e1", width: "0%" };
    switch (strengthScore) {
      case 1:
        return { label: "Very Weak", color: "#ef4444", width: "20%" };
      case 2:
        return { label: "Weak", color: "#f97316", width: "40%" };
      case 3:
        return { label: "Fair", color: "#eab308", width: "60%" };
      case 4:
        return { label: "Good", color: "#0284c7", width: "80%" };
      case 5:
        return { label: "Strong", color: "#10b981", width: "100%" };
      default:
        return { label: "Very Weak", color: "#ef4444", width: "20%" };
    }
  }, [strengthScore, formData.password]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (registrationLocked) {
      setError(lockReason || "Registration is locked on this device/network.");
      return;
    }

    if (strengthScore < 5) {
      setError("Please satisfy all 5 password security criteria before registering.");
      return;
    }

    setLoading(true);

    try {
      const payload = {
        ...formData,
        device_fingerprint: deviceFingerprint,
      };
      await registerEmployee(payload);
      setSuccess(true);
    } catch (err) {
      let msg = "Registration failed. Please check inputs.";
      if (err.response?.status === 403) {
        msg = err.response.data?.detail || "Registration blocked: Account limit exceeded.";
        setRegistrationLocked(true);
        setLockReason(msg);
      } else {
        msg =
          err.response?.data?.detail ||
          err.response?.data?.password?.[0] ||
          err.response?.data?.username?.[0] ||
          err.response?.data?.email?.[0] ||
          msg;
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
        padding: "30px 20px",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 520,
          padding: "36px 32px",
          backgroundColor: "rgba(255, 255, 255, 0.96)",
          backdropFilter: "blur(12px)",
          borderRadius: 20,
          border: registrationLocked ? "3px solid #fecaca" : "3px solid #e0f2fe",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.4)",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: 24 }}>
          {/* Logo Frame Container */}
          <div
            style={{
              width: 76,
              height: 76,
              margin: "0 auto 14px",
              padding: 8,
              borderRadius: 16,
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
            Employee Registration
          </h2>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "#0284c7", fontWeight: 600 }}>
            Immanutech Limited • Staff Portal
          </p>
        </div>

        {/* Pre-Flight Eligibility Status Banners */}
        {checkingEligibility && (
          <div
            style={{
              padding: "10px 14px",
              borderRadius: 10,
              backgroundColor: "#f8fafc",
              border: "1px solid #e2e8f0",
              fontSize: 12,
              color: "#64748b",
              textAlign: "center",
              marginBottom: 16,
              fontWeight: 600,
            }}
          >
            Verifying network & device registration eligibility...
          </div>
        )}

        {registrationLocked && (
          <div
            style={{
              padding: "16px",
              borderRadius: 12,
              backgroundColor: "#fef2f2",
              border: "2px solid #f87171",
              marginBottom: 20,
              display: "flex",
              alignItems: "flex-start",
              gap: 12,
            }}
          >
            <span style={{ fontSize: 24 }}>🚫</span>
            <div>
              <div style={{ fontWeight: 800, color: "#991b1b", fontSize: 14 }}>
                Device & IP Registration Locked
              </div>
              <div style={{ color: "#b91c1c", fontSize: 13, marginTop: 4, lineHeight: 1.4 }}>
                {lockReason || "Maximum account limit (2 accounts) reached on this device or network. New registrations cannot be submitted."}
              </div>
              <div style={{ color: "#7f1d1d", fontSize: 11, marginTop: 6, fontWeight: 600 }}>
                Please reach out to your Store Administrator to approve or manage existing accounts.
              </div>
            </div>
          </div>
        )}

        {success ? (
          <div
            style={{
              padding: 24,
              backgroundColor: "#dcfce7",
              borderRadius: 14,
              border: "1px solid #86efac",
              textAlign: "center",
            }}
          >
            <div style={{ fontSize: 36, marginBottom: 8 }}>✅</div>
            <h3 style={{ color: "#166534", margin: "0 0 8px", fontSize: 18, fontWeight: 800 }}>
              Registration Submitted!
            </h3>
            <p style={{ color: "#15803d", fontSize: 13, margin: "0 0 16px", lineHeight: 1.5 }}>
              Your account has been created with status <strong>PENDING</strong>. An Administrator will review and approve your account before you can log in.
            </p>
            <Link
              to="/login"
              style={{
                display: "inline-block",
                padding: "10px 22px",
                backgroundColor: "#16a34a",
                color: "#fff",
                borderRadius: 8,
                fontWeight: 700,
                textDecoration: "none",
                fontSize: 14,
              }}
            >
              Back to Sign In
            </Link>
          </div>
        ) : (
          <>
            {error && !registrationLocked && (
              <div
                style={{
                  padding: "12px 16px",
                  borderRadius: 10,
                  backgroundColor: "#fee2e2",
                  color: "#dc2626",
                  fontSize: 13,
                  fontWeight: 600,
                  marginBottom: 16,
                  border: "1px solid #fca5a5",
                }}
              >
                ⚠️ {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    First Name
                  </label>
                  <input
                    type="text"
                    required
                    disabled={registrationLocked || loading}
                    name="first_name"
                    value={formData.first_name}
                    onChange={handleChange}
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      boxSizing: "border-box",
                      backgroundColor: registrationLocked ? "#f1f5f9" : "#ffffff",
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Last Name
                  </label>
                  <input
                    type="text"
                    required
                    disabled={registrationLocked || loading}
                    name="last_name"
                    value={formData.last_name}
                    onChange={handleChange}
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      boxSizing: "border-box",
                      backgroundColor: registrationLocked ? "#f1f5f9" : "#ffffff",
                    }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: 12 }}>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Username
                </label>
                <input
                  type="text"
                  required
                  disabled={registrationLocked || loading}
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                    backgroundColor: registrationLocked ? "#f1f5f9" : "#ffffff",
                  }}
                />
              </div>

              <div style={{ marginBottom: 12 }}>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  disabled={registrationLocked || loading}
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                    backgroundColor: registrationLocked ? "#f1f5f9" : "#ffffff",
                  }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Employee ID
                  </label>
                  <input
                    type="text"
                    required
                    disabled={registrationLocked || loading}
                    name="employee_id"
                    placeholder="EMP-101"
                    value={formData.employee_id}
                    onChange={handleChange}
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      boxSizing: "border-box",
                      backgroundColor: registrationLocked ? "#f1f5f9" : "#ffffff",
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Phone Number
                  </label>
                  <input
                    type="text"
                    required
                    disabled={registrationLocked || loading}
                    name="phone_number"
                    placeholder="+254..."
                    value={formData.phone_number}
                    onChange={handleChange}
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      boxSizing: "border-box",
                      backgroundColor: registrationLocked ? "#f1f5f9" : "#ffffff",
                    }}
                  />
                </div>
              </div>

              {/* Password Field + Live Strength Meter */}
              <div style={{ marginBottom: 18 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#334155" }}>
                    Password
                  </label>
                  {formData.password && (
                    <span style={{ fontSize: 12, fontWeight: 800, color: strengthMeta.color }}>
                      {strengthMeta.label}
                    </span>
                  )}
                </div>
                <input
                  type="password"
                  required
                  disabled={registrationLocked || loading}
                  name="password"
                  placeholder="Min. 8 chars with A-Z, a-z, 0-9, symbol"
                  value={formData.password}
                  onChange={handleChange}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                    backgroundColor: registrationLocked ? "#f1f5f9" : "#ffffff",
                  }}
                />

                {/* 5-Segment Strength Bar */}
                <div style={{ display: "flex", gap: 4, marginTop: 8, height: 6 }}>
                  {[1, 2, 3, 4, 5].map((idx) => (
                    <div
                      key={idx}
                      style={{
                        flex: 1,
                        borderRadius: 3,
                        backgroundColor: idx <= strengthScore ? strengthMeta.color : "#e2e8f0",
                        transition: "all 0.25s ease",
                      }}
                    />
                  ))}
                </div>

                {/* Real-time Requirement Checklist */}
                <div
                  style={{
                    marginTop: 10,
                    padding: "10px 12px",
                    backgroundColor: "#f8fafc",
                    borderRadius: 8,
                    border: "1px solid #e2e8f0",
                    fontSize: 11,
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 6,
                  }}
                >
                  <div style={{ color: passwordChecks.length ? "#16a34a" : "#64748b", fontWeight: 600 }}>
                    {passwordChecks.length ? "✓" : "○"} 8+ Characters
                  </div>
                  <div style={{ color: passwordChecks.uppercase ? "#16a34a" : "#64748b", fontWeight: 600 }}>
                    {passwordChecks.uppercase ? "✓" : "○"} Uppercase (A-Z)
                  </div>
                  <div style={{ color: passwordChecks.lowercase ? "#16a34a" : "#64748b", fontWeight: 600 }}>
                    {passwordChecks.lowercase ? "✓" : "○"} Lowercase (a-z)
                  </div>
                  <div style={{ color: passwordChecks.number ? "#16a34a" : "#64748b", fontWeight: 600 }}>
                    {passwordChecks.number ? "✓" : "○"} Number (0-9)
                  </div>
                  <div style={{ gridColumn: "span 2", color: passwordChecks.special ? "#16a34a" : "#64748b", fontWeight: 600 }}>
                    {passwordChecks.special ? "✓" : "○"} Special Symbol (!@#$%...)
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || registrationLocked || strengthScore < 5}
                style={{
                  width: "100%",
                  padding: "13px",
                  borderRadius: 10,
                  border: "none",
                  backgroundColor: registrationLocked || strengthScore < 5 ? "#94a3b8" : "#0284c7",
                  color: "#fff",
                  fontWeight: 700,
                  fontSize: 15,
                  cursor: registrationLocked || strengthScore < 5 ? "not-allowed" : "pointer",
                  boxShadow: "0 4px 6px -1px rgba(2, 132, 199, 0.3)",
                  transition: "background-color 0.2s",
                }}
              >
                {loading
                  ? "Submitting Registration..."
                  : registrationLocked
                  ? "Registration Limit Reached (Blocked)"
                  : strengthScore < 5
                  ? "Complete Password Requirements"
                  : "Submit Account Registration"}
              </button>
            </form>

            <div style={{ marginTop: 18, textAlign: "center", fontSize: 13, color: "#64748b" }}>
              Already registered?{" "}
              <Link to="/login" style={{ color: "#0284c7", fontWeight: 700, textDecoration: "none" }}>
                Sign In to System
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default Register;
