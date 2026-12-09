const filtersForm = document.getElementById('catalog-filters');
const catalogGrid = document.getElementById('catalog-grid');
const catalogProducts = getGridProducts(catalogGrid);
const productSort = document.getElementById('product-sort');
const productsCount = document.getElementById('products-count');
const emptyCatalog = document.getElementById('catalog-empty');
const searchInput = filtersForm.elements.namedItem('search');
const priceFrom = filtersForm.elements.namedItem('price-from');
const priceTo = filtersForm.elements.namedItem('price-to');
let filteredProducts = [...catalogProducts];

function normalizeSearch(value) {
  return value.trim().toLocaleLowerCase('ru').replaceAll('ё', 'е');
}

function sortProducts() {
  // Сортируем копию: исходный порядок массива нужен для сброса.
  const sortedProducts = [...filteredProducts];
  if (productSort.value === 'price-asc') {
    sortedProducts.sort((a, b) => a.price - b.price);
  } else if (productSort.value === 'price-desc') {
    sortedProducts.sort((a, b) => b.price - a.price);
  } else if (productSort.value === 'name') {
    sortedProducts.sort((a, b) => a.title.localeCompare(b.title, 'ru'));
  }
  renderProducts(catalogGrid, sortedProducts);
}

function setPriceError(field, message) {
  document.getElementById(`${field.id}-error`).textContent = message;
  if (message) field.setAttribute('aria-invalid', 'true');
  else field.removeAttribute('aria-invalid');
}

function validatePrices() {
  let firstInvalid = null;
  [priceFrom, priceTo].forEach((field) => {
    const invalid = !field.validity.valid ||
      (field.value !== '' && (!Number.isFinite(Number(field.value)) || Number(field.value) < 0));
    setPriceError(field, invalid ? 'Введите целую неотрицательную цену.' : '');
    if (invalid && !firstInvalid) firstInvalid = field;
  });
  if (!firstInvalid && priceFrom.value !== '' && priceTo.value !== '' &&
      Number(priceFrom.value) > Number(priceTo.value)) {
    setPriceError(priceTo, 'Цена «До» должна быть не меньше цены «От».');
    firstInvalid = priceTo;
  }
  return firstInvalid;
}

function applyFilters(focusError = false) {
  const invalidField = validatePrices();
  if (invalidField) {
    if (focusError) invalidField.focus();
    return;
  }
  const formData = new FormData(filtersForm);
  const query = normalizeSearch(searchInput.value);
  const categories = formData.getAll('category');
  const minPrice = priceFrom.value === '' ? 0 : Number(priceFrom.value);
  const maxPrice = priceTo.value === '' ? Infinity : Number(priceTo.value);

  filteredProducts = catalogProducts.filter((item) =>
    normalizeSearch(item.title).includes(query) &&
    (categories.length === 0 || categories.includes(item.category)) &&
    item.price >= minPrice && item.price <= maxPrice,
  );
  productsCount.textContent = `Показано: ${filteredProducts.length} из ${catalogProducts.length}`;
  emptyCatalog.hidden = filteredProducts.length !== 0;
  sortProducts();
}

filtersForm.addEventListener('submit', (event) => {
  event.preventDefault();
  applyFilters(true);
  if (!validatePrices()) window.shopNotify('Фильтры применены.');
  else window.shopNotify('Проверьте диапазон цен.', 'error');
});

// Поиск и фильтры обновляют выдачу сразу при изменении значений.
filtersForm.addEventListener('input', () => applyFilters());
filtersForm.addEventListener('change', (event) => {
  if (event.target !== searchInput) applyFilters();
});

filtersForm.addEventListener('reset', (event) => {
  const resetFromEmptyState = emptyCatalog.contains(document.activeElement);
  // Браузер восстанавливает значения полей после события reset.
  setTimeout(() => {
    if (event.defaultPrevented) return;
    productSort.value = 'default';
    applyFilters();
    window.shopNotify('Фильтры сброшены.');
    if (resetFromEmptyState) searchInput.focus();
  }, 0);
});

productSort.addEventListener('change', () => { sortProducts(); window.shopNotify('Сортировка изменена.'); });
applyFilters();
