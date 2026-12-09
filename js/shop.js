// Общая модель учебного магазина. Сервер и настоящая авторизация не используются.
(() => {
  const storageKey = 'shopproject-state-v1';
  const money = (value) => `${value.toLocaleString('ru-RU')} руб.`;
  const findProduct = (id) => products.find((item) => item.id === Number(id));
  const element = createProductElement;
  const link = (text, href, className = '') => {
    const node = element('a', className, text);
    node.href = href;
    return node;
  };
  const button = (text, action, id) => {
    const node = element('button', 'button button--secondary', text);
    node.type = 'button';
    node.dataset[action] = id;
    return node;
  };
  let state = { cart: [], profile: null, loggedIn: false, orders: [] };
  const announce = (message, type) => window.shopNotify(message, type);
  function readState() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (!saved || typeof saved !== 'object') return;
      const cart = Array.isArray(saved.cart) ? saved.cart.filter((row, index, rows) =>
        row && Number.isInteger(row.id) && findProduct(row.id) && Number.isInteger(row.quantity) && row.quantity > 0 && row.quantity <= 99 &&
        rows.findIndex((other) => other?.id === row.id) === index,
      ) : [];
      const profile = saved.profile && typeof saved.profile.name === 'string' &&
        typeof saved.profile.email === 'string' ? {
          name: saved.profile.name.slice(0, 80), email: saved.profile.email.slice(0, 120),
          address: typeof saved.profile.address === 'string' ? saved.profile.address.slice(0, 250) : '',
          phone: typeof saved.profile.phone === 'string' ? saved.profile.phone.slice(0, 30) : '',
        } : null;
      const orders = Array.isArray(saved.orders) ? saved.orders.filter((order) =>
        order && typeof order.id === 'string' && Number.isFinite(Date.parse(order.date)) &&
        Array.isArray(order.items) && order.items.length > 0 && order.items.every((row) =>
          row && typeof row.title === 'string' && Number.isFinite(row.price) && row.price >= 0 &&
          Number.isInteger(row.quantity) && row.quantity > 0 && row.quantity <= 99),
      ) : [];
      state = { cart, profile, loggedIn: saved.loggedIn === true && !!profile, orders };
    } catch {
      announce('Не удалось прочитать сохранённые данные. Магазин работает в текущей вкладке.', 'error');
    }
  }
  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
      window.dispatchEvent(new Event('shop-profile-change'));
      return true;
    } catch {
      announce('Не удалось сохранить данные в браузере. Изменения доступны до перезагрузки страницы.', 'error');
      return false;
    }
  }
  const cartCount = () => state.cart.reduce((sum, row) => sum + row.quantity, 0);
  const hasInCart = id => state.cart.some(row => row.id === id);
  const cartSubtotal = () => state.cart.reduce((sum, row) => sum + findProduct(row.id).price * row.quantity, 0);
  const discount = () => { try { return JSON.parse(localStorage.getItem('shop-promo-v1')) === 'SHOP10' ? 0.1 : 0; } catch { return 0; } };
  const cartTotal = () => Math.round(cartSubtotal() * (1 - discount()));
  function updateCount() {
    const count = cartCount();
    document.querySelectorAll('[data-cart-count]').forEach(node => {
      node.textContent = count;
      node.hidden = count === 0;
      node.closest('.site-shortcut')?.setAttribute('aria-label', count ? `Корзина, товаров: ${count}` : 'Корзина');
    });
    document.querySelectorAll('[data-add-to-cart]').forEach(button => {
      const item = findProduct(button.dataset.addToCart);
      if (item) updateCartButton(button, item);
    });
  }
  function renderProduct() {
    const container = document.getElementById('product-detail-page');
    if (!container) return;
    const id = new URLSearchParams(location.search).get('id');
    const item = findProduct(id === null ? 1 : id);
    container.replaceChildren();
    if (!item) {
      document.title = 'Товар не найден — ПиксельПорт';
      container.append(element('h1', '', 'Товар не найден'), link('Вернуться в каталог', 'catalog.html'));
      return;
    }
    document.title = `${item.title} — ПиксельПорт`;
    const breadcrumbs = element('nav', 'breadcrumbs');
    breadcrumbs.setAttribute('aria-label', 'Хлебные крошки');
    breadcrumbs.append(link('Главная', 'index.html'), ' / ', link('Каталог', 'catalog.html'), ` / ${item.model}`);
    const detail = element('div', 'product-detail');
    const media = element('div', 'product-detail__media');
    const image = element('img', 'product-detail__image');
    Object.entries(item.image).forEach(([key, value]) => image.setAttribute(key, value));
    image.sizes = '(min-width: 768px) 45vw, 90vw';
    media.append(image);
    const intro = element('div', 'product-detail__intro');
    intro.append(element('p', 'product-detail__category', item.categoryTitle),
      element('h1', '', item.title), element('p', 'product-detail__description', item.description),
      link('Отзывы покупателей', '#product-reviews'));
    const purchase = element('div', 'product-detail__purchase');
    purchase.dataset.productTools = '';
    const prices = element('div', 'product-detail__prices');
    prices.append(element('strong', 'detail-price', money(item.price)));
    if (item.oldPrice) prices.append(element('del', 'product-card__old-price', money(item.oldPrice)));
    purchase.append(element('p', 'stock-status', 'В наличии'), prices, createCartButton(item));
    detail.append(intro, media, purchase);
    const specs = element('section', 'product-section');
    const details = element('dl', 'product-specs');
    const features = [
      ['Артикул', `SP-${String(item.id).padStart(3, '0')}`],
      ['Бренд', item.brand], ['Модель', item.model],
      ...(productSpecifications[item.id] || []),
    ];
    features.forEach(([name, value]) => {
      const row = element('div', 'product-specs__row');
      row.append(element('dt', '', name), element('dd', '', value));
      details.append(row);
    });
    specs.append(element('h2', '', 'Характеристики'), details);
    const reviews = element('div');
    reviews.id = 'product-reviews';
    const relatedSection = element('section', 'product-section');
    const related = element('div', 'products-grid');
    renderProducts(related, products.filter((other) => other.category === item.category && other.id !== item.id).slice(0, 3));
    // На странице товара оставляем покупку через корзину.
    related.querySelectorAll('[data-product]').forEach((node) => node.remove());
    relatedSection.append(element('h2', '', 'Похожие товары'), related);
    container.append(breadcrumbs, detail, specs, reviews, relatedSection);
  }
  function renderCart() {
    const container = document.getElementById('cart-content');
    if (!container) return;
    container.replaceChildren();
    document.getElementById('checkout-panel').hidden = state.cart.length === 0;
    if (!state.cart.length) {
      container.append(element('div', 'shop-panel', 'Ваша корзина пока пуста.'),
        link('Выбрать товары', 'catalog.html', 'button button--primary'));
      return;
    }
    state.cart.forEach((row) => {
      const item = findProduct(row.id);
      const article = element('article', 'cart-item');
      const image = element('img', 'cart-item__image');
      image.src = item.image.src;
      image.alt = item.image.alt;
      image.width = 120;
      image.height = 100;
      const info = element('div');
      const title = element('h2', 'cart-item__title');
      title.append(link(item.title, `product.html?id=${item.id}`));
      info.append(title, element('p', '', `${money(item.price)} / шт.`));
      const controls = element('div', 'quantity-control');
      const minus = button('−', 'decrease', item.id);
      minus.disabled = row.quantity === 1;
      minus.setAttribute('aria-label', `Уменьшить количество: ${item.title}`);
      const plus = button('+', 'increase', item.id);
      plus.disabled = row.quantity === 99;
      plus.setAttribute('aria-label', `Увеличить количество: ${item.title}`);
      controls.append(minus, element('span', '', `${row.quantity} шт.`), plus);
      const remove = button('Удалить', 'removeItem', item.id);
      remove.setAttribute('aria-label', `Удалить: ${item.title}`);
      article.append(image, info, controls, element('strong', '', money(item.price * row.quantity)), remove);
      container.append(article);
    });
    const summary = element('div', 'shop-toolbar shop-panel');
    if (discount()) summary.append(element('span', '', `Скидка 10%: −${money(cartSubtotal() - cartTotal())}`));
    summary.append(element('strong', 'detail-price', `Итого: ${money(cartTotal())}`),
      element('span', '', `Товаров: ${cartCount()}`), button('Очистить корзину', 'clearCart', 'all'));
    container.append(summary);
    document.getElementById('checkout-login').hidden = state.loggedIn;
    document.getElementById('checkout-profile-note').hidden = !state.loggedIn;
    const form = document.getElementById('checkout-form');
    form.hidden = !state.loggedIn;
    if (state.loggedIn && !form.dataset.prefilled) {
      fillProfile(form);
      form.dataset.prefilled = 'true';
    }
  }
  function fillProfile(form) {
    ['name', 'email', 'address', 'phone'].forEach((key) => {
      const field = form.elements.namedItem(key);
      if (field) field.value = state.profile?.[key] || '';
    });
  }
  function orderTotal(order) {
    return Math.round(order.items.reduce((sum, row) => sum + row.price * row.quantity, 0) * (1 - (order.discount === 0.1 ? 0.1 : 0)));
  }
  function updateAccountIdentity() {
    document.getElementById('account-name').textContent = state.profile.name;
    document.getElementById('account-email').textContent = state.profile.email;
    document.getElementById('account-initial').textContent = Array.from(state.profile.name.trim())[0]?.toLocaleUpperCase('ru') || 'П';
  }
  function renderAccount() {
    if (!document.getElementById('login-panel')) return;
    document.getElementById('login-panel').hidden = state.loggedIn;
    document.getElementById('account-content').hidden = !state.loggedIn;
    fillProfile(document.getElementById('login-form'));
    if (!state.loggedIn) return;
    updateAccountIdentity();
    fillProfile(document.getElementById('profile-form'));
    const list = document.getElementById('orders-list');
    list.replaceChildren();
    if (!state.orders.length) list.append(element('p', '', 'Заказов пока нет. Выберите товары в каталоге и оформите заказ в корзине.'), link('Открыть каталог', 'catalog.html'));
    [...state.orders].reverse().forEach((order) => {
      const card = element('article', 'order-history');
      const heading = element('div', 'order-history__header');
      const date = element('time', '', new Date(order.date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }));
      date.dateTime = order.date;
      heading.append(element('h3', '', `Заказ № ${order.id}`), date);
      card.append(heading);
      const items = element('ul');
      order.items.forEach(row => {
        const line = element('li');
        line.append(element('span', '', `${row.title} × ${row.quantity}`), element('strong', '', money(row.price * row.quantity)));
        items.append(line);
      });
      card.append(items, element('strong', '', `Итого: ${money(orderTotal(order))}`));
      list.append(card);
    });
  }
  function formValues(form) {
    const values = {};
    for (const field of form.querySelectorAll('input')) {
      field.value = field.value.trim();
      values[field.name] = field.value;
    }
    return form.reportValidity() ? values : null;
  }
  document.addEventListener('click', (event) => {
    const target = event.target.closest('button');
    if (!target) return;
    const data = target.dataset;
    if (data.addToCart) {
      const item = findProduct(data.addToCart);
      if (!item) return;
      if (hasInCart(item.id)) {
        location.assign('cart.html');
        return;
      }
      state.cart.push({ id: item.id, quantity: 1 });
      const saved = save();
      updateCount();
      if (saved) announce(`${item.title} — добавлено в корзину.`);
      return;
    }
    const action = ['increase', 'decrease', 'removeItem', 'clearCart'].find((key) => key in data);
    if (!action) return;
    const row = state.cart.find((entry) => entry.id === Number(data[action]));
    if (action === 'clearCart') state.cart = [];
    else if (!row) return;
    else if (action === 'removeItem') state.cart = state.cart.filter((entry) => entry !== row);
    else row.quantity = Math.max(1, Math.min(99, row.quantity + (action === 'increase' ? 1 : -1)));
    const saved = save();
    updateCount();
    renderCart();
    const next = document.querySelector(`[data-${action.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}="${data[action]}"]:not(:disabled)`)
      || document.querySelector('#cart-content button, #cart-content a');
    next?.focus();
    if (saved) announce(`Корзина обновлена. Товаров: ${cartCount()}. Итого: ${money(cartTotal())}`);
  });
  document.getElementById('login-form')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const values = formValues(event.target);
    if (!values) return;
    state.profile = { ...values, address: state.profile?.address || '', phone: state.profile?.phone || '' };
    state.loggedIn = true;
    const saved = save();
    renderAccount();
    if (saved) announce('Вы вошли в личный кабинет.');
    document.getElementById('profile-name').focus();
  });
  document.getElementById('profile-phone')?.addEventListener('input', (event) => event.target.setCustomValidity(''));
  document.getElementById('profile-form')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const phone = event.target.elements.namedItem('phone');
    const digits = phone.value.replace(/\D/g, '');
    phone.setCustomValidity(phone.value && (!/^[+\d\s()\-]+$/.test(phone.value) || !/^[78]\d{10}$/.test(digits) || (phone.value.includes('+') && !/^\+7[^+]*$/.test(phone.value))) ? 'Введите 11 цифр, начиная с +7 или 8.' : '');
    const values = formValues(event.target);
    if (!values) return;
    state.profile = values;
    updateAccountIdentity();
    const saved = save();
    document.getElementById('profile-status').textContent = saved ? 'Профиль сохранён.' : 'Профиль изменён только в текущей вкладке.';
    if (saved) announce('Профиль сохранён.');
  });
  document.getElementById('logout')?.addEventListener('click', () => {
    state.loggedIn = false;
    const saved = save();
    renderAccount();
    if (saved) announce('Вы вышли из личного кабинета.');
    document.getElementById('login-name').focus();
  });
  document.getElementById('checkout-form')?.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!state.loggedIn || !state.cart.length) return;
    const values = formValues(event.target);
    if (!values) return;
    if (!values.address.trim()) { document.getElementById('checkout-address-error').textContent = 'Укажите адрес в личном кабинете или выберите сохранённый адрес.'; announce('Укажите адрес доставки в личном кабинете или выберите сохранённый.', 'error'); return; }
    const order = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: new Date().toISOString(), customer: values, discount: discount(),
      items: state.cart.map((row) => ({ title: findProduct(row.id).title, price: findProduct(row.id).price, quantity: row.quantity })),
    };
    state.orders.push(order);
    state.cart = [];
    const saved = save();
    updateCount();
    renderCart();
    const result = document.getElementById('checkout-result');
    result.hidden = false;
    result.replaceChildren(element('h2', '', 'Заказ сохранён в браузере'),
      element('p', '', `Заказ № ${order.id}. Итого: ${money(orderTotal(order))}.`));
    if (saved) result.append(link('Посмотреть в личном кабинете', 'account.html'));
    else result.append(element('p', '', 'Браузер не сохранил заказ. Он доступен только в текущей вкладке до перезагрузки.'));
    if (saved) announce('Заказ сохранён в браузере.');
    result.tabIndex = -1;
    result.focus();
  });
  function refreshFromStorage() {
    state = { cart: [], profile: null, loggedIn: false, orders: [] };
    readState();
    updateCount();
    const checkout = document.getElementById('checkout-form');
    if (checkout) delete checkout.dataset.prefilled;
    renderCart();
    renderAccount();
    window.dispatchEvent(new Event('shop-profile-change'));
  }
  window.addEventListener('storage', (event) => {
    if (event.key === storageKey || event.key === null) refreshFromStorage();
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) refreshFromStorage();
  });
  window.ShopCart = { has: hasInCart };
  window.ShopProfile = { get: () => state.loggedIn ? { ...state.profile } : null };
  window.addEventListener('shop-promo-change', renderCart);
  readState();
  updateCount();
  renderProduct();
  renderCart();
  renderAccount();
})();
