const sizes = ["Small", "Medium", "Large"];
const productGrid = document.querySelector(".product-grid");
const productCards = [...productGrid.querySelectorAll(".product-card")];
const productDialog = document.querySelector("#product-dialog");
const productDialogImage = document.querySelector("#product-dialog-image");
const productDialogName = document.querySelector("#product-dialog-name");
const productDialogPrice = document.querySelector("#product-dialog-price");
const productDialogStock = document.querySelector("#product-dialog-stock");
const productDialogStatus = document.querySelector("#product-dialog-status");
const productDialogAdd = document.querySelector("#product-dialog-add");
const sizeOptionButtons = [...productDialog.querySelectorAll(".size-option")];
let selectedProduct = null;
let selectedSize = "Medium";
const getSizeStockCount = (product, size) => {
  const stockCount = Number(product.dataset[`stock${size}`]);
  return Number.isInteger(stockCount) && stockCount > 0 ? stockCount : 0;
};
const getStockCount = (product) => {
  return sizes.reduce(
    (total, size) => total + getSizeStockCount(product, size),
    0
  );
};

const soldOutProductIds = new Set(
  productCards
    .filter((product) => getStockCount(product) === 0)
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
const orderConfirmation = document.querySelector("#order-confirmation");
const orderDraftLink = document.querySelector("#order-draft-link");
const confirmOrderButton = document.querySelector("#confirm-order");
const formerPurchases = document.querySelector("#former-purchases");
const formerPurchasesList = document.querySelector("#former-purchases-list");
const formerPurchasesEmpty = document.querySelector("#former-purchases-empty");
const orderStatus = document.querySelector("#order-status");
const cartNavCount = document.querySelector("#cart-nav-count");
const navButtons = [...document.querySelectorAll(".section-nav button")];
const pagePanels = [...document.querySelectorAll(".page-panel")];
const pendingOrderStorageKey = "jorts-pending-order";

function restorePendingOrder() {
  const savedOrder = sessionStorage.getItem(pendingOrderStorageKey);
  if (!savedOrder) return null;

  const order = JSON.parse(savedOrder);
  if (
    typeof order.reference !== "string" ||
    !Number.isFinite(order.total) ||
    !Array.isArray(order.purchaseItems)
  ) {
    sessionStorage.removeItem(pendingOrderStorageKey);
    cartStatus.textContent =
      "Your pending order could not be restored. Please prepare it again.";
    return null;
  }

  return order;
}

let pendingOrder = restorePendingOrder();

if (pendingOrder) {
  checkoutDetails.hidden = false;
  checkoutStart.hidden = true;
  orderConfirmation.hidden = false;
  orderDraftLink.hidden = true;
  checkoutForm.querySelectorAll("input, textarea, button").forEach((field) => {
    field.disabled = true;
  });
}

function isAppleMobileDevice() {
  return /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function getSmsUrl(body) {
  const bodyParameter = `body=${encodeURIComponent(body)}`;
  const separator = isAppleMobileDevice() ? "&" : "?";
  return `sms:+2347011114545${separator}${bodyParameter}`;
}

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
if (pendingOrder) {
  showPanel("cart-section");
  cartStatus.textContent =
    "Return here after sending your order message, then confirm below.";
}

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
  const stockCount = getStockCount(product);
  const stockStatus = product.querySelector(".stock-status");

  stockStatus.textContent = `In stock: ${stockCount}`;
  stockStatus.dataset.inStock = String(stockCount > 0);
}

function openProductDetails(product) {
  selectedProduct = product;
  selectedSize = getSizeStockCount(product, selectedSize) > 0
    ? selectedSize
    : sizes.find((size) => getSizeStockCount(product, size) > 0) ?? "Medium";

  const image = product.querySelector(".product-icon img");
  productDialogImage.src = image.getAttribute("src");
  productDialogImage.alt = product.dataset.productName;
  productDialogName.textContent = product.dataset.productName;
  productDialogPrice.replaceChildren(
    ...Array.from(
      product.querySelector(".product-icon-price").childNodes,
      (node) => node.cloneNode(true)
    )
  );

  const stockCount = getStockCount(product);
  productDialogStock.textContent = `In stock: ${stockCount}`;
  productDialogStock.dataset.inStock = String(stockCount > 0);
  productDialogAdd.disabled = stockCount === 0;
  productDialogAdd.textContent = stockCount === 0 ? "Sold out" : "Add to cart";
  productDialogStatus.textContent = "";

  for (const button of sizeOptionButtons) {
    button.disabled = getSizeStockCount(product, button.dataset.size) === 0;
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.size === selectedSize)
    );
  }

  productDialog.showModal();
}

