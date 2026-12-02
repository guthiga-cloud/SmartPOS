import { useState, useEffect } from "react";
import {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  getCategories,
  createCategory,
  deleteCategory,
} from "../../services/productService";
import { useToast } from "../../context/ToastContext";
import { getStoredUser } from "../../utils/authStorage";

function Products() {
  const { showToast, showConfirm } = useToast();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [lowStockFilter, setLowStockFilter] = useState(false);
  const [loading, setLoading] = useState(true);

  // Modal States
  const [showProductModal, setShowProductModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const [productForm, setProductForm] = useState({
    name: "",
    brand: "",
    cost_price: "",
    selling_price: "",
    stock_quantity: 0,
    minimum_stock: 5,
    category_id: "",
  });

  const [categoryForm, setCategoryForm] = useState({ name: "", description: "" });

  const getRoleName = () => {
    const user = getStoredUser();
    if (!user) return "Employee";
    if (typeof user.role === "string") return user.role;
    if (user.role && typeof user.role === "object" && user.role.name) return user.role.name;
    if (user.role_name) return user.role_name;
    return "Employee";
  };
  const roleName = getRoleName();
  const isAdminOrSuper = roleName === "Super Admin" || roleName === "Admin";

  useEffect(() => {
    loadData();
  }, [categoryFilter, lowStockFilter]);

  const loadData = async () => {
    setLoading(true);
    try {
      const params = {};
      if (categoryFilter) params.category = categoryFilter;
      if (lowStockFilter) params.low_stock = "true";

      const [prods, cats] = await Promise.all([getProducts(params), getCategories()]);
      setProducts(prods);
      setCategories(cats);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenProductModal = (product = null) => {
    if (product) {
      setEditingProduct(product);
      setProductForm({
        name: product.name,
        brand: product.brand || "",
        cost_price: product.cost_price,
        selling_price: product.selling_price,
        stock_quantity: product.stock_quantity,
        minimum_stock: product.minimum_stock,
        category_id: product.category?.id || (typeof product.category === "number" ? product.category : ""),
      });
    } else {
      setEditingProduct(null);
      setProductForm({
        name: "",
        brand: "",
        cost_price: "",
        selling_price: "",
        stock_quantity: 0,
        minimum_stock: 5,
        category_id: categories[0]?.id || "",
      });
    }
    setShowProductModal(true);
  };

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

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    const nameClean = productForm.name ? productForm.name.trim() : "";

    if (!editingProduct) {
      const exists = products.some((p) => p.name && p.name.trim().toLowerCase() === nameClean.toLowerCase());
      if (exists) {
        showToast("Product already exists. Please use the Restock button.", "warning");
        return;
      }
    }

    const buying = parseFloat(productForm.cost_price) || 0;
    let selling = parseFloat(productForm.selling_price) || buying;
    if (selling <= 0) selling = buying;

    try {
      const payload = {
        name: nameClean,
        brand: productForm.brand,
        cost_price: buying,
        selling_price: selling,
        stock_quantity: parseInt(productForm.stock_quantity) || 0,
        minimum_stock: parseInt(productForm.minimum_stock) || 5,
      };

      if (productForm.category_id && productForm.category_id !== "") {
        payload.category_id = parseInt(productForm.category_id);
      }

      if (editingProduct) {
        await updateProduct(editingProduct.id, payload);
        showToast("Product Updated Successfully!", "success");
      } else {
        await createProduct(payload);
        showToast("Product Created Successfully!", "success");
      }
      setShowProductModal(false);
      loadData();
    } catch (err) {
      console.error("Save product error:", err.response?.data);
      showToast(parseErrorMessage(err), "error");
    }
  };

  const handleDeleteProduct = (id) => {
    showConfirm({
      title: "Delete Product",
      message: "Are you sure you want to delete this product catalog item?",
      confirmText: "Delete Item",
      isDanger: true,
      onConfirm: async () => {
        try {
          await deleteProduct(id);
          showToast("Product deleted successfully.", "success");
          loadData();
        } catch (err) {
          showToast("Failed to delete product.", "error");
        }
      },
    });
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    try {
      await createCategory(categoryForm);
      setCategoryForm({ name: "", description: "" });
      showToast("Category Created Successfully!", "success");
      loadData();
    } catch (err) {
      showToast("Failed to create category.", "error");
    }
  };

  const handleDeleteCategory = (id) => {
    showConfirm({
      title: "Delete Category",
      message: "Delete this product category?",
      confirmText: "Delete Category",
      isDanger: true,
      onConfirm: async () => {
        try {
          await deleteCategory(id);
          showToast("Category deleted.", "success");
          loadData();
        } catch (err) {
          showToast("Failed to delete category.", "error");
        }
      },
    });
  };

  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.brand && p.brand.toLowerCase().includes(search.toLowerCase()))
  );

  const buyingVal = parseFloat(productForm.cost_price) || 0;
  const sellingVal = parseFloat(productForm.selling_price) || 0;
  const estimatedProfit = sellingVal - buyingVal;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: "#0f172a" }}>Product Management</h1>
          <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 14 }}>Manage catalog items, buying vs selling prices, profit margins, and categories</p>
        </div>

        {isAdminOrSuper && (
          <div style={{ display: "flex", gap: 12 }}>
            <button onClick={() => setShowCategoryModal(true)} style={{ padding: "10px 16px", backgroundColor: "#0f172a", color: "#fff", border: "none", borderRadius: 8, fontWeight: 600, cursor: "pointer" }}>
              📂 Categories ({categories.length})
            </button>
            <button onClick={() => handleOpenProductModal()} style={{ padding: "10px 16px", backgroundColor: "#0284c7", color: "#fff", border: "none", borderRadius: 8, fontWeight: 700, cursor: "pointer" }}>
              + Add Product
            </button>
          </div>
        )}
      </div>

      {/* Filter Header */}
      <div style={{ display: "flex", gap: 16, backgroundColor: "#fff", padding: 16, borderRadius: 12, border: "1px solid #e2e8f0", marginBottom: 20 }}>
        <input
          type="text"
          placeholder="🔍 Search product name or Brand (e.g. Oraimo, Samsung)..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ flex: 1, padding: "8px 14px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 14 }}
        />

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          style={{ padding: "8px 14px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 14 }}
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.product_count})
            </option>
          ))}
        </select>

        <button
          onClick={() => setLowStockFilter(!lowStockFilter)}
          style={{
            padding: "8px 14px",
            borderRadius: 6,
            border: lowStockFilter ? "2px solid #dc2626" : "1px solid #cbd5e1",
            backgroundColor: lowStockFilter ? "#fee2e2" : "#fff",
            color: lowStockFilter ? "#dc2626" : "#475569",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          ⚠️ Low Stock Only
        </button>
      </div>

      {/* Table */}
      <div style={{ backgroundColor: "#fff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 14 }}>
          <thead>
            <tr style={{ backgroundColor: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
              <th style={{ padding: 14 }}>Product Name</th>
              <th style={{ padding: 14 }}>Brand</th>
              <th style={{ padding: 14 }}>Category</th>
              <th style={{ padding: 14 }}>Buying Price</th>
              <th style={{ padding: 14 }}>Selling Price</th>
              <th style={{ padding: 14 }}>Est. Profit/Unit</th>
              <th style={{ padding: 14 }}>Stock Qty</th>
              <th style={{ padding: 14 }}>Checked In By</th>
              {isAdminOrSuper && <th style={{ padding: 14 }}>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {filteredProducts.map((p) => {
              const isLow = p.stock_quantity <= p.minimum_stock;
              const profitPerUnit = (parseFloat(p.selling_price) || 0) - (parseFloat(p.cost_price) || 0);
              return (
                <tr key={p.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: 14, fontWeight: 700, color: "#0f172a" }}>{p.name}</td>
                  <td style={{ padding: 14 }}>
                    <span style={{ padding: "3px 10px", borderRadius: 12, fontSize: 12, backgroundColor: "#e0f2fe", color: "#0284c7", fontWeight: 700 }}>
                      {p.brand || "Generic"}
                    </span>
                  </td>
                  <td style={{ padding: 14 }}>{p.category_name || "Uncategorized"}</td>
                  <td style={{ padding: 14, color: "#64748b" }}>KES {p.cost_price}</td>
                  <td style={{ padding: 14, fontWeight: 700, color: "#0284c7" }}>KES {p.selling_price}</td>
                  <td style={{ padding: 14 }}>
                    <span style={{ padding: "3px 10px", borderRadius: 12, fontSize: 12, fontWeight: 700, backgroundColor: profitPerUnit > 0 ? "#dcfce7" : "#fee2e2", color: profitPerUnit > 0 ? "#166534" : "#dc2626" }}>
                      +KES {profitPerUnit.toFixed(2)}
                    </span>
                  </td>
                   <td style={{ padding: 14 }}>
                     {(() => {
                       const pQty = parseInt(p.stock_quantity) || 0;
                       const isOut = pQty === 0;
                       return (
                         <span style={{
                           display: "inline-flex",
                           alignItems: "center",
                           gap: 6,
                           padding: "4px 10px",
                           borderRadius: 20,
                           fontSize: 12,
                           fontWeight: 800,
                           whiteSpace: "nowrap",
                           backgroundColor: isOut ? "#fef2f2" : isLow ? "#fffbe6" : "#f0fdf4",
                           color: isOut ? "#dc2626" : isLow ? "#d97706" : "#166534",
                           border: `1px solid ${isOut ? "#fecaca" : isLow ? "#fef08a" : "#bbf7d0"}`,
                         }}>
                           <span style={{ width: 6, height: 6, borderRadius: "50%", backgroundColor: isOut ? "#dc2626" : isLow ? "#d97706" : "#16a34a" }} />
                           {isOut ? "Out of Stock (0 units)" : isLow ? `${pQty} units left (Low)` : `${pQty} units left`}
                         </span>
                       );
                     })()}
                   </td>
                  <td style={{ padding: 14, fontWeight: 600, color: "#334155" }}>
                    👤 {p.created_by_name || "Admin"}
                  </td>
                  {isAdminOrSuper && (
                    <td style={{ padding: 14 }}>
                      <button onClick={() => handleOpenProductModal(p)} style={{ marginRight: 8, border: "none", backgroundColor: "transparent", color: "#0284c7", cursor: "pointer", fontWeight: 700 }}>Edit</button>
                      <button onClick={() => handleDeleteProduct(p.id)} style={{ border: "none", backgroundColor: "transparent", color: "#ef4444", cursor: "pointer", fontWeight: 700 }}>Delete</button>
                    </td>
                  )}
                </tr>
              );
            })}
            {filteredProducts.length === 0 && (
              <tr>
                <td colSpan="9" style={{ padding: 30, textAlign: "center", color: "#94a3b8" }}>No products found matching search filter.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Product Form Modal */}
      {showProductModal && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
          <div style={{ backgroundColor: "#fff", padding: 28, borderRadius: 16, width: 460, border: "2px solid #e0f2fe" }}>
            <h3 style={{ margin: "0 0 20px", color: "#0f172a" }}>{editingProduct ? "Edit Product" : "Add New Product"}</h3>
            <form onSubmit={handleSaveProduct}>
              <div style={{ marginBottom: 14 }}>
                <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#334155", marginBottom: 4 }}>Product Name</label>
                <input type="text" required value={productForm.name} onChange={(e) => setProductForm({ ...productForm, name: e.target.value })} placeholder="e.g. Samsung Galaxy Grand Prime Plus" style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid #cbd5e1", boxSizing: "border-box" }} />
              </div>

              <div style={{ marginBottom: 14 }}>
                <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#334155", marginBottom: 4 }}>Brand</label>
                <input type="text" placeholder="e.g. Samsung, Oraimo, Apple, Nokia" value={productForm.brand} onChange={(e) => setProductForm({ ...productForm, brand: e.target.value })} style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid #cbd5e1", boxSizing: "border-box" }} />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 10 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>Buying Price (KES)</label>
                  <input type="number" step="0.01" required value={productForm.cost_price} onChange={(e) => setProductForm({ ...productForm, cost_price: e.target.value })} placeholder="e.g. 1500" style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid #cbd5e1", boxSizing: "border-box" }} />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#0284c7", marginBottom: 4 }}>Selling Price (KES)</label>
                  <input type="number" step="0.01" required value={productForm.selling_price} onChange={(e) => setProductForm({ ...productForm, selling_price: e.target.value })} placeholder="e.g. 2000" style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "2px solid #0284c7", boxSizing: "border-box" }} />
                </div>
              </div>

              {/* Profit Indicator Helper */}
              <div style={{ marginBottom: 14, padding: "8px 12px", borderRadius: 8, backgroundColor: estimatedProfit > 0 ? "#f0fdf4" : "#fef2f2", border: `1px solid ${estimatedProfit > 0 ? "#bbf7d0" : "#fecaca"}`, fontSize: 12, fontWeight: 700, color: estimatedProfit > 0 ? "#166534" : "#dc2626" }}>
                {estimatedProfit > 0
                  ? `📈 Profit per Unit: +KES ${estimatedProfit.toFixed(2)}`
                  : `⚠️ Selling price must be higher than buying price (KES ${buyingVal.toFixed(2)})`}
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#334155", marginBottom: 4 }}>Stock Qty</label>
                  <input type="number" required value={productForm.stock_quantity} onChange={(e) => setProductForm({ ...productForm, stock_quantity: e.target.value })} style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid #cbd5e1", boxSizing: "border-box" }} />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#334155", marginBottom: 4 }}>Min Stock Alert</label>
                  <input type="number" required value={productForm.minimum_stock} onChange={(e) => setProductForm({ ...productForm, minimum_stock: e.target.value })} style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid #cbd5e1", boxSizing: "border-box" }} />
                </div>
              </div>

              <div style={{ marginBottom: 20 }}>
                <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#334155", marginBottom: 4 }}>Category</label>
                <select value={productForm.category_id} onChange={(e) => setProductForm({ ...productForm, category_id: e.target.value })} style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid #cbd5e1", boxSizing: "border-box" }}>
                  <option value="">Select Category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 12 }}>
                <button type="button" onClick={() => setShowProductModal(false)} style={{ padding: "10px 18px", borderRadius: 8, border: "1px solid #cbd5e1", backgroundColor: "#fff", cursor: "pointer", fontWeight: 600 }}>Cancel</button>
                <button type="submit" style={{ padding: "10px 18px", borderRadius: 8, backgroundColor: "#0284c7", color: "#fff", border: "none", fontWeight: 700, cursor: "pointer" }}>Save Product</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Category Manager Modal */}
      {showCategoryModal && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
          <div style={{ backgroundColor: "#fff", padding: 28, borderRadius: 16, width: 440, border: "2px solid #e0f2fe" }}>
            <h3 style={{ margin: "0 0 16px" }}>Manage Product Categories</h3>
            <form onSubmit={handleSaveCategory} style={{ display: "flex", gap: 8, marginBottom: 16 }}>
              <input type="text" placeholder="Category Name..." required value={categoryForm.name} onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })} style={{ flex: 1, padding: "10px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }} />
              <button type="submit" style={{ padding: "10px 16px", backgroundColor: "#16a34a", color: "#fff", border: "none", borderRadius: 8, fontWeight: 700, cursor: "pointer" }}>Add</button>
            </form>

            <div style={{ maxHeight: 240, overflowY: "auto" }}>
              {categories.map((cat) => (
                <div key={cat.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: "1px solid #f1f5f9" }}>
                  <div>
                    <strong style={{ color: "#0f172a" }}>{cat.name}</strong> ({cat.product_count} Products)
                  </div>
                  <button onClick={() => handleDeleteCategory(cat.id)} style={{ border: "none", backgroundColor: "transparent", color: "#ef4444", cursor: "pointer", fontWeight: 600 }}>Delete</button>
                </div>
              ))}
            </div>

            <div style={{ marginTop: 20, textAlign: "right" }}>
              <button onClick={() => setShowCategoryModal(false)} style={{ padding: "8px 16px", borderRadius: 8, border: "1px solid #cbd5e1", backgroundColor: "#fff", cursor: "pointer", fontWeight: 600 }}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Products;
