let state = {
  current_user: null,
  settings: { company_name: "Hanuman Enterprises", gst_rate: 18, auto_invoice: 1, dark_mode: 0 },
  users: [],
  products: [],
  customers: [],
  suppliers: [],
  orders: [],
  invoices: []
};

function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.remove("hidden");
  setTimeout(() => t.classList.add("hidden"), 3200);
}

async function api(url, options = {}) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

async function syncState() {
  state = await api("/api/state");
  applySettingsToUI();
  renderAll();
}

document.getElementById("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value.trim();
  const err = document.getElementById("loginError");

  try {
    await api("/api/login", {
      method: "POST",
      body: JSON.stringify({ username, password })
    });
    err.classList.add("hidden");
    document.getElementById("loginView").classList.add("hidden");
    document.getElementById("appView").classList.remove("hidden");
    await syncState();
  } catch (error) {
    err.textContent = error.message;
    err.classList.remove("hidden");
  }
});

async function logout() {
  await api("/api/logout", { method: "POST" });
  document.getElementById("appView").classList.add("hidden");
  document.getElementById("loginView").classList.remove("hidden");
}

async function resetStockOnly() {
  try {
    await api("/api/reset-stock", { method: "POST" });
    await syncState();
    toast("Stock reset to 0. All GST invoices, bills, product names, and customer names remain saved.");
  } catch (err) {
    toast(err.message);
  }
}

function applySettingsToUI() {
  const dark = Boolean(state.settings.dark_mode);
  document.body.classList.toggle("dark-mode", dark);
  document.getElementById("darkModeToggle").checked = dark;
  document.getElementById("autoInvoiceToggle").checked = Boolean(state.settings.auto_invoice);
  document.getElementById("settingCompanyName").value = state.settings.company_name || "Hanuman Enterprises";
  document.getElementById("settingGstRate").value = String(Math.round(state.settings.gst_rate || 18));
  document.getElementById("brandTitleDisplay").textContent = state.settings.company_name || "Hanuman Enterprises";

  if (state.current_user) {
    document.getElementById("sidebarUser").textContent = state.current_user.username.toUpperCase();
    document.getElementById("sidebarRole").textContent = `Role: ${state.current_user.role}`;
  }
}

async function setDarkMode(enabled) {
  state.settings.dark_mode = enabled ? 1 : 0;
  document.body.classList.toggle("dark-mode", enabled);
  await saveSettings(true);
}

async function toggleDarkModeQuick() {
  await setDarkMode(!Boolean(state.settings.dark_mode));
}

async function saveSettings(silent = false) {
  try {
    await api("/api/settings", {
      method: "POST",
      body: JSON.stringify({
        company_name: document.getElementById("settingCompanyName").value.trim() || "Hanuman Enterprises",
        gst_rate: Number(document.getElementById("settingGstRate").value),
        auto_invoice: document.getElementById("autoInvoiceToggle").checked,
        dark_mode: document.getElementById("darkModeToggle").checked
      })
    });
    await syncState();
    if (!silent) toast("Workspace settings saved.");
  } catch (err) {
    toast(err.message);
  }
}

function renderUsersSection() {
  document.getElementById("pwdUserSelect").innerHTML = state.users
    .map(u => `<option value="${u.username}">${u.username} (${u.full_name} — ${u.role})</option>`)
    .join("");

  document.getElementById("usersTableBody").innerHTML = state.users.map(u => `
    <tr>
      <td class="nowrap"><strong>${u.username}</strong></td>
      <td>${u.full_name}</td>
      <td class="nowrap"><span class="badge b-info">${u.role}</span></td>
      <td class="nowrap">
        ${u.username !== "admin"
          ? `<button class="btn-danger btn-sm" onclick="deleteUser(${u.id})">Remove</button>`
          : `<span style="color:var(--muted); font-size:12px;">Primary Admin</span>`}
      </td>
    </tr>
  `).join("");
}

async function updateUserPassword() {
  const username = document.getElementById("pwdUserSelect").value;
  const password = document.getElementById("newPasswordInput").value.trim();
  const confirmPass = document.getElementById("confirmPasswordInput").value.trim();

  if (password !== confirmPass) {
    toast("Passwords do not match.");
    return;
  }
  try {
    await api("/api/users/password", {
      method: "POST",
      body: JSON.stringify({ username, password })
    });
    document.getElementById("newPasswordInput").value = "";
    document.getElementById("confirmPasswordInput").value = "";
    toast(`Password updated for '${username}'.`);
  } catch (err) {
    toast(err.message);
  }
}

