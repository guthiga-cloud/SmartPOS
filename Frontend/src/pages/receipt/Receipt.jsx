import { useEffect, useState, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import { getSaleById } from "../../services/saleService";
import { getStoreSettings } from "../../services/settingsService";

function Receipt() {
  const { id } = useParams();
  const printRef = useRef(null);

  const [sale, setSale] = useState(null);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReceiptData();
  }, [id]);

  const fetchReceiptData = async () => {
    try {
      const [saleData, storeData] = await Promise.all([
        getSaleById(id),
        getStoreSettings(),
      ]);
      setSale(saleData);
      setSettings(storeData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return <div style={{ padding: 40, textAlign: "center", color: "#64748b" }}>Loading Receipt Details...</div>;
  }

  if (!sale) {
    return <div style={{ padding: 40, textAlign: "center", color: "#ef4444" }}>Receipt not found.</div>;
  }

  const storeName = settings?.store_name || "Immanutech Limited";
  const phone = settings?.phone || "+254 700 000 000";
  const email = settings?.email || "info@immanutech.com";
  const address = settings?.address || "Nairobi, Kenya";
  const currency = settings?.currency || "KES";
  const footer = settings?.receipt_footer || "Thank you for shopping with us!";

  return (
    <div style={{ maxWidth: 440, margin: "0 auto", padding: 20 }}>
      {/* CSS Print Styles for Thermal Printers */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #thermal-receipt-ticket, #thermal-receipt-ticket * {
            visibility: visible;
          }
          #thermal-receipt-ticket {
            position: absolute;
            left: 0;
            top: 0;
            width: 100% !important;
            max-width: 100% !important;
            padding: 0 !important;
            margin: 0 !important;
            border: none !important;
            box-shadow: none !important;
            background: #ffffff !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      {/* Thermal Receipt Ticket */}
      <div
        id="thermal-receipt-ticket"
        ref={printRef}
        style={{
          backgroundColor: "#ffffff",
          padding: 24,
          borderRadius: 12,
          border: "1px solid #cbd5e1",
          boxShadow: "0 4px 12px rgba(0,0,0,0.05)",
          fontFamily: "'Courier New', Courier, monospace",
          color: "#000000",
          fontSize: 13,
          lineHeight: 1.4,
        }}
      >
        {/* Store Branding Header */}
        <div style={{ textAlign: "center", marginBottom: 12 }}>
          <h2 style={{ margin: "0 0 4px", fontSize: 20, fontWeight: 900, letterSpacing: 0.5 }}>
            {storeName}
          </h2>
          <div style={{ fontSize: 12 }}>{address}</div>
          <div style={{ fontSize: 12 }}>Tel: {phone}</div>
          <div style={{ fontSize: 12 }}>Email: {email}</div>
        </div>

        {/* Dashed Separator */}
        <div style={{ borderBottom: "1px dashed #000", margin: "10px 0" }} />

        {/* Invoice Metadata */}
        <div style={{ fontSize: 12, display: "flex", flexDirection: "column", gap: 3 }}>
          <div><strong>INVOICE:</strong> {sale.invoice_number}</div>
          <div><strong>DATE:</strong> {new Date(sale.created_at).toLocaleString()}</div>
          <div><strong>CASHIER:</strong> {sale.employee_name || "Cashier"}</div>
          <div><strong>CUSTOMER:</strong> {sale.customer_name || "Walk-in Customer"}</div>
          <div><strong>PAYMENT METHOD:</strong> {sale.payment_method === "MPESA" ? "MPESA" : "CASH"}</div>
          {sale.mpesa_code && (
            <div><strong>M-PESA REF CODE:</strong> {sale.mpesa_code}</div>
          )}
        </div>

        {/* Dashed Separator */}
        <div style={{ borderBottom: "1px dashed #000", margin: "10px 0" }} />

        {/* Line Items Table */}
        <table style={{ width: "100%", fontSize: 12, borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid #000", textAlign: "left", fontWeight: "bold" }}>
              <th style={{ paddingBottom: 6 }}>ITEM</th>
              <th style={{ paddingBottom: 6, textAlign: "center", width: 40 }}>QTY</th>
              <th style={{ paddingBottom: 6, textAlign: "right", width: 70 }}>PRICE</th>
              <th style={{ paddingBottom: 6, textAlign: "right", width: 70 }}>AMOUNT</th>
            </tr>
          </thead>
          <tbody>
            {sale.items?.map((item) => (
              <tr key={item.id}>
                <td style={{ paddingTop: 6, paddingRight: 6, wordBreak: "break-word" }}>{item.product_name}</td>
                <td style={{ paddingTop: 6, textAlign: "center" }}>{item.quantity}</td>
                <td style={{ paddingTop: 6, textAlign: "right" }}>{(parseFloat(item.selling_price) || 0).toFixed(2)}</td>
                <td style={{ paddingTop: 6, textAlign: "right" }}>{(parseFloat(item.subtotal) || 0).toFixed(0)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Dashed Separator */}
        <div style={{ borderBottom: "1px dashed #000", margin: "12px 0 10px" }} />

        {/* Payment Summary */}
        <div style={{ fontSize: 13, display: "flex", flexDirection: "column", gap: 5 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 900, fontSize: 15, borderTop: "1px solid #000", paddingTop: 6 }}>
            <span>TOTAL PAID:</span>
            <span>{currency} {(parseFloat(sale.total_amount) || 0).toFixed(2)}</span>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span>Amount Tendered:</span>
            <span>{currency} {(parseFloat(sale.amount_paid) || 0).toFixed(2)}</span>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span>Change Given:</span>
            <span>{currency} {(parseFloat(sale.change_given) || 0).toFixed(2)}</span>
          </div>
        </div>

        {/* Dashed Separator */}
        <div style={{ borderBottom: "1px dashed #000", margin: "14px 0 10px" }} />

        {/* Receipt Footer */}
        <div style={{ textAlign: "center", fontSize: 12 }}>
          <div style={{ fontWeight: 600 }}>{footer}</div>
          <div style={{ fontSize: 10, marginTop: 4, color: "#475569" }}>Powered by Immanutech Limited</div>
        </div>
      </div>

      {/* Control Action Buttons (Hidden when printing) */}
      <div className="no-print" style={{ marginTop: 24, display: "flex", gap: 12, justifyContent: "center" }}>
        <button
          onClick={handlePrint}
          style={{
            padding: "12px 24px",
            backgroundColor: "#0284c7",
            color: "#ffffff",
            border: "none",
            borderRadius: 10,
            fontWeight: 700,
            fontSize: 15,
            cursor: "pointer",
            boxShadow: "0 4px 6px -1px rgba(2, 132, 199, 0.3)",
          }}
        >
          🖨️ Print Receipt
        </button>
        <Link
          to="/pos"
          style={{
            padding: "12px 24px",
            backgroundColor: "#0f172a",
            color: "#ffffff",
            borderRadius: 10,
            textDecoration: "none",
            fontWeight: 700,
            fontSize: 15,
          }}
        >
          🛒 New Sale
        </Link>
      </div>
    </div>
  );
}

export default Receipt;
