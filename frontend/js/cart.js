/**
 * DE-REGO — CART & CHECKOUT JS
 * Paystack Payment Integration
 */

const DELIVERY_FEE = 1500;
let promoDiscount = 0;
let currentStep = 1;
let orderData = {};

document.addEventListener('DOMContentLoaded', () => {
  renderCart();
  initCheckout();
  window.addEventListener('cartUpdated', renderCart);
});

function renderCart() {
  const items = Cart.getAll();
  const cartLayout = document.getElementById('cartLayout');
  const cartEmpty = document.getElementById('cartEmpty');

  Cart.updateCount();

  if (items.length === 0) {
    if (cartLayout) cartLayout.style.display = 'none';
    if (cartEmpty) cartEmpty.style.display = 'block';
    return;
  }

  if (cartEmpty) cartEmpty.style.display = 'none';
  if (!cartLayout) return;

  const subtotal = Cart.getSubtotal();
  const total = subtotal + DELIVERY_FEE - promoDiscount;

  cartLayout.style.display = 'grid';
  cartLayout.innerHTML = `
    <div class="cart-items-card">
      <div class="cart-card-header">
        <h3>Your Order (${Cart.getCount()} items)</h3>
        <button class="clear-cart" onclick="clearAll()">Clear all</button>
      </div>
      ${items.map(renderCartItem).join('')}
    </div>
    <div class="cart-summary-card">
      <h3>Order Summary</h3>
      <div class="summary-row"><span>Subtotal</span><span>${fmt.currency(subtotal)}</span></div>
      <div class="summary-row"><span>Delivery Fee</span><span>${fmt.currency(DELIVERY_FEE)}</span></div>
      ${promoDiscount > 0 ? `<div class="summary-row" style="color:var(--green)"><span>Promo Discount</span><span>-${fmt.currency(promoDiscount)}</span></div>` : ''}
      <div class="summary-row summary-row--total"><span>Total</span><span>${fmt.currency(total)}</span></div>
      <button class="btn btn--gold btn--large checkout-btn" onclick="openCheckout()">
        Proceed to Checkout 🛒
      </button>
      <div style="text-align:center;margin-top:1rem">
        <a href="menu.html" style="font-size:0.82rem;color:var(--gray-4)">← Continue Shopping</a>
      </div>
    </div>
  `;
}

function renderCartItem(item) {
  return `
    <div class="cart-item">
      <div class="cart-item__img">${item.emoji || '🍽️'}</div>
      <div>
        <div class="cart-item__cat">${item.category || ''}</div>
        <div class="cart-item__name">${item.name}</div>
        <div class="cart-item__price">${fmt.currency(item.price * item.qty)}</div>
      </div>
      <div style="display:flex;flex-direction:column;align-items:flex-end;gap:0.5rem">
        <div class="cart-item__controls">
          <button class="qty-btn" onclick="updateQty(${item.id}, ${item.qty - 1})">−</button>
          <span class="qty-val">${item.qty}</span>
          <button class="qty-btn" onclick="updateQty(${item.id}, ${item.qty + 1})">+</button>
        </div>
        <button class="remove-item" onclick="removeItem(${item.id})" title="Remove">🗑️</button>
      </div>
    </div>
  `;
}

window.updateQty = function(id, qty) {
  Cart.updateQty(id, qty);
  renderCart();
};

window.removeItem = function(id) {
  Cart.remove(id);
  renderCart();
  Toast.info('Item removed from cart');
};

window.clearAll = function() {
  if (!confirm('Are you sure you want to clear your cart?')) return;
  Cart.clear();
  renderCart();
  Toast.info('Cart cleared');
};

// ============================================================ CHECKOUT

