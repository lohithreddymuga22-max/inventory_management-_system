"use client";

import React, { useEffect, useState } from "react";

interface UserAccount {
  id: number;
  username: string;
  fullName: string;
  password: string;
  role: string;
}

interface ProductItem {
  id: number;
  sku: string;
  name: string;
  category: string;
  unit: string;
  price: number;
  stock: number;
  reorder: number;
}

interface CustomerItem {
  id: number;
  name: string;
  contact: string;
  phone: string;
  city: string;
  gstin: string;
  credit: number;
}

interface OrderItem {
  id: number;
  orderNo: string;
  customer: string;
  productName: string;
  qty: number;
  taxable: number;
  gst: number;
  total: number;
  status: "Confirmed" | "Dispatched" | "Delivered";
}

interface InvoiceItem {
  id: number;
  invNo: string;
  orderNo: string;
  customer: string;
  productName: string;
  qty: number;
  taxable: number;
  gst: number;
  total: number;
  status: "Pending" | "Paid";
}

interface ErpState {
  settings: {
    companyName: string;
    gstRate: number;
    autoInvoice: boolean;
    darkMode: boolean;
  };
  users: UserAccount[];
  products: ProductItem[];
  customers: CustomerItem[];
  suppliers: string[];
  orders: OrderItem[];
  invoices: InvoiceItem[];
}

const STORAGE_KEY = "hanuman_enterprises_nextjs_v1";

const INITIAL_STATE: ErpState = {
  settings: {
    companyName: "Hanuman Enterprises",
    gstRate: 18,
    autoInvoice: true,
    darkMode: false,
  },
  users: [
    {
      id: 1,
      username: "admin",
      fullName: "Administrator",
      password: "123",
      role: "Administrator",
    },
  ],
  products: [
    { id: 1, sku: "STL-TMT-12", name: "Fe-550D TMT Steel Bar 12mm", category: "Steel", unit: "MT", price: 54000, stock: 14, reorder: 25 },
    { id: 2, sku: "CEM-OPC-43", name: "OPC 43 Grade Cement (50kg Bags)", category: "Cement", unit: "MT", price: 6800, stock: 18, reorder: 30 },
    { id: 3, sku: "CEM-PPC-53", name: "PPC Pozzolana Cement Bulk", category: "Cement", unit: "MT", price: 7100, stock: 68, reorder: 25 },
    { id: 4, sku: "STL-ANG-65", name: "Structural Steel Angle 65x65x6mm", category: "Steel", unit: "MT", price: 56500, stock: 5, reorder: 12 },
    { id: 5, sku: "AGG-20MM-01", name: "Crushed Stone Aggregate 20mm", category: "Aggregates", unit: "MT", price: 1350, stock: 210, reorder: 60 },
  ],
  customers: [
    { id: 1, name: "Apex Infra Builders", contact: "Rohan Nair", phone: "9800000001", city: "Bengaluru", gstin: "29AABCA1234F1Z5", credit: 1500000 },
    { id: 2, name: "Deccan Metro Contractors", contact: "Meera Kulkarni", phone: "9800000002", city: "Hyderabad", gstin: "36AABCD5678G1Z2", credit: 2000000 },
    { id: 3, name: "Kaveri Constructions", contact: "Vikram Shetty", phone: "9800000003", city: "Mysuru", gstin: "29AABCK9012H1Z8", credit: 900000 },
  ],
  suppliers: ["Vindhya Steel Mills Ltd.", "Nandi Cement Works", "JSW Steel Authorized Yard"],
  orders: [],
  invoices: [],
};

type SectionKey = "dashboard" | "inventory" | "orders" | "billing" | "settings";