async function addNewUser() {
  try {
    await api("/api/users", {
      method: "POST",
      body: JSON.stringify({
        username: document.getElementById("addUsername").value.trim(),
        full_name: document.getElementById("addFullName").value.trim(),
        role: document.getElementById("addUserRole").value,
        password: document.getElementById("addUserPass").value.trim()
      })
    });
    document.getElementById("addUsername").value = "";
    document.getElementById("addFullName").value = "";
    document.getElementById("addUserPass").value = "";
    await syncState();
    toast("New workspace user created.");
  } catch (err) {
    toast(err.message);
  }
}

async function deleteUser(userId) {
  try {
    await api(`/api/users/${userId}`, { method: "DELETE" });
    await syncState();
    toast("User removed.");
  } catch (err) {
    toast(err.message);
  }
}

const TITLES = {
  dashboard: "Executive Overview",
  inventory: "Inventory & Stock-In",
  orders: "Create Bill & Customer Directory",
  billing: "GST Invoices & Receivables",
  settings: "Settings, Theme & User Management"
};

function navigate(section, btn) {
  document.querySelectorAll(".view-section").forEach(el => el.classList.add("hidden"));
  document.querySelectorAll(".nav-item").forEach(el => el.classList.remove("active"));
  document.getElementById(`view-${section}`).classList.remove("hidden");
  if (btn) btn.classList.add("active");
  document.getElementById("pageTitle").textContent = TITLES[section];
  document.getElementById("homeResetBtn").classList.toggle("hidden", section !== "dashboard");
}

function navigateByName(section) {
  const buttons = Array.from(document.querySelectorAll(".nav-item"));
  const map = { dashboard: 0, inventory: 1, orders: 2, billing: 3, settings: 4 };
  navigate(section, buttons[map[section]]);
}

function renderAll() {
  renderKPIs();
  renderTables();
  populateDropdowns();
  updateOrderPreview();
  renderUsersSection();
}

function renderKPIs() {
  const lowStock = state.products.filter(p => p.stock <= p.reorder).length;
  const totalBilled = state.invoices.reduce((s, i) => s + i.total, 0);
  const unpaid = state.invoices.filter(i => i.status !== "Paid").reduce((s, i) => s + i.total, 0);
  const activeOrders = state.orders.filter(o => o.status !== "Delivered").length;

  document.getElementById("kpiGrid").innerHTML = `
    <div class="kpi">
      <div class="k-label">Total Billed (Incl. GST)</div>
      <div class="k-val">₹${(totalBilled / 100000).toFixed(2)}L</div>
      <div class="k-sub">${state.invoices.length} tax invoices generated</div>
    </div>
    <div class="kpi ${unpaid > 0 ? "danger" : ""}">
      <div class="k-label">Pending Receivables</div>
      <div class="k-val">₹${(unpaid / 100000).toFixed(2)}L</div>
      <div class="k-sub">Unsettled customer balances</div>
    </div>
    <div class="kpi">
      <div class="k-label">Active Customer Orders</div>
      <div class="k-val">${activeOrders}</div>
      <div class="k-sub">Awaiting dispatch / delivery</div>
    </div>
    <div class="kpi ${lowStock > 0 ? "danger" : ""}">
      <div class="k-label">Low-Stock Materials</div>
      <div class="k-val">${lowStock}</div>
      <div class="k-sub">At or below reorder point</div>
    </div>
  `;
}

