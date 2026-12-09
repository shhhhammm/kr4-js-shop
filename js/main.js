console.log('Файл main.js подключён');
console.log(product);
console.table(product);

function formatPrice(price) {
  return `${price} руб.`;
}

function calculateDiscount(price, discountPercent) {
  return price * discountPercent / 100;
}

function calculateFinalPrice(price, discountPercent) {
  const discountValue = calculateDiscount(price, discountPercent);
  return price - discountValue;
}

function getProductStatus(product) {
  if (product.isAvailable) return 'В наличии';
  return 'Нет в наличии';
}

function createProductSummary(product) {
  const finalPrice = calculateFinalPrice(product.price, product.discountPercent);
  const status = getProductStatus(product);
  return `${product.title}: ${formatPrice(finalPrice)} Статус: ${status}.`;
}

const discountValue = calculateDiscount(product.price, product.discountPercent);
const finalPrice = calculateFinalPrice(product.price, product.discountPercent);
const productSummary = createProductSummary(product);
const canBuy = product.price > 0 && product.isAvailable;
console.log('Цена:', formatPrice(product.price));
console.log('Скидка:', discountValue);
console.log('Итоговая цена:', finalPrice);
console.log('Статус:', getProductStatus(product));
console.log('Можно купить:', canBuy);
console.log('Скидка есть:', product.discountPercent !== 0);
console.log(productSummary);

const messageElement = document.querySelector('.js-message');
const productOutputElement = document.querySelector('.product-output');
if (messageElement) messageElement.textContent = 'JavaScript подключён корректно.';
if (productOutputElement) productOutputElement.textContent = productSummary;

// Учитываем переносы меню при изменении ширины окна и масштаба.
const siteHeader = document.querySelector('.site-header');

if (siteHeader) {
  const updateHeaderHeight = () => {
    document.documentElement.style.setProperty('--site-header-height', `${siteHeader.getBoundingClientRect().height}px`);
  };
  updateHeaderHeight();
  new ResizeObserver(updateHeaderHeight).observe(siteHeader);
}

const orderDialog = document.getElementById('order-dialog');