export default function HanumanErpPage() {
  const [state, setState] = useState<ErpState>(INITIAL_STATE);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [section, setSection] = useState<SectionKey>("dashboard");
  const [toastMsg, setToastMsg] = useState<string>("");
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceItem | null>(null);

  // Login form
  const [loginUser, setLoginUser] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [loginError, setLoginError] = useState("");

  // New Product form
  const [newProdName, setNewProdName] = useState("");
  const [newSku, setNewSku] = useState("");
  const [newCategory, setNewCategory] = useState("Steel");
  const [newPrice, setNewPrice] = useState("");
  const [newStock, setNewStock] = useState("20");
  const [newReorder, setNewReorder] = useState("10");

  // Quick Stock-In form
  const [stockInProdId, setStockInProdId] = useState<number>(1);
  const [stockInSupplier, setStockInSupplier] = useState(INITIAL_STATE.suppliers[0]);
  const [stockInQty, setStockInQty] = useState("25");

  // Billing / Order form
  const [ordCustomer, setOrdCustomer] = useState(INITIAL_STATE.customers[0].name);
  const [ordProductId, setOrdProductId] = useState<number>(1);
  const [ordQty, setOrdQty] = useState("2");

  // Add Customer form
  const [newCustName, setNewCustName] = useState("");
  const [newCustContact, setNewCustContact] = useState("");
  const [newCustPhone, setNewCustPhone] = useState("");
  const [newCustCity, setNewCustCity] = useState("Bengaluru");
  const [newCustGst, setNewCustGst] = useState("");
  const [newCustCredit, setNewCustCredit] = useState("1500000");

  // Settings & User Management
  const [companyInput, setCompanyInput] = useState(INITIAL_STATE.settings.companyName);
  const [gstInput, setGstInput] = useState(String(INITIAL_STATE.settings.gstRate));
  const [pwdUsername, setPwdUsername] = useState("admin");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [addUsername, setAddUsername] = useState("");
  const [addFullName, setAddFullName] = useState("");
  const [addUserRole, setAddUserRole] = useState("Administrator");
  const [addUserPass, setAddUserPass] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed: ErpState = JSON.parse(saved);
        setState(parsed);
        setCompanyInput(parsed.settings.companyName || "Hanuman Enterprises");
        setGstInput(String(parsed.settings.gstRate || 18));
        if (parsed.products.length) {
          setStockInProdId(parsed.products[0].id);
          setOrdProductId(parsed.products[0].id);
        }
        if (parsed.customers.length) {
          setOrdCustomer(parsed.customers[0].name);
        }
        document.body.classList.toggle("dark-mode", Boolean(parsed.settings.darkMode));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  function saveState(next: ErpState) {
    setState(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }

  function showToast(msg: string) {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? "" : prev));
    }, 3200);
  }

  function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    const u = loginUser.trim().toLowerCase();
    const p = loginPass.trim();
    const found = state.users.find((acc) => acc.username.toLowerCase() === u && acc.password === p);
    if (!found) {
      setLoginError("Invalid username or password.");
      return;
    }
    setLoginError("");
    setCurrentUser(found);
    setPwdUsername(found.username);
  }

  function handleLogout() {
    setCurrentUser(null);
    setLoginPass("");
  }

  function resetStockOnly() {
    const updated: ErpState = {
      ...state,
      products: state.products.map((p) => ({ ...p, stock: 0 })),
    };
    saveState(updated);
    showToast("Stock reset to 0. All GST invoices, bills, product names, and customer names remain saved.");
  }

  function toggleDarkMode(enabled: boolean) {
    document.body.classList.toggle("dark-mode", enabled);
    saveState({
      ...state,
      settings: { ...state.settings, darkMode: enabled },
    });
  }

  function savePreferences() {
    const cleanCompany = companyInput.trim() || "Hanuman Enterprises";
    const cleanGst = Number(gstInput) || 18;
    saveState({
      ...state,
      settings: {
        ...state.settings,
        companyName: cleanCompany,
        gstRate: cleanGst,
      },
    });
    showToast("Workspace settings saved.");
  }

  function handleAddProduct() {
    const name = newProdName.trim();
    const price = Number(newPrice);
    const stock = Number(newStock);
    const reorder = Number(newReorder) || 10;
    if (!name || price <= 0 || stock < 0) {
      showToast("Please enter a valid Product Name and Rate per MT.");
      return;
    }
    const nextId = state.products.length ? Math.max(...state.products.map((p) => p.id)) + 1 : 1;
    const sku = newSku.trim().toUpperCase() || `${newCategory.slice(0, 3).toUpperCase()}-PRD-${100 + nextId}`;
    const created: ProductItem = {
      id: nextId,
      sku,
      name,
      category: newCategory,
      unit: "MT",
      price,
      stock,
      reorder,
    };
    saveState({
      ...state,
      products: [...state.products, created],
    });
    setOrdProductId(nextId);
    setStockInProdId(nextId);
    setNewProdName("");
    setNewSku("");
    setNewPrice("");
    showToast(`'${name}' saved to stock and ready in Billing dropdown!`);
  }

  function handleQuickStockIn() {
    const qty = Number(stockInQty);
    if (qty <= 0) {
      showToast("Enter a valid incoming quantity.");
      return;
    }
    const target = state.products.find((p) => p.id === stockInProdId);
    if (!target) return;
    const nextStock = +(target.stock + qty).toFixed(2);
    saveState({
      ...state,
      products: state.products.map((p) => (p.id === stockInProdId ? { ...p, stock: nextStock } : p)),
    });
    showToast(`Added +${qty} MT (${stockInSupplier}) to '${target.name}'. Stock: ${nextStock} MT.`);
  }

  function handleAddCustomer() {
    const name = newCustName.trim();
    if (!name) {
      showToast("Please enter a Customer / Builder Name.");
      return;
    }
    const nextId = state.customers.length ? Math.max(...state.customers.map((c) => c.id)) + 1 : 1;
    saveState({
      ...state,
      customers: [
        ...state.customers,
        {
          id: nextId,
          name,
          contact: newCustContact.trim(),
          phone: newCustPhone.trim(),
          city: newCustCity.trim() || "Bengaluru",
          gstin: newCustGst.trim().toUpperCase(),
          credit: Number(newCustCredit) || 0,
        },
      ],
    });
    setOrdCustomer(name);
    setNewCustName("");
    setNewCustContact("");
    setNewCustPhone("");
    setNewCustGst("");
    showToast(`Customer '${name}' saved and available in Billing dropdown!`);
  }

  function handleDeleteCustomer(id: number) {
    saveState({
      ...state,
      customers: state.customers.filter((c) => c.id !== id),
    });
    showToast("Customer removed from directory.");
  }

  function handleCreateOrder() {
    const qty = Number(ordQty);
    const prod = state.products.find((p) => p.id === ordProductId);
    if (!ordCustomer) {
      showToast("Please select or add a customer first.");
      return;
    }
    if (!prod) {
      showToast("Please select a valid product.");
      return;
    }
    if (qty <= 0 || prod.stock < qty) {
      showToast(`Insufficient stock for '${prod.name}' (Available: ${prod.stock} MT).`);
      return;
    }

    const gstRate = (state.settings.gstRate || 18) / 100;
    const taxable = Math.round(prod.price * qty);
    const gst = Math.round(taxable * gstRate);
    const total = taxable + gst;

    const ordSeq = 100 + state.orders.length + 1;
    const invSeq = 500 + state.invoices.length + 1;
    const orderNo = `ORD-2026-${ordSeq}`;
    const invNo = `GST-INV-${invSeq}`;

    const newOrder: OrderItem = {
      id: ordSeq,
      orderNo,
      customer: ordCustomer,
      productName: prod.name,
      qty,
      taxable,
      gst,
      total,
      status: "Confirmed",
    };

    const newInvoice: InvoiceItem = {
      id: invSeq,
      invNo,
      orderNo,
      customer: ordCustomer,
      productName: prod.name,
      qty,
      taxable,
      gst,
      total,
      status: "Pending",
    };

    saveState({
      ...state,
      products: state.products.map((p) =>
        p.id === prod.id ? { ...p, stock: +(p.stock - qty).toFixed(2) } : p
      ),
      orders: [newOrder, ...state.orders],
      invoices: state.settings.autoInvoice ? [newInvoice, ...state.invoices] : state.invoices,
    });

    showToast(`Bill ${invNo} generated for ${ordCustomer} — ${prod.name} (${qty} MT)!`);
  }

  function advanceOrder(orderId: number, status: OrderItem["status"]) {
    saveState({
      ...state,
      orders: state.orders.map((o) => (o.id === orderId ? { ...o, status } : o)),
    });
    showToast(`Order updated to ${status}.`);
  }

  function settleInvoice(invId: number) {
    saveState({
      ...state,
      invoices: state.invoices.map((inv) => (inv.id === invId ? { ...inv, status: "Paid" } : inv)),
    });
    showToast("Invoice marked as Paid.");
  }

  function handleUpdatePassword() {
    if (!currentUser) return;
    if (currentUser.role !== "Administrator" && currentUser.username !== pwdUsername) {
      showToast("Only Administrators can change another user's password.");
      return;
    }
    if (newPassword.trim().length < 3) {
      showToast("Password must be at least 3 characters.");
      return;
    }
    if (newPassword.trim() !== confirmPassword.trim()) {
      showToast("Passwords do not match.");
      return;
    }
    saveState({
      ...state,
      users: state.users.map((u) =>
        u.username === pwdUsername ? { ...u, password: newPassword.trim() } : u
      ),
    });
    setNewPassword("");
    setConfirmPassword("");
    showToast(`Password updated for '${pwdUsername}'.`);
  }

  function handleAddUser() {
    if (!currentUser || currentUser.role !== "Administrator") {
      showToast("Only Administrators can add new users.");
      return;
    }
    const cleanU = addUsername.trim().toLowerCase();
    const cleanName = addFullName.trim();
    const cleanPass = addUserPass.trim();
    if (!cleanU || !cleanName || cleanPass.length < 3) {
      showToast("Please fill username, full name, and a password (min 3 chars).");
      return;
    }
    if (state.users.some((u) => u.username.toLowerCase() === cleanU)) {
      showToast("Username already exists.");
      return;
    }
    const nextId = state.users.length ? Math.max(...state.users.map((u) => u.id)) + 1 : 1;
    saveState({
      ...state,
      users: [
        ...state.users,
        { id: nextId, username: cleanU, fullName: cleanName, password: cleanPass, role: addUserRole },
      ],
    });
    setAddUsername("");
    setAddFullName("");
    setAddUserPass("");
    showToast(`User '${cleanU}' created.`);
  }

  function handleDeleteUser(id: number) {
    if (!currentUser || currentUser.role !== "Administrator") {
      showToast("Only Administrators can remove users.");
      return;
    }
    saveState({
      ...state,
      users: state.users.filter((u) => u.id !== id || u.username === "admin"),
    });
    showToast("User removed.");
  }

  if (!currentUser) {
    return (
      <section className="login-screen">
        <div className="login-hero">
          <div className="brand-mark">
            <div className="brand-icon">H</div>
            <span>{state.settings.companyName || "Hanuman Enterprises"}</span>
          </div>
          <div className="hero-copy">
            <h1>Steel &amp; Cement Inventory, Billing &amp; Order Management.</h1>
            <p>
              Add your steel and cement products once to stock-in, save your customers, and generate bills from saved dropdowns with zero re-typing.
            </p>
          </div>
          <div className="hero-stats">
            <div>
              <strong>Stock-In</strong>
              <span>One-Time Product Setup</span>
            </div>
            <div>
              <strong>Customers</strong>
              <span>Saved Party Directory</span>
            </div>
            <div>
              <strong>1-Click Bill</strong>
              <span>Auto Dropdown &amp; GST</span>
            </div>
          </div>
        </div>

        <div className="login-form-side">
          <div className="login-box">
            <h2>Sign in to {state.settings.companyName || "Hanuman Enterprises"}</h2>
            <p className="sub">Enter your authorized workspace credentials to continue.</p>

            {loginError && <div className="error-text">{loginError}</div>}

            <form onSubmit={handleLogin}>
              <label htmlFor="username">Username</label>
              <input
                id="username"
                type="text"
                placeholder="Enter username"
                value={loginUser}
                onChange={(e) => setLoginUser(e.target.value)}
                required
              />

              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                placeholder="••••••••"
                value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
                required
              />

              <button type="submit" className="btn-primary" style={{ width: "100%", padding: "12px" }}>
                Sign In
              </button>
            </form>
          </div>
        </div>
      </section>
    );
  }

  const lowStockCount = state.products.filter((p) => p.stock <= p.reorder).length;
  const totalBilled = state.invoices.reduce((sum, i) => sum + i.total, 0);
  const unpaidAmount = state.invoices.filter((i) => i.status !== "Paid").reduce((sum, i) => sum + i.total, 0);
  const activeOrdersCount = state.orders.filter((o) => o.status !== "Delivered").length;

  const selectedOrderProd = state.products.find((p) => p.id === ordProductId) || state.products[0];
  const previewQty = Number(ordQty) || 0;
  const previewTaxable = selectedOrderProd ? Math.round(selectedOrderProd.price * previewQty) : 0;
  const previewGst = Math.round(previewTaxable * ((state.settings.gstRate || 18) / 100));
  const previewTotal = previewTaxable + previewGst;

  const titles: Record<SectionKey, string> = {
    dashboard: "Executive Overview",
    inventory: "Inventory & Stock-In",
    orders: "Create Bill & Customer Directory",
    billing: "GST Invoices & Receivables",
    settings: "Settings, Theme & User Management",
  };

  return (
    <section className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-icon">H</div>
          <div>
            <h2>{state.settings.companyName || "Hanuman Enterprises"}</h2>
            <small>Steel &amp; Cement ERP</small>
          </div>
        </div>

        <button className={`nav-item ${section === "dashboard" ? "active" : ""}`} onClick={() => setSection("dashboard")}>
          Executive Overview
        </button>
        <button className={`nav-item ${section === "inventory" ? "active" : ""}`} onClick={() => setSection("inventory")}>
          Inventory &amp; Stock-In
        </button>
        <button className={`nav-item ${section === "orders" ? "active" : ""}`} onClick={() => setSection("orders")}>
          Create Bill &amp; Customers
        </button>
        <button className={`nav-item ${section === "billing" ? "active" : ""}`} onClick={() => setSection("billing")}>
          GST Invoices
        </button>
        <button className={`nav-item ${section === "settings" ? "active" : ""}`} onClick={() => setSection("settings")}>
          Settings &amp; Users
        </button>

        <div className="sidebar-footer">
          <div className="user-chip">
            <strong>{currentUser.username}</strong>
            <span>Role: {currentUser.role}</span>
          </div>
          <button
            className="btn-ghost btn-sm"
            style={{ width: "100%", background: "#1e293b", color: "#f8fafc", borderColor: "#334155" }}
            onClick={handleLogout}
          >
            Sign Out
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <h1>{titles[section]}</h1>
          <div className="topbar-actions">
            {section === "dashboard" && (
              <button className="btn-danger btn-sm" onClick={resetStockOnly}>
                Reset Stock to 0
              </button>
            )}
            <button className="btn-ghost btn-sm" onClick={() => toggleDarkMode(!state.settings.darkMode)}>
              Toggle Theme
            </button>
          </div>
        </header>

        <main className="content">
          <div className="kpi-grid">
            <div className="kpi">
              <div className="k-label">Total Billed (Incl. GST)</div>
              <div className="k-val">₹{(totalBilled / 100000).toFixed(2)}L</div>
              <div className="k-sub">{state.invoices.length} tax invoices generated</div>
            </div>
            <div className={`kpi ${unpaidAmount > 0 ? "danger" : ""}`}>
              <div className="k-label">Pending Receivables</div>
              <div className="k-val">₹{(unpaidAmount / 100000).toFixed(2)}L</div>
              <div className="k-sub">Unsettled customer balances</div>
            </div>
            <div className="kpi">
              <div className="k-label">Active Customer Orders</div>
              <div className="k-val">{activeOrdersCount}</div>
              <div className="k-sub">Awaiting dispatch / delivery</div>
            </div>
            <div className={`kpi ${lowStockCount > 0 ? "danger" : ""}`}>
              <div className="k-label">Low-Stock Materials</div>
              <div className="k-val">{lowStockCount}</div>
              <div className="k-sub">At or below reorder point</div>
            </div>
          </div>

          {section === "dashboard" && (
            <div className="grid-2">
              <div className="panel">
                <div className="panel-header">
                  <h3>Steel &amp; Cement Live Stock</h3>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button className="btn-amber btn-sm" onClick={() => setSection("inventory")}>
                      + Add Product / Stock-In
                    </button>
                    <button className="btn-primary btn-sm" onClick={() => setSection("orders")}>
                      + Create Bill
                    </button>
                  </div>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>SKU</th>
                        <th>Product Name</th>
                        <th>Rate / MT</th>
                        <th>Available Stock</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {state.products.map((p) => {
                        const low = p.stock <= p.reorder;
                        return (
                          <tr key={p.id}>
                            <td className="nowrap"><strong>{p.sku}</strong></td>
                            <td>{p.name}</td>
                            <td className="nowrap">₹{p.price.toLocaleString("en-IN")}</td>
                            <td className="nowrap"><strong>{p.stock} {p.unit}</strong></td>
                            <td className="nowrap">
                              <span className={`badge ${low ? "b-danger" : "b-success"}`}>
                                {low ? "LOW STOCK" : "IN STOCK"}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="panel">
                <div className="panel-header">
                  <h3>Recent Customer Bills &amp; Orders</h3>
                  <button className="btn-ghost btn-sm" onClick={() => setSection("billing")}>
                    View All Invoices
                  </button>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Order ID</th>
                        <th>Customer</th>
                        <th>Product</th>
                        <th>Total (Incl. GST)</th>
                        <th>Dispatch</th>
                      </tr>
                    </thead>
                    <tbody>
                      {state.orders.length ? (
                        state.orders.slice(0, 5).map((o) => (
                          <tr key={o.id}>
                            <td className="nowrap"><strong>{o.orderNo}</strong></td>
                            <td>{o.customer}</td>
                            <td>{o.productName} ({o.qty} MT)</td>
                            <td className="nowrap">₹{o.total.toLocaleString("en-IN")}</td>
                            <td className="nowrap">
                              <span className={`badge ${o.status === "Delivered" ? "b-success" : "b-info"}`}>
                                {o.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={5} style={{ color: "var(--muted)", textAlign: "center", padding: 24 }}>
                            No bills or orders recorded yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {section === "inventory" && (
            <>
              <div className="grid-2">
                <div className="panel">
                  <div className="panel-header">
                    <h3>1. Add New Product to Stock (Saved for Billing)</h3>
                  </div>
                  <label>Product Name *</label>
                  <input
                    type="text"
                    placeholder="e.g., JSW Neosteel TMT Bar 16mm"
                    value={newProdName}
                    onChange={(e) => setNewProdName(e.target.value)}
                  />
                  <div className="form-row-2">
                    <div>
                      <label>SKU / Code (Optional)</label>
                      <input
                        type="text"
                        placeholder="Auto-generated if blank"
                        value={newSku}
                        onChange={(e) => setNewSku(e.target.value)}
                      />
                    </div>
                    <div>
                      <label>Category</label>
                      <select value={newCategory} onChange={(e) => setNewCategory(e.target.value)}>
                        <option value="Steel">Steel</option>
                        <option value="Cement">Cement</option>
                        <option value="Aggregates">Aggregates</option>
                      </select>
                    </div>
                  </div>
                  <div className="form-row-2">
                    <div>
                      <label>Rate per MT (₹) *</label>
                      <input
                        type="number"
                        min={1}
                        placeholder="55000"
                        value={newPrice}
                        onChange={(e) => setNewPrice(e.target.value)}
                      />
                    </div>
                    <div>
                      <label>Stock-In Qty (MT) *</label>
                      <input
                        type="number"
                        min={0}
                        step="0.5"
                        value={newStock}
                        onChange={(e) => setNewStock(e.target.value)}
                      />
                    </div>
                  </div>
                  <label>Low-Stock Alert Threshold (MT)</label>
                  <input
                    type="number"
                    min={0}
                    value={newReorder}
                    onChange={(e) => setNewReorder(e.target.value)}
                  />
                  <button className="btn-primary" style={{ width: "100%" }} onClick={handleAddProduct}>
                    Save Product &amp; Add to Stock
                  </button>
                </div>

                <div className="panel">
                  <div className="panel-header">
                    <h3>2. Quick Stock-In (Existing Saved Products)</h3>
                  </div>
                  <label>Select Saved Product</label>
                  <select value={stockInProdId} onChange={(e) => setStockInProdId(Number(e.target.value))}>
                    {state.products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} [{p.sku}] (Current: {p.stock} MT)
                      </option>
                    ))}
                  </select>
                  <label>Supplier Mill / Plant</label>
                  <select value={stockInSupplier} onChange={(e) => setStockInSupplier(e.target.value)}>
                    {state.suppliers.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <label>Incoming Quantity to Add (MT)</label>
                  <input
                    type="number"
                    min={0.5}
                    step="0.5"
                    value={stockInQty}
                    onChange={(e) => setStockInQty(e.target.value)}
                  />
                  <button className="btn-teal" style={{ width: "100%" }} onClick={handleQuickStockIn}>
                    Add Incoming Stock Now
                  </button>
                </div>
              </div>

              <div className="panel">
                <div className="panel-header">
                  <h3>Saved Product Master &amp; Stock Ledger (Available in Billing Dropdown)</h3>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>SKU</th>
                        <th>Product Name</th>
                        <th>Category</th>
                        <th>Rate / MT</th>
                        <th>Available Stock</th>
                        <th>Reorder Pt.</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {state.products.map((p) => {
                        const low = p.stock <= p.reorder;
                        return (
                          <tr key={p.id}>
                            <td className="nowrap"><strong>{p.sku}</strong></td>
                            <td><strong>{p.name}</strong></td>
                            <td className="nowrap">{p.category}</td>
                            <td className="nowrap">₹{p.price.toLocaleString("en-IN")}</td>
                            <td className="nowrap"><strong>{p.stock} {p.unit}</strong></td>
                            <td className="nowrap">{p.reorder} {p.unit}</td>
                            <td className="nowrap">
                              <span className={`badge ${low ? "b-danger" : "b-success"}`}>
                                {low ? "LOW STOCK" : "IN STOCK"}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {section === "orders" && (
            <>
              <div className="grid-2">
                <div className="panel">
                  <div className="panel-header">
                    <h3>Create Customer Bill &amp; Order</h3>
                  </div>
                  <label>Customer / Contractor (From Saved List)</label>
                  <select value={ordCustomer} onChange={(e) => setOrdCustomer(e.target.value)}>
                    {state.customers.length ? (
                      state.customers.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name} {c.city ? `(${c.city})` : ""}
                        </option>
                      ))
                    ) : (
                      <option value="">Add a customer first</option>
                    )}
                  </select>

                  <label>Product Name (From Saved Stock)</label>
                  <select value={ordProductId} onChange={(e) => setOrdProductId(Number(e.target.value))}>
                    {state.products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — ₹{p.price.toLocaleString("en-IN")}/MT (Available: {p.stock} MT)
                      </option>
                    ))}
                  </select>

                  <label>Quantity (MT)</label>
                  <input
                    type="number"
                    min={0.5}
                    step="0.5"
                    value={ordQty}
                    onChange={(e) => setOrdQty(e.target.value)}
                  />

                  <div
                    style={{
                      background: "var(--surface-alt)",
                      border: "1px solid var(--border)",
                      padding: 12,
                      borderRadius: 10,
                      fontSize: 13,
                      marginBottom: 16,
                    }}
                  >
                    <strong>Selected:</strong> {selectedOrderProd?.name || "-"} (Stock: {selectedOrderProd?.stock ?? 0} MT)
                    <br />
                    <strong>Billing Breakdown:</strong> Taxable ₹{previewTaxable.toLocaleString("en-IN")} +{" "}
                    {state.settings.gstRate || 18}% GST ₹{previewGst.toLocaleString("en-IN")} ={" "}
                    <strong style={{ color: "var(--primary)" }}>Grand Total ₹{previewTotal.toLocaleString("en-IN")}</strong>
                  </div>

                  <button className="btn-primary" style={{ width: "100%" }} onClick={handleCreateOrder}>
                    Generate Bill &amp; Deduct Stock
                  </button>
                </div>

                <div className="panel">
                  <div className="panel-header">
                    <h3>Add Customer / Builder</h3>
                  </div>
                  <label>Customer / Builder Name *</label>
                  <input
                    type="text"
                    placeholder="e.g., Brigade Infrastructure Pvt Ltd"
                    value={newCustName}
                    onChange={(e) => setNewCustName(e.target.value)}
                  />
                  <div className="form-row-2">
                    <div>
                      <label>Contact Person</label>
                      <input
                        type="text"
                        placeholder="e.g., Suresh Gowda"
                        value={newCustContact}
                        onChange={(e) => setNewCustContact(e.target.value)}
                      />
                    </div>
                    <div>
                      <label>Phone Number</label>
                      <input
                        type="text"
                        placeholder="e.g., 9845000000"
                        value={newCustPhone}
                        onChange={(e) => setNewCustPhone(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="form-row-2">
                    <div>
                      <label>City</label>
                      <input type="text" value={newCustCity} onChange={(e) => setNewCustCity(e.target.value)} />
                    </div>
                    <div>
                      <label>GSTIN</label>
                      <input
                        type="text"
                        placeholder="29AABCB1234F1Z5"
                        value={newCustGst}
                        onChange={(e) => setNewCustGst(e.target.value)}
                      />
                    </div>
                  </div>
                  <label>Credit Limit (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={newCustCredit}
                    onChange={(e) => setNewCustCredit(e.target.value)}
                  />
                  <button className="btn-amber" style={{ width: "100%" }} onClick={handleAddCustomer}>
                    Save Customer to Directory
                  </button>
                </div>
              </div>

              <div className="panel">
                <div className="panel-header">
                  <h3>Saved Customers Directory (Available in Billing Dropdown)</h3>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Customer Name</th>
                        <th>Contact</th>
                        <th>Phone</th>
                        <th>City</th>
                        <th>GSTIN</th>
                        <th>Credit Limit</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {state.customers.map((c) => (
                        <tr key={c.id}>
                          <td><strong>{c.name}</strong></td>
                          <td className="nowrap">{c.contact || "-"}</td>
                          <td className="nowrap">{c.phone || "-"}</td>
                          <td className="nowrap">{c.city || "-"}</td>
                          <td className="nowrap"><code>{c.gstin || "-"}</code></td>
                          <td className="nowrap">₹{Number(c.credit || 0).toLocaleString("en-IN")}</td>
                          <td className="nowrap">
                            <button className="btn-danger btn-sm" onClick={() => handleDeleteCustomer(c.id)}>
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="panel">
                <div className="panel-header">
                  <h3>Customer Order Fulfillment Pipeline</h3>
                </div>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Order #</th>
                        <th>Customer</th>
                        <th>Product Name</th>
                        <th>Qty (MT)</th>
                        <th>Grand Total</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {state.orders.length ? (
                        state.orders.map((o) => (
                          <tr key={o.id}>
                            <td className="nowrap"><strong>{o.orderNo}</strong></td>
                            <td>{o.customer}</td>
                            <td>{o.productName}</td>
                            <td className="nowrap">{o.qty} MT</td>
                            <td className="nowrap"><strong>₹{o.total.toLocaleString("en-IN")}</strong></td>
                            <td className="nowrap">
                              <span
                                className={`badge ${
                                  o.status === "Delivered"
                                    ? "b-success"
                                    : o.status === "Dispatched"
                                    ? "b-warning"
                                    : "b-info"
                                }`}
                              >
                                {o.status}
                              </span>
                            </td>
                            <td className="nowrap">
                              {o.status === "Confirmed" && (
                                <button className="btn-amber btn-sm" onClick={() => advanceOrder(o.id, "Dispatched")}>
                                  Dispatch
                                </button>
                              )}
                              {o.status === "Dispatched" && (
                                <button className="btn-teal btn-sm" onClick={() => advanceOrder(o.id, "Delivered")}>
                                  Mark Delivered
                                </button>
                              )}
                              {o.status === "Delivered" && "Completed"}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={7} style={{ color: "var(--muted)", textAlign: "center", padding: 24 }}>
                            No customer orders yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {section === "billing" && (
            <div className="panel">
              <div className="panel-header">
                <h3>Tax Invoices &amp; Payment Collection</h3>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Invoice #</th>
                      <th>Order Ref</th>
                      <th>Customer</th>
                      <th>Product</th>
                      <th>Taxable Value</th>
                      <th>GST</th>
                      <th>Invoice Total</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.invoices.length ? (
                      state.invoices.map((inv) => (
                        <tr key={inv.id}>
                          <td className="nowrap"><strong>{inv.invNo}</strong></td>
                          <td className="nowrap">{inv.orderNo}</td>
                          <td>{inv.customer}</td>
                          <td>{inv.productName}</td>
                          <td className="nowrap">₹{inv.taxable.toLocaleString("en-IN")}</td>
                          <td className="nowrap">₹{inv.gst.toLocaleString("en-IN")}</td>
                          <td className="nowrap"><strong>₹{inv.total.toLocaleString("en-IN")}</strong></td>
                          <td className="nowrap">
                            <span className={`badge ${inv.status === "Paid" ? "b-success" : "b-danger"}`}>
                              {inv.status}
                            </span>
                          </td>
                          <td className="nowrap" style={{ display: "flex", gap: 6 }}>
                            <button className="btn-ghost btn-sm" onClick={() => setSelectedInvoice(inv)}>
                              View Bill
                            </button>
                            {inv.status !== "Paid" && (
                              <button className="btn-teal btn-sm" onClick={() => settleInvoice(inv.id)}>
                                Mark Paid
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={9} style={{ color: "var(--muted)", textAlign: "center", padding: 24 }}>
                          No invoices generated yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {section === "settings" && (
            <>
              <div className="grid-2">
                <div className="panel">
                  <div className="panel-header">
                    <h3>Appearance &amp; ERP Preferences</h3>
                  </div>
                  <div className="switch-row">
                    <div>
                      <strong>Dark Mode Theme</strong>
                      <div style={{ fontSize: 12.5, color: "var(--muted)" }}>Switch between light and dark interface</div>
                    </div>
                    <label className="switch">
                      <input
                        type="checkbox"
                        checked={Boolean(state.settings.darkMode)}
                        onChange={(e) => toggleDarkMode(e.target.checked)}
                      />
                      <span className="slider" />
                    </label>
                  </div>
                  <div className="switch-row">
                    <div>
                      <strong>Auto-Generate Invoice on Order</strong>
                      <div style={{ fontSize: 12.5, color: "var(--muted)" }}>Automatically create GST bill when order is placed</div>
                    </div>
                    <label className="switch">
                      <input
                        type="checkbox"
                        checked={Boolean(state.settings.autoInvoice)}
                        onChange={(e) =>
                          saveState({
                            ...state,
                            settings: { ...state.settings, autoInvoice: e.target.checked },
                          })
                        }
                      />
                      <span className="slider" />
                    </label>
                  </div>

                  <div style={{ marginTop: 16 }}>
                    <label>Workspace / Company Name</label>
                    <input type="text" value={companyInput} onChange={(e) => setCompanyInput(e.target.value)} />
                    <label>Default GST Tax Slab (%)</label>
                    <select value={gstInput} onChange={(e) => setGstInput(e.target.value)}>
                      <option value="18">18% GST (Standard Steel &amp; Cement)</option>
                      <option value="28">28% GST</option>
                      <option value="12">12% GST</option>
                      <option value="5">5% GST (Aggregates)</option>
                    </select>
                    <button className="btn-primary" onClick={savePreferences}>
                      Save Preferences
                    </button>
                  </div>
                </div>

                <div className="panel">
                  <div className="panel-header">
                    <h3>Change Password</h3>
                  </div>
                  <label>Select User Account</label>
                  <select value={pwdUsername} onChange={(e) => setPwdUsername(e.target.value)}>
                    {state.users.map((u) => (
                      <option key={u.id} value={u.username}>
                        {u.username} ({u.fullName} — {u.role})
                      </option>
                    ))}
                  </select>
                  <label>New Password</label>
                  <input
                    type="password"
                    placeholder="Enter new password (min 3 chars)"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                  <label>Confirm New Password</label>
                  <input
                    type="password"
                    placeholder="Re-enter new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                  <button className="btn-amber" onClick={handleUpdatePassword}>
                    Update Password
                  </button>
                </div>
              </div>

              <div className="grid-2">
                <div className="panel">
                  <div className="panel-header">
                    <h3>Add New Workspace User</h3>
                  </div>
                  <label>Username</label>
                  <input
                    type="text"
                    placeholder="e.g., rahul_sales"
                    value={addUsername}
                    onChange={(e) => setAddUsername(e.target.value)}
                  />
                  <label>Full Name</label>
                  <input
                    type="text"
                    placeholder="e.g., Rahul Sharma"
                    value={addFullName}
                    onChange={(e) => setAddFullName(e.target.value)}
                  />
                  <label>Role</label>
                  <select value={addUserRole} onChange={(e) => setAddUserRole(e.target.value)}>
                    <option value="Administrator">Administrator</option>
                    <option value="Sales Executive">Sales Executive</option>
                    <option value="Inventory Manager">Inventory Manager</option>
                    <option value="Accounts Officer">Accounts Officer</option>
                  </select>
                  <label>Initial Password</label>
                  <input
                    type="password"
                    placeholder="Set password"
                    value={addUserPass}
                    onChange={(e) => setAddUserPass(e.target.value)}
                  />
                  <button className="btn-teal" onClick={handleAddUser}>
                    Create User Account
                  </button>
                </div>

                <div className="panel">
                  <div className="panel-header">
                    <h3>Active Workspace Users</h3>
                  </div>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Username</th>
                          <th>Full Name</th>
                          <th>Role</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {state.users.map((u) => (
                          <tr key={u.id}>
                            <td className="nowrap"><strong>{u.username}</strong></td>
                            <td>{u.fullName}</td>
                            <td className="nowrap"><span className="badge b-info">{u.role}</span></td>
                            <td className="nowrap">
                              {u.username !== "admin" ? (
                                <button className="btn-danger btn-sm" onClick={() => handleDeleteUser(u.id)}>
                                  Remove
                                </button>
                              ) : (
                                <span style={{ color: "var(--muted)", fontSize: 12 }}>Primary Admin</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </>
          )}
        </main>
      </div>

      {selectedInvoice && (
        <div className="modal-backdrop" onClick={() => setSelectedInvoice(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "start",
                borderBottom: "2px solid var(--border)",
                paddingBottom: 14,
                marginBottom: 16,
              }}
            >
              <div>
                <h2 style={{ fontSize: 20 }}>TAX INVOICE</h2>
                <p style={{ fontSize: 12.5, color: "var(--muted)" }}>
                  {state.settings.companyName || "Hanuman Enterprises"} — Steel &amp; Cement Distribution
                </p>
              </div>
              <div style={{ textAlign: "right", fontSize: 13 }}>
                <strong>{selectedInvoice.invNo}</strong>
                <br />
                Order Ref: {selectedInvoice.orderNo}
                <br />
                Status: <strong>{selectedInvoice.status}</strong>
              </div>
            </div>
            <div style={{ marginBottom: 16, fontSize: 13.5 }}>
              <strong>Billed To:</strong> {selectedInvoice.customer}
            </div>
            <div className="table-wrap" style={{ marginBottom: 16 }}>
              <table>
                <thead>
                  <tr>
                    <th>Product Name</th>
                    <th>Qty</th>
                    <th>Taxable (₹)</th>
                    <th>GST (₹)</th>
                    <th>Total (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>{selectedInvoice.productName}</td>
                    <td className="nowrap">{selectedInvoice.qty} MT</td>
                    <td className="nowrap">₹{selectedInvoice.taxable.toLocaleString("en-IN")}</td>
                    <td className="nowrap">₹{selectedInvoice.gst.toLocaleString("en-IN")}</td>
                    <td className="nowrap"><strong>₹{selectedInvoice.total.toLocaleString("en-IN")}</strong></td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button className="btn-ghost btn-sm" onClick={() => window.print()}>
                Print Invoice
              </button>
              <button className="btn-primary btn-sm" onClick={() => setSelectedInvoice(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {toastMsg && <div className="toast">{toastMsg}</div>}
    </section>
  );
}
