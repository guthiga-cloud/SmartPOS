import { useState, useEffect } from "react";
import { getSummaryReport, exportCSVReport, getExportCSVUrl } from "../../services/reportService";

function Reports() {
  const [report, setReport] = useState(null);
  const [range, setRange] = useState("today");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    fetchReport();
  }, [range]);

  const fetchReport = async () => {
    setLoading(true);
    try {
      const data = await getSummaryReport({ range, start_date: startDate, end_date: endDate });
      setReport(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCustomFilter = (e) => {
    e.preventDefault();
    if (startDate && endDate) {
      setRange("custom");
      fetchReport();
    }
  };

  const handleExportCSV = async (type) => {
    setExporting(true);
    try {
      const params = { range };
      if (range === "custom") {
        params.start_date = startDate;
        params.end_date = endDate;
      }
      const blobData = await exportCSVReport(type, params);
      const url = window.URL.createObjectURL(new Blob([blobData]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `${type}_report_${range}.csv`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
    } catch (err) {
      console.error("Blob export failed, trying fallback URL:", err);
      const params = { range };
      if (range === "custom") {
        params.start_date = startDate;
        params.end_date = endDate;
      }
      const fallbackUrl = getExportCSVUrl(type, params);
      window.open(fallbackUrl, "_blank");
    } finally {
      setExporting(false);
    }
  };

  const filterButtons = [
    { key: "today", label: "Today" },
    { key: "yesterday", label: "Yesterday" },
    { key: "this_week", label: "This Week" },
    { key: "last_week", label: "Last Week" },
    { key: "this_month", label: "This Month" },
    { key: "last_month", label: "Last Month" },
    { key: "this_year", label: "This Year" },
    { key: "last_year", label: "Last Year" },
  ];

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24, flexWrap: "wrap", gap: 16 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: "#0f172a" }}>Business Financial & Operational Reports</h1>
          <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 14 }}>Real-time sales, cashier performance, profit per sale, inventory valuation, and CSV data export</p>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button disabled={exporting} onClick={() => handleExportCSV("sales")} style={{ padding: "8px 14px", backgroundColor: "#16a34a", color: "#fff", border: "none", borderRadius: 6, fontWeight: 600, cursor: exporting ? "not-allowed" : "pointer", opacity: exporting ? 0.7 : 1 }}>
            {exporting ? "⏳ Downloading..." : "📥 Export Sales CSV"}
          </button>
          <button disabled={exporting} onClick={() => handleExportCSV("inventory")} style={{ padding: "8px 14px", backgroundColor: "#0f172a", color: "#fff", border: "none", borderRadius: 6, fontWeight: 600, cursor: exporting ? "not-allowed" : "pointer", opacity: exporting ? 0.7 : 1 }}>
            {exporting ? "⏳ Downloading..." : "📥 Export Inventory CSV"}
          </button>
        </div>
      </div>

      {/* Date Filter Bar */}
      <div style={{ backgroundColor: "#fff", padding: 16, borderRadius: 12, border: "1px solid #e2e8f0", display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24, flexWrap: "wrap", gap: 16 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {filterButtons.map((btn) => (
            <button
              key={btn.key}
              onClick={() => setRange(btn.key)}
              style={{
                padding: "8px 14px",
                borderRadius: 6,
                border: range === btn.key ? "2px solid #2563eb" : "1px solid #cbd5e1",
                backgroundColor: range === btn.key ? "#eff6ff" : "#fff",
                color: range === btn.key ? "#1d4ed8" : "#475569",
                fontWeight: 600,
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              {btn.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleCustomFilter} style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} style={{ padding: 6, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }} />
          <span style={{ color: "#64748b", fontSize: 13 }}>to</span>
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} style={{ padding: 6, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }} />
          <button type="submit" style={{ padding: "6px 12px", backgroundColor: "#2563eb", color: "#fff", border: "none", borderRadius: 6, fontWeight: 600, cursor: "pointer" }}>Filter</button>
        </form>
      </div>

      {report?.start_date && report?.end_date && (
        <div style={{ marginBottom: 16, fontSize: 13, color: "#475569", fontWeight: 600 }}>
          📅 Report Period: <span style={{ color: "#2563eb" }}>{report.start_date}</span> to <span style={{ color: "#2563eb" }}>{report.end_date}</span>
        </div>
      )}

      {loading ? (
        <div style={{ padding: 40, textAlign: "center", color: "#64748b" }}>Generating Summary Report...</div>
      ) : (
        <div>
          {/* Summary Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 20, marginBottom: 24 }}>
            <div style={{ padding: 20, backgroundColor: "#fff", borderRadius: 12, border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: 13, color: "#64748b", fontWeight: 600 }}>TOTAL REVENUE</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "#0f172a", marginTop: 8 }}>
                KES {report?.total_sales?.toLocaleString() || "0"}
              </div>
            </div>

            <div style={{ padding: 20, backgroundColor: "#fff", borderRadius: 12, border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: 13, color: "#64748b", fontWeight: 600 }}>GROSS PROFIT MADE</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "#16a34a", marginTop: 8 }}>
                KES {report?.total_profit?.toLocaleString() || "0"}
              </div>
            </div>

            <div style={{ padding: 20, backgroundColor: "#fff", borderRadius: 12, border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: 13, color: "#64748b", fontWeight: 600 }}>OPERATIONAL EXPENSES</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: "#dc2626", marginTop: 8 }}>
                KES {report?.total_expenses?.toLocaleString() || "0"}
              </div>
            </div>

            <div style={{ padding: 20, backgroundColor: "#fff", borderRadius: 12, border: "1px solid #e2e8f0" }}>
              <div style={{ fontSize: 13, color: "#64748b", fontWeight: 600 }}>NET PROFIT</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: (report?.net_profit || 0) >= 0 ? "#2563eb" : "#dc2626", marginTop: 8 }}>
                KES {report?.net_profit?.toLocaleString() || "0"}
              </div>
            </div>
          </div>

          {/* Detailed Breakdown Section */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
            {/* Inventory Valuation */}
            <div style={{ backgroundColor: "#fff", padding: 20, borderRadius: 12, border: "1px solid #e2e8f0" }}>
              <h3 style={{ margin: "0 0 16px", fontSize: 16, fontWeight: 700, color: "#0f172a" }}>📦 Stock Inventory Valuation</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 12, fontSize: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #f1f5f9", paddingBottom: 8 }}>
                  <span>Total In-Stock Units:</span>
                  <strong>{report?.inventory?.total_items || 0} units</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #f1f5f9", paddingBottom: 8 }}>
                  <span>Cost Valuation (Purchase Price):</span>
                  <strong>KES {report?.inventory?.cost_value?.toLocaleString() || "0"}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>Retail Valuation (Selling Price):</span>
                  <strong style={{ color: "#2563eb" }}>KES {report?.inventory?.retail_value?.toLocaleString() || "0"}</strong>
                </div>
              </div>
            </div>

            {/* Employee Cashier Performance */}
            <div style={{ backgroundColor: "#fff", padding: 20, borderRadius: 12, border: "1px solid #e2e8f0" }}>
              <h3 style={{ margin: "0 0 16px", fontSize: 16, fontWeight: 700, color: "#0f172a" }}>👨‍💼 Cashier Sales & Profit Performance</h3>
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid #e2e8f0", color: "#64748b" }}>
                    <th style={{ paddingBottom: 8 }}>Cashier</th>
                    <th style={{ paddingBottom: 8 }}>Orders</th>
                    <th style={{ paddingBottom: 8 }}>Sales</th>
                    <th style={{ paddingBottom: 8 }}>Profit</th>
                  </tr>
                </thead>
                <tbody>
                  {report?.employee_performance?.map((emp, i) => (
                    <tr key={i} style={{ borderBottom: "1px solid #f8fafc" }}>
                      <td style={{ paddingTop: 8, paddingBottom: 8, fontWeight: 600 }}>{emp.employee__username || "Staff"}</td>
                      <td style={{ paddingTop: 8, paddingBottom: 8 }}>{emp.orders}</td>
                      <td style={{ paddingTop: 8, paddingBottom: 8, fontWeight: 700, color: "#0f172a" }}>KES {emp.sales_total}</td>
                      <td style={{ paddingTop: 8, paddingBottom: 8, fontWeight: 700, color: "#16a34a" }}>KES {emp.profit_total}</td>
                    </tr>
                  ))}
                  {(!report?.employee_performance || report.employee_performance.length === 0) && (
                    <tr>
                      <td colSpan="4" style={{ paddingTop: 16, textAlign: "center", color: "#94a3b8" }}>No sales recorded for this period.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Reports;
