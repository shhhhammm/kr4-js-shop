// Создаём текстовые узлы безопасно, без вставки данных через innerHTML.
function createProductElement(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function updateCartButton(button, item) {
  const inCart = window.ShopCart?.has(item.id) ?? false;
  const label = inCart ? 'В корзине' : 'В корзину';
  button.textContent = label;
  button.toggleAttribute('data-in-cart', inCart);
  button.setAttribute('aria-label', inCart ? `${label}: ${item.title}. Открыть корзину` : `${label}: ${item.title}`);
}

function createCartButton(item) {
  const button = createProductElement('button', 'button button--primary');
  button.type = 'button';
  button.dataset.addToCart = item.id;
  updateCartButton(button, item);
  return button;
}

function createProductCard(item) {
  const card = createProductElement('article', 'product-card');
  card.id = `product-${item.id}`;
  card.dataset.category = item.category;
  card.dataset.price = item.price;
  if (item.modifier) card.classList.add(item.modifier);
  if (item.badge) card.append(createProductElement('span', 'product-card__badge', item.badge));

  const media = createProductElement('a', 'product-card__media');
  media.href = `product.html?id=${item.id}`;
  media.setAttribute('aria-label', `Подробнее: ${item.title}`);
  const image = createProductElement('img', 'product-card__img');
  const fallback = createProductElement('span', 'product-card__fallback', 'Фотография временно недоступна');
  fallback.hidden = true;
  image.addEventListener('error', () => {
    image.hidden = true;
    fallback.hidden = false;
  });
  image.loading = 'lazy';
  image.decoding = 'async';
  Object.entries(item.image).forEach(([name, value]) => image.setAttribute(name, value));
  media.append(image, fallback);

  const category = createProductElement('p', 'product-card__category');
  if (item.category === 'peripherals') {
    const link = createProductElement('a', '', item.categoryTitle);
    link.href = 'category.html';
    category.append(link);
  } else category.textContent = item.categoryTitle;

  const title = createProductElement('h3', 'product-card__title');
  const link = createProductElement('a', '', item.title);
  link.href = `product.html?id=${item.id}`;
  title.append(link);
  card.append(media, category, title,
    createProductElement('p', 'product-card__description', item.description));

  const format = (price) => `${price.toLocaleString('ru-RU')} руб.`;
  if (item.oldPrice) {
    const oldPrice = createProductElement('p', 'product-card__old-price', 'Раньше: ');
    oldPrice.append(createProductElement('del', '', format(item.oldPrice)));
    card.append(oldPrice);
  }
  const button = createProductElement('button', 'button button--primary product-card__button', 'Заказать');
  button.type = 'button';
  button.dataset.product = item.title;
  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-controls', 'order-dialog');
  button.setAttribute('aria-label', `Заказать: ${item.title}`);
  const addButton = createCartButton(item);
  button.classList.replace('button--primary', 'button--secondary');
  const actions = createProductElement('div', 'product-actions');
  actions.append(addButton, button);
  card.append(createProductElement('p', 'product-card__price', format(item.price)), actions);
  return card;
}

function getGridProducts(grid) {
  if (grid.dataset.products === 'popular') return products.slice(0, 3);
  if (grid.dataset.products === 'all') return [...products];
  return products.filter((item) => item.category === grid.dataset.products);
}

function renderProducts(grid, items) {
  grid.replaceChildren(...items.map(createProductCard));
}

document.querySelectorAll('[data-products]').forEach((grid) => {
  renderProducts(grid, getGridProducts(grid));
});
