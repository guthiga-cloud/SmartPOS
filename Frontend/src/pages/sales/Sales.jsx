import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { getSales } from "../../services/saleService";

function Sales() {
  const [sales, setSales] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSales();
  }, []);

  const loadSales = async () => {
    setLoading(true);
    try {
      const data = await getSales({ search });
      setSales(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchChange = async (e) => {
    setSearch(e.target.value);
    const data = await getSales({ search: e.target.value });
    setSales(data);
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: "#0f172a" }}>Sales Transactions History</h1>
          <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 14 }}>Search and view past sales, receipts, and payment method details</p>
        </div>

        <Link to="/pos" style={{ padding: "10px 18px", backgroundColor: "#2563eb", color: "#fff", textDecoration: "none", borderRadius: 8, fontWeight: 600 }}>
          + New Sale
        </Link>
      </div>

      <div style={{ marginBottom: 16 }}>
        <input
          type="text"
          placeholder="🔍 Search Invoice Number, Cashier Username, Customer, or Payment Method..."
          value={search}
          onChange={handleSearchChange}
          style={{ width: "100%", maxWidth: 460, padding: "10px 14px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 14 }}
        />
      </div>

      <div style={{ backgroundColor: "#fff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 14 }}>
          <thead>
            <tr style={{ backgroundColor: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
              <th style={{ padding: 14 }}>Invoice #</th>
              <th style={{ padding: 14 }}>Date & Time</th>
              <th style={{ padding: 14 }}>Cashier</th>
              <th style={{ padding: 14 }}>Customer</th>
              <th style={{ padding: 14 }}>Payment Method</th>
              <th style={{ padding: 14 }}>Total Amount</th>
              <th style={{ padding: 14 }}>Profit</th>
              <th style={{ padding: 14 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {sales.map((sale) => (
              <tr key={sale.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                <td style={{ padding: 14, fontWeight: 700 }}>{sale.invoice_number}</td>
                <td style={{ padding: 14 }}>{new Date(sale.created_at).toLocaleString()}</td>
                <td style={{ padding: 14 }}>{sale.employee_name || "Cashier"}</td>
                <td style={{ padding: 14 }}>{sale.customer_name || "Walk-in Customer"}</td>
                <td style={{ padding: 14 }}>
                  <span style={{ padding: "3px 10px", borderRadius: 12, fontSize: 12, backgroundColor: sale.payment_method === "MPESA" ? "#e0f2fe" : "#dcfce7", color: sale.payment_method === "MPESA" ? "#0284c7" : "#166534", fontWeight: 700 }}>
                    {sale.payment_method === "MPESA" ? "📱 M-Pesa" : "💵 Cash"}
                  </span>
                  {sale.mpesa_code && (
                    <div style={{ fontSize: 11, color: "#0369a1", fontWeight: 700, marginTop: 4 }}>
                      Ref: {sale.mpesa_code}
                    </div>
                  )}
                </td>
                <td style={{ padding: 14, fontWeight: 700, color: "#0f172a" }}>KES {sale.total_amount}</td>
                <td style={{ padding: 14, fontWeight: 600, color: "#16a34a" }}>KES {sale.total_profit}</td>
                <td style={{ padding: 14 }}>
                  <Link to={`/receipt/${sale.id}`} style={{ padding: "6px 12px", backgroundColor: "#0f172a", color: "#fff", borderRadius: 6, textDecoration: "none", fontSize: 12, fontWeight: 600 }}>
                    🧾 Receipt
                  </Link>
                </td>
              </tr>
            ))}
            {sales.length === 0 && (
              <tr>
                <td colSpan="8" style={{ padding: 30, textAlign: "center", color: "#94a3b8" }}>No sales transactions found matching criteria.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Sales;