productGrid.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;

  const icon = event.target.closest(".product-icon");
  if (!icon) return;

  openProductDetails(icon.closest(".product-card"));
});

document.querySelector("#product-dialog-close").addEventListener("click", () => {
  productDialog.close();
});

productDialog.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    event.preventDefault();
    productDialog.close();
  }
});

productDialog.addEventListener("click", (event) => {
  if (event.target === productDialog) {
    productDialog.close();
  }
});

for (const button of sizeOptionButtons) {
  button.addEventListener("click", () => {
    selectedSize = button.dataset.size;

    for (const option of sizeOptionButtons) {
      option.setAttribute(
        "aria-pressed",
        String(option === button)
      );
    }
  });
}

productDialogAdd.addEventListener("click", () => {
  if (!selectedProduct) {
    productDialogStatus.textContent = "Select a product before adding it to your cart.";
    return;
  }

  if (getSizeStockCount(selectedProduct, selectedSize) === 0) {
    productDialogStatus.textContent =
      `${selectedProduct.dataset.productName} is sold out in size ${selectedSize}.`;
    return;
  }

  const productId = selectedProduct.dataset.productId;
  const size = selectedSize;
  const cartKey = `${productId}:${size}`;
  const existingItem = cart.get(cartKey);

  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    cart.set(cartKey, {
      productId,
      name: selectedProduct.dataset.productName,
      size,
      price: Number(selectedProduct.dataset.price),
      quantity: 1
    });
  }

  cartStatus.textContent =
    `${selectedProduct.dataset.productName}, size ${size}, added to cart.`;
  renderCart();
  productDialog.close();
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

function openOrderDraft(method) {
  if (!pendingOrder) {
    pendingOrder = prepareOrder();
    if (!pendingOrder) return;

    sessionStorage.setItem(
      pendingOrderStorageKey,
      JSON.stringify({
        reference: pendingOrder.reference,
        total: pendingOrder.total,
        purchaseItems: pendingOrder.purchaseItems
      })
    );

    checkoutForm.querySelectorAll("input, textarea").forEach((field) => {
      field.disabled = true;
    });
  }

  const isSms = method === "sms";
  orderDraftLink.textContent = isSms ? "Reopen SMS draft" : "Reopen checkout email";
  orderDraftLink.target =
    isSms && isAppleMobileDevice() ? "_self" : "_blank";
  orderDraftLink.href = isSms
    ? getSmsUrl(pendingOrder.body)
    : `mailto:rtjorts@gmail.com?${new URLSearchParams({
      subject: `Jorts order ${pendingOrder.reference}`,
      body: pendingOrder.body
    })}`;
  orderConfirmation.hidden = false;
  cartStatus.textContent =
    isSms
      ? "Opening an SMS draft to +234 7011114545. Review and send it, then return here to confirm."
      : "Your email draft is opening. Send it, then return here to confirm.";
  orderDraftLink.click();
}

checkoutForm.addEventListener("submit", (event) => {
  event.preventDefault();
  openOrderDraft("email");
});

sendOrderSms.addEventListener("click", () => {
  openOrderDraft("sms");
});

confirmOrderButton.addEventListener("click", () => {
  if (!pendingOrder) {
    cartStatus.textContent =
      "Prepare an order message before confirming that it was sent.";
    return;
  }

  savePreparedOrder(pendingOrder);
  sessionStorage.removeItem(pendingOrderStorageKey);
  pendingOrder = null;
  checkoutForm.reset();
  checkoutForm.querySelectorAll("input, textarea, button").forEach((field) => {
    field.disabled = false;
  });
  checkoutForm.querySelectorAll("input, textarea").forEach((field) => {
    field.removeAttribute("aria-invalid");
    const errorElement = document.querySelector(`#${field.name}-error`);
    if (errorElement) {
      errorElement.textContent = "";
    }
  });
  orderConfirmation.hidden = true;
  orderDraftLink.hidden = false;
  checkoutDetails.hidden = true;
  checkoutStart.hidden = false;
  orderStatus.textContent =
    "Your order request is recorded on this device and is pending until the bank transfer is verified.";
});