function renderTables() {
  document.getElementById("dashStockBody").innerHTML = state.products.map(p => {
    const low = p.stock <= p.reorder;
    return `
      <tr>
        <td class="nowrap"><strong>${p.sku}</strong></td>
        <td>${p.name}</td>
        <td class="nowrap">₹${p.price.toLocaleString("en-IN")}</td>
        <td class="nowrap"><strong>${p.stock} ${p.unit}</strong></td>
        <td class="nowrap"><span class="badge ${low ? "b-danger" : "b-success"}">${low ? "LOW STOCK" : "IN STOCK"}</span></td>
      </tr>
    `;
  }).join("");

  document.getElementById("inventoryMasterBody").innerHTML = state.products.map(p => {
    const low = p.stock <= p.reorder;
    return `
      <tr>
        <td class="nowrap"><strong>${p.sku}</strong></td>
        <td><strong>${p.name}</strong></td>
        <td class="nowrap">${p.category}</td>
        <td class="nowrap">₹${p.price.toLocaleString("en-IN")}</td>
        <td class="nowrap"><strong>${p.stock} ${p.unit}</strong></td>
        <td class="nowrap">${p.reorder} ${p.unit}</td>
        <td class="nowrap"><span class="badge ${low ? "b-danger" : "b-success"}">${low ? "LOW STOCK" : "IN STOCK"}</span></td>
      </tr>
    `;
  }).join("");

  document.getElementById("dashOrdersBody").innerHTML = state.orders.length
    ? state.orders.slice(0, 5).map(o => `
      <tr>
        <td class="nowrap"><strong>${o.order_no}</strong></td>
        <td>${o.customer}</td>
        <td>${o.product_name} (${o.qty} MT)</td>
        <td class="nowrap">₹${o.total.toLocaleString("en-IN")}</td>
        <td class="nowrap"><span class="badge ${o.status === "Delivered" ? "b-success" : "b-info"}">${o.status}</span></td>
      </tr>
    `).join("")
    : `<tr><td colspan="5" style="color:var(--muted); text-align:center; padding:24px;">No bills or orders recorded yet.</td></tr>`;

  document.getElementById("customersTableBody").innerHTML = state.customers.length
    ? state.customers.map(c => `
      <tr>
        <td><strong>${c.name}</strong></td>
        <td class="nowrap">${c.contact || "-"}</td>
        <td class="nowrap">${c.phone || "-"}</td>
        <td class="nowrap">${c.city || "-"}</td>
        <td class="nowrap"><code>${c.gstin || "-"}</code></td>
        <td class="nowrap">₹${Number(c.credit || 0).toLocaleString("en-IN")}</td>
        <td class="nowrap"><button class="btn-danger btn-sm" onclick="deleteCustomer(${c.id})">Delete</button></td>
      </tr>
    `).join("")
    : `<tr><td colspan="7" style="color:var(--muted); text-align:center; padding:24px;">No customers added yet.</td></tr>`;

  document.getElementById("ordersTableBody").innerHTML = state.orders.length
    ? state.orders.map(o => `
      <tr>
        <td class="nowrap"><strong>${o.order_no}</strong></td>
        <td>${o.customer}</td>
        <td>${o.product_name}</td>
        <td class="nowrap">${o.qty} MT</td>
        <td class="nowrap"><strong>₹${o.total.toLocaleString("en-IN")}</strong></td>
        <td class="nowrap"><span class="badge ${o.status === "Delivered" ? "b-success" : o.status === "Dispatched" ? "b-warning" : "b-info"}">${o.status}</span></td>
        <td class="nowrap">
          ${o.status === "Confirmed" ? `<button class="btn-amber btn-sm" onclick="advanceOrder(${o.id}, 'Dispatched')">Dispatch</button>` : ""}
          ${o.status === "Dispatched" ? `<button class="btn-teal btn-sm" onclick="advanceOrder(${o.id}, 'Delivered')">Mark Delivered</button>` : ""}
          ${o.status === "Delivered" ? "Completed" : ""}
        </td>
      </tr>
    `).join("")
    : `<tr><td colspan="7" style="color:var(--muted); text-align:center; padding:24px;">No customer orders yet.</td></tr>`;

  document.getElementById("invoicesTableBody").innerHTML = state.invoices.length
    ? state.invoices.map(inv => `
      <tr>
        <td class="nowrap"><strong>${inv.inv_no}</strong></td>
        <td class="nowrap">${inv.order_no}</td>
        <td>${inv.customer}</td>
        <td>${inv.product_name || "-"}</td>
        <td class="nowrap">₹${inv.taxable.toLocaleString("en-IN")}</td>
        <td class="nowrap">₹${inv.gst.toLocaleString("en-IN")}</td>
        <td class="nowrap"><strong>₹${inv.total.toLocaleString("en-IN")}</strong></td>
        <td class="nowrap"><span class="badge ${inv.status === "Paid" ? "b-success" : "b-danger"}">${inv.status}</span></td>
        <td class="nowrap" style="display:flex; gap:6px;">
          <button class="btn-ghost btn-sm" onclick="viewInvoice(${inv.id})">View Bill</button>
          ${inv.status !== "Paid" ? `<button class="btn-teal btn-sm" onclick="settleInvoice(${inv.id})">Mark Paid</button>` : ""}
        </td>
      </tr>
    `).join("")
    : `<tr><td colspan="9" style="color:var(--muted); text-align:center; padding:24px;">No invoices generated yet.</td></tr>`;
}

