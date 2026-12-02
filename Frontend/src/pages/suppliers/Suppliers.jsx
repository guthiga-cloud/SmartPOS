import { useState, useEffect } from "react";
import { getSuppliers, createSupplier, updateSupplier, deleteSupplier } from "../../services/supplierService";
import { useToast } from "../../context/ToastContext";

function Suppliers() {
  const { showToast, showConfirm } = useToast();
  const [suppliers, setSuppliers] = useState([]);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);

  const [form, setForm] = useState({ name: "", phone: "", email: "", address: "" });

  useEffect(() => {
    loadSuppliers();
  }, []);

  const loadSuppliers = async () => {
    try {
      const data = await getSuppliers(search);
      setSuppliers(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSearchChange = async (e) => {
    setSearch(e.target.value);
    const data = await getSuppliers(e.target.value);
    setSuppliers(data);
  };

  const handleOpenModal = (s = null) => {
    if (s) {
      setEditingSupplier(s);
      setForm({ name: s.name, phone: s.phone || "", email: s.email || "", address: s.address || "" });
    } else {
      setEditingSupplier(null);
      setForm({ name: "", phone: "", email: "", address: "" });
    }
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingSupplier) {
        await updateSupplier(editingSupplier.id, form);
        showToast("Supplier updated!", "success");
      } else {
        await createSupplier(form);
        showToast("Supplier created!", "success");
      }
      setShowModal(false);
      loadSuppliers();
    } catch (err) {
      showToast("Failed to save supplier details.", "error");
    }
  };

  const handleDelete = (id) => {
    showConfirm({
      title: "Delete Supplier",
      message: "Are you sure you want to delete this vendor/supplier?",
      confirmText: "Delete Vendor",
      isDanger: true,
      onConfirm: async () => {
        try {
          await deleteSupplier(id);
          showToast("Supplier deleted successfully.", "success");
          loadSuppliers();
        } catch (err) {
          showToast("Failed to delete supplier.", "error");
        }
      },
    });
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: "#0f172a" }}>Suppliers Management</h1>
          <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 14 }}>Manage vendor contacts and purchasing channels</p>
        </div>

        <button onClick={() => handleOpenModal()} style={{ padding: "10px 18px", backgroundColor: "#2563eb", color: "#fff", border: "none", borderRadius: 8, fontWeight: 600, cursor: "pointer" }}>
          + Add Supplier
        </button>
      </div>

      <div style={{ marginBottom: 16 }}>
        <input
          type="text"
          placeholder="🔍 Search Supplier by Name, Phone, or Email..."
          value={search}
          onChange={handleSearchChange}
          style={{ width: "100%", maxWidth: 400, padding: "8px 14px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 14 }}
        />
      </div>

      <div style={{ backgroundColor: "#fff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 14 }}>
          <thead>
            <tr style={{ backgroundColor: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
              <th style={{ padding: 14 }}>Supplier Name</th>
              <th style={{ padding: 14 }}>Phone</th>
              <th style={{ padding: 14 }}>Email</th>
              <th style={{ padding: 14 }}>Address</th>
              <th style={{ padding: 14 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {suppliers.map((s) => (
              <tr key={s.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                <td style={{ padding: 14, fontWeight: 600 }}>{s.name}</td>
                <td style={{ padding: 14 }}>{s.phone || "-"}</td>
                <td style={{ padding: 14 }}>{s.email || "-"}</td>
                <td style={{ padding: 14, color: "#64748b" }}>{s.address || "-"}</td>
                <td style={{ padding: 14 }}>
                  <button onClick={() => handleOpenModal(s)} style={{ marginRight: 8, border: "none", backgroundColor: "transparent", color: "#2563eb", cursor: "pointer", fontWeight: 600 }}>Edit</button>
                  <button onClick={() => handleDelete(s.id)} style={{ border: "none", backgroundColor: "transparent", color: "#ef4444", cursor: "pointer", fontWeight: 600 }}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
          <div style={{ backgroundColor: "#fff", padding: 28, borderRadius: 12, width: 440 }}>
            <h3 style={{ margin: "0 0 16px" }}>{editingSupplier ? "Edit Supplier" : "Add Supplier"}</h3>
            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: 14 }}>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Company / Supplier Name</label>
                <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1" }} />
              </div>

              <div style={{ marginBottom: 14 }}>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Phone</label>
                <input type="text" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1" }} />
              </div>

              <div style={{ marginBottom: 14 }}>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Email</label>
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1" }} />
              </div>

              <div style={{ marginBottom: 20 }}>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 4 }}>Address</label>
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

export default Suppliers;
