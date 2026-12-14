const sizes = ["Small", "Medium", "Large"];
const productGrid = document.querySelector(".product-grid");
const productCards = [...productGrid.querySelectorAll(".product-card")];

const soldOutProductIds = new Set(
  productCards
    .filter((product) => product.dataset.soldOut === "true")
    .map((product) => product.dataset.productId)
);

const savedCart = localStorage.getItem("jorts-cart");
const savedEntries = savedCart ? JSON.parse(savedCart) : [];

const cart = new Map(
  savedEntries
    .map(([oldKey, item]) => {
      const productId = item.productId ?? oldKey.split(":")[0];
      const size = sizes.includes(item.size) ? item.size : "Medium";

      return [
        `${productId}:${size}`,
        { ...item, productId, size }
      ];
    })
    .filter(([, item]) => !soldOutProductIds.has(item.productId))
);

const cartItems = document.querySelector("#cart-items");
const cartCount = document.querySelector("#cart-count");
const cartTotal = document.querySelector("#cart-total");
const checkoutTotal = document.querySelector("#checkout-total");
const cartEmpty = document.querySelector("#cart-empty");
const cartStatus = document.querySelector("#cart-status");
const checkoutForm = document.querySelector("#checkout-form");
const checkoutStart = document.querySelector("#checkout-start");
const checkoutDetails = document.querySelector("#checkout-details");
const sendOrderSms = document.querySelector("#send-order-sms");
const formerPurchases = document.querySelector("#former-purchases");
const formerPurchasesList = document.querySelector("#former-purchases-list");
const formerPurchasesEmpty = document.querySelector("#former-purchases-empty");
const orderStatus = document.querySelector("#order-status");
const cartNavCount = document.querySelector("#cart-nav-count");
const navButtons = [...document.querySelectorAll(".section-nav button")];
const pagePanels = [...document.querySelectorAll(".page-panel")];

function showPanel(panelId) {
  for (const panel of pagePanels) {
    panel.hidden = panel.id !== panelId;
  }

  for (const button of navButtons) {
    if (button.dataset.panel === panelId) {
      button.setAttribute("aria-current", "page");
    } else {
      button.removeAttribute("aria-current");
    }
  }
}

for (const button of navButtons) {
  button.addEventListener("click", () => showPanel(button.dataset.panel));
}

document.querySelector(".site-title").addEventListener("click", () => {
  showPanel("products-panel");
});

showPanel("products-panel");

const formatPrice = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  minimumFractionDigits: 2
});

const savedPurchases = localStorage.getItem("jorts-former-purchases");
let formerPurchaseEntries = savedPurchases ? JSON.parse(savedPurchases) : [];

function renderFormerPurchases() {
  formerPurchasesList.replaceChildren();
  formerPurchasesEmpty.hidden = formerPurchaseEntries.length > 0;

  for (const purchase of formerPurchaseEntries) {
    const row = document.createElement("li");

    const heading = document.createElement("strong");
    heading.textContent = `${purchase.reference} — ${formatPrice.format(purchase.total)}`;

    const date = document.createElement("p");
    date.textContent = new Date(purchase.createdAt).toLocaleString();

    const items = document.createElement("p");
    items.textContent = purchase.items
      .map((item) => `${item.quantity} × ${item.name} (${item.size})`)
      .join(", ");

    row.append(heading, date, items);
    formerPurchasesList.append(row);
  }
}

renderFormerPurchases();

for (const product of productCards) {
  if (product.dataset.soldOut !== "true") continue;

  const button = product.querySelector(".add-to-cart");
  const slider = product.querySelector(".size-slider");

  button.disabled = true;
  button.textContent = "Sold out";
  slider.disabled = true;
}

productGrid.addEventListener("input", (event) => {
  const slider = event.target;

  if (!(slider instanceof HTMLInputElement) || !slider.matches(".size-slider")) {
    return;
  }

  const size = sizes[Number(slider.value)] ?? "Medium";
  const output = slider.closest(".size-picker")?.querySelector(".size-value");

  if (output) {
    output.textContent = size;
  }
});

productGrid.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;

  const button = event.target.closest(".add-to-cart");
  if (!button) return;

  const product = button.closest(".product-card");

  if (product.dataset.soldOut === "true") {
    cartStatus.textContent = `${product.dataset.productName} is sold out.`;
    return;
  }

  const productId = product.dataset.productId;
  const slider = product.querySelector(".size-slider");
  const size = sizes[Number(slider.value)] ?? "Medium";
  const cartKey = `${productId}:${size}`;
  const existingItem = cart.get(cartKey);

  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    cart.set(cartKey, {
      productId,
      name: product.dataset.productName,
      size,
      price: Number(product.dataset.price),
      quantity: 1
    });
  }

  cartStatus.textContent =
    `${product.dataset.productName}, size ${size}, added to cart.`;
  renderCart();
  showPanel("cart-section");
});