function populateDropdowns() {
  const custSelect = document.getElementById("ordCustomer");
  const prevCust = custSelect.value;
  custSelect.innerHTML = state.customers.length
    ? state.customers.map(c => `<option value="${c.name}">${c.name}${c.city ? " (" + c.city + ")" : ""}</option>`).join("")
    : `<option value="">Add a customer first</option>`;
  if (prevCust) custSelect.value = prevCust;

  const ordProdSelect = document.getElementById("ordProduct");
  const prevProd = ordProdSelect.value;
  ordProdSelect.innerHTML = state.products.length
    ? state.products.map(p => `<option value="${p.id}">${p.name} — ₹${p.price.toLocaleString("en-IN")}/MT (Available: ${p.stock} MT)</option>`).join("")
    : `<option value="">Add a product in Stock-In first</option>`;
  if (prevProd) ordProdSelect.value = prevProd;

  document.getElementById("stockInProductSelect").innerHTML = state.products.length
    ? state.products.map(p => `<option value="${p.id}">${p.name} [${p.sku}] (Current: ${p.stock} MT)</option>`).join("")
    : `<option value="">No products saved</option>`;

  document.getElementById("stockInSupplier").innerHTML = state.suppliers
    .map(s => `<option value="${s.name}">${s.name}</option>`)
    .join("");
}

async function addNewProduct() {
  try {
    const res = await api("/api/products", {
      method: "POST",
      body: JSON.stringify({
        name: document.getElementById("newProdName").value.trim(),
        sku: document.getElementById("newSku").value.trim(),
        category: document.getElementById("newCategory").value,
        price: Number(document.getElementById("newPrice").value),
        stock: Number(document.getElementById("newStock").value),
        reorder: Number(document.getElementById("newReorder").value)
      })
    });
    document.getElementById("newProdName").value = "";
    document.getElementById("newSku").value = "";
    document.getElementById("newPrice").value = "";
    await syncState();
    document.getElementById("ordProduct").value = String(res.id);
    updateOrderPreview();
    toast(`'${res.name}' saved to stock and ready in Billing dropdown!`);
  } catch (err) {
    toast(err.message);
  }
}

async function quickStockIn() {
  const prodId = Number(document.getElementById("stockInProductSelect").value);
  const qty = Number(document.getElementById("stockInQty").value);
  try {
    const res = await api(`/api/products/${prodId}/stock-in`, {
      method: "POST",
      body: JSON.stringify({ qty })
    });
    await syncState();
    toast(`Added +${qty} MT to '${res.name}'. Total stock: ${res.stock} MT.`);
  } catch (err) {
    toast(err.message);
  }
}

async function addCustomer() {
  const name = document.getElementById("newCustName").value.trim();
  try {
    await api("/api/customers", {
      method: "POST",
      body: JSON.stringify({
        name,
        contact: document.getElementById("newCustContact").value.trim(),
        phone: document.getElementById("newCustPhone").value.trim(),
        city: document.getElementById("newCustCity").value.trim() || "Bengaluru",
        gstin: document.getElementById("newCustGst").value.trim(),
        credit: Number(document.getElementById("newCustCredit").value) || 0
      })
    });
    document.getElementById("newCustName").value = "";
    document.getElementById("newCustContact").value = "";
    document.getElementById("newCustPhone").value = "";
    document.getElementById("newCustGst").value = "";
    await syncState();
    document.getElementById("ordCustomer").value = name;
    toast(`Customer '${name}' saved and available in Billing dropdown!`);
  } catch (err) {
    toast(err.message);
  }
}

async function deleteCustomer(custId) {
  try {
    await api(`/api/customers/${custId}`, { method: "DELETE" });
    await syncState();
    toast("Customer removed from directory.");
  } catch (err) {
    toast(err.message);
  }
}

