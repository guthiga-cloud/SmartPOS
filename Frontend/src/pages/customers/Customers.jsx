import { useState, useEffect } from "react";
import { getCustomers, createCustomer, updateCustomer, deleteCustomer } from "../../services/customerService";
import { useToast } from "../../context/ToastContext";

function Customers() {
  const { showToast, showConfirm } = useToast();
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);

  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
  });

  useEffect(() => {
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    try {
      const data = await getCustomers(search);
      setCustomers(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSearchChange = async (e) => {
    setSearch(e.target.value);
    const data = await getCustomers(e.target.value);
    setCustomers(data);
  };

  const handleOpenModal = (c = null) => {
    if (c) {
      setEditingCustomer(c);
      setForm({ name: c.name, phone: c.phone, email: c.email || "", address: c.address || "" });
    } else {
      setEditingCustomer(null);
      setForm({ name: "", phone: "", email: "", address: "" });
    }
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingCustomer) {
        await updateCustomer(editingCustomer.id, form);
        showToast("Customer updated!", "success");
      } else {
        await createCustomer(form);
        showToast("Customer created!", "success");
      }
      setShowModal(false);
      loadCustomers();
    } catch (err) {
      showToast("Failed to save customer details.", "error");
    }
  };

  const handleDelete = (id) => {
    showConfirm({
      title: "Delete Customer",
      message: "Are you sure you want to delete this customer record?",
      confirmText: "Delete Customer",
      isDanger: true,
      onConfirm: async () => {
        try {
          await deleteCustomer(id);
          showToast("Customer deleted.", "success");
          loadCustomers();
        } catch (err) {
          showToast("Failed to delete customer.", "error");
        }
      },
    });
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: "#0f172a" }}>Customer Directory</h1>
          <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 14 }}>Manage customer accounts, contact details, and loyalty reward points</p>
        </div>

        <button onClick={() => handleOpenModal()} style={{ padding: "10px 18px", backgroundColor: "#2563eb", color: "#fff", border: "none", borderRadius: 8, fontWeight: 600, cursor: "pointer" }}>
          + Add Customer
        </button>
      </div>

      <div style={{ marginBottom: 16 }}>
        <input
          type="text"
          placeholder="🔍 Search Customer by Name, Phone, or Email..."
          value={search}
          onChange={handleSearchChange}
          style={{ width: "100%", maxWidth: 400, padding: "8px 14px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 14 }}
        />
      </div>

      <div style={{ backgroundColor: "#fff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 14 }}>
          <thead>
            <tr style={{ backgroundColor: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
              <th style={{ padding: 14 }}>Name</th>
              <th style={{ padding: 14 }}>Phone</th>
              <th style={{ padding: 14 }}>Email</th>
              <th style={{ padding: 14 }}>Address</th>
              <th style={{ padding: 14 }}>Loyalty Points</th>
              <th style={{ padding: 14 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                <td style={{ padding: 14, fontWeight: 600 }}>{c.name}</td>
                <td style={{ padding: 14 }}>{c.phone}</td>
                <td style={{ padding: 14 }}>{c.email || "-"}</td>
                <td style={{ padding: 14, color: "#64748b" }}>{c.address || "-"}</td>
                <td style={{ padding: 14 }}>
                  <span style={{ padding: "3px 10px", borderRadius: 12, fontSize: 12, backgroundColor: "#fef3c7", color: "#92400e", fontWeight: 700 }}>
                    ⭐ {c.loyalty_points} Points
                  </span>
                </td>
                <td style={{ padding: 14 }}>
                  <button onClick={() => handleOpenModal(c)} style={{ marginRight: 8, border: "none", backgroundColor: "transparent", color: "#2563eb", cursor: "pointer", fontWeight: 600 }}>Edit</button>
                  <button onClick={() => handleDelete(c.id)} style={{ border: "none", backgroundColor: "transparent", color: "#ef4444", cursor: "pointer", fontWeight: 600 }}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
          <div style={{ backgroundColor: "#fff", padding: 28, borderRadius: 12, width: 440 }}>
            <h3 style={{ margin: "0 0 16px" }}>{editingCustomer ? "Edit Customer" : "Add Customer"}</h3>
            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: 14 }}>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Name</label>
                <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1" }} />
              </div>

              <div style={{ marginBottom: 14 }}>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Phone Number</label>
                <input type="text" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1" }} />
              </div>

              <div style={{ marginBottom: 14 }}>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Email (Optional)</label>
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1" }} />
              </div>

              <div style={{ marginBottom: 20 }}>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Address (Optional)</label>
                <textarea rows="2" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", boxSizing: "border-box" }} />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
                <button type="button" onClick={() => setShowModal(false)} style={{ padding: "8px 16px", borderRadius: 6, border: "1px solid #cbd5e1" }}>Cancel</button>
                <button type="submit" style={{ padding: "8px 16px", borderRadius: 6, backgroundColor: "#2563eb", color: "#fff", border: "none" }}>Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Customers;
