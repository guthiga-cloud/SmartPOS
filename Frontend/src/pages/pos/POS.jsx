import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getProducts } from "../../services/productService";
import { createSale } from "../../services/saleService";
import { getStoreSettings } from "../../services/settingsService";
import { useToast } from "../../context/ToastContext";

function POS() {
  const { showToast, showConfirm } = useToast();
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [search, setSearch] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [mpesaCode, setMpesaCode] = useState("");
  const [amountPaid, setAmountPaid] = useState("");
  const [currency, setCurrency] = useState("KES");
  const [loading, setLoading] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [activeMobileTab, setActiveMobileTab] = useState("products");

  useEffect(() => {
    loadProducts();
    loadSettings();

    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  async function loadProducts() {
    try {
      const data = await getProducts();
      setProducts(data);
    } catch (err) {
      console.error("Failed to load products", err);
    }
  }

  async function loadSettings() {
    try {
      const settings = await getStoreSettings();
      if (settings?.currency) setCurrency(settings.currency);
    } catch (err) {
      console.error("Failed to load settings", err);
    }
  }

  const addToCart = (product) => {
    if (product.stock_quantity <= 0) {
      showToast(`Out of stock: ${product.name}`, "error");
      return;
    }

    const existing = cart.find((item) => item.id === product.id);
    if (existing) {
      if (existing.quantity >= product.stock_quantity) {
        showToast(`Cannot add more than available stock (${product.stock_quantity})`, "warning");
        return;
      }
      setCart(
        cart.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        )
      );
    } else {
      const defaultSoldPrice = parseFloat(product.selling_price) || parseFloat(product.cost_price) || 0;
      setCart([...cart, { ...product, quantity: 1, sold_price: defaultSoldPrice }]);
    }
  };

  const updateQuantity = (id, newQty) => {
    if (newQty <= 0) {
      removeFromCart(id);
      return;
    }
    const item = cart.find((i) => i.id === id);
    if (item && newQty > item.stock_quantity) {
      showToast(`Cannot exceed stock limit (${item.stock_quantity})`, "warning");
      return;
    }
    setCart(
      cart.map((item) =>
        item.id === id ? { ...item, quantity: newQty } : item
      )
    );
  };

  const updateSoldPrice = (id, newPrice) => {
    setCart(
      cart.map((item) =>
        item.id === id ? { ...item, sold_price: newPrice } : item
      )
    );
  };

  const removeFromCart = (id) => {
    setCart(cart.filter((item) => item.id !== id));
  };

  const clearCart = () => {
    setCart([]);
  };

  // Sold Price × Number of items sold
  const totalAmount = cart.reduce(
    (sum, item) => sum + (parseFloat(item.sold_price) || 0) * item.quantity,
    0
  );
  const paidVal = parseFloat(amountPaid) || 0;
  const changeGiven = Math.max(0, paidVal - totalAmount);

  const executeSale = async () => {
    setLoading(true);
    try {
      const saleData = {
        payment_method: paymentMethod,
        mpesa_code: paymentMethod === "MPESA" ? mpesaCode.trim().toUpperCase() : "",
        amount_paid: paymentMethod === "CASH" ? (paidVal || totalAmount) : totalAmount,
        discount_amount: 0,
        tax_amount: 0,
        items: cart.map((item) => ({
          product: item.id,
          quantity: item.quantity,
          selling_price: parseFloat(item.sold_price) || 0,
        })),
      };

      const completedSale = await createSale(saleData);
      showToast(`Sale Completed Successfully! Invoice: ${completedSale.invoice_number}`, "success");
      setCart([]);
      setAmountPaid("");
      setMpesaCode("");
      loadProducts();
      navigate(`/receipt/${completedSale.id}`);
    } catch (err) {
      console.error(err);
      const detail = err.response?.data
        ? (typeof err.response.data === "object"
            ? Object.entries(err.response.data)
                .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : JSON.stringify(v)}`)
                .join(" | ")
            : err.response.data)
        : "Failed to complete sale transaction.";
      showToast(`Sale Error: ${detail}`, "error");
    } finally {
      setLoading(false);
    }
  };

  const completeSale = async () => {
    if (cart.length === 0) {
      showToast("Cart is empty.", "warning");
      return;
    }

    if (paymentMethod === "MPESA" && !mpesaCode.trim()) {
      showToast("Please enter the M-Pesa Transaction Code (e.g. SGH892K10X)!", "warning");
      return;
    }

    if (paymentMethod === "CASH" && paidVal < totalAmount && paidVal > 0) {
      showConfirm({
        title: "Partial Payment Warning",
        message: `Amount paid (${currency} ${paidVal.toFixed(2)}) is less than total bill (${currency} ${totalAmount.toFixed(2)}). Proceed with sale?`,
        confirmText: "Complete Sale",
        onConfirm: executeSale,
      });
      return;
    }

    executeSale();
  };

  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.brand && p.brand.toLowerCase().includes(search.toLowerCase()))
  );

  const totalCartItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14, minHeight: "calc(100vh - 110px)" }}>
      {/* Mobile Tab Switcher */}
      {isMobile && (
        <div style={{ display: "flex", gap: 10, backgroundColor: "#ffffff", padding: 6, borderRadius: 12, border: "1px solid #cbd5e1" }}>
          <button
            type="button"
            onClick={() => setActiveMobileTab("products")}
            style={{
              flex: 1,
              padding: "10px",
              borderRadius: 8,
              border: "none",
              backgroundColor: activeMobileTab === "products" ? "#0284c7" : "transparent",
              color: activeMobileTab === "products" ? "#ffffff" : "#475569",
              fontWeight: 800,
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            📦 Products List
          </button>
          <button
            type="button"
            onClick={() => setActiveMobileTab("cart")}
            style={{
              flex: 1,
              padding: "10px",
              borderRadius: 8,
              border: "none",
              backgroundColor: activeMobileTab === "cart" ? "#0284c7" : "transparent",
              color: activeMobileTab === "cart" ? "#ffffff" : "#475569",
              fontWeight: 800,
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            🛒 Cart ({totalCartItems})
          </button>
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 380px", gap: 20, flex: 1 }}>
        {/* Left Column: Product Search & Grid */}
        {(!isMobile || activeMobileTab === "products") && (
          <div style={{ display: "flex", flexDirection: "column", backgroundColor: "#ffffff", padding: isMobile ? 14 : 20, borderRadius: 16, border: "2px solid #e0f2fe" }}>
            <div style={{ marginBottom: 16 }}>
              <input
                type="text"
                placeholder="🔍 Search product name or Brand..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ width: "100%", padding: "12px 16px", borderRadius: 10, border: "1px solid #cbd5e1", fontSize: 14, outline: "none", backgroundColor: "#f8fafc", boxSizing: "border-box" }}
              />
            </div>

            {/* Product Grid */}
            <div style={{ flex: 1, overflowY: "auto", display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(135px, 1fr))", gap: 12, alignContent: "start", maxHeight: isMobile ? "60vh" : "auto" }}>
          {filteredProducts.map((product) => {
            const displayPrice = product.selling_price || product.cost_price;
            return (
              <div
                key={product.id}
                onClick={() => addToCart(product)}
                style={{
                  padding: 14,
                  borderRadius: 12,
                  border: "1px solid #e2e8f0",
                  backgroundColor: product.stock_quantity > 0 ? "#ffffff" : "#f8fafc",
                  cursor: product.stock_quantity > 0 ? "pointer" : "not-allowed",
                  opacity: product.stock_quantity > 0 ? 1 : 0.6,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  transition: "all 0.15s ease",
                  boxShadow: "0 2px 4px rgba(0, 0, 0, 0.02)",
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: 14, color: "#0f172a", marginBottom: 4 }}>{product.name}</div>
                  {product.brand && (
                    <span style={{ display: "inline-block", padding: "2px 8px", borderRadius: 10, fontSize: 11, backgroundColor: "#e0f2fe", color: "#0284c7", fontWeight: 700 }}>
                      {product.brand}
                    </span>
                  )}
                </div>

                <div style={{ marginTop: 12, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontWeight: 700, color: "#0284c7", fontSize: 14 }}>
                    {currency} {displayPrice}
                  </span>
                  <span style={{
                    fontSize: 11,
                    padding: "3px 8px",
                    borderRadius: 12,
                    backgroundColor: product.stock_quantity > 5 ? "#dcfce7" : product.stock_quantity > 0 ? "#fef9c3" : "#fee2e2",
                    color: product.stock_quantity > 5 ? "#166534" : product.stock_quantity > 0 ? "#ca8a04" : "#dc2626",
                    fontWeight: 700
                  }}>
                    Qty: {product.stock_quantity}
                  </span>
                </div>
              </div>
            );
          })}
            {filteredProducts.length === 0 && (
              <div style={{ gridColumn: "1 / -1", padding: 40, textAlign: "center", color: "#94a3b8" }}>
                No products found matching "{search}".
              </div>
            )}
          </div>
        </div>
        )}

        {/* Right Column: Shopping Cart & Checkout */}
        {(!isMobile || activeMobileTab === "cart") && (
          <div style={{ display: "flex", flexDirection: "column", backgroundColor: "#ffffff", padding: isMobile ? 14 : 20, borderRadius: 16, border: "2px solid #e0f2fe" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "#0f172a" }}>Cart Items ({cart.length})</h2>
          {cart.length > 0 && (
            <button onClick={clearCart} style={{ border: "none", backgroundColor: "transparent", color: "#ef4444", fontSize: 13, cursor: "pointer", fontWeight: 700 }}>
              🗑️ Clear
            </button>
          )}
        </div>

        {/* Cart List */}
        <div style={{ flex: 1, overflowY: "auto", marginBottom: 16 }}>
          {cart.length === 0 ? (
            <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#94a3b8", fontSize: 14 }}>
              Click products on left to add to cart
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.id} style={{ padding: "12px 0", borderBottom: "1px solid #f1f5f9" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                  <div style={{ fontWeight: 700, fontSize: 14, color: "#0f172a" }}>{item.name}</div>
                  <button onClick={() => removeFromCart(item.id)} style={{ border: "none", backgroundColor: "transparent", color: "#ef4444", cursor: "pointer", fontWeight: 700, fontSize: 14 }}>
                    ✕
                  </button>
                </div>

                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                  {/* Editable Sold Price Field */}
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>Sold Price:</span>
                    <span style={{ fontSize: 12, fontWeight: 700, color: "#0284c7" }}>{currency}</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={item.sold_price}
                      onChange={(e) => updateSoldPrice(item.id, e.target.value)}
                      style={{ width: 85, padding: "4px 6px", borderRadius: 6, border: "1px solid #0284c7", fontWeight: 700, color: "#0284c7", fontSize: 13 }}
                    />
                  </div>

                  {/* Quantity Counter */}
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <button onClick={() => updateQuantity(item.id, item.quantity - 1)} style={{ width: 26, height: 26, borderRadius: 6, border: "1px solid #cbd5e1", backgroundColor: "#f8fafc", cursor: "pointer", fontWeight: "bold" }}>
                      -
                    </button>
                    <span style={{ fontSize: 14, fontWeight: 700, minWidth: 20, textAlign: "center" }}>{item.quantity}</span>
                    <button onClick={() => updateQuantity(item.id, item.quantity + 1)} style={{ width: 26, height: 26, borderRadius: 6, border: "1px solid #cbd5e1", backgroundColor: "#f8fafc", cursor: "pointer", fontWeight: "bold" }}>
                      +
                    </button>
                  </div>
                </div>

                <div style={{ marginTop: 4, textAlign: "right", fontSize: 12, fontWeight: 700, color: "#0f172a" }}>
                  Item Total: <span style={{ color: "#0284c7" }}>{currency} {((parseFloat(item.sold_price) || 0) * item.quantity).toFixed(2)}</span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Calculations Footer */}
        <div style={{ borderTop: "2px solid #f1f5f9", paddingTop: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16, fontSize: 20, fontWeight: 800, color: "#0f172a" }}>
            <span>Total Amount</span>
            <span style={{ color: "#0284c7" }}>{currency} {totalAmount.toFixed(2)}</span>
          </div>

          {/* Payment Method Selector */}
          <div style={{ marginBottom: 14 }}>
            <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>Payment Method</label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <button
                type="button"
                onClick={() => setPaymentMethod("CASH")}
                style={{
                  padding: "10px",
                  borderRadius: 8,
                  border: paymentMethod === "CASH" ? "2px solid #16a34a" : "1px solid #cbd5e1",
                  backgroundColor: paymentMethod === "CASH" ? "#dcfce7" : "#ffffff",
                  color: paymentMethod === "CASH" ? "#15803d" : "#475569",
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                💵 Cash
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod("MPESA")}
                style={{
                  padding: "10px",
                  borderRadius: 8,
                  border: paymentMethod === "MPESA" ? "2px solid #0284c7" : "1px solid #cbd5e1",
                  backgroundColor: paymentMethod === "MPESA" ? "#e0f2fe" : "#ffffff",
                  color: paymentMethod === "MPESA" ? "#0284c7" : "#475569",
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                📱 M-Pesa
              </button>
            </div>
          </div>

          {/* M-Pesa Transaction Code Input */}
          {paymentMethod === "MPESA" && (
            <div style={{ marginBottom: 16, backgroundColor: "#f0f9ff", padding: 12, borderRadius: 10, border: "2px solid #38bdf8" }}>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#0369a1", marginBottom: 6 }}>
                M-Pesa Transaction Code *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. SGH892K10X"
                value={mpesaCode}
                onChange={(e) => setMpesaCode(e.target.value.toUpperCase())}
                style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 14, fontWeight: 700, letterSpacing: 1, textTransform: "uppercase", boxSizing: "border-box" }}
              />
            </div>
          )}

          {/* Cash Amount Paid & Change Calculation */}
          {paymentMethod === "CASH" && (
            <div style={{ marginBottom: 16, backgroundColor: "#f8fafc", padding: 12, borderRadius: 8, border: "1px solid #e2e8f0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <label style={{ fontSize: 12, fontWeight: 700, color: "#334155" }}>Amount Paid</label>
                <input
                  type="number"
                  placeholder="0.00"
                  value={amountPaid}
                  onChange={(e) => setAmountPaid(e.target.value)}
                  style={{ width: 110, padding: "6px 8px", borderRadius: 6, border: "1px solid #cbd5e1", textAlign: "right", fontSize: 13, fontWeight: 700 }}
                />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 700, color: changeGiven > 0 ? "#166534" : "#64748b" }}>
                <span>Change Due:</span>
                <span>{currency} {changeGiven.toFixed(2)}</span>
              </div>
            </div>
          )}

          <button
            onClick={completeSale}
            disabled={loading || cart.length === 0}
            style={{
              width: "100%",
              padding: "14px",
              borderRadius: 10,
              border: "none",
              backgroundColor: cart.length === 0 ? "#cbd5e1" : "#16a34a",
              color: "#ffffff",
              fontWeight: 800,
              fontSize: 16,
              cursor: cart.length === 0 ? "not-allowed" : "pointer",
              boxShadow: cart.length === 0 ? "none" : "0 4px 6px -1px rgba(22, 163, 74, 0.3)",
              transition: "all 0.15s ease",
            }}
          >
            {loading ? "Processing Sale..." : "🛒 Complete Sale Checkout"}
          </button>
        </div>
      </div>
    )}
  </div>
</div>
);
}

export default POS;
