import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { logout } from "../services/authService";
import { useToast } from "../context/ToastContext";

// Timeout settings: 15 minutes total inactivity limit (900,000 ms)
const INACTIVITY_LIMIT_MS = 15 * 60 * 1000;
const WARNING_THRESHOLD_MS = 14 * 60 * 1000; // Warning at 14 minutes

export default function SessionTimeoutManager({ children }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const timerRef = useRef(null);
  const warningTimerRef = useRef(null);
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(60);

  const resetInactivityTimer = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (warningTimerRef.current) clearTimeout(warningTimerRef.current);
    setShowWarningModal(false);

    // Schedule 14-minute warning
    warningTimerRef.current = setTimeout(() => {
      setShowWarningModal(true);
      setSecondsRemaining(60);
      showToast("⚠️ Inactivity Alert: You will be logged out in 60 seconds due to inactivity.", "warning", 5000);
    }, WARNING_THRESHOLD_MS);

    // Schedule 15-minute auto logout
    timerRef.current = setTimeout(() => {
      handleAutoLogout("You have been automatically logged out due to 15 minutes of inactivity.");
    }, INACTIVITY_LIMIT_MS);
  };

  const handleAutoLogout = async (reason) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (warningTimerRef.current) clearTimeout(warningTimerRef.current);
    setShowWarningModal(false);

    try {
      await logout();
    } catch (e) {
      console.error(e);
    } finally {
      showToast(reason || "Session expired. Please sign in again.", "warning", 6000);
      navigate("/login", { replace: true });
    }
  };

  // Countdown effect when warning modal is active
  useEffect(() => {
    let interval = null;
    if (showWarningModal) {
      interval = setInterval(() => {
        setSecondsRemaining((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [showWarningModal]);

  // Tab closure & User activity event listeners
  useEffect(() => {
    const activityEvents = [
      "mousemove",
      "mousedown",
      "keydown",
      "touchstart",
      "scroll",
      "click",
    ];

    const handleUserActivity = () => {
      if (!showWarningModal) {
        resetInactivityTimer();
      }
    };

    activityEvents.forEach((evt) => {
      window.addEventListener(evt, handleUserActivity, { passive: true });
    });

    // Start timer on mount
    resetInactivityTimer();

    return () => {
      activityEvents.forEach((evt) => {
        window.removeEventListener(evt, handleUserActivity);
      });
      if (timerRef.current) clearTimeout(timerRef.current);
      if (warningTimerRef.current) clearTimeout(warningTimerRef.current);
    };
  }, [showWarningModal]);

  return (
    <>
      {children}

      {/* Inactivity Warning Modal */}
      {showWarningModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(15, 23, 42, 0.75)",
            backdropFilter: "blur(6px)",
            zIndex: 99999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: 16,
              maxWidth: 420,
              width: "100%",
              padding: 28,
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.4)",
              border: "2px solid #f59e0b",
              textAlign: "center",
            }}
          >
            <div
              style={{
                width: 54,
                height: 54,
                borderRadius: "50%",
                backgroundColor: "#fef3c7",
                color: "#d97706",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 28,
                margin: "0 auto 16px",
              }}
            >
              ⏱️
            </div>

            <h3 style={{ margin: "0 0 8px", fontSize: 20, fontWeight: 800, color: "#0f172a" }}>
              Are You Still There?
            </h3>

            <p style={{ margin: "0 0 20px", color: "#475569", fontSize: 14, lineHeight: 1.5 }}>
              You have been inactive for 14 minutes. For security, your session will automatically close in:
            </p>

            <div
              style={{
                fontSize: 36,
                fontWeight: 900,
                color: "#dc2626",
                fontFamily: "monospace",
                marginBottom: 24,
                padding: "8px 16px",
                backgroundColor: "#fee2e2",
                borderRadius: 10,
                display: "inline-block",
              }}
            >
              00:{secondsRemaining < 10 ? `0${secondsRemaining}` : secondsRemaining}
            </div>

            <div style={{ display: "flex", gap: 12 }}>
              <button
                onClick={() => handleAutoLogout("Logged out by user from session inactivity prompt.")}
                style={{
                  flex: 1,
                  padding: "12px",
                  borderRadius: 10,
                  border: "1px solid #cbd5e1",
                  backgroundColor: "#ffffff",
                  color: "#475569",
                  fontWeight: 700,
                  fontSize: 14,
                  cursor: "pointer",
                }}
              >
                Logout Now
              </button>
              <button
                onClick={resetInactivityTimer}
                style={{
                  flex: 1,
                  padding: "12px",
                  borderRadius: 10,
                  border: "none",
                  backgroundColor: "#0284c7",
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: 14,
                  cursor: "pointer",
                  boxShadow: "0 4px 6px -1px rgba(2, 132, 199, 0.3)",
                }}
              >
                Continue Session
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
