import { useState, useEffect } from "react";
import { getStockMovements } from "../../services/inventoryService";

function Inventory() {
  const [movements, setMovements] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [movementFilter, setMovementFilter] = useState(""); // '', 'IN', 'OUT'
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadMovements();
  }, [movementFilter]);

  const loadMovements = async () => {
    setLoading(true);
    try {
      const data = await getStockMovements(searchQuery, movementFilter);
      setMovements(data || []);
    } catch (err) {
      console.error("Failed to load inventory movements:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchChange = async (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    try {
      const data = await getStockMovements(val, movementFilter);
      setMovements(data || []);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div style={{ paddingBottom: 50, fontFamily: "'Inter', system-ui, sans-serif" }}>
      {/* Header Banner */}
      <div
        style={{
          background: "linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)",
          borderRadius: 16,
          padding: "24px 28px",
          color: "#ffffff",
          marginBottom: 24,
          boxShadow: "0 4px 15px rgba(15, 23, 42, 0.15)",
        }}
      >
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 900, letterSpacing: "-0.5px" }}>
          📋 Inventory Movement History
        </h1>
        <p style={{ margin: "4px 0 0", color: "#94a3b8", fontSize: 14 }}>
          Complete audit history of all stock additions, restocks, and sales movements (IN and OUT).
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div style={{ display: "flex", gap: 16, backgroundColor: "#ffffff", padding: 16, borderRadius: 16, border: "1px solid #e2e8f0", marginBottom: 20, alignItems: "center", flexWrap: "wrap" }}>
        <input
          type="text"
          placeholder="🔍 Search movement history by Product Name, User, or Reason..."
          value={searchQuery}
          onChange={handleSearchChange}
          style={{ flex: 1, minWidth: 260, padding: "10px 16px", borderRadius: 10, border: "1px solid #cbd5e1", fontSize: 14 }}
        />

        <div style={{ display: "flex", gap: 8 }}>
          {[
            { label: "All Movements", value: "" },
            { label: "📥 IN (Additions / Restocks)", value: "IN" },
            { label: "🛒 OUT (Sales)", value: "OUT" },
          ].map((f) => (
            <button
              key={f.value}
              onClick={() => setMovementFilter(f.value)}
              style={{
                padding: "9px 16px",
                borderRadius: 10,
                fontWeight: 800,
                fontSize: 13,
                border: movementFilter === f.value ? "2px solid #4f46e5" : "1px solid #cbd5e1",
                backgroundColor: movementFilter === f.value ? "#eef2ff" : "#ffffff",
                color: movementFilter === f.value ? "#4338ca" : "#475569",
                cursor: "pointer",
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Inventory Movements Table */}
      <div style={{ backgroundColor: "#ffffff", borderRadius: 16, border: "1px solid #e2e8f0", overflow: "hidden", boxShadow: "0 4px 12px rgba(0,0,0,0.03)" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 14 }}>
          <thead>
            <tr style={{ backgroundColor: "#f8fafc", borderBottom: "2px solid #e2e8f0", color: "#475569", fontWeight: 800 }}>
              <th style={{ padding: "16px 18px" }}>Date & Time</th>
              <th style={{ padding: "16px 18px" }}>Product Name</th>
              <th style={{ padding: "16px 18px" }}>Movement Type</th>
              <th style={{ padding: "16px 18px" }}>Quantity</th>
              <th style={{ padding: "16px 18px" }}>Reason</th>
              <th style={{ padding: "16px 18px" }}>User</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="6" style={{ padding: 40, textAlign: "center", color: "#64748b" }}>Loading inventory history...</td>
              </tr>
            ) : movements.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ padding: 40, textAlign: "center", color: "#94a3b8" }}>No inventory movement records found.</td>
              </tr>
            ) : (
              movements.map((m) => {
                const isIN = m.movement_type === "IN";
                const isOUT = m.movement_type === "OUT";

                return (
                  <tr key={m.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "16px 18px", color: "#475569", fontWeight: 600 }}>
                      <div style={{ fontWeight: 800, color: "#0f172a" }}>{new Date(m.created_at).toLocaleDateString()}</div>
                      <div style={{ fontSize: 11, color: "#64748b" }}>{new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</div>
                    </td>
                    <td style={{ padding: "16px 18px", fontWeight: 800, color: "#0f172a" }}>{m.product_name}</td>
                    <td style={{ padding: "16px 18px" }}>
                      <span
                        style={{
                          padding: "5px 12px",
                          borderRadius: 20,
                          fontSize: 12,
                          fontWeight: 900,
                          backgroundColor: isIN ? "#dcfce7" : isOUT ? "#fee2e2" : "#fef3c7",
                          color: isIN ? "#15803d" : isOUT ? "#b91c1c" : "#b45309",
                        }}
                      >
                        {isIN ? "📥 IN" : isOUT ? "🛒 OUT" : "⚙️ ADJUSTMENT"}
                      </span>
                    </td>
                    <td style={{ padding: "16px 18px", fontWeight: 900, color: isIN ? "#15803d" : isOUT ? "#b91c1c" : "#0f172a" }}>
                      {isIN ? `+${m.quantity}` : isOUT ? `-${m.quantity}` : m.quantity} units
                    </td>
                    <td style={{ padding: "16px 18px", color: "#334155", fontWeight: 800 }}>
                      {(() => {
                        const noteLower = (m.notes || "").toLowerCase();
                        if (noteLower.includes("new item") || noteLower.includes("initial")) {
                          return "New Item";
                        }
                        if (isOUT || noteLower.includes("sale")) {
                          return "Sale";
                        }
                        if (isIN || noteLower.includes("restock") || noteLower.includes("check-in")) {
                          return "Restock";
                        }
                        return "Adjustment";
                      })()}
                    </td>
                    <td style={{ padding: "16px 18px", fontWeight: 700, color: "#475569" }}>
                      👤 {m.performed_by_name || "Admin"}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Inventory;
