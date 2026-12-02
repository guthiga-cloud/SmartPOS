import { useState, useEffect } from "react";
import { getExpenses, createExpense, deleteExpense } from "../../services/expenseService";
import { useToast } from "../../context/ToastContext";

function Expenses() {
  const { showToast, showConfirm } = useToast();
  const [expenses, setExpenses] = useState([]);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);

  const [form, setForm] = useState({
    title: "",
    category: "RENT",
    amount: "",
    description: "",
  });

  const categories = [
    { code: "RENT", label: "Rent" },
    { code: "SALARY", label: "Salary" },
    { code: "TRANSPORT", label: "Transport" },
    { code: "INTERNET", label: "Internet" },
    { code: "ELECTRICITY", label: "Electricity" },
    { code: "WATER", label: "Water" },
    { code: "OTHER", label: "Other" },
  ];

  useEffect(() => {
    loadExpenses();
  }, []);

  const loadExpenses = async () => {
    try {
      const data = await getExpenses(search);
      setExpenses(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSearchChange = async (e) => {
    setSearch(e.target.value);
    const data = await getExpenses(e.target.value);
    setExpenses(data);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await createExpense(form);
      showToast("Expense Recorded Successfully!", "success");
      setShowModal(false);
      setForm({ title: "", category: "RENT", amount: "", description: "" });
      loadExpenses();
    } catch (err) {
      showToast("Failed to record expense.", "error");
    }
  };

  const handleDelete = (id) => {
    showConfirm({
      title: "Delete Expense Record",
      message: "Are you sure you want to delete this expense entry?",
      confirmText: "Delete Expense",
      isDanger: true,
      onConfirm: async () => {
        try {
          await deleteExpense(id);
          showToast("Expense entry deleted.", "success");
          loadExpenses();
        } catch (err) {
          showToast("Failed to delete expense.", "error");
        }
      },
    });
  };

  const totalExpense = expenses.reduce((sum, e) => sum + parseFloat(e.amount || 0), 0);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: "#0f172a" }}>Store Expenses</h1>
          <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 14 }}>Track operational costs, rent, utilities, and salaries</p>
        </div>

        <button onClick={() => setShowModal(true)} style={{ padding: "10px 18px", backgroundColor: "#2563eb", color: "#fff", border: "none", borderRadius: 8, fontWeight: 600, cursor: "pointer" }}>
          + Record Expense
        </button>
      </div>

      <div style={{ display: "flex", gap: 16, alignItems: "center", marginBottom: 20 }}>
        <input
          type="text"
          placeholder="🔍 Search Expense Title or Category..."
          value={search}
          onChange={handleSearchChange}
          style={{ flex: 1, maxWidth: 400, padding: "8px 14px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 14 }}
        />
        <div style={{ padding: "8px 16px", backgroundColor: "#fef2f2", color: "#991b1b", borderRadius: 6, fontWeight: 700, fontSize: 14, border: "1px solid #fecaca" }}>
          Total Expense: KES {totalExpense.toFixed(2)}
        </div>
      </div>

      <div style={{ backgroundColor: "#fff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 14 }}>
          <thead>
            <tr style={{ backgroundColor: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
              <th style={{ padding: 14 }}>Date</th>
              <th style={{ padding: 14 }}>Title</th>
              <th style={{ padding: 14 }}>Category</th>
              <th style={{ padding: 14 }}>Amount</th>
              <th style={{ padding: 14 }}>Recorded By</th>
              <th style={{ padding: 14 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {expenses.map((e) => (
              <tr key={e.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                <td style={{ padding: 14 }}>{new Date(e.created_at).toLocaleString()}</td>
                <td style={{ padding: 14, fontWeight: 600 }}>{e.title}</td>
                <td style={{ padding: 14 }}>
                  <span style={{ padding: "3px 10px", borderRadius: 12, fontSize: 12, backgroundColor: "#f1f5f9", color: "#334155", fontWeight: 600 }}>
                    {e.category}
                  </span>
                </td>
                <td style={{ padding: 14, fontWeight: 700, color: "#dc2626" }}>KES {e.amount}</td>
                <td style={{ padding: 14 }}>{e.recorded_by_name || "Admin"}</td>
                <td style={{ padding: 14 }}>
                  <button onClick={() => handleDelete(e.id)} style={{ border: "none", backgroundColor: "transparent", color: "#ef4444", cursor: "pointer", fontWeight: 600 }}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
          <div style={{ backgroundColor: "#fff", padding: 28, borderRadius: 12, width: 440 }}>
            <h3 style={{ margin: "0 0 16px" }}>Record Expense</h3>
            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: 14 }}>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Title / Reason</label>
                <input type="text" required placeholder="e.g. Monthly Internet Bill" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1" }} />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Category</label>
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1" }}>
                    {categories.map((c) => (
                      <option key={c.code} value={c.code}>{c.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Amount (KES)</label>
                  <input type="number" step="0.01" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1" }} />
                </div>
              </div>

              <div style={{ marginBottom: 20 }}>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Description (Optional)</label>
                <textarea rows="2" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", boxSizing: "border-box" }} />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
                <button type="button" onClick={() => setShowModal(false)} style={{ padding: "8px 16px", borderRadius: 6, border: "1px solid #cbd5e1" }}>Cancel</button>
                <button type="submit" style={{ padding: "8px 16px", borderRadius: 6, backgroundColor: "#2563eb", color: "#fff", border: "none" }}>Record</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Expenses;
