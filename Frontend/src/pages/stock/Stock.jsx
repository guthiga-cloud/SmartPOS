import { useState, useEffect } from "react";
import {
  getProducts,
  createProduct,
  getCategories,
  createCategory,
} from "../../services/productService";
import { recordStockIn } from "../../services/inventoryService";
import { useToast } from "../../context/ToastContext";

function Stock() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState("items_in_stock"); // 'items_in_stock' or 'register_new_item'
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  // Register New Item Form State
  const [registerForm, setRegisterForm] = useState({
    name: "",
    category_id: "",
    cost_price: "",
    selling_price: "",
    stock_quantity: 0,
  });
  const [submittingRegister, setSubmittingRegister] = useState(false);

  // Category Modal State
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [categoryForm, setCategoryForm] = useState({ name: "", description: "" });
  const [submittingCategory, setSubmittingCategory] = useState(false);

  // Restock Modal State
  const [showRestockModal, setShowRestockModal] = useState(false);
  const [restockingProduct, setRestockingProduct] = useState(null);
  const [restockForm, setRestockForm] = useState({
    quantity: 1,
    cost_price: "",
    notes: "",
  });
  const [submittingRestock, setSubmittingRestock] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [prodList, catList] = await Promise.all([getProducts(), getCategories()]);
      setProducts(prodList || []);
      setCategories(catList || []);
      if (catList && catList.length > 0 && !registerForm.category_id) {
        setRegisterForm((prev) => ({ ...prev, category_id: catList[0].id }));
      }
    } catch (err) {
      console.error("Failed to load stock data:", err);
    } finally {
      setLoading(false);
    }
  };

  // Helper to extract clean error string from backend response
  const parseErrorMessage = (err, defaultMsg = "Failed to save product.") => {
    const resData = err.response?.data;
    if (!resData) return err.message || defaultMsg;
    if (typeof resData === "string") return resData;

    const target = resData.errors || resData.error || resData;
    if (typeof target === "string") return target;
    if (Array.isArray(target)) return target.join("\n");

    if (typeof target === "object" && target !== null) {
      const list = [];
      Object.entries(target).forEach(([key, val]) => {
        const prefix = key !== "detail" && key !== "non_field_errors" ? `${key}: ` : "";
        if (Array.isArray(val)) {
          list.push(`${prefix}${val.join(", ")}`);
        } else if (typeof val === "object" && val !== null) {
          list.push(`${prefix}${JSON.stringify(val)}`);
        } else {
          list.push(`${prefix}${val}`);
        }
      });
      if (list.length > 0) return list.join("\n");
    }
    return defaultMsg;
  };

  // Submit Register New Item Form
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    const nameClean = registerForm.name ? registerForm.name.trim() : "";

    if (!nameClean) {
      showToast("Please enter a valid Product Name.", "warning");
      return;
    }

    // Check if product already exists (case-insensitive)
    const exists = products.some(
      (p) => p.name && p.name.trim().toLowerCase() === nameClean.toLowerCase()
    );
    if (exists) {
      showToast("Product already exists. Please use the Restock button.", "warning");
      return;
    }

    const buying = parseFloat(registerForm.cost_price) || 0;
    let selling = parseFloat(registerForm.selling_price) || buying;
    if (selling <= 0) selling = buying;
    const initialQty = parseInt(registerForm.stock_quantity) || 0;

    setSubmittingRegister(true);
    try {
      const payload = {
        name: nameClean,
        cost_price: buying,
        selling_price: selling,
        stock_quantity: initialQty,
      };

      if (registerForm.category_id) {
        payload.category_id = parseInt(registerForm.category_id);
      }

      await createProduct(payload);
      showToast(`Product "${nameClean}" Registered Successfully!`, "success");
      
      // Reset form and navigate to 'Items In Stock' view
      setRegisterForm({
        name: "",
        category_id: categories[0]?.id || "",
        cost_price: "",
        selling_price: "",
        stock_quantity: 0,
      });
      await loadData();
      setActiveTab("items_in_stock");
    } catch (err) {
      console.error("Save product error:", err.response?.data);
      showToast(parseErrorMessage(err), "error");
    } finally {
      setSubmittingRegister(false);
    }
  };

  // Submit Add Category Form
  const handleSaveCategory = async (e) => {
    e.preventDefault();
    const catName = categoryForm.name ? categoryForm.name.trim() : "";
    if (!catName) {
      showToast("Please enter a category name.", "warning");
      return;
    }

    setSubmittingCategory(true);
    try {
      const newCat = await createCategory({ name: catName, description: categoryForm.description });
      showToast(`Category "${newCat.name || catName}" Created Successfully!`, "success");
      setShowCategoryModal(false);
      setCategoryForm({ name: "", description: "" });
      
      const catList = await getCategories();
      setCategories(catList || []);
      if (newCat && newCat.id) {
        setRegisterForm((prev) => ({ ...prev, category_id: newCat.id }));
      }
    } catch (err) {
      console.error(err);
      showToast("Failed to create category. It may already exist.", "error");
    } finally {
      setSubmittingCategory(false);
    }
  };

  // Handle Category select dropdown change
  const handleCategorySelectChange = (val) => {
    if (val === "NEW_CATEGORY") {
      setShowCategoryModal(true);
    } else {
      setRegisterForm({ ...registerForm, category_id: val });
    }
  };

  // Open Restock Modal for a specific item
  const handleOpenRestockModal = (product) => {
    setRestockingProduct(product);
    setRestockForm({
      quantity: 1,
      cost_price: product.cost_price || "",
      notes: "",
    });
    setShowRestockModal(true);
  };

  // Submit Restock Form
  const handleRestockSubmit = async (e) => {
    e.preventDefault();
    if (!restockingProduct) return;

    const qtyToAdd = parseInt(restockForm.quantity) || 1;
    const cost = parseFloat(restockForm.cost_price) || parseFloat(restockingProduct.cost_price) || 0;

    setSubmittingRestock(true);
    try {
      const payload = {
        product: restockingProduct.id,
        quantity: qtyToAdd,
        cost_price: cost,
        notes: restockForm.notes || `Restock (+${qtyToAdd} units)`,
      };

      await recordStockIn(payload);
      showToast(`Restocked ${restockingProduct.name} (+${qtyToAdd} units)!`, "success");
      setShowRestockModal(false);
      setRestockingProduct(null);
      loadData();
    } catch (err) {
      console.error(err);
      showToast(err.response?.data?.error || "Failed to restock product.", "error");
    } finally {
      setSubmittingRestock(false);
    }
  };

  // Filter products by search
  const filteredProducts = products.filter((p) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      (p.name && p.name.toLowerCase().includes(q)) ||
      (p.category_name && p.category_name.toLowerCase().includes(q)) ||
      (p.brand && p.brand.toLowerCase().includes(q))
    );
  });

  return (
    <div style={{ paddingBottom: 50, fontFamily: "'Inter', system-ui, sans-serif" }}>
      {/* Header Banner */}
      <div
        style={{
          background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
          borderRadius: 16,
          padding: "24px 28px",
          color: "#ffffff",
          marginBottom: 24,
          boxShadow: "0 4px 15px rgba(15, 23, 42, 0.15)",
        }}
      >
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 900, letterSpacing: "-0.5px" }}>
          📦 Stock Management
        </h1>
        <p style={{ margin: "4px 0 0", color: "#94a3b8", fontSize: 14 }}>
          Manage your shop's stock items, register new products, and restock existing inventory.
        </p>
      </div>

      {/* Sub-Navigation Buttons */}
      <div style={{ display: "flex", gap: 12, marginBottom: 24 }}>
        <button
          onClick={() => setActiveTab("items_in_stock")}
          style={{
            padding: "12px 24px",
            borderRadius: 12,
            border: activeTab === "items_in_stock" ? "2px solid #0284c7" : "1px solid #cbd5e1",
            backgroundColor: activeTab === "items_in_stock" ? "#0284c7" : "#ffffff",
            color: activeTab === "items_in_stock" ? "#ffffff" : "#475569",
            fontWeight: 800,
            fontSize: 14,
            cursor: "pointer",
            boxShadow: activeTab === "items_in_stock" ? "0 4px 12px rgba(2, 132, 199, 0.3)" : "none",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          📋 Items In Stock ({products.length})
        </button>

        <button
          onClick={() => setActiveTab("register_new_item")}
          style={{
            padding: "12px 24px",
            borderRadius: 12,
            border: activeTab === "register_new_item" ? "2px solid #22c55e" : "1px solid #cbd5e1",
            backgroundColor: activeTab === "register_new_item" ? "#22c55e" : "#ffffff",
            color: activeTab === "register_new_item" ? "#ffffff" : "#475569",
            fontWeight: 800,
            fontSize: 14,
            cursor: "pointer",
            boxShadow: activeTab === "register_new_item" ? "0 4px 12px rgba(34, 197, 94, 0.3)" : "none",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          ➕ Register New Items
        </button>
      </div>

      {/* ==================== VIEW 1: ITEMS IN STOCK ==================== */}
      {activeTab === "items_in_stock" && (
        <div>
          {/* Search Input Filter */}
          <div style={{ marginBottom: 20 }}>
            <input
              type="text"
              placeholder="🔍 Search items in stock by Product Name or Category..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: "100%",
                maxWidth: 500,
                padding: "12px 16px",
                borderRadius: 10,
                border: "1px solid #cbd5e1",
                fontSize: 14,
                boxSizing: "border-box",
              }}
            />
          </div>

          {/* Table of All Items in Stock */}
          <div style={{ backgroundColor: "#ffffff", borderRadius: 16, border: "1px solid #e2e8f0", overflow: "hidden", boxShadow: "0 4px 12px rgba(0,0,0,0.03)" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 14 }}>
              <thead>
                <tr style={{ backgroundColor: "#f8fafc", borderBottom: "2px solid #e2e8f0", color: "#475569", fontWeight: 800 }}>
                  <th style={{ padding: "16px 18px" }}>Product Name</th>
                  <th style={{ padding: "16px 18px" }}>Category</th>
                  <th style={{ padding: "16px 18px" }}>Buying Price</th>
                  <th style={{ padding: "16px 18px" }}>Stock Quantity</th>
                  <th style={{ padding: "16px 18px" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="5" style={{ padding: 40, textAlign: "center", color: "#64748b" }}>Loading stock inventory...</td>
                  </tr>
                ) : filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan="5" style={{ padding: 40, textAlign: "center", color: "#94a3b8" }}>No products found in stock.</td>
                  </tr>
                ) : (
                  filteredProducts.map((p) => {
                    const qty = parseInt(p.stock_quantity) || 0;
                    const minStock = parseInt(p.minimum_stock) || 5;
                    const isOutOfStock = qty === 0;
                    const isLow = qty <= minStock;
                    const buying = parseFloat(p.cost_price) || 0;

                    return (
                      <tr key={p.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                        <td style={{ padding: "16px 18px", fontWeight: 800, color: "#0f172a" }}>{p.name}</td>
                        <td style={{ padding: "16px 18px", color: "#475569", fontWeight: 600 }}>{p.category_name || "Uncategorized"}</td>
                        <td style={{ padding: "16px 18px", color: "#64748b", fontWeight: 700 }}>KES {buying.toFixed(2)}</td>
                        <td style={{ padding: "16px 18px" }}>
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 6,
                              padding: "4px 10px",
                              borderRadius: 20,
                              fontSize: 12,
                              fontWeight: 800,
                              whiteSpace: "nowrap",
                              backgroundColor: isOutOfStock ? "#fef2f2" : isLow ? "#fffbe6" : "#f0fdf4",
                              color: isOutOfStock ? "#dc2626" : isLow ? "#d97706" : "#15803d",
                              border: `1px solid ${isOutOfStock ? "#fecaca" : isLow ? "#fef08a" : "#bbf7d0"}`,
                            }}
                          >
                            <span style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: isOutOfStock ? "#dc2626" : isLow ? "#d97706" : "#16a34a" }} />
                            {isOutOfStock ? "Out of Stock (0 units)" : isLow ? `${qty} units left (Low)` : `${qty} units left`}
                          </span>
                        </td>
                        <td style={{ padding: "16px 18px" }}>
                          <button
                            onClick={() => handleOpenRestockModal(p)}
                            style={{
                              padding: "6px 14px",
                              borderRadius: 8,
                              border: "none",
                              backgroundColor: "#22c55e",
                              color: "#ffffff",
                              cursor: "pointer",
                              fontWeight: 800,
                              fontSize: 12,
                              boxShadow: "0 2px 6px rgba(34, 197, 94, 0.2)",
                            }}
                          >
                            📥 Restock
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== VIEW 2: REGISTER NEW ITEMS FORM ==================== */}
      {activeTab === "register_new_item" && (
        <div style={{ backgroundColor: "#ffffff", padding: 32, borderRadius: 20, border: "1px solid #e2e8f0", maxWidth: 650, boxShadow: "0 4px 14px rgba(0,0,0,0.04)" }}>
          <div style={{ marginBottom: 20 }}>
            <h2 style={{ margin: 0, color: "#0f172a", fontSize: 20, fontWeight: 900 }}>
              ➕ Register New Product / Item
            </h2>
            <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 13 }}>
              Enter product details to add a new item into your shop catalog.
            </p>
          </div>

          <form onSubmit={handleRegisterSubmit}>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: "block", fontSize: 13, fontWeight: 800, color: "#334155", marginBottom: 6 }}>
                Product Name *
              </label>
              <input
                type="text"
                required
                value={registerForm.name}
                onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })}
                placeholder="e.g. Type C USB Cable"
                style={{ width: "100%", padding: "12px 14px", borderRadius: 10, border: "1px solid #cbd5e1", boxSizing: "border-box", fontSize: 14 }}
              />
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: "block", fontSize: 13, fontWeight: 800, color: "#334155", marginBottom: 6 }}>
                Category *
              </label>

              <select
                required
                value={registerForm.category_id}
                onChange={(e) => handleCategorySelectChange(e.target.value)}
                style={{ width: "100%", padding: "12px 14px", borderRadius: 10, border: "1px solid #cbd5e1", boxSizing: "border-box", fontSize: 14 }}
              >
                <option value="">Select Category</option>
                <option value="NEW_CATEGORY" style={{ fontWeight: 800, color: "#0284c7" }}>
                  ➕ Click to Add New Category...
                </option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: "block", fontSize: 13, fontWeight: 800, color: "#334155", marginBottom: 6 }}>
                Buying Price (KES) *
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={registerForm.cost_price}
                onChange={(e) => setRegisterForm({ ...registerForm, cost_price: e.target.value })}
                placeholder="e.g. 150.00"
                style={{ width: "100%", padding: "12px 14px", borderRadius: 10, border: "1px solid #cbd5e1", boxSizing: "border-box", fontSize: 14 }}
              />
            </div>

            <div style={{ marginBottom: 24 }}>
              <label style={{ display: "block", fontSize: 13, fontWeight: 800, color: "#334155", marginBottom: 6 }}>
                Initial Quantity *
              </label>
              <input
                type="number"
                min="0"
                required
                value={registerForm.stock_quantity}
                onChange={(e) => setRegisterForm({ ...registerForm, stock_quantity: e.target.value })}
                style={{ width: "100%", padding: "12px 14px", borderRadius: 10, border: "1px solid #cbd5e1", boxSizing: "border-box", fontSize: 14 }}
              />
            </div>

            <div style={{ display: "flex", gap: 12 }}>
              <button
                type="button"
                onClick={() => setActiveTab("items_in_stock")}
                style={{ padding: "12px 20px", borderRadius: 10, border: "1px solid #cbd5e1", backgroundColor: "#fff", cursor: "pointer", fontWeight: 700 }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingRegister}
                style={{ flex: 1, padding: "12px 24px", borderRadius: 10, backgroundColor: "#22c55e", color: "#fff", border: "none", fontWeight: 800, fontSize: 15, cursor: "pointer", boxShadow: "0 4px 12px rgba(34, 197, 94, 0.3)" }}
              >
                {submittingRegister ? "Saving New Item..." : "Save Product"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== CREATE CATEGORY MODAL ==================== */}
      {showCategoryModal && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(15, 23, 42, 0.6)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
          <div style={{ backgroundColor: "#ffffff", padding: 30, borderRadius: 20, width: 440, boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)" }}>
            <h3 style={{ margin: "0 0 16px", color: "#0f172a", fontSize: 20, fontWeight: 900 }}>📂 Add New Category</h3>
            <form onSubmit={handleSaveCategory}>
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: "block", fontSize: 13, fontWeight: 800, color: "#334155", marginBottom: 6 }}>Category Name *</label>
                <input
                  type="text"
                  required
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                  placeholder="e.g. Cables, Adapters, Headphones"
                  style={{ width: "100%", padding: "10px 14px", borderRadius: 10, border: "1px solid #cbd5e1", boxSizing: "border-box", fontSize: 14 }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
                <button
                  type="button"
                  onClick={() => setShowCategoryModal(false)}
                  style={{ padding: "10px 18px", borderRadius: 10, border: "1px solid #cbd5e1", backgroundColor: "#fff", cursor: "pointer", fontWeight: 700 }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingCategory}
                  style={{ padding: "10px 20px", borderRadius: 10, backgroundColor: "#0f172a", color: "#fff", border: "none", fontWeight: 800, cursor: "pointer" }}
                >
                  {submittingCategory ? "Saving..." : "Save Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== RESTOCK MODAL ==================== */}
      {showRestockModal && restockingProduct && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(15, 23, 42, 0.6)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
          <div style={{ backgroundColor: "#ffffff", padding: 30, borderRadius: 20, width: 450, boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)" }}>
            <h3 style={{ margin: "0 0 6px", color: "#166534", fontSize: 20, fontWeight: 900 }}>
              📥 Restock Item: {restockingProduct.name}
            </h3>
            <p style={{ margin: "0 0 16px", color: "#64748b", fontSize: 13 }}>
              Current Available Stock: <strong>{restockingProduct.stock_quantity} units</strong>
            </p>

            <form onSubmit={handleRestockSubmit}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 800, color: "#334155", marginBottom: 6 }}>Quantity to Add (+)*</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={restockForm.quantity}
                    onChange={(e) => setRestockForm({ ...restockForm, quantity: parseInt(e.target.value) || 1 })}
                    style={{ width: "100%", padding: "10px 14px", borderRadius: 10, border: "2px solid #22c55e", fontSize: 14, boxSizing: "border-box", fontWeight: 800 }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 800, color: "#334155", marginBottom: 6 }}>Unit Cost (KES) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={restockForm.cost_price}
                    onChange={(e) => setRestockForm({ ...restockForm, cost_price: e.target.value })}
                    style={{ width: "100%", padding: "10px 14px", borderRadius: 10, border: "1px solid #cbd5e1", fontSize: 14, boxSizing: "border-box" }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: 20 }}>
                <label style={{ display: "block", fontSize: 13, fontWeight: 800, color: "#334155", marginBottom: 6 }}>Notes / Reference</label>
                <textarea
                  rows="3"
                  value={restockForm.notes}
                  onChange={(e) => setRestockForm({ ...restockForm, notes: e.target.value })}
                  placeholder="e.g. Supplier delivery, stock replenishment"
                  style={{ width: "100%", padding: "10px 14px", borderRadius: 10, border: "1px solid #cbd5e1", fontSize: 14, boxSizing: "border-box" }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
                <button
                  type="button"
                  onClick={() => setShowRestockModal(false)}
                  style={{ padding: "10px 18px", borderRadius: 10, border: "1px solid #cbd5e1", backgroundColor: "#fff", cursor: "pointer", fontWeight: 700 }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingRestock}
                  style={{ padding: "10px 20px", borderRadius: 10, backgroundColor: "#22c55e", color: "#fff", border: "none", fontWeight: 800, cursor: "pointer" }}
                >
                  {submittingRestock ? "Restocking..." : `Confirm Restock (+${restockForm.quantity})`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Stock;
