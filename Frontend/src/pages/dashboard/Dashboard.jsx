import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import api, { getMediaUrl } from "../../api/axios";

function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showTopProductsModal, setShowTopProductsModal] = useState(false);

  useEffect(() => {
    fetchDashboardData();

    // Auto-sync polling every 15s to clear restocked warnings and refresh 24-hour daily stats
    const intervalId = setInterval(() => {
      fetchDashboardData(false, true);
    }, 15000);

    const handleFocus = () => {
      fetchDashboardData(false, true);
    };
    window.addEventListener("focus", handleFocus);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener("focus", handleFocus);
    };
  }, []);

  const fetchDashboardData = async (isManual = false, isSilent = false) => {
    if (isManual) setRefreshing(true);
    try {
      const response = await api.get("dashboard/");
      setData(response.data);
    } catch (err) {
      console.error("Dashboard error:", err);
    } finally {
      if (!isSilent) setLoading(false);
      setRefreshing(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: 40, textAlign: "center", color: "#64748b", fontWeight: 600 }}>
        Loading Operational Dashboard Metrics...
      </div>
    );
  }

  const isAdmin = data?.is_admin;
  const hasLowStock = data?.low_stock_products && data.low_stock_products.length > 0;
  const todayTotalSales = data?.today_sales || 0;

  const salesByEmployee = (data?.sales_by_employee || []).filter(
    (emp) => emp.role !== "Super Admin"
  );

  return (
    <div style={{ paddingBottom: 50, fontFamily: "'Inter', system-ui, sans-serif" }}>
      {/* ==================== HEADER BANNER ==================== */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24, flexWrap: "wrap", gap: 16 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 900, color: "#0f172a", letterSpacing: "-0.5px" }}>
              {isAdmin ? "Executive Operational Dashboard" : "Staff Performance Dashboard"}
            </h1>
            <span style={{ fontSize: 12, backgroundColor: "#e0f2fe", color: "#0369a1", padding: "4px 12px", borderRadius: 20, fontWeight: 800 }}>
              📅 Today: {data?.today_date || "Live"}
            </span>
            <span style={{ fontSize: 12, backgroundColor: "#dcfce7", color: "#15803d", padding: "4px 12px", borderRadius: 20, fontWeight: 800 }}>
              ⚡ Auto-Sync Active (15s)
            </span>
          </div>
          <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 14 }}>
            {isAdmin
              ? "Real-time store performance, staff daily metrics, and inventory monitoring"
              : "Track your daily sales progress and revenue targets"}
          </p>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {/* Top Selling Items Popup Trigger Button */}
          <button
            onClick={() => setShowTopProductsModal(true)}
            style={{
              padding: "10px 18px",
              backgroundColor: "#fff7ed",
              color: "#c2410c",
              border: "1px solid #ffedd5",
              borderRadius: 10,
              fontWeight: 800,
              fontSize: 13,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 6,
              boxShadow: "0 2px 6px rgba(194, 65, 12, 0.08)",
            }}
          >
            🔥 Top Selling Items Today
          </button>

          {/* Refresh Button */}
          <button
            onClick={() => fetchDashboardData(true)}
            disabled={refreshing}
            style={{
              padding: "10px 18px",
              backgroundColor: "#ffffff",
              color: "#0f172a",
              border: "1px solid #cbd5e1",
              borderRadius: 10,
              fontWeight: 800,
              fontSize: 13,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 6,
              boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
            }}
          >
            {refreshing ? "🔄 Refreshing..." : "🔄 Refresh"}
          </button>
        </div>
      </div>

      {/* ==================== LOW STOCK WARNING ALERT ==================== */}
      {hasLowStock && (
        <div
          style={{
            backgroundColor: "#fef2f2",
            border: "2px solid #f87171",
            borderRadius: 14,
            padding: "16px 20px",
            marginBottom: 24,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
            boxShadow: "0 4px 14px rgba(220, 38, 38, 0.12)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontSize: 28 }}>🚨</span>
            <div>
              <div style={{ fontWeight: 800, color: "#991b1b", fontSize: 15 }}>
                ATTENTION: {data.low_stock_products.length} {data.low_stock_products.length === 1 ? "Product is" : "Products are"} Low on Stock!
              </div>
              <div style={{ fontSize: 13, color: "#b91c1c", marginTop: 2 }}>
                Inventory levels have fallen to or below the minimum stock threshold (≤ 2 units). Please restock immediately.
              </div>
            </div>
          </div>

          <Link
            to="/stock"
            style={{
              padding: "10px 18px",
              backgroundColor: "#dc2626",
              color: "#ffffff",
              borderRadius: 10,
              textDecoration: "none",
              fontWeight: 800,
              fontSize: 13,
              boxShadow: "0 2px 8px rgba(220, 38, 38, 0.3)",
            }}
          >
            Manage Stock & Restock →
          </Link>
        </div>
      )}

      {/* ==================== KPI METRIC CARDS ==================== */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(auto-fit, minmax(230px, 1fr))`,
          gap: 20,
          marginBottom: 28,
        }}
      >
        {/* Today's Total Sales (All Users) */}
        <div style={{ padding: 20, backgroundColor: "#fff", borderRadius: 14, border: "1px solid #e2e8f0", boxShadow: "0 2px 6px rgba(0,0,0,0.03)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 12, color: "#64748b", fontWeight: 800, textTransform: "uppercase" }}>
              💰 Today's Total Sales
            </span>
            <span style={{ fontSize: 20 }}>💰</span>
          </div>
          <div style={{ fontSize: 26, fontWeight: 900, color: "#0f172a", marginTop: 8 }}>
            KES {todayTotalSales.toLocaleString()}
          </div>
          <div style={{ fontSize: 12, color: "#16a34a", marginTop: 4, fontWeight: 700 }}>
            {data?.today_orders || 0} {data?.today_orders === 1 ? "Order" : "Orders"} Completed Today
          </div>
        </div>

        {/* Today's Gross Profit (Admins View Only) */}
        {isAdmin && (
          <div style={{ padding: 20, backgroundColor: "#fff", borderRadius: 14, border: "1px solid #e2e8f0", boxShadow: "0 2px 6px rgba(0,0,0,0.03)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 12, color: "#64748b", fontWeight: 800, textTransform: "uppercase" }}>
                📈 Today's Gross Profit
              </span>
              <span style={{ fontSize: 20 }}>📈</span>
            </div>
            <div style={{ fontSize: 26, fontWeight: 900, color: "#16a34a", marginTop: 8 }}>
              KES {(data?.today_profit || 0).toLocaleString()}
            </div>
            <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>Selling price minus buying cost</div>
          </div>
        )}

        {/* Products Catalog (All Users) */}
        <div style={{ padding: 20, backgroundColor: "#fff", borderRadius: 14, border: "1px solid #e2e8f0", boxShadow: "0 2px 6px rgba(0,0,0,0.03)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 12, color: "#64748b", fontWeight: 800, textTransform: "uppercase" }}>
              📦 Products Catalog
            </span>
            <span style={{ fontSize: 20 }}>📦</span>
          </div>
          <div style={{ fontSize: 26, fontWeight: 900, color: "#0f172a", marginTop: 8 }}>
            {data?.total_products || 0} Items
          </div>
          <div style={{ fontSize: 12, color: hasLowStock ? "#dc2626" : "#16a34a", marginTop: 4, fontWeight: 700 }}>
            {hasLowStock ? `⚠️ ${data.low_stock} Low Stock Alerts` : "✅ Stock Healthy"}
          </div>
        </div>

        {/* Active Staff (Admins View Only) */}
        {isAdmin && (
          <div style={{ padding: 20, backgroundColor: "#fff", borderRadius: 14, border: "1px solid #e2e8f0", boxShadow: "0 2px 6px rgba(0,0,0,0.03)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 12, color: "#64748b", fontWeight: 800, textTransform: "uppercase" }}>
                👥 Active Staff
              </span>
              <span style={{ fontSize: 20 }}>👥</span>
            </div>
            <div style={{ fontSize: 26, fontWeight: 900, color: "#0f172a", marginTop: 8 }}>
              {data?.active_shifts_count || 0} On Shift
            </div>
            <div style={{ fontSize: 12, color: "#0284c7", marginTop: 4, fontWeight: 700 }}>
              {data?.total_employees || 0} Total Registered Staff
            </div>
          </div>
        )}
      </div>

      {/* ==================== TODAY'S SALES BREAKDOWN BY EMPLOYEE (ADMINS VIEW) ==================== */}
      {isAdmin && (
        <div style={{ backgroundColor: "#ffffff", padding: 22, borderRadius: 16, border: "1px solid #e2e8f0", marginBottom: 28, boxShadow: "0 2px 6px rgba(0,0,0,0.02)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 12 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 900, color: "#0f172a" }}>
                👥 Today's Sales Breakdown by Employee
              </h3>
              <p style={{ margin: "2px 0 0", fontSize: 12, color: "#64748b" }}>
                Daily revenue tally per staff member for date {data?.today_date || "Today"}
              </p>
            </div>
            <span style={{ fontSize: 12, backgroundColor: "#f1f5f9", padding: "4px 12px", borderRadius: 12, color: "#475569", fontWeight: 800 }}>
              {salesByEmployee.length} Staff Members
            </span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
            {salesByEmployee.map((emp) => {
              const contributionPct = todayTotalSales > 0 ? Math.round((emp.total_sales / todayTotalSales) * 100) : 0;
              return (
                <div
                  key={emp.id}
                  style={{
                    padding: 16,
                    borderRadius: 12,
                    border: "1px solid #e2e8f0",
                    backgroundColor: emp.total_sales > 0 ? "#ffffff" : "#f8fafc",
                    display: "flex",
                    flexDirection: "column",
                    justify: "space-between",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
                  }}
                >
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div
                          style={{
                            width: 40,
                            height: 40,
                            borderRadius: "50%",
                            overflow: "hidden",
                            backgroundColor: "#e0f2fe",
                            border: "2px solid #0284c7",
                            display: "flex",
                            alignItems: "center",
                            justify: "center",
                            fontWeight: 800,
                            fontSize: 14,
                            color: "#0284c7",
                            flexShrink: 0,
                          }}
                        >
                          {emp.profile_picture ? (
                            <img src={getMediaUrl(emp.profile_picture)} alt={emp.username} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                          ) : (
                            emp.username.substring(0, 2).toUpperCase()
                          )}
                        </div>
                        <div>
                          <div style={{ fontWeight: 800, fontSize: 14, color: "#0f172a" }}>{emp.name || emp.username}</div>
                          <div style={{ fontSize: 12, color: "#64748b" }}>
                            @{emp.username} • <span style={{ color: "#2563eb", fontWeight: 700 }}>{emp.role}</span>
                          </div>
                        </div>
                      </div>

                      <span
                        style={{
                          padding: "3px 10px",
                          borderRadius: 12,
                          fontSize: 11,
                          fontWeight: 800,
                          backgroundColor: emp.total_sales > 0 ? "#dcfce7" : "#f1f5f9",
                          color: emp.total_sales > 0 ? "#15803d" : "#94a3b8",
                        }}
                      >
                        {emp.order_count} {emp.order_count === 1 ? "Sale" : "Sales"}
                      </span>
                    </div>

                    {/* Sales Progress Bar */}
                    <div style={{ marginBottom: 10 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#64748b", marginBottom: 4 }}>
                        <span>Contribution Share</span>
                        <span style={{ fontWeight: 800, color: "#0f172a" }}>{contributionPct}%</span>
                      </div>
                      <div style={{ width: "100%", height: 6, backgroundColor: "#e2e8f0", borderRadius: 3, overflow: "hidden" }}>
                        <div style={{ width: `${contributionPct}%`, height: "100%", backgroundColor: "#0284c7", borderRadius: 3, transition: "width 0.3s ease" }} />
                      </div>
                    </div>
                  </div>

                  <div style={{ borderTop: "1px dashed #e2e8f0", paddingTop: 10, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>Daily Revenue:</span>
                    <span style={{ fontSize: 16, fontWeight: 900, color: emp.total_sales > 0 ? "#059669" : "#64748b" }}>
                      KES {emp.total_sales.toLocaleString()}
                    </span>
                  </div>
                </div>
              );
            })}

            {salesByEmployee.length === 0 && (
              <div style={{ padding: 20, textAlign: "center", color: "#94a3b8", gridColumn: "1 / -1" }}>
                No employee sales recorded for today yet.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== RECENT TRANSACTIONS TABLE ==================== */}
      <div style={{ backgroundColor: "#ffffff", padding: 22, borderRadius: 16, border: "1px solid #e2e8f0" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 900, color: "#0f172a" }}>
              {isAdmin ? "Recent Transactions Today (All Staff)" : "My Recent Transactions Today"}
            </h3>
            <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
              Real-time completed sales invoices for today
            </div>
          </div>
          <Link to="/sales" style={{ fontSize: 13, color: "#2563eb", textDecoration: "none", fontWeight: 800 }}>
            View All Sales →
          </Link>
        </div>

        <div className="table-responsive">
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 14 }}>
            <thead>
              <tr style={{ borderBottom: "2px solid #f1f5f9", color: "#64748b", fontWeight: 800 }}>
                <th style={{ padding: "10px 8px" }}>Invoice</th>
                <th style={{ padding: "10px 8px" }}>Time</th>
                <th style={{ padding: "10px 8px" }}>Cashier</th>
                <th style={{ padding: "10px 8px" }}>Payment</th>
                <th style={{ padding: "10px 8px" }}>Total</th>
              </tr>
            </thead>
            <tbody>
              {data?.recent_sales?.map((sale) => (
                <tr key={sale.id} style={{ borderBottom: "1px solid #f8fafc" }}>
                  <td style={{ padding: "12px 8px", fontWeight: 800, color: "#0284c7" }}>{sale.invoice_number}</td>
                  <td style={{ padding: "12px 8px", color: "#64748b", fontSize: 13 }}>⏱️ {sale.created_at || "Today"}</td>
                  <td style={{ padding: "12px 8px", fontWeight: 700, color: "#0f172a" }}>{sale.employee}</td>
                  <td style={{ padding: "12px 8px" }}>
                    <span style={{ padding: "3px 10px", borderRadius: 10, fontSize: 12, backgroundColor: "#eff6ff", color: "#1d4ed8", fontWeight: 800 }}>
                      {sale.payment_method}
                    </span>
                  </td>
                  <td style={{ padding: "12px 8px", fontWeight: 900, color: "#059669" }}>
                    KES {sale.total_amount?.toLocaleString()}
                  </td>
                </tr>
              ))}
              {(!data?.recent_sales || data.recent_sales.length === 0) && (
                <tr>
                  <td colSpan="5" style={{ padding: 20, textAlign: "center", color: "#94a3b8" }}>
                    No sales transactions recorded for today yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ==================== 🔥 TOP SELLING ITEMS TODAY (POPUP MODAL) ==================== */}
      {showTopProductsModal && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(15, 23, 42, 0.6)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
          <div style={{ backgroundColor: "#ffffff", padding: 30, borderRadius: 20, width: 480, boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
              <h3 style={{ margin: 0, color: "#c2410c", fontSize: 20, fontWeight: 900, display: "flex", alignItems: "center", gap: 8 }}>
                🔥 Top Selling Items Today
              </h3>
              <button
                onClick={() => setShowTopProductsModal(false)}
                style={{ border: "none", backgroundColor: "#f1f5f9", borderRadius: "50%", width: 32, height: 32, cursor: "pointer", fontWeight: 900, color: "#64748b" }}
              >
                ✕
              </button>
            </div>

            <p style={{ margin: "0 0 16px", color: "#64748b", fontSize: 13 }}>
              Leaderboard of top-performing items sold today ranked by total units.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 10, maxHeight: 350, overflowY: "auto" }}>
              {data?.top_products?.map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    display: "flex",
                    justify: "space-between",
                    alignItems: "center",
                    padding: "12px 14px",
                    borderRadius: 12,
                    backgroundColor: idx === 0 ? "#fff7ed" : "#f8fafc",
                    border: `1px solid ${idx === 0 ? "#ffedd5" : "#f1f5f9"}`,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <span
                      style={{
                        fontWeight: 900,
                        fontSize: 14,
                        color: idx === 0 ? "#c2410c" : idx === 1 ? "#0284c7" : "#64748b",
                        width: 24,
                      }}
                    >
                      #{idx + 1}
                    </span>
                    <span style={{ fontWeight: 800, fontSize: 14, color: "#0f172a" }}>{item.name}</span>
                  </div>
                  <span style={{ fontWeight: 900, fontSize: 13, backgroundColor: "#ffedd5", color: "#c2410c", padding: "4px 12px", borderRadius: 12 }}>
                    {item.quantity} units sold
                  </span>
                </div>
              ))}

              {(!data?.top_products || data.top_products.length === 0) && (
                <div style={{ padding: 24, textAlign: "center", color: "#94a3b8", fontSize: 13 }}>
                  No top selling items recorded for today yet.
                </div>
              )}
            </div>

            <div style={{ marginTop: 20, textAlign: "right" }}>
              <button
                onClick={() => setShowTopProductsModal(false)}
                style={{ padding: "10px 20px", borderRadius: 10, backgroundColor: "#0f172a", color: "#fff", border: "none", fontWeight: 800, cursor: "pointer" }}
              >
                Close Leaderboard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
