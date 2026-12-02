import React, { createContext, useContext, useState, useCallback } from "react";

const ToastContext = createContext(null);

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const [confirmModal, setConfirmModal] = useState(null);

  const showToast = useCallback((message, type = "success", duration = 4000) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);

    if (duration > 0) {
      setTimeout(() => {
        removeToast(id);
      }, duration);
    }
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showConfirm = useCallback(({ title, message, onConfirm, onCancel, confirmText = "Confirm", cancelText = "Cancel", isDanger = false }) => {
    setConfirmModal({
      title: title || "Are you sure?",
      message: message || "This action cannot be undone.",
      onConfirm: () => {
        setConfirmModal(null);
        if (onConfirm) onConfirm();
      },
      onCancel: () => {
        setConfirmModal(null);
        if (onCancel) onCancel();
      },
      confirmText,
      cancelText,
      isDanger,
    });
  }, []);

  return (
    <ToastContext.Provider value={{ showToast, showConfirm }}>
      {children}

      {/* Floating Toast Banners Container */}
      <div
        style={{
          position: "fixed",
          top: 20,
          right: 20,
          zIndex: 99999,
          display: "flex",
          flexDirection: "column",
          gap: 10,
          maxWidth: 420,
          width: "calc(100% - 40px)",
          pointerEvents: "none",
        }}
      >
        {toasts.map((toast) => {
          let bgColor = "#0284c7";
          let borderColor = "#38bdf8";
          let icon = "ℹ️";

          if (toast.type === "success") {
            bgColor = "#059669";
            borderColor = "#34d399";
            icon = "✅";
          } else if (toast.type === "error") {
            bgColor = "#dc2626";
            borderColor = "#f87171";
            icon = "⚠️";
          } else if (toast.type === "warning") {
            bgColor = "#d97706";
            borderColor = "#fbbf24";
            icon = "⚡";
          }

          return (
            <div
              key={toast.id}
              style={{
                pointerEvents: "auto",
                backgroundColor: bgColor,
                color: "#ffffff",
                padding: "14px 18px",
                borderRadius: 12,
                boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.3), 0 8px 10px -6px rgba(0, 0, 0, 0.2)",
                borderLeft: `5px solid ${borderColor}`,
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                gap: 12,
                fontSize: 14,
                fontWeight: 600,
                lineHeight: 1.4,
                animation: "toastSlideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1)",
                whiteSpace: "pre-line",
              }}
            >
              <div style={{ display: "flex", alignItems: "flex-start", gap: 10, flex: 1 }}>
                <span style={{ fontSize: 18, flexShrink: 0 }}>{icon}</span>
                <span style={{ flex: 1 }}>{toast.message}</span>
              </div>
              <button
                onClick={() => removeToast(toast.id)}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#ffffff",
                  opacity: 0.8,
                  cursor: "pointer",
                  fontSize: 16,
                  fontWeight: 700,
                  padding: "0 4px",
                  lineHeight: 1,
                }}
              >
                ✕
              </button>
            </div>
          );
        })}
      </div>

      {/* Confirmation Modal */}
      {confirmModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(6px)",
            zIndex: 99998,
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
              maxWidth: 440,
              width: "100%",
              padding: 28,
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.35)",
              border: "1px solid #e2e8f0",
              animation: "modalFadeIn 0.2s ease-out",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: "50%",
                  backgroundColor: confirmModal.isDanger ? "#fee2e2" : "#e0f2fe",
                  color: confirmModal.isDanger ? "#dc2626" : "#0284c7",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 20,
                  flexShrink: 0,
                }}
              >
                {confirmModal.isDanger ? "⚠️" : "❓"}
              </div>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "#0f172a" }}>
                {confirmModal.title}
              </h3>
            </div>

            <p style={{ margin: "0 0 24px", color: "#475569", fontSize: 14, lineHeight: 1.5 }}>
              {confirmModal.message}
            </p>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
              <button
                onClick={confirmModal.onCancel}
                style={{
                  padding: "10px 18px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  backgroundColor: "#ffffff",
                  color: "#334155",
                  fontWeight: 600,
                  fontSize: 14,
                  cursor: "pointer",
                }}
              >
                {confirmModal.cancelText}
              </button>
              <button
                onClick={confirmModal.onConfirm}
                style={{
                  padding: "10px 18px",
                  borderRadius: 8,
                  border: "none",
                  backgroundColor: confirmModal.isDanger ? "#dc2626" : "#0284c7",
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: 14,
                  cursor: "pointer",
                  boxShadow: confirmModal.isDanger
                    ? "0 4px 6px -1px rgba(220, 38, 38, 0.3)"
                    : "0 4px 6px -1px rgba(2, 132, 199, 0.3)",
                }}
              >
                {confirmModal.confirmText}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Animation Styles */}
      <style>{`
        @keyframes toastSlideIn {
          from {
            transform: translateY(-20px);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }
        @keyframes modalFadeIn {
          from {
            transform: scale(0.95);
            opacity: 0;
          }
          to {
            transform: scale(1);
            opacity: 1;
          }
        }
      `}</style>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
};
