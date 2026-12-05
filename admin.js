const token = sessionStorage.getItem("pasalAdminToken");
const content = document.querySelector("#adminContent");
const title = document.querySelector("#adminTitle");
const loginDialog = document.querySelector("#adminLogin");

async function api(path, options = {}) {
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...(options.headers || {}) }
  });
  if (response.status === 401) return showLogin();
  if (!response.ok) throw new Error((await response.json()).message || "Request failed");
  return response.json();
}

function showLogin() {
  if (!loginDialog.open) loginDialog.showModal();
}

async function dashboard() {
  title.textContent = "Dashboard";
  const data = await api("/admin/dashboard");
  const stats = data.dashboard;
  content.innerHTML = `<div class="stat-grid">
    <article class="stat-card"><span>Sales</span><strong>Rs ${stats.sales}</strong></article>
    <article class="stat-card"><span>Orders</span><strong>${stats.orders}</strong></article>
    <article class="stat-card"><span>Customers</span><strong>${stats.users}</strong></article>
    <article class="stat-card"><span>Products</span><strong>${stats.products}</strong></article>
  </div>`;
}

async function products() {
  title.textContent = "Products";
  const [data, categoryData] = await Promise.all([
    api("/products"),
    api("/products/categories")
  ]);

  content.innerHTML = `<div class="admin-toolbar"><span>${data.products.length} products</span><button class="button primary" id="addProduct" type="button">Add product</button></div>
    <table class="admin-table"><thead><tr><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead>
    <tbody>${data.products.map((item) => `<tr><td>${item.name}</td><td>${item.category || "-"}</td><td>Rs ${item.price}</td><td>${item.stock}</td>
      <td><div class="admin-action-row"><button class="admin-action" type="button" data-edit-product="${item.id}">Edit</button><button class="admin-action danger" type="button" data-delete-product="${item.id}" data-name="${item.name}">Delete</button></div></td></tr>`).join("")}</tbody></table>`;

  const categorySelect = document.querySelector("#productCategory");
  categorySelect.innerHTML = `<option value="">No category</option>${categoryData.categories.map((category) => `<option value="${category.id}">${category.name}</option>`).join("")}`;

  document.querySelector("#addProduct").addEventListener("click", () => openProductEditor());
  content.querySelectorAll("[data-edit-product]").forEach((button) => {
    button.addEventListener("click", () => {
      const product = data.products.find((item) => item.id === Number(button.dataset.editProduct));
      openProductEditor(product);
    });
  });
  content.querySelectorAll("[data-delete-product]").forEach((button) => {
    button.addEventListener("click", async () => {
      if (!confirm(`Delete "${button.dataset.name}"?`)) return;
      try {
        await api(`/admin/products/${button.dataset.deleteProduct}`, { method: "DELETE" });
        await products();
      } catch (error) {
        alert(error.message);
      }
    });
  });
}

function openProductEditor(product = null) {
  const dialog = document.querySelector("#productEditor");
  const form = document.querySelector("#productForm");
  document.querySelector("#productEditorTitle").textContent = product ? "Edit product" : "Add product";
  form.elements.id.value = product?.id || "";
  form.elements.name.value = product?.name || "";
  form.elements.description.value = product?.description || "";
  form.elements.categoryId.value = product?.category_id || "";
  form.elements.price.value = product?.price || "";
  form.elements.stock.value = product?.stock || "";
  form.elements.imageUrl.value = product?.image_url || "";
  dialog.showModal();
}

async function orders() {
  title.textContent = "Orders";
  const data = await api("/admin/orders");
  content.innerHTML = `<table class="admin-table"><thead><tr><th>Order</th><th>Status</th><th>Total</th><th>Payment</th></tr></thead>
    <tbody>${data.orders.map((item) => `<tr><td>#${item.id}</td><td>${item.status}</td><td>Rs ${item.total}</td><td>${item.payment_method}</td></tr>`).join("")}</tbody></table>`;
}

async function users() {
  title.textContent = "Users";
  const data = await api("/admin/users");
  content.innerHTML = `<table class="admin-table"><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Role</th></tr></thead>
    <tbody>${data.users.map((item) => `<tr><td>${item.name}</td><td>${item.email}</td><td>${item.phone || "-"}</td><td>${item.role}</td></tr>`).join("")}</tbody></table>`;
}

async function loadView(view) {
  try {
    if (view === "dashboard") await dashboard();
    if (view === "products") await products();
    if (view === "orders") await orders();
    if (view === "users") await users();
  } catch (error) {
    content.innerHTML = `<p>${error.message}</p>`;
  }
}

document.querySelectorAll("[data-admin-view]").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll("[data-admin-view]").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    loadView(button.dataset.adminView);
  });
});

document.querySelector("#adminLoginForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const response = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: form.get("email"), password: form.get("password") }) });
  const data = await response.json();
  if (!response.ok || data.user.role !== "admin") return alert(data.message || "Admin access required");
  sessionStorage.setItem("pasalAdminToken", data.token);
  location.reload();
});

document.querySelector("#closeProductEditor").addEventListener("click", () => {
  document.querySelector("#productEditor").close();
});

document.querySelector("#productForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const formData = new FormData(form);
  const id = formData.get("id");
  const payload = {
    name: formData.get("name"),
    description: formData.get("description"),
    categoryId: formData.get("categoryId") ? Number(formData.get("categoryId")) : null,
    price: Number(formData.get("price")),
    stock: Number(formData.get("stock")),
    imageUrl: formData.get("imageUrl")
  };

  try {
    await api(id ? `/admin/products/${id}` : "/admin/products", {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(payload)
    });
    document.querySelector("#productEditor").close();
    form.reset();
    await products();
  } catch (error) {
    alert(error.message);
  }
});

document.querySelector("#adminLogout").addEventListener("click", () => {
  sessionStorage.removeItem("pasalAdminToken");
  location.reload();
});

if (token) loadView("dashboard");
else showLogin();
