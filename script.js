const products = [
  { id: 1, name: "Wireless Headphones", category: "Electronics", price: 3490, rating: 4.8, image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=700&q=85" },
  { id: 2, name: "Everyday Denim Jacket", category: "Fashion", price: 4200, rating: 4.6, image: "https://images.unsplash.com/photo-1523205771623-e0faa4d2813d?auto=format&fit=crop&w=700&q=85" },
  { id: 3, name: "Smart Watch S2", category: "Electronics", price: 5900, rating: 4.7, image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=700&q=85" },
  { id: 4, name: "Handmade Ceramic Set", category: "Home", price: 1850, rating: 4.9, image: "https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=700&q=85" },
  { id: 5, name: "Classic White Sneakers", category: "Fashion", price: 3790, rating: 4.5, image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=700&q=85" },
  { id: 6, name: "Warm Table Lamp", category: "Home", price: 2650, rating: 4.7, image: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=700&q=85" },
  { id: 7, name: "Hydrating Skin Duo", category: "Beauty", price: 2100, rating: 4.8, image: "https://images.unsplash.com/photo-1556228578-8c89e6adf883?auto=format&fit=crop&w=700&q=85" },
  { id: 8, name: "Portable Speaker", category: "Electronics", price: 3200, rating: 4.4, image: "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=700&q=85" }
];

const store = {
  cart: JSON.parse(localStorage.getItem("pasalCart") || "[]"),
  wishlist: JSON.parse(localStorage.getItem("pasalWishlist") || "[]"),
  user: JSON.parse(localStorage.getItem("pasalUser") || "null"),
  token: localStorage.getItem("pasalToken"),
  orders: JSON.parse(localStorage.getItem("pasalOrders") || "[]")
};

const productGrid = document.querySelector("#productGrid");
const searchInput = document.querySelector("#search");
const categoryFilter = document.querySelector("#categoryFilter");
const sortProducts = document.querySelector("#sortProducts");
const overlay = document.querySelector("#overlay");
const cartDrawer = document.querySelector("#cartDrawer");
const accountButton = document.querySelector("#accountButton");

const money = (value) => `Rs ${value.toLocaleString("en-IN")}`;

function saveStore() {
  localStorage.setItem("pasalCart", JSON.stringify(store.cart));
  localStorage.setItem("pasalWishlist", JSON.stringify(store.wishlist));
  localStorage.setItem("pasalUser", JSON.stringify(store.user));
  localStorage.setItem("pasalOrders", JSON.stringify(store.orders));
  if (store.token) localStorage.setItem("pasalToken", store.token);
  else localStorage.removeItem("pasalToken");
}

function toast(message) {
  const element = document.querySelector("#toast");
  element.textContent = message;
  element.classList.add("show");
  window.setTimeout(() => element.classList.remove("show"), 2800);
}

function renderProducts() {
  const query = searchInput.value.trim().toLowerCase();
  const category = categoryFilter.value;
  let items = products.filter((product) =>
    (category === "All" || product.category === category) &&
    `${product.name} ${product.category}`.toLowerCase().includes(query)
  );

  if (sortProducts.value === "low") items.sort((a, b) => a.price - b.price);
  if (sortProducts.value === "high") items.sort((a, b) => b.price - a.price);
  if (sortProducts.value === "rating") items.sort((a, b) => b.rating - a.rating);

  productGrid.innerHTML = items.length ? items.map((product) => `
    <article class="product-card">
      <div class="product-image">
        <button class="product-open" type="button" data-product="${product.id}" aria-label="View ${product.name}">
          <img src="${product.image}" alt="${product.name}">
        </button>
        <button class="wishlist-toggle ${store.wishlist.includes(product.id) ? "active" : ""}" type="button" data-wishlist="${product.id}" aria-label="Save ${product.name}">♡</button>
      </div>
      <div class="product-meta"><span>${product.category}</span><span>★ ${product.rating}</span></div>
      <h3>${product.name}</h3>
      <div class="product-footer"><strong>${money(product.price)}</strong><button class="add-button" type="button" data-add="${product.id}">Add</button></div>
    </article>
  `).join("") : '<p class="empty-state">No products match your search.</p>';
}

function updateCart() {
  const count = store.cart.reduce((sum, item) => sum + item.quantity, 0);
  document.querySelector("#cartCount").textContent = count;

  if (!store.cart.length) {
    document.querySelector("#cartItems").innerHTML = '<div class="cart-empty"><div>♡</div><h3>Your cart is empty</h3><p>Add something you love.</p></div>';
  } else {
    document.querySelector("#cartItems").innerHTML = store.cart.map((item) => {
      const product = products.find((entry) => entry.id === item.id);
      return `<div class="cart-item">
        <img src="${product.image}" alt="${product.name}">
        <div class="cart-item-info"><h3>${product.name}</h3><strong>${money(product.price)}</strong>
          <div class="quantity"><button type="button" data-quantity="${product.id}" data-change="-1">−</button><span>${item.quantity}</span><button type="button" data-quantity="${product.id}" data-change="1">+</button></div>
        </div>
        <button class="remove-button" type="button" data-remove="${product.id}" aria-label="Remove ${product.name}">×</button>
      </div>`;
    }).join("");
  }

  const subtotal = store.cart.reduce((sum, item) => {
    const product = products.find((entry) => entry.id === item.id);
    return sum + product.price * item.quantity;
  }, 0);
  document.querySelector("#cartSubtotal").textContent = money(subtotal);
  saveStore();
}

function openCart() {
  cartDrawer.classList.add("open");
  cartDrawer.setAttribute("aria-hidden", "false");
  overlay.hidden = false;
}

function closePanels() {
  cartDrawer.classList.remove("open");
  cartDrawer.setAttribute("aria-hidden", "true");
  overlay.hidden = true;
  document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
}

function addToCart(id) {
  const existing = store.cart.find((item) => item.id === id);
  if (existing) existing.quantity += 1;
  else store.cart.push({ id, quantity: 1 });
  updateCart();
  toast("Added to cart");
}

function showAuth(mode = "login") {
  const dialog = document.querySelector("#authDialog");
  const content = document.querySelector("#authContent");
  const isLogin = mode === "login";

  content.innerHTML = `<p class="eyebrow">${isLogin ? "Welcome back" : "Create account"}</p>
    <h2>${isLogin ? "Sign in to Pasal" : "Join Pasal"}</h2>
    <form id="authForm" class="form-stack">
      ${isLogin ? "" : '<label>Full name<input name="name" required autocomplete="name"></label>'}
      <label>Email address<input name="email" type="email" required autocomplete="email"></label>
      ${isLogin ? "" : '<label>Phone number<input name="phone" type="tel" required autocomplete="tel"></label>'}
      <label>Password<input name="password" type="password" minlength="6" required autocomplete="${isLogin ? "current" : "new"}-password"></label>
      ${isLogin ? '<button class="text-button" type="button" id="forgotPassword">Forgot password?</button>' : '<label class="check-row"><input type="checkbox" required><span>I agree to the terms and privacy policy</span></label>'}
      <button class="button primary full" type="submit">${isLogin ? "Sign in" : "Create account"}</button>
    </form>
    <p class="switch-auth">${isLogin ? "New to Pasal?" : "Already have an account?"} <button class="text-button" type="button" data-auth-mode="${isLogin ? "signup" : "login"}">${isLogin ? "Create account" : "Sign in"}</button></p>`;

  dialog.showModal();
  content.querySelector("#authForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const payload = Object.fromEntries(data.entries());

    try {
      const response = await fetch(`/api/auth/${isLogin ? "login" : "signup"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Authentication failed");

      store.user = result.user;
      store.token = result.token;
      saveStore();
      accountButton.textContent = store.user.name;
      dialog.close();
      toast(isLogin ? "Signed in" : "Account created");
    } catch (error) {
      toast(error.message);
    }
  });

  content.querySelector("[data-auth-mode]").addEventListener("click", (event) => showAuth(event.currentTarget.dataset.authMode));
  content.querySelector("#forgotPassword")?.addEventListener("click", () => toast("Password reset instructions would be emailed"));
}

function showProduct(id) {
  const product = products.find((entry) => entry.id === id);
  document.querySelector("#productContent").innerHTML = `<div class="product-detail">
    <img src="${product.image}" alt="${product.name}">
    <div><p class="eyebrow">${product.category}</p><h2>${product.name}</h2><p class="detail-rating">★ ${product.rating} · In stock</p><p class="detail-price">${money(product.price)}</p>
    <p>Designed for everyday use with comfortable materials and a clean finish.</p>
    <div class="detail-options"><label>Size<select><option>Small</option><option>Medium</option><option>Large</option></select></label><label>Quantity<input type="number" value="1" min="1" max="5"></label></div>
    <button class="button primary full" type="button" id="detailAdd">Add to cart</button></div>
  </div>`;
  document.querySelector("#productDialog").showModal();
  document.querySelector("#detailAdd").addEventListener("click", () => { addToCart(product.id); document.querySelector("#productDialog").close(); });
}

function showCheckout() {
  if (!store.cart.length) return toast("Your cart is empty");
  closePanels();
  const subtotal = store.cart.reduce((sum, item) => {
    const product = products.find((entry) => entry.id === item.id);
    return sum + product.price * item.quantity;
  }, 0);
  const delivery = subtotal >= 2500 ? 0 : 150;
  document.querySelector("#checkoutContent").innerHTML = `<p class="eyebrow">Secure checkout</p><h2>Delivery and payment</h2>
    <form id="checkoutForm" class="checkout-layout">
      <div class="checkout-fields">
        <h3>Delivery address</h3>
        <label>Full name<input name="name" value="${store.user?.name || ""}" required></label>
        <label>Phone number<input name="phone" type="tel" required></label>
        <label>Address<textarea name="address" required></textarea></label>
        <h3>Payment method</h3>
        <div class="payment-options"><label><input type="radio" name="payment" value="COD" checked><span>Cash on delivery</span></label><label><input type="radio" name="payment" value="eSewa"><span>eSewa</span></label><label><input type="radio" name="payment" value="Khalti"><span>Khalti</span></label></div>
      </div>
      <aside class="order-summary"><h3>Order summary</h3><div><span>Subtotal</span><strong>${money(subtotal)}</strong></div><div><span>Delivery</span><strong>${delivery ? money(delivery) : "Free"}</strong></div><div class="summary-total"><span>Total</span><strong>${money(subtotal + delivery)}</strong></div><button class="button primary full" type="submit">Place order</button></aside>
    </form>`;
  document.querySelector("#checkoutDialog").showModal();
  document.querySelector("#checkoutForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const order = { id: `PS-${Date.now().toString().slice(-6)}`, date: new Date().toLocaleDateString(), status: "Placed", total: subtotal + delivery, items: [...store.cart], address: data.get("address"), payment: data.get("payment") };
    store.orders.unshift(order);
    store.cart = [];
    saveStore();
    updateCart();
    renderOrders();
    event.currentTarget.innerHTML = `<div class="order-success"><div>✓</div><p class="eyebrow">Order confirmed</p><h2>Thank you for your order</h2><p>Order ${order.id} has been placed.</p><button class="button primary" type="button" id="doneCheckout">Continue shopping</button></div>`;
    document.querySelector("#doneCheckout").addEventListener("click", () => document.querySelector("#checkoutDialog").close());
  });
}

function renderOrders() {
  const container = document.querySelector("#ordersList");
  if (!store.orders.length) {
    container.innerHTML = '<p class="muted">Sign in and place an order to see it here.</p>';
    return;
  }
  container.innerHTML = store.orders.map((order) => `<article class="order-row"><div><span>Order ${order.id}</span><strong>${money(order.total)}</strong></div><div><span>${order.date}</span><span class="status">${order.status}</span></div></article>`).join("");
}

searchInput.addEventListener("input", renderProducts);
categoryFilter.addEventListener("change", renderProducts);
sortProducts.addEventListener("change", renderProducts);
document.querySelector("#cartButton").addEventListener("click", openCart);
overlay.addEventListener("click", closePanels);
document.querySelector("#checkoutButton").addEventListener("click", showCheckout);
accountButton.addEventListener("click", () => {
  if (!store.user) return showAuth("login");

  const content = document.querySelector("#authContent");
  content.innerHTML = `<p class="eyebrow">Your account</p><h2>${store.user.name}</h2><p>${store.user.email}</p>
    <button id="logoutButton" class="button primary full" type="button">Log out</button>`;
  document.querySelector("#authDialog").showModal();
  document.querySelector("#logoutButton").addEventListener("click", () => {
    store.user = null;
    store.token = null;
    saveStore();
    accountButton.textContent = "Sign in";
    document.querySelector("#authDialog").close();
    toast("Signed out");
  });
});
document.querySelector("#wishlistButton").addEventListener("click", () => toast(store.wishlist.length ? `${store.wishlist.length} saved items` : "Your wishlist is empty"));
document.querySelector("#useOffer").addEventListener("click", () => toast("Code PASAL15 copied: 15% off"));

document.querySelectorAll(".category-card").forEach((button) => button.addEventListener("click", () => { categoryFilter.value = button.dataset.category; renderProducts(); document.querySelector("#products").scrollIntoView(); }));

document.addEventListener("click", (event) => {
  const closeButton = event.target.closest("[data-close]");
  if (closeButton) { const dialog = document.querySelector(`#${closeButton.dataset.close}`); if (dialog?.close) dialog.close(); else closePanels(); }
  const addButton = event.target.closest("[data-add]");
  if (addButton) addToCart(Number(addButton.dataset.add));
  const wishlistButton = event.target.closest("[data-wishlist]");
  if (wishlistButton) {
    const id = Number(wishlistButton.dataset.wishlist);
    store.wishlist = store.wishlist.includes(id) ? store.wishlist.filter((item) => item !== id) : [...store.wishlist, id];
    saveStore(); renderProducts(); toast(store.wishlist.includes(id) ? "Saved to wishlist" : "Removed from wishlist");
  }
  const productButton = event.target.closest("[data-product]");
  if (productButton) showProduct(Number(productButton.dataset.product));
  const removeButton = event.target.closest("[data-remove]");
  if (removeButton) { store.cart = store.cart.filter((item) => item.id !== Number(removeButton.dataset.remove)); updateCart(); }
  const quantityButton = event.target.closest("[data-quantity]");
  if (quantityButton) {
    const item = store.cart.find((entry) => entry.id === Number(quantityButton.dataset.quantity));
    item.quantity += Number(quantityButton.dataset.change);
    if (item.quantity < 1) store.cart = store.cart.filter((entry) => entry.id !== item.id);
    updateCart();
  }
});

if (store.user) accountButton.textContent = store.user.name;
renderProducts();
updateCart();
renderOrders();