function initCheckout() {
  const modal = document.getElementById('checkoutModal');
  const overlay = document.getElementById('modalOverlay');
  const closeBtn = document.getElementById('modalClose');

  overlay?.addEventListener('click', closeCheckout);
  closeBtn?.addEventListener('click', closeCheckout);

  // Step navigation
  document.getElementById('toStep2')?.addEventListener('click', () => {
    if (!validateStep1()) return;
    goToStep(2);
  });
  document.getElementById('backToStep1')?.addEventListener('click', () => goToStep(1));
  document.getElementById('toStep3')?.addEventListener('click', () => {
    if (!validateStep2()) return;
    collectDeliveryData();
    goToStep(3);
    renderOrderSummaryMini();
  });
  document.getElementById('backToStep2')?.addEventListener('click', () => goToStep(2));

  // Delivery toggle
  document.querySelectorAll('input[name=delivery]').forEach(radio => {
    radio.addEventListener('change', () => {
      const isDelivery = radio.value === 'delivery';
      document.getElementById('deliveryFields').style.display = isDelivery ? 'block' : 'none';
    });
  });

  // Promo code
  document.getElementById('applyPromo')?.addEventListener('click', applyPromo);

  // Pay button
  document.getElementById('payNowBtn')?.addEventListener('click', initiatePayment);
}

window.openCheckout = function() {
  if (Cart.getAll().length === 0) {
    Toast.error('Your cart is empty');
    return;
  }
  const modal = document.getElementById('checkoutModal');
  modal?.classList.add('open');
  document.body.style.overflow = 'hidden';
  goToStep(1);
};

function closeCheckout() {
  document.getElementById('checkoutModal')?.classList.remove('open');
  document.body.style.overflow = '';
}

function goToStep(step) {
  currentStep = step;
  document.querySelectorAll('.checkout-panel').forEach(p => p.classList.remove('active'));
  document.getElementById(`step${step}`)?.classList.add('active');
  document.querySelectorAll('.checkout-step').forEach(s => {
    const n = parseInt(s.dataset.step);
    s.classList.toggle('active', n === step);
    s.classList.toggle('done', n < step);
  });
}

function validateStep1() {
  const first = document.getElementById('firstName')?.value.trim();
  const last = document.getElementById('lastName')?.value.trim();
  const email = document.getElementById('emailAddr')?.value.trim();
  const phone = document.getElementById('phone')?.value.trim();

  if (!first || !last) { Toast.error('Please enter your full name'); return false; }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { Toast.error('Please enter a valid email'); return false; }
  if (!phone) { Toast.error('Please enter your phone number'); return false; }
  return true;
}

function validateStep2() {
  const delivery = document.querySelector('input[name=delivery]:checked')?.value;
  if (delivery === 'delivery') {
    const address = document.getElementById('address')?.value.trim();
    const city = document.getElementById('city')?.value.trim();
    const state = document.getElementById('state')?.value;
    if (!address) { Toast.error('Please enter your delivery address'); return false; }
    if (!city) { Toast.error('Please enter your city'); return false; }
    if (!state) { Toast.error('Please select your state'); return false; }
  }
  return true;
}

function collectDeliveryData() {
  orderData = {
    customer: {
      firstName: document.getElementById('firstName').value,
      lastName: document.getElementById('lastName').value,
      email: document.getElementById('emailAddr').value,
      phone: document.getElementById('phone').value,
    },
    delivery: {
      type: document.querySelector('input[name=delivery]:checked')?.value,
      address: document.getElementById('address')?.value,
      city: document.getElementById('city')?.value,
      state: document.getElementById('state')?.value,
      instructions: document.getElementById('instructions')?.value,
    },
    items: Cart.getAll(),
    subtotal: Cart.getSubtotal(),
    deliveryFee: DELIVERY_FEE,
    discount: promoDiscount,
    total: Cart.getSubtotal() + DELIVERY_FEE - promoDiscount,
  };
}