function renderCart() {
  cartItems.replaceChildren();

  let total = 0;
  let count = 0;

  for (const [cartKey, item] of cart) {
    const row = document.createElement("li");
    row.append(
      `${item.name} (${item.size}) — ${item.quantity} × ` +
      `${formatPrice.format(item.price)} `
    );

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.textContent = "Remove";
    removeButton.setAttribute(
      "aria-label",
      `Remove ${item.name}, size ${item.size}, from cart`
    );
    removeButton.addEventListener("click", () => {
      cart.delete(cartKey);
      renderCart();
    });

    row.append(removeButton);
    cartItems.append(row);

    count += item.quantity;
    total += item.price * item.quantity;
  }

  cartCount.textContent = String(count);
  cartNavCount.textContent = String(count);
  cartTotal.textContent = formatPrice.format(total);
  checkoutTotal.textContent = formatPrice.format(total);
  cartEmpty.hidden = cart.size > 0;

  localStorage.setItem("jorts-cart", JSON.stringify([...cart]));
}

renderCart();

checkoutStart.addEventListener("click", () => {
  if (cart.size === 0) {
    cartStatus.textContent = "Add an item to your cart before checking out.";
    return;
  }

  checkoutDetails.hidden = false;
  checkoutStart.hidden = true;
  checkoutForm.querySelector('input[name="name"]').focus();
});

const fieldErrors = {
  name: "Please enter your full name.",
  email: "Please enter a valid email address.",
  phone: "Please enter your phone number.",
  address: "Please enter your delivery address."
};

function validateCheckoutField(field) {
  const errorElement = document.querySelector(`#${field.name}-error`);
  const value = field.value.trim();
  let message = "";

  if (!value) {
    message = fieldErrors[field.name];
  } else if (field.type === "email" && !field.validity.valid) {
    message = fieldErrors.email;
  }

  field.setAttribute("aria-invalid", message ? "true" : "false");
  if (errorElement) {
    errorElement.textContent = message;
  }

  return !message;
}

checkoutForm.querySelectorAll("input, textarea").forEach((field) => {
  field.addEventListener("input", () => validateCheckoutField(field));
  field.addEventListener("blur", () => validateCheckoutField(field));
});

function prepareOrder() {
  if (cart.size === 0) {
    cartStatus.textContent = "Add an item to your cart before checking out.";
    return null;
  }

  const fields = [...checkoutForm.querySelectorAll("input, textarea")];
  const invalidFields = fields.filter((field) => !validateCheckoutField(field));

  if (invalidFields.length > 0) {
    cartStatus.textContent = "Please complete the highlighted checkout fields.";
    invalidFields[0].focus();
    return null;
  }

  const formData = new FormData(checkoutForm);
  const reference = `RT-${Date.now()}`;
  const items = [...cart.values()].map(
    (item) =>
      `${item.quantity} × ${item.name} (${item.size}) — ` +
      `${formatPrice.format(item.price * item.quantity)}`
  );
  const total = [...cart.values()].reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const body = [
    `Order reference: ${reference}`,
    `Name: ${formData.get("name")}`,
    `Email: ${formData.get("email")}`,
    `Phone: ${formData.get("phone")}`,
    `Delivery address: ${formData.get("address")}`,
    "",
    "Items:",
    ...items,
    "",
    `Total: ${formatPrice.format(total)}`,
    "",
    "I will pay by bank transfer. I understand the order is pending until payment is verified."
  ].join("\n");

  const purchaseItems = [...cart.values()].map((item) => ({
    name: item.name,
    size: item.size,
    quantity: item.quantity,
    price: item.price
  }));

  return { reference, total, body, purchaseItems };
}

function savePreparedOrder(order) {
  formerPurchaseEntries.unshift({
    reference: order.reference,
    createdAt: new Date().toISOString(),
    total: order.total,
    items: order.purchaseItems
  });
  localStorage.setItem(
    "jorts-former-purchases",
    JSON.stringify(formerPurchaseEntries)
  );

  cart.clear();
  renderCart();
  checkoutDetails.hidden = true;
  checkoutStart.hidden = false;
  renderFormerPurchases();
  showPanel("former-purchases");
}

checkoutForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const order = prepareOrder();
  if (!order) return;

  savePreparedOrder(order);
  orderStatus.textContent = "Your checkout email draft is opening. Review and send it to place the order.";

  const params = new URLSearchParams({
    subject: `Jorts order ${order.reference}`,
    body: order.body
  });
  window.location.href = `mailto:rtjorts@gmail.com?${params}`;
});

sendOrderSms.addEventListener("click", () => {
  const order = prepareOrder();
  if (!order) return;

  savePreparedOrder(order);
  orderStatus.textContent =
    "Your SMS draft is opening to +234 7011114545. Review and send the message to place the order.";
  window.location.href =
    `sms:+2347011114545?body=${encodeURIComponent(order.body)}`;
});