if (orderDialog) {
  const orderForm = document.getElementById('order-form');
  const successPanel = document.getElementById('order-success');
  const errorSummary = document.getElementById('order-errors');
  const fields = Array.from(orderForm.querySelectorAll('input:not([type="hidden"]), select'));
  let openingButton = null;
  let openingAnimation = null;
  let submitted = false;

  function clearErrors() {
    fields.forEach((field) => {
      field.setCustomValidity('');
      field.removeAttribute('aria-invalid');
      document.getElementById(`${field.id}-error`).textContent = '';
    });
    errorSummary.textContent = '';
    submitted = false;
  }

  function validateField(field) {
    field.setCustomValidity('');
    let message = '';
    const value = field.value.trim();

    if (field.required && (field.type === 'checkbox' ? !field.checked : !value)) {
      const messages = {
        name: 'Введите ваше имя.',
        email: 'Введите адрес электронной почты.',
        phone: 'Введите номер телефона.',
        topic: 'Выберите тему заявки.',
        agreement: 'Подтвердите согласие на обработку данных.',
      };
      message = messages[field.name];
    } else if (field.name === 'email' && field.validity.typeMismatch) {
      message = 'Введите e-mail в формате name@example.com.';
    } else if (field.name === 'phone' && value) {
      const digits = value.replace(/\D/g, '');
      if (!/^[+\d\s()\-]+$/.test(value) || !/^[78]\d{10}$/.test(digits) || (value.includes('+') && !/^\+7[^+]*$/.test(value))) {
        message = 'Введите 11 цифр, начиная с +7 или 8. Пробелы, скобки и дефисы допустимы.';
      }
    } else if (field.name === 'date' && field.validity.rangeUnderflow) {
      message = 'Выберите сегодняшнюю или более позднюю дату.';
    }

    if (!message && !field.validity.valid) message = 'Проверьте значение в этом поле.';
    field.setCustomValidity(message);
    if (message) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
    document.getElementById(`${field.id}-error`).textContent = message;
    return !message;
  }

  function updateSummary() {
    const count = fields.filter((field) => field.getAttribute('aria-invalid') === 'true').length;
    errorSummary.textContent = count ? `Проверьте отмеченные поля: ${count}. Подсказки находятся под каждым полем.` : '';
  }

  // Делегирование сохраняет заказ после поиска и перерисовки карточек.
  document.addEventListener('click', (event) => {
    const button = event.target.closest('.product-card__button[data-product]');
    if (!button) return;
    openingButton = button;
    orderForm.reset();
    clearErrors();
    const profile = window.ShopProfile?.get();
    const missing = !profile ? 'Войдите в личный кабинет, чтобы оформить заявку.' :
      !profile.phone ? 'Добавьте номер телефона в личном кабинете, чтобы оформить заявку.' : '';
    const profileNote = document.getElementById('order-profile-note');
    profileNote.hidden = !missing;
    profileNote.firstChild.textContent = missing + ' ';
    orderForm.hidden = Boolean(missing);
    if (profile) ['name', 'email', 'phone'].forEach((key) => {
      const field = orderForm.elements.namedItem(key);
      field.value = profile[key] || '';
      field.readOnly = true;
    });
    successPanel.hidden = true;
    document.getElementById('selected-product').value = button.dataset.product;
    document.getElementById('order-product-name').textContent = button.dataset.product;
    document.getElementById('order-product-price').textContent = button.closest('.product-card').querySelector('.product-card__price').textContent;
    const today = new Date();
    document.getElementById('order-date').min = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    document.body.classList.add('dialog-open');
    // showModal делает фон недоступным для фокуса и поддерживает Escape.
    orderDialog.showModal();
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      openingAnimation = orderDialog.animate([
        { opacity: 0, transform: 'translateY(18px) scale(0.98)' },
        { opacity: 1, transform: 'translateY(0) scale(1)' },
      ], { duration: 260, easing: 'ease-out' });
    }
    orderDialog.scrollTop = 0;
    document.getElementById('order-dialog-title').focus({ preventScroll: true });
  });

  orderDialog.querySelectorAll('[data-close-dialog]').forEach((button) => {
    button.addEventListener('click', () => orderDialog.close());
  });

  orderDialog.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    const focusable = Array.from(orderDialog.querySelectorAll(
      'button, input:not([type="hidden"]), select, textarea, a[href]',
    )).filter((element) => !element.disabled && element.getClientRects().length > 0);
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement.tabIndex === -1)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  function isBackdrop(event) {
    const rect = orderDialog.getBoundingClientRect();
    return event.target === orderDialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom);
  }

  // Закрываем только если на фоне началось и закончилось нажатие.
  let pointerStartedOnBackdrop = false;
  orderDialog.addEventListener('pointerdown', (event) => {
    pointerStartedOnBackdrop = isBackdrop(event);
  });
  orderDialog.addEventListener('pointerup', (event) => {
    if (pointerStartedOnBackdrop && isBackdrop(event)) orderDialog.close();
    pointerStartedOnBackdrop = false;
  });
  orderDialog.addEventListener('pointercancel', () => { pointerStartedOnBackdrop = false; });

  orderDialog.addEventListener('close', () => {
    openingAnimation?.cancel();
    openingAnimation = null;
    document.body.classList.remove('dialog-open');
    openingButton?.focus({ preventScroll: true });
  });

  fields.forEach((field) => {
    const revalidate = () => {
      if (submitted || field.hasAttribute('aria-invalid')) {
        validateField(field);
        if (submitted) updateSummary();
      }
    };
    field.addEventListener('input', revalidate);
    field.addEventListener('change', revalidate);
  });

  orderForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const profile = window.ShopProfile?.get();
    if (!profile || !profile.phone) {
      errorSummary.textContent = 'Для оформления войдите в кабинет и заполните телефон.';
      return;
    }
    ['name', 'email', 'phone'].forEach((key) => { orderForm.elements.namedItem(key).value = profile[key] || ''; });
    submitted = true;
    ['name', 'email', 'phone'].forEach((name) => {
      orderForm.elements.namedItem(name).value = orderForm.elements.namedItem(name).value.trim();
    });
    const invalidFields = fields.filter((field) => !validateField(field));
    updateSummary();
    if (invalidFields.length) {
      invalidFields[0].focus();
      return;
    }
    orderForm.hidden = true;
    successPanel.hidden = false;
    document.getElementById('success-message').focus();
    window.shopNotify('Заявка заполнена.');
  });
}

const standaloneOrder = document.getElementById('standalone-order');
const standaloneProduct = document.getElementById('standalone-product');
if (standaloneProduct) standaloneProduct.textContent = products[0].title;
function updateStandaloneProfile() {
  if (!standaloneOrder) return;
  const profile = window.ShopProfile?.get();
  standaloneOrder.hidden = !profile;
  document.getElementById('standalone-profile-note').hidden = Boolean(profile);
  if (profile) ['name', 'email'].forEach((key) => {
    const field = standaloneOrder.elements.namedItem(key);
    field.value = profile[key];
    field.readOnly = true;
  });
}
window.addEventListener('DOMContentLoaded', updateStandaloneProfile);
window.addEventListener('shop-profile-change', updateStandaloneProfile);
standaloneOrder?.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!window.ShopProfile?.get()) { updateStandaloneProfile(); return; }
  standaloneOrder.hidden = true;
  document.getElementById('standalone-success').hidden = false;
  window.shopNotify('Заявка заполнена.');
});