function updateOrderPreview() {
  const prodId = Number(document.getElementById("ordProduct").value);
  const qty = Number(document.getElementById("ordQty").value) || 0;
  const prod = state.products.find(p => p.id === prodId);
  if (!prod) {
    document.getElementById("orderCalcPreview").innerHTML = "Add a product in <strong>Inventory &amp; Stock-In</strong> to preview billing.";
    return;
  }
  const gstRate = (state.settings.gst_rate || 18) / 100;
  const taxable = Math.round(prod.price * qty);
  const gst = Math.round(taxable * gstRate);
  const total = taxable + gst;
  document.getElementById("orderCalcPreview").innerHTML = `
    <strong>Selected:</strong> ${prod.name} (Stock: ${prod.stock} MT)<br/>
    <strong>Billing Breakdown:</strong> Taxable ₹${taxable.toLocaleString("en-IN")} + ${state.settings.gst_rate || 18}% GST ₹${gst.toLocaleString("en-IN")} =
    <strong style="color:var(--primary);">Grand Total ₹${total.toLocaleString("en-IN")}</strong>
  `;
}

async function submitCustomerOrder() {
  const customer = document.getElementById("ordCustomer").value;
  const product_id = Number(document.getElementById("ordProduct").value);
  const qty = Number(document.getElementById("ordQty").value);

  try {
    const res = await api("/api/orders", {
      method: "POST",
      body: JSON.stringify({ customer, product_id, qty })
    });
    await syncState();
    toast(`Bill ${res.inv_no} generated for ${customer} — ${res.product_name} (${res.qty} MT)!`);
  } catch (err) {
    toast(err.message);
  }
}

async function advanceOrder(orderId, status) {
  try {
    await api(`/api/orders/${orderId}/status`, {
      method: "POST",
      body: JSON.stringify({ status })
    });
    await syncState();
    toast(`Order updated to ${status}.`);
  } catch (err) {
    toast(err.message);
  }
}

async function settleInvoice(invId) {
  try {
    await api(`/api/invoices/${invId}/pay`, { method: "POST" });
    await syncState();
    toast("Invoice marked as Paid.");
  } catch (err) {
    toast(err.message);
  }
}

function viewInvoice(invId) {
  const inv = state.invoices.find(i => i.id === invId);
  const cust = state.customers.find(c => c.name === inv.customer);
  document.getElementById("invoiceModalContent").innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:start; border-bottom:2px solid var(--border); padding-bottom:14px; margin-bottom:16px;">
      <div>
        <h2 style="font-size:20px;">TAX INVOICE</h2>
        <p style="font-size:12.5px; color:var(--muted);">${state.settings.company_name || "Hanuman Enterprises"} — Steel &amp; Cement Distribution</p>
      </div>
      <div style="text-align:right; font-size:13px;">
        <strong>${inv.inv_no}</strong><br/>
        Order Ref: ${inv.order_no}<br/>
        Status: <strong>${inv.status}</strong>
      </div>
    </div>
    <div style="margin-bottom:16px; font-size:13.5px;">
      <strong>Billed To:</strong> ${inv.customer}<br/>
      <strong>Phone:</strong> ${cust && cust.phone ? cust.phone : "-"} | <strong>GSTIN:</strong> ${cust && cust.gstin ? cust.gstin : "-"} | <strong>City:</strong> ${cust && cust.city ? cust.city : "-"}
    </div>
    <div class="table-wrap" style="margin-bottom:16px;">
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
            <td>${inv.product_name || "Steel & Cement Supply"}</td>
            <td class="nowrap">${inv.qty ? inv.qty + " MT" : "-"}</td>
            <td class="nowrap">₹${inv.taxable.toLocaleString("en-IN")}</td>
            <td class="nowrap">₹${inv.gst.toLocaleString("en-IN")}</td>
            <td class="nowrap"><strong>₹${inv.total.toLocaleString("en-IN")}</strong></td>
          </tr>
        </tbody>
      </table>
    </div>
    <div style="display:flex; justify-content:flex-end; gap:10px;">
      <button class="btn-ghost btn-sm" onclick="window.print()">Print Invoice</button>
      <button class="btn-primary btn-sm" onclick="closeInvoiceModal()">Close</button>
    </div>
  `;
  document.getElementById("invoiceModal").classList.remove("hidden");
}

function closeInvoiceModal() {
  document.getElementById("invoiceModal").classList.add("hidden");
}

(async function boot() {
  try {
    await syncState();
    document.getElementById("loginView").classList.add("hidden");
    document.getElementById("appView").classList.remove("hidden");
  } catch (_) {}
})();
