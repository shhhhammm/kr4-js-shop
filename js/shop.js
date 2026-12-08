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
  const notice = element('p', 'shop-notice');
  notice.setAttribute('role', 'status');
  document.body.append(notice);
  let noticeTimer;
  function announce(message) {
    clearTimeout(noticeTimer);
    notice.textContent = message;
    noticeTimer = setTimeout(() => { notice.textContent = ''; }, 5000);
  }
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
        } : null;
      const orders = Array.isArray(saved.orders) ? saved.orders.filter((order) =>
        order && typeof order.id === 'string' && Number.isFinite(Date.parse(order.date)) &&
        Array.isArray(order.items) && order.items.length > 0 && order.items.every((row) =>
          row && typeof row.title === 'string' && Number.isFinite(row.price) && row.price >= 0 &&
          Number.isInteger(row.quantity) && row.quantity > 0 && row.quantity <= 99),
      ) : [];
      state = { cart, profile, loggedIn: saved.loggedIn === true && !!profile, orders };
    } catch {
      announce('Не удалось прочитать сохранённые данные. Магазин работает в текущей вкладке.');
    }
  }
  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
      return true;
    } catch {
      announce('Не удалось сохранить данные в браузере. Изменения доступны до перезагрузки страницы.');
      return false;
    }
  }
  const cartCount = () => state.cart.reduce((sum, row) => sum + row.quantity, 0);
  const cartTotal = () => state.cart.reduce((sum, row) => sum + findProduct(row.id).price * row.quantity, 0);
  function updateCount() {
    document.querySelectorAll('[data-cart-count]').forEach((node) => { node.textContent = cartCount(); });
  }
  function renderProduct() {
    const container = document.getElementById('product-detail-page');
    if (!container) return;
    const id = new URLSearchParams(location.search).get('id');
    const item = findProduct(id === null ? 1 : id);
    container.replaceChildren();
    if (!item) {
      document.title = 'Товар не найден — ShopProject';
      container.append(element('h1', '', 'Товар не найден'), link('Вернуться в каталог', 'catalog.html'));
      return;
    }
    document.title = `${item.title} — ShopProject`;
    const breadcrumbs = element('nav', 'breadcrumbs');
    breadcrumbs.setAttribute('aria-label', 'Хлебные крошки');
    breadcrumbs.append(link('Главная', 'index.html'), ' / ', link('Каталог', 'catalog.html'), ` / ${item.title}`);
    const detail = element('div', 'product-detail');
    const image = element('img', 'product-detail__image');
    Object.entries(item.image).forEach(([key, value]) => image.setAttribute(key, value));
    image.sizes = '(min-width: 768px) 45vw, 90vw';
    const info = element('div', 'shop-panel');
    info.append(element('p', 'product-card__category', item.categoryTitle),
      element('p', 'stock-status', 'В наличии'), element('p', '', item.description));
    if (item.oldPrice) info.append(element('del', 'product-card__old-price', money(item.oldPrice)));
    info.append(element('p', 'detail-price', money(item.price)));
    const add = button('В корзину', 'addToCart', item.id);
    add.className = 'button button--primary';
    const actions = element('div', 'product-actions');
    actions.append(add, link('Перейти в корзину', 'cart.html', 'button button--secondary'));
    info.append(actions, element('p', 'image-note', 'Учебный магазин. Оформление заказа без оплаты.'));
    detail.append(image, info);
    const table = element('table', 'product-table');
    table.append(element('caption', '', `Характеристики: ${item.title}`));
    const tbody = element('tbody');
    const features = [
      ['Артикул', `SP-${String(item.id).padStart(3, '0')}`],
      ['Категория', item.categoryTitle], ...(productSpecifications[item.id] || []),
      ['Цена', money(item.price)], ['Наличие', 'В наличии'],
    ];
    features.forEach(([name, value]) => {
      const row = element('tr');
      const heading = element('th', '', name);
      heading.scope = 'row';
      row.append(heading, element('td', '', value));
      tbody.append(row);
    });
    table.append(tbody);
    const wrapper = element('div', 'table-wrapper');
    wrapper.tabIndex = 0;
    wrapper.setAttribute('role', 'region');
    wrapper.setAttribute('aria-label', 'Характеристики товара');
    wrapper.append(table);
    const related = element('div', 'products-grid');
    renderProducts(related, products.filter((other) => other.category === item.category && other.id !== item.id).slice(0, 3));
    // На странице товара оставляем покупку через корзину.
    related.querySelectorAll('[data-product]').forEach((node) => node.remove());
    container.append(breadcrumbs, element('h1', '', item.title), detail,
      element('h2', '', 'Характеристики'), wrapper, element('h2', '', 'Похожие товары'), related);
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
    summary.append(element('strong', 'detail-price', `Итого: ${money(cartTotal())}`),
      element('span', '', `Товаров: ${cartCount()}`), button('Очистить корзину', 'clearCart', 'all'));
    container.append(summary);
    document.getElementById('checkout-login').hidden = state.loggedIn;
    const form = document.getElementById('checkout-form');
    form.hidden = !state.loggedIn;
    if (state.loggedIn && !form.dataset.prefilled) {
      fillProfile(form);
      form.dataset.prefilled = 'true';
    }
  }
  function fillProfile(form) {
    ['name', 'email', 'address'].forEach((key) => {
      const field = form.elements.namedItem(key);
      if (field) field.value = state.profile?.[key] || '';
    });
  }
  function orderTotal(order) {
    return order.items.reduce((sum, row) => sum + row.price * row.quantity, 0);
  }
  function renderAccount() {
    if (!document.getElementById('login-panel')) return;
    document.getElementById('login-panel').hidden = state.loggedIn;
    document.getElementById('account-content').hidden = !state.loggedIn;
    fillProfile(document.getElementById('login-form'));
    if (!state.loggedIn) return;
    fillProfile(document.getElementById('profile-form'));
    const list = document.getElementById('orders-list');
    list.replaceChildren();
    if (!state.orders.length) list.append(element('p', '', 'Заказов пока нет. Выберите товары в каталоге и оформите заказ в корзине.'), link('Открыть каталог', 'catalog.html'));
    [...state.orders].reverse().forEach((order) => {
      const card = element('article', 'order-history');
      card.append(element('h3', '', `Заказ № ${order.id}`),
        element('p', '', `${new Date(order.date).toLocaleString('ru-RU')} · Учебный заказ оформлен`));
      const items = element('ul');
      order.items.forEach((row) => items.append(element('li', '', `${row.title} × ${row.quantity} — ${money(row.price * row.quantity)}`)));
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
      const row = state.cart.find((entry) => entry.id === item.id);
      if (row?.quantity === 99) { announce('Можно добавить не более 99 штук одного товара.'); return; }
      if (row) row.quantity++;
      else state.cart.push({ id: item.id, quantity: 1 });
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
    state.profile = { ...values, address: state.profile?.address || '' };
    state.loggedIn = true;
    save();
    renderAccount();
    document.getElementById('profile-name').focus();
  });
  document.getElementById('profile-form')?.addEventListener('submit', (event) => {
    event.preventDefault();
    const values = formValues(event.target);
    if (!values) return;
    state.profile = values;
    const saved = save();
    document.getElementById('profile-status').textContent = saved ? 'Профиль сохранён.' : 'Профиль изменён только в текущей вкладке.';
  });
  document.getElementById('logout')?.addEventListener('click', () => {
    state.loggedIn = false;
    save();
    renderAccount();
    document.getElementById('login-name').focus();
  });
  document.getElementById('checkout-form')?.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!state.loggedIn || !state.cart.length) return;
    const values = formValues(event.target);
    if (!values) return;
    const order = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: new Date().toISOString(), customer: values,
      items: state.cart.map((row) => ({ title: findProduct(row.id).title, price: findProduct(row.id).price, quantity: row.quantity })),
    };
    state.orders.push(order);
    state.profile = values;
    state.cart = [];
    const saved = save();
    updateCount();
    renderCart();
    const result = document.getElementById('checkout-result');
    result.hidden = false;
    result.replaceChildren(element('h2', '', 'Учебный заказ оформлен'),
      element('p', '', `Заказ № ${order.id}. Итого: ${money(orderTotal(order))}. Оплата не списывалась.`));
    if (saved) result.append(link('Посмотреть в личном кабинете', 'account.html'));
    else result.append(element('p', '', 'Браузер не сохранил заказ. Он доступен только в текущей вкладке до перезагрузки.'));
    result.tabIndex = -1;
    result.focus();
  });
  window.addEventListener('storage', (event) => {
    if (event.key !== storageKey && event.key !== null) return;
    state = { cart: [], profile: null, loggedIn: false, orders: [] };
    readState();
    updateCount();
    renderCart();
    renderAccount();
  });
  readState();
  updateCount();
  renderProduct();
  renderCart();
  renderAccount();
})();
