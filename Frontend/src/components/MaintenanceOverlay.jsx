import React, { useState, useEffect } from "react";
import { getStoredUser, clearAuthSession } from "../utils/authStorage";

function MaintenanceOverlay({ storeName }) {
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    // Automated shift logout cleanup for standard staff users when maintenance strikes
    const u = getStoredUser();
    if (u) {
      const isSuper = u.is_superuser || u.role === "Super Admin" || u.role?.name === "Super Admin";
      if (!isSuper) {
        clearAuthSession();
      }
    }
  }, []);

  const handleLogout = () => {
    clearAuthSession();
    window.location.href = "/login";
  };

  const handleCheckStatus = () => {
    setChecking(true);
    setTimeout(() => {
      window.location.reload();
    }, 800);
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "#090d16",
        backgroundImage: "radial-gradient(circle at 50% 30%, #1e293b 0%, #090d16 80%)",
        color: "#ffffff",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 999999,
        padding: 24,
        fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 580,
          backgroundColor: "rgba(15, 23, 42, 0.88)",
          backdropFilter: "blur(24px)",
          WebkitBackdropFilter: "blur(24px)",
          padding: "44px 38px",
          borderRadius: 28,
          border: "1px solid rgba(255, 255, 255, 0.12)",
          boxShadow: "0 25px 60px -10px rgba(0, 0, 0, 0.8), 0 0 50px rgba(14, 165, 233, 0.1)",
          textAlign: "center",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Top Glow Accent Line */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 4,
            background: "linear-gradient(90deg, #f59e0b, #ef4444, #0284c7)",
          }}
        />

        {/* Header Icon */}
        <div
          style={{
            width: 76,
            height: 76,
            borderRadius: 22,
            backgroundColor: "#1e293b",
            border: "1px solid rgba(255, 255, 255, 0.14)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 20px",
            boxShadow: "0 12px 28px rgba(0,0,0,0.35)",
            fontSize: 34,
          }}
        >
          🔧
        </div>

        {/* Live Status Badge */}
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            backgroundColor: "rgba(245, 158, 11, 0.15)",
            border: "1px solid rgba(245, 158, 11, 0.4)",
            color: "#fbbf24",
            padding: "6px 16px",
            borderRadius: 30,
            fontSize: 12,
            fontWeight: 800,
            letterSpacing: "0.5px",
            textTransform: "uppercase",
            marginBottom: 18,
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              backgroundColor: "#f59e0b",
              boxShadow: "0 0 10px #f59e0b",
            }}
          />
          SYSTEM MAINTENANCE IN PROGRESS
        </div>

        {/* Title */}
        <h1 style={{ margin: "0 0 10px", fontSize: 26, fontWeight: 900, color: "#ffffff", letterSpacing: "-0.5px" }}>
          We'll Be Right Back!
        </h1>

        <p style={{ fontSize: 15, fontWeight: 600, color: "#e2e8f0", margin: "0 0 18px", lineHeight: 1.5 }}>
          Our website is currently undergoing maintenance.
        </p>

        <p style={{ fontSize: 14, color: "#cbd5e1", margin: "0 0 20px", lineHeight: 1.6 }}>
          We're making some improvements to give you a <strong style={{ color: "#38bdf8" }}>faster, better, and more reliable experience</strong>.
        </p>

        <p style={{ fontSize: 13, color: "#94a3b8", margin: "0 0 24px" }}>
          <strong>Please check back shortly.</strong> We appreciate your patience and apologize for any inconvenience.
        </p>

        <div style={{ height: 1, backgroundColor: "rgba(255,255,255,0.1)", margin: "24px 0" }} />

        {/* Feature Pills */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 26 }}>
          <div style={{ padding: "10px 8px", backgroundColor: "rgba(30, 41, 59, 0.7)", borderRadius: 12, border: "1px solid rgba(255,255,255,0.06)", fontSize: 12, fontWeight: 700, color: "#f1f5f9" }}>
            🛠️ Maintenance in Progress
          </div>
          <div style={{ padding: "10px 8px", backgroundColor: "rgba(30, 41, 59, 0.7)", borderRadius: 12, border: "1px solid rgba(255,255,255,0.06)", fontSize: 12, fontWeight: 700, color: "#f1f5f9" }}>
            ⚡ Improving Performance
          </div>
          <div style={{ padding: "10px 8px", backgroundColor: "rgba(30, 41, 59, 0.7)", borderRadius: 12, border: "1px solid rgba(255,255,255,0.06)", fontSize: 12, fontWeight: 700, color: "#f1f5f9" }}>
            🔒 Keeping Experience Secure
          </div>
        </div>

        <h4 style={{ margin: "0 0 4px", fontSize: 15, fontWeight: 800, color: "#38bdf8" }}>
          Thank you for your patience!
        </h4>
        <div style={{ fontSize: 13, fontWeight: 700, color: "#64748b", marginBottom: 28 }}>
          — The Immanutech Team
        </div>

        {/* Action Buttons */}
        <div style={{ display: "flex", gap: 14, justifyContent: "center" }}>
          <button
            onClick={handleCheckStatus}
            disabled={checking}
            style={{
              flex: 1,
              padding: "14px 20px",
              borderRadius: 12,
              background: "linear-gradient(135deg, #0284c7, #2563eb)",
              color: "#ffffff",
              border: "none",
              fontWeight: 800,
              fontSize: 14,
              cursor: "pointer",
              boxShadow: "0 4px 14px rgba(37, 99, 235, 0.35)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              transition: "transform 0.15s ease",
            }}
          >
            {checking ? "🔄 Checking Status..." : "🔄 Check Status"}
          </button>

          <button
            onClick={handleLogout}
            style={{
              padding: "14px 22px",
              borderRadius: 12,
              backgroundColor: "rgba(255, 255, 255, 0.08)",
              color: "#f8fafc",
              border: "1px solid rgba(255, 255, 255, 0.15)",
              fontWeight: 700,
              fontSize: 14,
              cursor: "pointer",
            }}
          >
            Back to Login
          </button>
        </div>
      </div>
    </div>
  );
}

export default MaintenanceOverlay;