function renderOrderSummaryMini() {
  const container = document.getElementById('orderSummaryMini');
  if (!container) return;
  const items = Cart.getAll();
  const subtotal = Cart.getSubtotal();
  const total = subtotal + DELIVERY_FEE - promoDiscount;

  container.innerHTML = `
    <div style="font-size:0.82rem;color:var(--gray-4);margin-bottom:0.75rem">${items.length} items</div>
    ${items.map(i => `
      <div style="display:flex;justify-content:space-between;font-size:0.875rem;margin-bottom:0.4rem">
        <span>${i.emoji} ${i.name} × ${i.qty}</span>
        <span>${fmt.currency(i.price * i.qty)}</span>
      </div>
    `).join('')}
    <div style="border-top:1px solid var(--gray-2);margin-top:0.75rem;padding-top:0.75rem;display:flex;justify-content:space-between;font-weight:700">
      <span>Total</span><span>${fmt.currency(total)}</span>
    </div>
  `;
}

function applyPromo() {
  const code = document.getElementById('promoCode')?.value.trim().toUpperCase();
  const msgEl = document.getElementById('promoMsg');
  const PROMOS = { 'WELCOME10': 0.10, 'NEWUSER': 0.15, 'SPECIAL20': 0.20 };

  if (PROMOS[code]) {
    const subtotal = Cart.getSubtotal();
    promoDiscount = Math.round(subtotal * PROMOS[code]);
    if (msgEl) { msgEl.textContent = `✓ Promo applied! You save ${fmt.currency(promoDiscount)}`; msgEl.className = 'promo-msg success'; }
    renderCart();
    renderOrderSummaryMini();
  } else {
    if (msgEl) { msgEl.textContent = 'Invalid promo code'; msgEl.className = 'promo-msg error'; }
  }
}

async function initiatePayment() {
  const btn = document.getElementById('payNowBtn');
  btn.disabled = true;
  btn.textContent = 'Processing...';

  try {
    collectDeliveryData();

    // Create order in backend
    let orderId;
    try {
      const orderRes = await API.createOrder({
        items: orderData.items.map(i => ({ menu_item: i.id, quantity: i.qty })),
        delivery_type: orderData.delivery.type,
        delivery_address: `${orderData.delivery.address}, ${orderData.delivery.city}, ${orderData.delivery.state}`,
        special_instructions: orderData.delivery.instructions,
        promo_code: document.getElementById('promoCode')?.value.trim() || '',
      });
      orderId = orderRes.id;
    } catch (e) {
      // Demo mode - use local order ID
      orderId = 'DR' + Date.now();
    }

    orderData.orderId = orderId;

    // Initialize Paystack
    const handler = PaystackPop.setup({
      key: CONFIG.PAYSTACK_PUBLIC_KEY,
      email: orderData.customer.email,
      amount: orderData.total * 100, // Paystack expects kobo
      currency: 'NGN',
      ref: `DEREGO-${orderId}-${Date.now()}`,
      metadata: {
        order_id: orderId,
        customer_name: `${orderData.customer.firstName} ${orderData.customer.lastName}`,
        phone: orderData.customer.phone,
        custom_fields: [
          { display_name: 'Order ID', variable_name: 'order_id', value: orderId },
          { display_name: 'Delivery Type', variable_name: 'delivery_type', value: orderData.delivery.type },
        ],
      },
      callback: async function(response) {
        await handlePaymentSuccess(response, orderId);
      },
      onClose: function() {
        btn.disabled = false;
        btn.innerHTML = 'Pay with Paystack 💳';
        Toast.info('Payment cancelled');
      }
    });

    handler.openIframe();
  } catch (err) {
    btn.disabled = false;
    btn.innerHTML = 'Pay with Paystack 💳';
    Toast.error('Failed to initialize payment. Please try again.');
    console.error(err);
  }
}

async function handlePaymentSuccess(response, orderId) {
  try {
    // Verify with backend
    await API.verifyPayment(response.reference);
  } catch {}

  // Clear cart
  Cart.clear();
  closeCheckout();

  // Show success
  const successEl = document.getElementById('orderSuccess');
  const successIdEl = document.getElementById('successOrderId');
  if (successEl) {
    successEl.style.display = 'flex';
    if (successIdEl) successIdEl.textContent = orderId;
  }
}
