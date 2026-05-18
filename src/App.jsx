import { useState, useEffect, useCallback, useMemo } from "react";

const USERS = [
  { username: "admin", password: "admin123", role: "admin", name: "Administrator" },
  { username: "staff", password: "staff123", role: "staff", name: "Finance Staff" },
];

const FINANCIAL_YEARS = ["2024-2025", "2025-2026", "2026-2027", "2027-2028"];

const genId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

const formatCurrency = (n) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(n) || 0);

const formatDate = (d) => {
  if (!d) return "—";
  const dt = new Date(d);
  return dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

const daysBetween = (d1, d2) => Math.floor((d2 - d1) / 86400000);

const calcLateDays = (dueDate) => {
  if (!dueDate) return 0;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const due = new Date(dueDate); due.setHours(0, 0, 0, 0);
  return today > due ? daysBetween(due, today) : 0;
};

// ── Styles ──────────────────────────────────────────────────────────────────
const S = {
  app: { display: "flex", height: "100vh", fontFamily: "'DM Sans', sans-serif", background: "#F0F2F5", overflow: "hidden" },
  sidebar: { width: 240, background: "#0B1628", display: "flex", flexDirection: "column", flexShrink: 0, overflowY: "auto" },
  sidebarHeader: { padding: "24px 20px 16px", borderBottom: "1px solid rgba(255,255,255,0.07)" },
  logo: { color: "#F59E0B", fontWeight: 700, fontSize: 18, letterSpacing: "-0.3px", margin: 0 },
  logoSub: { color: "rgba(255,255,255,0.35)", fontSize: 10, letterSpacing: "0.08em", textTransform: "uppercase", marginTop: 2 },
  navSection: { padding: "12px 0" },
  navLabel: { color: "rgba(255,255,255,0.25)", fontSize: 10, fontWeight: 600, letterSpacing: "0.12em", textTransform: "uppercase", padding: "0 16px 6px" },
  navBtn: (active) => ({
    display: "flex", alignItems: "center", gap: 10, width: "100%", border: "none", cursor: "pointer",
    padding: "9px 16px", fontSize: 13, fontWeight: active ? 600 : 400, textAlign: "left",
    background: active ? "rgba(245,158,11,0.15)" : "transparent",
    color: active ? "#F59E0B" : "rgba(255,255,255,0.6)",
    borderLeft: active ? "3px solid #F59E0B" : "3px solid transparent",
    transition: "all 0.15s",
  }),
  main: { flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" },
  topbar: { background: "#fff", borderBottom: "1px solid #E5E7EB", padding: "0 28px", height: 60, display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 },
  pageTitle: { fontSize: 16, fontWeight: 600, color: "#111827", margin: 0 },
  content: { flex: 1, overflowY: "auto", padding: 28 },
  card: { background: "#fff", borderRadius: 12, border: "1px solid #E5E7EB", padding: "20px 24px", marginBottom: 20 },
  statGrid: { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 24 },
  statCard: (color) => ({ background: "#fff", borderRadius: 12, border: `1px solid #E5E7EB`, padding: "16px 20px", borderTop: `3px solid ${color}` }),
  statLabel: { fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em", color: "#6B7280", marginBottom: 6 },
  statValue: { fontSize: 24, fontWeight: 700, color: "#111827" },
  statSub: { fontSize: 12, color: "#9CA3AF", marginTop: 4 },
  btn: (variant = "primary") => ({
    border: "none", borderRadius: 8, padding: "9px 18px", fontSize: 13, fontWeight: 600, cursor: "pointer",
    background: variant === "primary" ? "#F59E0B" : variant === "danger" ? "#EF4444" : variant === "success" ? "#10B981" : "#F3F4F6",
    color: variant === "primary" ? "#fff" : variant === "danger" ? "#fff" : variant === "success" ? "#fff" : "#374151",
    transition: "opacity 0.15s",
  }),
  btnSm: (variant = "ghost") => ({
    border: "none", borderRadius: 6, padding: "5px 12px", fontSize: 12, fontWeight: 500, cursor: "pointer",
    background: variant === "primary" ? "#F59E0B" : variant === "danger" ? "#FEE2E2" : variant === "success" ? "#D1FAE5" : "#F3F4F6",
    color: variant === "primary" ? "#fff" : variant === "danger" ? "#DC2626" : variant === "success" ? "#059669" : "#374151",
  }),
  input: { width: "100%", padding: "9px 12px", border: "1.5px solid #E5E7EB", borderRadius: 8, fontSize: 13, color: "#111827", background: "#fff", boxSizing: "border-box", outline: "none", fontFamily: "inherit" },
  label: { fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 5, display: "block" },
  grid2: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px 20px" },
  grid3: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px 20px" },
  table: { width: "100%", borderCollapse: "collapse", fontSize: 13 },
  th: { padding: "10px 14px", background: "#F9FAFB", color: "#6B7280", fontWeight: 600, fontSize: 11, textTransform: "uppercase", letterSpacing: "0.06em", textAlign: "left", borderBottom: "1px solid #E5E7EB" },
  td: { padding: "11px 14px", borderBottom: "1px solid #F3F4F6", color: "#374151", verticalAlign: "middle" },
  badge: (color) => ({
    display: "inline-block", padding: "2px 10px", borderRadius: 20, fontSize: 11, fontWeight: 600,
    background: color === "green" ? "#D1FAE5" : color === "red" ? "#FEE2E2" : color === "amber" ? "#FEF3C7" : "#F3F4F6",
    color: color === "green" ? "#065F46" : color === "red" ? "#991B1B" : color === "amber" ? "#92400E" : "#374151",
  }),
  searchBar: { display: "flex", gap: 10, marginBottom: 20, alignItems: "center" },
  modal: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 },
  modalBox: { background: "#fff", borderRadius: 16, width: "100%", maxWidth: 780, maxHeight: "90vh", overflowY: "auto", boxShadow: "0 25px 60px rgba(0,0,0,0.2)" },
  modalHeader: { padding: "20px 28px", borderBottom: "1px solid #E5E7EB", display: "flex", justifyContent: "space-between", alignItems: "center" },
  modalBody: { padding: "24px 28px" },
  divider: { border: "none", borderTop: "1px solid #E5E7EB", margin: "20px 0" },
  sectionTitle: { fontSize: 13, fontWeight: 700, color: "#F59E0B", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 14 },
  receiptBox: { background: "#F9FAFB", border: "1.5px dashed #D1D5DB", borderRadius: 10, padding: "20px 24px" },
};

// ── Storage helpers ──────────────────────────────────────────────────────────
const useStorage = () => {
  const load = useCallback(async (key) => {
    try {
      const r = await window.storage.get(key);
      return r ? JSON.parse(r.value) : null;
    } catch { return null; }
  }, []);
  const save = useCallback(async (key, val) => {
    try { await window.storage.set(key, JSON.stringify(val)); } catch { }
  }, []);
  return { load, save };
};

// ── Form helpers ─────────────────────────────────────────────────────────────
const Field = ({ label, children, span }) => (
  <div style={{ gridColumn: span ? `span ${span}` : undefined }}>
    <label style={S.label}>{label}</label>
    {children}
  </div>
);

const Input = ({ value, onChange, placeholder, type = "text", readOnly }) => (
  <input style={{ ...S.input, background: readOnly ? "#F9FAFB" : "#fff" }}
    type={type} value={value} onChange={onChange} placeholder={placeholder} readOnly={readOnly} />
);

const Select = ({ value, onChange, options }) => (
  <select style={S.input} value={value} onChange={onChange}>
    {options.map(o => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)}
  </select>
);

// ── Login Screen ─────────────────────────────────────────────────────────────
const LoginScreen = ({ onLogin }) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleLogin = () => {
    const user = USERS.find(u => u.username === username && u.password === password);
    if (user) { setError(""); onLogin(user); }
    else setError("Invalid username or password");
  };

  return (
    <div style={{ minHeight: "100vh", background: "linear-gradient(135deg, #0B1628 0%, #1E3A5F 100%)", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ width: 400 }}>
        <div style={{ textAlign: "center", marginBottom: 36 }}>
          <div style={{ width: 64, height: 64, background: "#F59E0B", borderRadius: 16, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px", fontSize: 28 }}>🏦</div>
          <h1 style={{ color: "#fff", margin: 0, fontSize: 26, fontWeight: 700, letterSpacing: "-0.5px" }}>ProjectFree</h1>
          <p style={{ color: "rgba(255,255,255,0.45)", marginTop: 6, fontSize: 13 }}>Vehicle Finance Management System</p>
        </div>
        <div style={{ background: "#fff", borderRadius: 16, padding: "32px 36px", boxShadow: "0 20px 60px rgba(0,0,0,0.3)" }}>
          <h2 style={{ margin: "0 0 24px", fontSize: 16, fontWeight: 600, color: "#111827" }}>Finance Office Login</h2>
          {error && <div style={{ background: "#FEE2E2", color: "#991B1B", padding: "10px 14px", borderRadius: 8, fontSize: 13, marginBottom: 16 }}>{error}</div>}
          <label style={S.label}>Username</label>
          <input style={{ ...S.input, marginBottom: 14 }} value={username} onChange={e => setUsername(e.target.value)} placeholder="Enter username" />
          <label style={S.label}>Password</label>
          <input style={{ ...S.input, marginBottom: 24 }} type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter password"
            onKeyDown={e => e.key === "Enter" && handleLogin()} />
          <button style={{ ...S.btn("primary"), width: "100%", padding: "12px" }} onClick={handleLogin}>Sign In →</button>
          <p style={{ marginTop: 16, fontSize: 12, color: "#9CA3AF", textAlign: "center" }}>
            Admin: admin / admin123 &nbsp;|&nbsp; Staff: staff / staff123
          </p>
        </div>
      </div>
    </div>
  );
};

// ── Customer Form Modal ──────────────────────────────────────────────────────
const CustomerModal = ({ customer, onSave, onClose }) => {
  const empty = {
    loanNumber: "", customerName: "", fatherName: "", mobile: "", address: "", occupation: "",
    aadhaar: "", pan: "", vehicleNumber: "", vehicleName: "", engineNumber: "", chassisNumber: "",
    loanAmount: "", interestRate: "18", emiAmount: "", loanStartDate: "", nextDueDate: "",
    lateChargePerDay: "50", financialYear: "2026-2027",
    guarantorName: "", guarantorMobile: "", guarantorAddress: "", guarantorRelation: "",
    rcVerified: false, aadhaarVerified: false, panVerified: false, addressVerified: false,
    status: "active",
  };
  const [form, setForm] = useState(customer ? { ...customer } : empty);

  const set = (key) => (e) => {
    const val = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setForm(f => ({ ...f, [key]: val }));
  };

  const handleSave = () => {
    if (!form.loanNumber || !form.customerName || !form.mobile) {
      alert("Loan Number, Customer Name and Mobile are required.");
      return;
    }
    onSave({ ...form, id: form.id || genId(), payments: form.payments || [] });
  };

  const CheckField = ({ label, field }) => (
    <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#374151", cursor: "pointer" }}>
      <input type="checkbox" checked={!!form[field]} onChange={set(field)} style={{ width: 16, height: 16, accentColor: "#F59E0B" }} />
      {label}
    </label>
  );

  return (
    <div style={S.modal} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={S.modalBox}>
        <div style={S.modalHeader}>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>{customer ? "Edit Customer File" : "New Customer File"}</h2>
          <button onClick={onClose} style={{ border: "none", background: "none", fontSize: 22, cursor: "pointer", color: "#6B7280" }}>✕</button>
        </div>
        <div style={S.modalBody}>
          {/* Loan Info */}
          <p style={S.sectionTitle}>📋 Loan Information</p>
          <div style={S.grid3}>
            <Field label="Loan Number *"><Input value={form.loanNumber} onChange={set("loanNumber")} placeholder="e.g. A001" /></Field>
            <Field label="Financial Year">
              <Select value={form.financialYear} onChange={set("financialYear")} options={FINANCIAL_YEARS} />
            </Field>
            <Field label="Status">
              <Select value={form.status} onChange={set("status")} options={[{ value: "active", label: "Active" }, { value: "closed", label: "Closed" }, { value: "defaulted", label: "Defaulted" }]} />
            </Field>
          </div>
          <hr style={S.divider} />
          {/* Customer Info */}
          <p style={S.sectionTitle}>👤 Customer Information</p>
          <div style={S.grid3}>
            <Field label="Customer Name *"><Input value={form.customerName} onChange={set("customerName")} placeholder="Full name" /></Field>
            <Field label="Father / Husband Name"><Input value={form.fatherName} onChange={set("fatherName")} placeholder="Father/husband name" /></Field>
            <Field label="Mobile Number *"><Input value={form.mobile} onChange={set("mobile")} placeholder="10-digit mobile" /></Field>
            <Field label="Occupation"><Input value={form.occupation} onChange={set("occupation")} placeholder="Occupation" /></Field>
            <Field label="Aadhaar Number"><Input value={form.aadhaar} onChange={set("aadhaar")} placeholder="12-digit Aadhaar" /></Field>
            <Field label="PAN Number"><Input value={form.pan} onChange={set("pan")} placeholder="PAN card number" /></Field>
            <Field label="Address" span="3"><textarea style={{ ...S.input, height: 60, resize: "vertical" }} value={form.address} onChange={set("address")} placeholder="Full address" /></Field>
          </div>
          <div style={{ display: "flex", gap: 24, marginTop: 12, flexWrap: "wrap" }}>
            <CheckField label="Aadhaar Verified" field="aadhaarVerified" />
            <CheckField label="PAN Verified" field="panVerified" />
            <CheckField label="RC Verified" field="rcVerified" />
            <CheckField label="Address Proof Verified" field="addressVerified" />
          </div>
          <hr style={S.divider} />
          {/* Vehicle Info */}
          <p style={S.sectionTitle}>🚗 Vehicle Details</p>
          <div style={S.grid3}>
            <Field label="Vehicle Number"><Input value={form.vehicleNumber} onChange={set("vehicleNumber")} placeholder="TN39 XX 0000" /></Field>
            <Field label="Vehicle Name / Model"><Input value={form.vehicleName} onChange={set("vehicleName")} placeholder="e.g. Bajaj Pulsar 150" /></Field>
            <Field label="Engine Number"><Input value={form.engineNumber} onChange={set("engineNumber")} placeholder="Engine number" /></Field>
            <Field label="Chassis Number"><Input value={form.chassisNumber} onChange={set("chassisNumber")} placeholder="Chassis number" /></Field>
          </div>
          <hr style={S.divider} />
          {/* Finance Info */}
          <p style={S.sectionTitle}>💰 Finance Details</p>
          <div style={S.grid3}>
            <Field label="Loan Amount (₹)"><Input value={form.loanAmount} onChange={set("loanAmount")} placeholder="0" type="number" /></Field>
            <Field label="Interest Rate (% p.a.)"><Input value={form.interestRate} onChange={set("interestRate")} placeholder="18" type="number" /></Field>
            <Field label="EMI Amount (₹)"><Input value={form.emiAmount} onChange={set("emiAmount")} placeholder="0" type="number" /></Field>
            <Field label="Loan Start Date"><Input value={form.loanStartDate} onChange={set("loanStartDate")} type="date" /></Field>
            <Field label="Next Due Date"><Input value={form.nextDueDate} onChange={set("nextDueDate")} type="date" /></Field>
            <Field label="Late Charge / Day (₹)"><Input value={form.lateChargePerDay} onChange={set("lateChargePerDay")} placeholder="50" type="number" /></Field>
          </div>
          <hr style={S.divider} />
          {/* Guarantor */}
          <p style={S.sectionTitle}>🤝 Guarantor Details</p>
          <div style={S.grid3}>
            <Field label="Guarantor Name"><Input value={form.guarantorName} onChange={set("guarantorName")} placeholder="Guarantor full name" /></Field>
            <Field label="Mobile Number"><Input value={form.guarantorMobile} onChange={set("guarantorMobile")} placeholder="10-digit mobile" /></Field>
            <Field label="Relation"><Input value={form.guarantorRelation} onChange={set("guarantorRelation")} placeholder="e.g. Brother" /></Field>
            <Field label="Address" span="3"><textarea style={{ ...S.input, height: 50, resize: "vertical" }} value={form.guarantorAddress} onChange={set("guarantorAddress")} placeholder="Guarantor address" /></Field>
          </div>
          <div style={{ display: "flex", gap: 12, justifyContent: "flex-end", marginTop: 24 }}>
            <button style={S.btn("ghost")} onClick={onClose}>Cancel</button>
            <button style={S.btn("primary")} onClick={handleSave}>💾 Save Customer File</button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ── Payment Modal ─────────────────────────────────────────────────────────────
const PaymentModal = ({ customer, onSave, onClose, staffName }) => {
  const lateDays = calcLateDays(customer.nextDueDate);
  const lateCharge = lateDays * Number(customer.lateChargePerDay || 0);
  const totalDue = Number(customer.emiAmount || 0) + lateCharge;

  const [amount, setAmount] = useState(String(totalDue));
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [collector, setCollector] = useState(staffName || "");
  const [mode, setMode] = useState("Cash");
  const [remarks, setRemarks] = useState("");

  const handleSave = () => {
    if (!amount || !date) { alert("Amount and date are required."); return; }
    const payment = {
      id: genId(), amount: Number(amount), date, collector, mode, remarks,
      lateDays, lateCharge, emiAmount: Number(customer.emiAmount || 0),
      createdAt: new Date().toISOString(),
    };
    onSave(payment);
  };

  return (
    <div style={S.modal} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ ...S.modalBox, maxWidth: 520 }}>
        <div style={S.modalHeader}>
          <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>Record Payment</h2>
          <button onClick={onClose} style={{ border: "none", background: "none", fontSize: 22, cursor: "pointer", color: "#6B7280" }}>✕</button>
        </div>
        <div style={S.modalBody}>
          {/* Customer Summary */}
          <div style={{ background: "#F9FAFB", borderRadius: 10, padding: "14px 18px", marginBottom: 20 }}>
            <p style={{ margin: 0, fontWeight: 700, color: "#111827" }}>{customer.customerName} <span style={{ fontWeight: 400, color: "#6B7280", fontSize: 13 }}>| {customer.loanNumber}</span></p>
            <p style={{ margin: "4px 0 0", fontSize: 12, color: "#6B7280" }}>{customer.vehicleNumber} — {customer.vehicleName}</p>
            <div style={{ display: "flex", gap: 20, marginTop: 12 }}>
              <div><p style={{ ...S.statLabel, marginBottom: 2 }}>EMI Due</p><p style={{ margin: 0, fontWeight: 700, color: "#111827" }}>{formatCurrency(customer.emiAmount)}</p></div>
              <div><p style={{ ...S.statLabel, marginBottom: 2 }}>Late Days</p><p style={{ margin: 0, fontWeight: 700, color: lateDays > 0 ? "#DC2626" : "#059669" }}>{lateDays}</p></div>
              <div><p style={{ ...S.statLabel, marginBottom: 2 }}>Late Charge</p><p style={{ margin: 0, fontWeight: 700, color: "#DC2626" }}>{formatCurrency(lateCharge)}</p></div>
              <div><p style={{ ...S.statLabel, marginBottom: 2 }}>Total Due</p><p style={{ margin: 0, fontWeight: 700, color: "#F59E0B", fontSize: 16 }}>{formatCurrency(totalDue)}</p></div>
            </div>
          </div>
          <div style={S.grid2}>
            <Field label="Amount Collected (₹) *"><Input value={amount} onChange={e => setAmount(e.target.value)} type="number" /></Field>
            <Field label="Collection Date *"><Input value={date} onChange={e => setDate(e.target.value)} type="date" /></Field>
            <Field label="Pay Mode">
              <Select value={mode} onChange={e => setMode(e.target.value)} options={["Cash", "Cheque", "UPI", "NEFT", "RTGS"]} />
            </Field>
            <Field label="Collector Name"><Input value={collector} onChange={e => setCollector(e.target.value)} placeholder="Staff name" /></Field>
            <Field label="Remarks" span="2"><Input value={remarks} onChange={e => setRemarks(e.target.value)} placeholder="Optional remarks" /></Field>
          </div>
          <div style={{ display: "flex", gap: 12, justifyContent: "flex-end", marginTop: 20 }}>
            <button style={S.btn("ghost")} onClick={onClose}>Cancel</button>
            <button style={S.btn("success")} onClick={handleSave}>✅ Save Payment</button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ── Receipt Modal ─────────────────────────────────────────────────────────────
const ReceiptModal = ({ customer, payment, onClose }) => {
  const rcptNo = `PF-${customer.loanNumber}-${payment.id.slice(-4).toUpperCase()}`;
  return (
    <div style={S.modal} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={{ ...S.modalBox, maxWidth: 480 }}>
        <div style={S.modalHeader}>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Payment Receipt</h2>
          <div style={{ display: "flex", gap: 10 }}>
            <button style={S.btn("primary")} onClick={() => window.print()}>🖨️ Print</button>
            <button onClick={onClose} style={{ border: "none", background: "none", fontSize: 22, cursor: "pointer", color: "#6B7280" }}>✕</button>
          </div>
        </div>
        <div style={S.modalBody}>
          <div style={S.receiptBox}>
            <div style={{ textAlign: "center", marginBottom: 20 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "#0B1628" }}>ProjectFree Finance</h3>
              <p style={{ margin: "2px 0 0", fontSize: 12, color: "#6B7280" }}>Payment Receipt — #{rcptNo}</p>
            </div>
            <hr style={{ border: "none", borderTop: "1px dashed #D1D5DB", margin: "12px 0" }} />
            {[
              ["Customer", customer.customerName],
              ["Loan Number", customer.loanNumber],
              ["Vehicle", `${customer.vehicleNumber} — ${customer.vehicleName}`],
              ["Payment Date", formatDate(payment.date)],
              ["Pay Mode", payment.mode],
              ["Collected By", payment.collector],
              ["EMI Amount", formatCurrency(payment.emiAmount)],
              ["Late Days", payment.lateDays],
              ["Late Charge", formatCurrency(payment.lateCharge)],
              ["Remarks", payment.remarks || "—"],
            ].map(([k, v]) => (
              <div key={k} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, padding: "5px 0", borderBottom: "1px solid #F3F4F6" }}>
                <span style={{ color: "#6B7280" }}>{k}</span>
                <span style={{ fontWeight: 500, color: "#111827" }}>{v}</span>
              </div>
            ))}
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12, padding: "10px 0", borderTop: "2px solid #111827" }}>
              <span style={{ fontWeight: 700, fontSize: 15 }}>Total Collected</span>
              <span style={{ fontWeight: 700, fontSize: 18, color: "#059669" }}>{formatCurrency(payment.amount)}</span>
            </div>
          </div>
          <p style={{ fontSize: 11, color: "#9CA3AF", textAlign: "center", marginTop: 12 }}>Thank you for your payment. Please retain this receipt.</p>
        </div>
      </div>
    </div>
  );
};

// ── Dashboard ─────────────────────────────────────────────────────────────────
const Dashboard = ({ customers }) => {
  const today = new Date(); today.setHours(0, 0, 0, 0);

  const stats = useMemo(() => {
    const active = customers.filter(c => c.status === "active");
    const totalLoanAmt = customers.reduce((s, c) => s + Number(c.loanAmount || 0), 0);
    const allPayments = customers.flatMap(c => (c.payments || []).map(p => ({ ...p, customer: c })));
    const totalCollected = allPayments.reduce((s, p) => s + Number(p.amount || 0), 0);

    const overdueList = active.filter(c => c.nextDueDate && new Date(c.nextDueDate) < today);
    const totalPending = overdueList.reduce((s, c) => {
      const ld = calcLateDays(c.nextDueDate);
      return s + Number(c.emiAmount || 0) + ld * Number(c.lateChargePerDay || 0);
    }, 0);

    const todayStr = today.toISOString().slice(0, 10);
    const todayCollected = allPayments.filter(p => p.date === todayStr).reduce((s, p) => s + Number(p.amount || 0), 0);

    const thisMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
    const monthCollected = allPayments.filter(p => p.date && p.date.startsWith(thisMonth)).reduce((s, p) => s + Number(p.amount || 0), 0);

    return { active: active.length, total: customers.length, totalLoanAmt, totalCollected, totalPending, overdueCount: overdueList.length, todayCollected, monthCollected };
  }, [customers]);

  const recentPayments = useMemo(() => {
    return customers.flatMap(c => (c.payments || []).map(p => ({ ...p, customer: c })))
      .sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 8);
  }, [customers]);

  const overdueCustomers = useMemo(() =>
    customers.filter(c => c.status === "active" && c.nextDueDate && new Date(c.nextDueDate) < today)
      .slice(0, 8),
    [customers]);

  return (
    <div>
      <div style={S.statGrid}>
        {[
          { label: "Active Loans", value: stats.active, sub: `${stats.total} total loans`, color: "#3B82F6" },
          { label: "Total Portfolio", value: formatCurrency(stats.totalLoanAmt), sub: "Loan disbursed", color: "#8B5CF6" },
          { label: "Total Collected", value: formatCurrency(stats.totalCollected), sub: "All time", color: "#10B981" },
          { label: "Overdue Accounts", value: stats.overdueCount, sub: formatCurrency(stats.totalPending) + " pending", color: "#EF4444" },
        ].map(s => (
          <div key={s.label} style={S.statCard(s.color)}>
            <p style={S.statLabel}>{s.label}</p>
            <p style={S.statValue}>{s.value}</p>
            <p style={S.statSub}>{s.sub}</p>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 24 }}>
        {[
          { label: "Today's Collection", value: formatCurrency(stats.todayCollected), color: "#F59E0B" },
          { label: "This Month Collection", value: formatCurrency(stats.monthCollected), color: "#06B6D4" },
        ].map(s => (
          <div key={s.label} style={{ background: "#fff", borderRadius: 12, border: "1px solid #E5E7EB", padding: "16px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <p style={{ ...S.statLabel, margin: 0 }}>{s.label}</p>
            <p style={{ margin: 0, fontSize: 22, fontWeight: 700, color: s.color }}>{s.value}</p>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <div style={S.card}>
          <p style={{ ...S.sectionTitle, marginBottom: 16 }}>🔴 Overdue Accounts</p>
          {overdueCustomers.length === 0
            ? <p style={{ color: "#6B7280", fontSize: 13 }}>No overdue accounts. 🎉</p>
            : overdueCustomers.map(c => {
              const ld = calcLateDays(c.nextDueDate);
              const lc = ld * Number(c.lateChargePerDay || 0);
              return (
                <div key={c.id} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #F3F4F6" }}>
                  <div>
                    <p style={{ margin: 0, fontWeight: 600, fontSize: 13, color: "#111827" }}>{c.customerName}</p>
                    <p style={{ margin: "2px 0 0", fontSize: 11, color: "#9CA3AF" }}>{c.loanNumber} · {c.vehicleNumber}</p>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <span style={S.badge("red")}>{ld} days late</span>
                    <p style={{ margin: "4px 0 0", fontSize: 12, fontWeight: 600, color: "#DC2626" }}>{formatCurrency(Number(c.emiAmount || 0) + lc)}</p>
                  </div>
                </div>
              );
            })}
        </div>
        <div style={S.card}>
          <p style={{ ...S.sectionTitle, marginBottom: 16 }}>💳 Recent Payments</p>
          {recentPayments.length === 0
            ? <p style={{ color: "#6B7280", fontSize: 13 }}>No payments recorded yet.</p>
            : recentPayments.map(p => (
              <div key={p.id} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #F3F4F6" }}>
                <div>
                  <p style={{ margin: 0, fontWeight: 600, fontSize: 13, color: "#111827" }}>{p.customer.customerName}</p>
                  <p style={{ margin: "2px 0 0", fontSize: 11, color: "#9CA3AF" }}>{formatDate(p.date)} · {p.mode}</p>
                </div>
                <span style={{ fontWeight: 700, color: "#059669", fontSize: 14 }}>{formatCurrency(p.amount)}</span>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
};

// ── Customers List ────────────────────────────────────────────────────────────
const CustomersPage = ({ customers, onAdd, onEdit, onDelete, onBill }) => {
  const [search, setSearch] = useState("");
  const [filterYear, setFilterYear] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");

  const filtered = useMemo(() => customers.filter(c => {
    const q = search.toLowerCase();
    const matchQ = !q || c.customerName?.toLowerCase().includes(q) || c.loanNumber?.toLowerCase().includes(q)
      || c.mobile?.includes(q) || c.vehicleNumber?.toLowerCase().includes(q) || c.vehicleName?.toLowerCase().includes(q);
    const matchY = filterYear === "all" || c.financialYear === filterYear;
    const matchS = filterStatus === "all" || c.status === filterStatus;
    return matchQ && matchY && matchS;
  }), [customers, search, filterYear, filterStatus]);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <p style={{ margin: 0, fontSize: 14, color: "#6B7280" }}>{filtered.length} record{filtered.length !== 1 ? "s" : ""} found</p>
        <button style={S.btn("primary")} onClick={onAdd}>+ Add Customer File</button>
      </div>
      <div style={{ ...S.card, padding: "14px 20px" }}>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <input style={{ ...S.input, width: 280 }} value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍  Search by name, loan no, mobile, vehicle..." />
          <Select value={filterYear} onChange={e => setFilterYear(e.target.value)} options={[{ value: "all", label: "All Years" }, ...FINANCIAL_YEARS.map(y => ({ value: y, label: y }))]} />
          <Select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} options={[{ value: "all", label: "All Status" }, { value: "active", label: "Active" }, { value: "closed", label: "Closed" }, { value: "defaulted", label: "Defaulted" }]} />
        </div>
      </div>
      <div style={{ ...S.card, padding: 0, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={S.table}>
            <thead>
              <tr>
                {["Loan No.", "Customer", "Mobile", "Vehicle", "Loan Amt", "EMI", "Due Date", "Late", "Status", "Actions"].map(h => (
                  <th key={h} style={S.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan={10} style={{ ...S.td, textAlign: "center", padding: 40, color: "#9CA3AF" }}>No customers found. Add your first customer.</td></tr>
              )}
              {filtered.map(c => {
                const ld = calcLateDays(c.nextDueDate);
                return (
                  <tr key={c.id} style={{ transition: "background 0.1s" }}>
                    <td style={S.td}><span style={{ fontWeight: 700, color: "#F59E0B" }}>{c.loanNumber}</span></td>
                    <td style={S.td}>
                      <p style={{ margin: 0, fontWeight: 600, color: "#111827" }}>{c.customerName}</p>
                      <p style={{ margin: 0, fontSize: 11, color: "#9CA3AF" }}>{c.fatherName}</p>
                    </td>
                    <td style={S.td}>{c.mobile}</td>
                    <td style={S.td}>
                      <p style={{ margin: 0, fontWeight: 600 }}>{c.vehicleNumber}</p>
                      <p style={{ margin: 0, fontSize: 11, color: "#9CA3AF" }}>{c.vehicleName}</p>
                    </td>
                    <td style={S.td}>{formatCurrency(c.loanAmount)}</td>
                    <td style={S.td}>{formatCurrency(c.emiAmount)}</td>
                    <td style={S.td}><span style={{ color: ld > 0 ? "#DC2626" : "#374151" }}>{formatDate(c.nextDueDate)}</span></td>
                    <td style={S.td}>{ld > 0 ? <span style={S.badge("red")}>{ld}d</span> : <span style={S.badge("green")}>On time</span>}</td>
                    <td style={S.td}>
                      <span style={S.badge(c.status === "active" ? "green" : c.status === "defaulted" ? "red" : "")}>
                        {c.status}
                      </span>
                    </td>
                    <td style={S.td}>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button style={S.btnSm("success")} onClick={() => onBill(c)}>💳 Bill</button>
                        <button style={S.btnSm()} onClick={() => onEdit(c)}>✏️</button>
                        <button style={S.btnSm("danger")} onClick={() => { if (window.confirm("Delete this customer?")) onDelete(c.id); }}>🗑</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ── Billing Page ──────────────────────────────────────────────────────────────
const BillingPage = ({ customers, onUpdateCustomer, currentUser }) => {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [showPayModal, setShowPayModal] = useState(false);
  const [showReceipt, setShowReceipt] = useState(null);

  const results = useMemo(() => {
    const q = search.toLowerCase();
    if (!q) return [];
    return customers.filter(c =>
      c.customerName?.toLowerCase().includes(q) || c.loanNumber?.toLowerCase().includes(q)
      || c.mobile?.includes(q) || c.vehicleNumber?.toLowerCase().includes(q)
    ).slice(0, 10);
  }, [customers, search]);

  const handlePayment = (payment) => {
    const updated = { ...selected, payments: [...(selected.payments || []), payment] };
    onUpdateCustomer(updated);
    setSelected(updated);
    setShowPayModal(false);
    setShowReceipt(payment);
  };

  const ld = selected ? calcLateDays(selected.nextDueDate) : 0;
  const lc = selected ? ld * Number(selected.lateChargePerDay || 0) : 0;
  const totalDue = selected ? Number(selected.emiAmount || 0) + lc : 0;
  const totalPaid = selected ? (selected.payments || []).reduce((s, p) => s + Number(p.amount || 0), 0) : 0;

  return (
    <div>
      <div style={S.card}>
        <p style={S.sectionTitle}>Search Customer</p>
        <input style={{ ...S.input, width: 400 }} value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍  Loan number, name, mobile, vehicle..." autoFocus />
        {results.length > 0 && (
          <div style={{ marginTop: 12, border: "1px solid #E5E7EB", borderRadius: 10, overflow: "hidden" }}>
            {results.map(c => (
              <div key={c.id} onClick={() => { setSelected(c); setSearch(""); }}
                style={{ padding: "12px 16px", cursor: "pointer", borderBottom: "1px solid #F3F4F6", display: "flex", justifyContent: "space-between", alignItems: "center" }}
                onMouseEnter={e => e.currentTarget.style.background = "#F9FAFB"}
                onMouseLeave={e => e.currentTarget.style.background = "#fff"}>
                <div>
                  <p style={{ margin: 0, fontWeight: 600, color: "#111827" }}>{c.customerName} <span style={{ color: "#F59E0B", fontSize: 13 }}>#{c.loanNumber}</span></p>
                  <p style={{ margin: 0, fontSize: 12, color: "#9CA3AF" }}>{c.mobile} · {c.vehicleNumber} — {c.vehicleName}</p>
                </div>
                <span style={S.badge(c.status === "active" ? "green" : "red")}>{c.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {selected && (
        <>
          <div style={S.card}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>{selected.customerName}</h2>
                <p style={{ margin: "4px 0 0", color: "#6B7280", fontSize: 14 }}>{selected.loanNumber} · {selected.mobile} · {selected.vehicleNumber} — {selected.vehicleName}</p>
                <p style={{ margin: "2px 0 0", color: "#9CA3AF", fontSize: 13 }}>{selected.address}</p>
              </div>
              <button style={S.btn("primary")} onClick={() => setShowPayModal(true)}>💳 Record Payment</button>
            </div>
            <hr style={S.divider} />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 16 }}>
              {[
                { label: "Loan Amount", val: formatCurrency(selected.loanAmount), color: "#3B82F6" },
                { label: "EMI Amount", val: formatCurrency(selected.emiAmount), color: "#8B5CF6" },
                { label: "Total Collected", val: formatCurrency(totalPaid), color: "#10B981" },
                { label: "Current Due", val: formatCurrency(totalDue), color: "#F59E0B" },
                { label: "Late Charge", val: formatCurrency(lc), color: ld > 0 ? "#EF4444" : "#6B7280" },
              ].map(s => (
                <div key={s.label} style={S.statCard(s.color)}>
                  <p style={S.statLabel}>{s.label}</p>
                  <p style={{ ...S.statValue, fontSize: 18, color: s.color }}>{s.val}</p>
                  {s.label === "Current Due" && ld > 0 && <p style={S.statSub}>{ld} days overdue</p>}
                </div>
              ))}
            </div>
          </div>

          <div style={S.card}>
            <p style={{ ...S.sectionTitle, marginBottom: 16 }}>Payment History</p>
            {(!selected.payments || selected.payments.length === 0)
              ? <p style={{ color: "#9CA3AF", fontSize: 14 }}>No payments recorded for this customer.</p>
              : (
                <table style={S.table}>
                  <thead><tr>{["#", "Date", "Amount", "Mode", "EMI", "Late Days", "Late Charge", "Collector", "Remarks", "Receipt"].map(h => <th key={h} style={S.th}>{h}</th>)}</tr></thead>
                  <tbody>
                    {[...selected.payments].reverse().map((p, i) => (
                      <tr key={p.id}>
                        <td style={S.td}>{selected.payments.length - i}</td>
                        <td style={S.td}>{formatDate(p.date)}</td>
                        <td style={{ ...S.td, fontWeight: 700, color: "#059669" }}>{formatCurrency(p.amount)}</td>
                        <td style={S.td}><span style={S.badge("")}>{p.mode}</span></td>
                        <td style={S.td}>{formatCurrency(p.emiAmount)}</td>
                        <td style={S.td}>{p.lateDays > 0 ? <span style={S.badge("red")}>{p.lateDays}d</span> : <span style={S.badge("green")}>0</span>}</td>
                        <td style={S.td}>{formatCurrency(p.lateCharge)}</td>
                        <td style={S.td}>{p.collector}</td>
                        <td style={S.td}>{p.remarks || "—"}</td>
                        <td style={S.td}><button style={S.btnSm("primary")} onClick={() => setShowReceipt(p)}>🧾</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )
            }
          </div>
        </>
      )}

      {showPayModal && <PaymentModal customer={selected} staffName={currentUser.name} onSave={handlePayment} onClose={() => setShowPayModal(false)} />}
      {showReceipt && <ReceiptModal customer={selected} payment={showReceipt} onClose={() => setShowReceipt(null)} />}
    </div>
  );
};

// ── Reports ───────────────────────────────────────────────────────────────────
const ReportsPage = ({ customers }) => {
  const [fy, setFy] = useState("2026-2027");

  const fyCustomers = customers.filter(c => c.financialYear === fy);
  const allPayments = customers.flatMap(c => (c.payments || []).map(p => ({ ...p, customer: c })));
  const fyPayments = allPayments.filter(p => {
    if (!p.date) return false;
    const y = new Date(p.date).getFullYear();
    const fy1 = parseInt(fy.split("-")[0]);
    const d = new Date(p.date);
    return (d.getFullYear() === fy1 && d.getMonth() >= 3) || (d.getFullYear() === fy1 + 1 && d.getMonth() < 3);
  });

  const totalLoan = fyCustomers.reduce((s, c) => s + Number(c.loanAmount || 0), 0);
  const totalCollected = fyPayments.reduce((s, p) => s + Number(p.amount || 0), 0);
  const totalLateFees = fyPayments.reduce((s, p) => s + Number(p.lateCharge || 0), 0);
  const estimatedInterest = totalLoan * (fyCustomers.length > 0 ? Number(fyCustomers[0].interestRate || 18) / 100 : 0.18);

  const monthlyData = useMemo(() => {
    const months = {};
    fyPayments.forEach(p => {
      const key = p.date ? p.date.slice(0, 7) : "unknown";
      if (!months[key]) months[key] = 0;
      months[key] += Number(p.amount || 0);
    });
    return Object.entries(months).sort((a, b) => a[0].localeCompare(b[0])).slice(-6);
  }, [fyPayments]);

  const maxMonth = Math.max(...monthlyData.map(m => m[1]), 1);

  return (
    <div>
      <div style={{ display: "flex", gap: 12, marginBottom: 20, alignItems: "center" }}>
        <label style={{ ...S.label, margin: 0 }}>Financial Year:</label>
        <Select value={fy} onChange={e => setFy(e.target.value)} options={FINANCIAL_YEARS} />
      </div>
      <div style={S.statGrid}>
        {[
          { label: "Total Customers", value: fyCustomers.length, color: "#3B82F6" },
          { label: "Portfolio Size", value: formatCurrency(totalLoan), color: "#8B5CF6" },
          { label: "Total Collected", value: formatCurrency(totalCollected), color: "#10B981" },
          { label: "Late Charges", value: formatCurrency(totalLateFees), color: "#EF4444" },
        ].map(s => (
          <div key={s.label} style={S.statCard(s.color)}>
            <p style={S.statLabel}>{s.label}</p>
            <p style={{ ...S.statValue, fontSize: 20 }}>{s.value}</p>
          </div>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <div style={S.card}>
          <p style={S.sectionTitle}>Monthly Collection Trend</p>
          {monthlyData.length === 0
            ? <p style={{ color: "#9CA3AF", fontSize: 13 }}>No data for this period.</p>
            : monthlyData.map(([month, amt]) => (
              <div key={month} style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                <span style={{ fontSize: 12, color: "#6B7280", width: 60, flexShrink: 0 }}>{month}</span>
                <div style={{ flex: 1, background: "#F3F4F6", borderRadius: 4, height: 20, overflow: "hidden" }}>
                  <div style={{ width: `${(amt / maxMonth) * 100}%`, background: "#F59E0B", height: "100%", borderRadius: 4, transition: "width 0.5s" }} />
                </div>
                <span style={{ fontSize: 12, fontWeight: 600, color: "#111827", width: 80, textAlign: "right", flexShrink: 0 }}>{formatCurrency(amt)}</span>
              </div>
            ))}
        </div>
        <div style={S.card}>
          <p style={S.sectionTitle}>Loan Status Breakdown</p>
          {["active", "closed", "defaulted"].map(st => {
            const count = fyCustomers.filter(c => c.status === st).length;
            const pct = fyCustomers.length ? Math.round((count / fyCustomers.length) * 100) : 0;
            return (
              <div key={st} style={{ marginBottom: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span style={{ ...S.badge(st === "active" ? "green" : st === "defaulted" ? "red" : "") }}>{st}</span>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{count} ({pct}%)</span>
                </div>
                <div style={{ background: "#F3F4F6", borderRadius: 4, height: 8 }}>
                  <div style={{ width: `${pct}%`, background: st === "active" ? "#10B981" : st === "defaulted" ? "#EF4444" : "#6B7280", height: "100%", borderRadius: 4 }} />
                </div>
              </div>
            );
          })}
          <hr style={S.divider} />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
            <span style={{ color: "#6B7280" }}>Est. Annual Interest Income</span>
            <span style={{ fontWeight: 700, color: "#059669" }}>{formatCurrency(estimatedInterest)}</span>
          </div>
        </div>
      </div>
      {/* All Payments Table */}
      <div style={{ ...S.card, marginTop: 0 }}>
        <p style={S.sectionTitle}>All Transactions — {fy}</p>
        {fyPayments.length === 0
          ? <p style={{ color: "#9CA3AF", fontSize: 13 }}>No transactions found.</p>
          : (
            <div style={{ overflowX: "auto" }}>
              <table style={S.table}>
                <thead><tr>{["Date", "Customer", "Loan No.", "Amount", "Mode", "Late Days", "Late Charge", "Collector"].map(h => <th key={h} style={S.th}>{h}</th>)}</tr></thead>
                <tbody>
                  {[...fyPayments].sort((a, b) => new Date(b.date) - new Date(a.date)).map(p => (
                    <tr key={p.id}>
                      <td style={S.td}>{formatDate(p.date)}</td>
                      <td style={{ ...S.td, fontWeight: 600 }}>{p.customer.customerName}</td>
                      <td style={{ ...S.td, color: "#F59E0B", fontWeight: 700 }}>{p.customer.loanNumber}</td>
                      <td style={{ ...S.td, fontWeight: 700, color: "#059669" }}>{formatCurrency(p.amount)}</td>
                      <td style={S.td}><span style={S.badge("")}>{p.mode}</span></td>
                      <td style={S.td}>{p.lateDays > 0 ? <span style={S.badge("red")}>{p.lateDays}d</span> : "—"}</td>
                      <td style={S.td}>{p.lateCharge > 0 ? formatCurrency(p.lateCharge) : "—"}</td>
                      <td style={S.td}>{p.collector}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        }
      </div>
    </div>
  );
};

// ── Settings ──────────────────────────────────────────────────────────────────
const SettingsPage = ({ customers, onRestore }) => {
  const [importText, setImportText] = useState("");
  const [msg, setMsg] = useState("");

  const exportData = () => {
    const data = JSON.stringify({ customers, exportedAt: new Date().toISOString(), version: "1.0" }, null, 2);
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url;
    a.download = `projectfree-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setMsg("✅ Backup exported successfully!");
    setTimeout(() => setMsg(""), 3000);
  };

  const importData = () => {
    try {
      const parsed = JSON.parse(importText);
      if (!parsed.customers) { setMsg("❌ Invalid backup file format."); return; }
      if (window.confirm(`Import ${parsed.customers.length} records? This will merge with existing data.`)) {
        onRestore(parsed.customers);
        setImportText("");
        setMsg("✅ Data imported successfully!");
        setTimeout(() => setMsg(""), 3000);
      }
    } catch {
      setMsg("❌ Invalid JSON format.");
    }
  };

  return (
    <div>
      {msg && <div style={{ background: msg.startsWith("✅") ? "#D1FAE5" : "#FEE2E2", color: msg.startsWith("✅") ? "#065F46" : "#991B1B", padding: "12px 18px", borderRadius: 10, marginBottom: 20, fontWeight: 600, fontSize: 14 }}>{msg}</div>}
      <div style={S.card}>
        <p style={S.sectionTitle}>💾 Backup & Restore</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
          <div>
            <h3 style={{ margin: "0 0 10px", fontSize: 15, fontWeight: 600 }}>Export Backup</h3>
            <p style={{ fontSize: 13, color: "#6B7280", marginBottom: 14 }}>Export all customer records and payment history as a JSON file. Store this file safely.</p>
            <p style={{ fontSize: 13, color: "#374151", marginBottom: 16 }}><strong>{customers.length}</strong> customers · <strong>{customers.reduce((s, c) => s + (c.payments?.length || 0), 0)}</strong> payments</p>
            <button style={S.btn("primary")} onClick={exportData}>📤 Export Backup</button>
          </div>
          <div>
            <h3 style={{ margin: "0 0 10px", fontSize: 15, fontWeight: 600 }}>Import Backup</h3>
            <p style={{ fontSize: 13, color: "#6B7280", marginBottom: 14 }}>Paste the JSON content from a backup file below to restore data.</p>
            <textarea style={{ ...S.input, height: 100, resize: "vertical", marginBottom: 12 }} value={importText} onChange={e => setImportText(e.target.value)} placeholder="Paste JSON backup content here..." />
            <button style={S.btn("success")} onClick={importData} disabled={!importText}>📥 Import Data</button>
          </div>
        </div>
      </div>
      <div style={S.card}>
        <p style={S.sectionTitle}>ℹ️ System Info</p>
        <div style={S.grid2}>
          {[
            ["Application", "ProjectFree — Vehicle Finance Management"],
            ["Version", "2.0.0 Production"],
            ["Build", "React + Vite + Electron"],
            ["Database", "Persistent Cloud Storage"],
            ["Total Customers", customers.length],
            ["Total Payments", customers.reduce((s, c) => s + (c.payments?.length || 0), 0)],
            ["Total Portfolio", formatCurrency(customers.reduce((s, c) => s + Number(c.loanAmount || 0), 0))],
            ["Total Collected", formatCurrency(customers.flatMap(c => c.payments || []).reduce((s, p) => s + Number(p.amount || 0), 0))],
          ].map(([k, v]) => (
            <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #F3F4F6" }}>
              <span style={{ fontSize: 13, color: "#6B7280" }}>{k}</span>
              <span style={{ fontSize: 13, fontWeight: 600, color: "#111827" }}>{v}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ── Navigation Items ──────────────────────────────────────────────────────────
const NAV = [
  { id: "dashboard", label: "Dashboard", icon: "📊", section: "main" },
  { id: "customers", label: "Customers", icon: "👥", section: "main" },
  { id: "billing", label: "Billing & Collection", icon: "💳", section: "main" },
  { id: "reports", label: "Reports", icon: "📈", section: "reports" },
  { id: "settings", label: "Settings & Backup", icon: "⚙️", section: "system" },
];

const PAGE_TITLES = { dashboard: "Dashboard", customers: "Customer Management", billing: "Billing & Collection", reports: "Reports", settings: "Settings & Backup" };

// ── App Root ──────────────────────────────────────────────────────────────────
export default function App() {
  const [user, setUser] = useState(null);
  const [page, setPage] = useState("dashboard");
  const [customers, setCustomers] = useState([]);
  const [customerModal, setCustomerModal] = useState(null); // null | "new" | customer obj
  const [billingTarget, setBillingTarget] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const { load, save } = useStorage();

  useEffect(() => {
    load("pf_customers").then(data => {
      if (data) setCustomers(data);
      setLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (loaded) save("pf_customers", customers);
  }, [customers, loaded]);

  const saveCustomer = (c) => {
    setCustomers(prev => {
      const idx = prev.findIndex(x => x.id === c.id);
      if (idx >= 0) { const n = [...prev]; n[idx] = c; return n; }
      return [...prev, c];
    });
    setCustomerModal(null);
  };

  const deleteCustomer = (id) => setCustomers(prev => prev.filter(c => c.id !== id));

  const updateCustomer = (c) => setCustomers(prev => { const n = [...prev]; const i = n.findIndex(x => x.id === c.id); if (i >= 0) n[i] = c; return n; });

  const restoreData = (imported) => {
    const merged = [...customers];
    imported.forEach(ic => { if (!merged.find(c => c.id === ic.id)) merged.push(ic); });
    setCustomers(merged);
  };

  const handleBill = (c) => { setBillingTarget(c); setPage("billing"); };

  if (!user) return <LoginScreen onLogin={setUser} />;

  const sections = [
    { key: "main", label: "Main" },
    { key: "reports", label: "Analytics" },
    { key: "system", label: "System" },
  ];

  return (
    <>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
      <div style={S.app}>
        {/* Sidebar */}
        <aside style={S.sidebar}>
          <div style={S.sidebarHeader}>
            <p style={S.logo}>ProjectFree</p>
            <p style={S.logoSub}>Vehicle Finance System</p>
          </div>
          {sections.map(sec => (
            <div key={sec.key} style={S.navSection}>
              <p style={S.navLabel}>{sec.label}</p>
              {NAV.filter(n => n.section === sec.key).map(n => (
                <button key={n.id} style={S.navBtn(page === n.id)} onClick={() => setPage(n.id)}>
                  <span>{n.icon}</span> {n.label}
                </button>
              ))}
            </div>
          ))}
          <div style={{ marginTop: "auto", padding: "16px", borderTop: "1px solid rgba(255,255,255,0.07)" }}>
            <p style={{ color: "rgba(255,255,255,0.5)", fontSize: 12, margin: "0 0 4px" }}>{user.name}</p>
            <p style={{ color: "rgba(255,255,255,0.25)", fontSize: 11, margin: "0 0 10px" }}>{user.role === "admin" ? "Administrator" : "Finance Staff"}</p>
            <button style={{ ...S.btnSm("danger"), width: "100%", padding: "8px" }} onClick={() => setUser(null)}>Sign Out</button>
          </div>
        </aside>

        {/* Main */}
        <main style={S.main}>
          <header style={S.topbar}>
            <h1 style={S.pageTitle}>{PAGE_TITLES[page]}</h1>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <span style={{ fontSize: 12, color: "#6B7280" }}>{new Date().toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</span>
              <span style={{ ...S.badge(user.role === "admin" ? "amber" : "green"), textTransform: "capitalize" }}>{user.role}</span>
            </div>
          </header>
          <div style={S.content}>
            {page === "dashboard" && <Dashboard customers={customers} />}
            {page === "customers" && (
              <CustomersPage customers={customers}
                onAdd={() => setCustomerModal("new")}
                onEdit={c => setCustomerModal(c)}
                onDelete={deleteCustomer}
                onBill={handleBill}
              />
            )}
            {page === "billing" && <BillingPage customers={customers} onUpdateCustomer={updateCustomer} currentUser={user} />}
            {page === "reports" && <ReportsPage customers={customers} />}
            {page === "settings" && <SettingsPage customers={customers} onRestore={restoreData} />}
          </div>
        </main>
      </div>

      {customerModal && (
        <CustomerModal
          customer={customerModal === "new" ? null : customerModal}
          onSave={saveCustomer}
          onClose={() => setCustomerModal(null)}
        />
      )}
    </>
  );
}