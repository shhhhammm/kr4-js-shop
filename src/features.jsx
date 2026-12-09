import React, {useEffect, useState, useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {createPortal} from 'react-dom';
import { mountThemeToggle } from './theme-toggle.jsx';

mountThemeToggle();

function useStored(key, fallback) {
  const [value, setValue] = useState(() => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } });
  function update(next) { setValue(next); try { localStorage.setItem(key, JSON.stringify(next)); return true; } catch { window.shopNotify('Не удалось сохранить данные в браузере. Изменения доступны до перезагрузки.', 'error'); return false; } }
  return [value, update];
}
function mount(parent, Component) { if (!parent) return; const root = document.createElement('div'); parent.append(root); createRoot(root).render(<Component/>); }
function useProfile() {
  const [profile, setProfile] = useState(() => window.ShopProfile?.get() || null);
  useEffect(() => {
    const refresh = () => setProfile(window.ShopProfile?.get() || null);
    window.addEventListener('shop-profile-change', refresh);
    return () => window.removeEventListener('shop-profile-change', refresh);
  }, []);
  return profile;
}
function ReviewStars({ rating }) {
  const count = Math.round(rating);
  return (
    <span className="review-stars" aria-hidden="true">
      <span>{'★'.repeat(count)}</span>{'☆'.repeat(5 - count)}
    </span>
  );
}

function Reviews() {
  const id = Number(new URLSearchParams(location.search).get('id') ?? 1);
  const [reviews, setReviews] = useStored('shop-reviews-v1', {});
  const profile = useProfile();
  const [body, setBody] = useState('');
  const [rating, setRating] = useState(5);
  const entries = Array.isArray(reviews[id])
    ? reviews[id].filter(review => review && typeof review.name === 'string' && typeof review.body === 'string' && /^[1-5]$/.test(String(review.rating)))
    : [];
  const average = entries.length
    ? entries.reduce((sum, review) => sum + Number(review.rating), 0) / entries.length
    : 0;

  function submitReview(event) {
    event.preventDefault();
    const text = body.trim();
    if (!text || !profile) return;
    if (setReviews({ ...reviews, [id]: [...entries, { name: profile.name, body: text, rating }] })) {
      window.shopNotify('Отзыв добавлен.');
    }
    setBody('');
  }

  return (
    <section className="product-section" aria-labelledby="product-reviews-title">
      <h2 id="product-reviews-title">Отзывы покупателей</h2>
      <div className="reviews-layout">
        <div className="reviews-feed">
          <div className="reviews-summary">
            <div className="reviews-summary__score">
              <strong>{average ? average.toLocaleString('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : '—'}</strong>
              {average > 0 && <span> / 5</span>}
            </div>
            <div>
              <ReviewStars rating={average} />
              <p>{entries.length ? `Оценок: ${entries.length}` : 'Пока нет оценок'}</p>
            </div>
          </div>
          {entries.length ? (
            <ul className="reviews-list">
              {[...entries].reverse().map((review, index) => (
                <li key={entries.length - index}>
                  <article className="review-card">
                    <div className="review-card__header">
                      <span className="person-mark" aria-hidden="true">{Array.from(review.name.trim())[0]?.toLocaleUpperCase('ru') || 'П'}</span>
                      <strong>{review.name}</strong>
                      <div className="review-card__rating">
                        <ReviewStars rating={Number(review.rating)} />
                        <span>{review.rating}/5</span>
                      </div>
                    </div>
                    <p>{review.body}</p>
                  </article>
                </li>
              ))}
            </ul>
          ) : <p className="reviews-empty">Поделитесь впечатлениями о товаре первым.</p>}
        </div>

        <div className="review-composer">
          <h3>Оставить отзыв</h3>
          {profile ? (
            <form className="review-form" onSubmit={submitReview}>
              <p>От имени <strong>{profile.name}</strong></p>
              <fieldset>
                <legend>Ваша оценка</legend>
                <div className="review-rating">
                  {[1, 2, 3, 4, 5].map(value => (
                    <label className="review-rating__option" key={value}>
                      <input type="radio" name="review-rating" value={value} checked={rating === value} onChange={() => setRating(value)} aria-label={`Оценка ${value} из 5`} />
                      <span aria-hidden="true">{value <= rating ? '★' : '☆'}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <label htmlFor="review-body">Ваш отзыв</label>
              <textarea className="order-form__textarea" id="review-body" required maxLength={1000} value={body} onChange={event => setBody(event.target.value)} />
              <button className="button button--primary" disabled={!body.trim()}>Опубликовать отзыв</button>
            </form>
          ) : (
            <>
              <p>Войдите в личный кабинет, чтобы поставить оценку и написать отзыв.</p>
              <a className="button button--primary" href="account.html">Войти</a>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
function Recent() {
  const [ids, setIds] = useStored('shop-recent-v1', []);
  useEffect(() => { if (!document.getElementById('product-detail-page')) return; const id = Number(new URLSearchParams(location.search).get('id') || 1); if (products.some(p=>p.id===id)) setIds([id,...ids.filter(x=>x!==id)].slice(0,8)); }, []);
  const current = document.getElementById('product-detail-page') ? Number(new URLSearchParams(location.search).get('id') || 1) : null;
  const items = ids.filter(id=>id!==current).map(id=>products.find(p=>p.id===id)).filter(Boolean);
  if (!items.length) return null;
  return <section className={current ? 'shop-panel product-recent' : 'shop-panel'}><h2>Недавно просмотренные</h2><ul>{items.map(p=><li key={p.id}><a href={`product.html?id=${p.id}`}>{p.title}</a> — {p.price.toLocaleString('ru-RU')} руб.</li>)}</ul></section>;
}
function Addresses() {
  const [addresses, setAddresses] = useStored('shop-addresses-v1', []);
  const [value, setValue] = useState('');

  function addAddress(event) {
    event.preventDefault();
    const address = value.trim();
    if (!address) return;
    if (addresses.includes(address)) {
      window.shopNotify('Этот адрес уже сохранён.', 'error');
      return;
    }
    if (setAddresses([...addresses, address])) window.shopNotify('Адрес сохранён.');
    setValue('');
  }

  return (
    <section className="shop-panel" aria-labelledby="saved-addresses-title">
      <h2 id="saved-addresses-title">Сохранённые адреса</h2>
      {addresses.length ? (
        <ul className="account-address-list">
          {addresses.map((address, index) => (
            <li key={address}>
              <span>{address}</span>
              <button className="button button--secondary" type="button" aria-label={`Удалить адрес: ${address}`} onClick={() => {
                if (setAddresses(addresses.filter((_, position) => position !== index))) {
                  window.shopNotify('Адрес удалён.');
                }
              }}>Удалить</button>
            </li>
          ))}
        </ul>
      ) : <p>Адресов пока нет.</p>}
      <form className="shop-form account-address-form" onSubmit={addAddress}>
        <label>Новый адрес
          <input className="order-form__input" required maxLength={250} value={value} onChange={event => setValue(event.target.value)} />
        </label>
        <button className="button button--primary">Сохранить адрес</button>
      </form>
    </section>
  );
}
function AddressSelect() { const [addresses] = useStored('shop-addresses-v1',[]); if (!addresses.length) return null; return <label className="shop-saved-address">Сохранённый адрес <select className="order-form__select" defaultValue="" onChange={e=>{if(e.target.value) { document.getElementById('checkout-address').value=e.target.value; document.getElementById('checkout-address-error').textContent=''; window.shopNotify('Адрес доставки выбран.'); }}}><option value="">Выберите адрес</option>{addresses.map(a=><option key={a}>{a}</option>)}</select></label>; }
function Promo() { const [code,setCode]=useStored('shop-promo-v1',''); const [input,setInput]=useState(code); const [msg,setMsg]=useState(''); return <section className="shop-panel"><h2>Промокод</h2><p>Промокод SHOP10 — скидка 10%.</p><form className="shop-form shop-form--inline" onSubmit={e=>{e.preventDefault(); const next=input.trim().toUpperCase(); if(next !== 'SHOP10'){setMsg('Промокод не найден.'); window.shopNotify('Промокод не найден.', 'error'); return;} if (setCode(next)) window.shopNotify('Промокод применён: скидка 10%.'); setMsg('Промокод применён.'); window.dispatchEvent(new Event('shop-promo-change'));}}><label>Промокод <input className="order-form__input" value={input} onChange={e=>setInput(e.target.value)}/></label> <button className="button button--primary">Применить</button> {code && <button type="button" className="button button--secondary" onClick={()=>{if (setCode('')) window.shopNotify('Промокод удалён.');setInput('');setMsg('Промокод удалён.'); window.dispatchEvent(new Event('shop-promo-change'));}}>Удалить</button>}</form><p role="status">{msg || (code ? 'Промокод применён.' : '')}</p></section>; }
function View({ grid }) {
  const [view, setView] = useStored('shop-view-v1', 'grid');
  useEffect(() => {
    grid.classList.toggle('products-grid--list', view === 'list');
  }, [grid, view]);

  return (
    <div role="group" aria-labelledby="catalog-view-label">
      <span className="filters-form__label" id="catalog-view-label">Вид каталога</span>
      <div className="catalog-view__buttons">
        {[['grid', 'Плитка'], ['list', 'Список']].map(([value, label]) => (
          <button
            key={value}
            type="button"
            className="button catalog-view__button"
            aria-pressed={view === value}
            onClick={() => {
              if (value !== view && setView(value)) {
                window.shopNotify(value === 'list' ? 'Выбран вид списком.' : 'Выбран вид плиткой.');
              }
            }}
          >{label}</button>
        ))}
      </div>
    </div>
  );
}
// Общие подборки синхронизируются между компонентами и вкладками.
function useCollection(key) {
  const read = () => { try { const data = JSON.parse(localStorage.getItem(key)); return Array.isArray(data) ? data.filter(id => Number.isInteger(id) && products.some(p => p.id === id)) : []; } catch { return []; } };
  const [ids, setIds] = useState(read);
  useEffect(() => { const refresh = e => { if (!e.key || e.key === key) setIds(read()); }; window.addEventListener('shop-collections', refresh); window.addEventListener('storage', refresh); return () => { window.removeEventListener('shop-collections', refresh); window.removeEventListener('storage', refresh); }; }, [key]);
  const toggle = id => { const current = read(); const exists = current.includes(id); if (!exists && key === 'shop-compare-v1' && current.length >= 4) { window.shopNotify('Можно сравнить до четырёх товаров.', 'error'); return; } const next = exists ? current.filter(x => x !== id) : [...current, id]; try { localStorage.setItem(key, JSON.stringify(next)); window.dispatchEvent(new Event('shop-collections')); window.shopNotify(key === 'shop-favorites-v1' ? (exists ? 'Товар удалён из избранного.' : 'Товар добавлен в избранное.') : (exists ? 'Товар удалён из сравнения.' : 'Товар добавлен к сравнению.')); } catch { window.shopNotify('Не удалось сохранить выбор в браузере.', 'error'); } };
  return [ids, toggle];
}
function ProductTools({ id }) {
  const [favorites, toggleFavorite] = useCollection('shop-favorites-v1');
  const [compare, toggleCompare] = useCollection('shop-compare-v1');
  const title = products.find(item => item.id === id)?.title || '';
  const isFavorite = favorites.includes(id);
  const isCompared = compare.includes(id);

  return (
    <div className="product-tools">
      <button type="button" className="button button--secondary" aria-pressed={isFavorite} aria-label={`Избранное: ${title}`} onClick={() => toggleFavorite(id)}>
        <span className="ui-icon ui-icon--heart" aria-hidden="true" />
        {isFavorite ? 'В избранном' : 'В избранное'}
      </button>
      <button type="button" className="button button--secondary" aria-pressed={isCompared} aria-label={`Сравнение: ${title}`} onClick={() => toggleCompare(id)}>
        <span className="ui-icon ui-icon--compare" aria-hidden="true" />
        {isCompared ? 'В сравнении' : 'Сравнить'}
      </button>
      {isCompared && <a className="comparison-link" href="catalog.html#comparison">Открыть сравнение</a>}
    </div>
  );
}
function ProductToolsMount() {
  const [targets,setTargets] = useState([]);
  useEffect(()=>{ const grids=[...document.querySelectorAll('[data-products], #product-detail-page .products-grid')]; const refresh=()=>{ const items=[]; grids.forEach(grid=>grid.querySelectorAll(':scope > .product-card').forEach(card=>{let target=card.querySelector('.product-tools-root'); if(!target){ target=document.createElement('div'); target.className='product-tools-root'; card.append(target); } const id=Number(card.id.replace('product-','')); if(products.some(p=>p.id===id)) items.push({target,id});})); const detail=document.querySelector('#product-detail-page [data-product-tools]'); if(detail){let target=detail.querySelector('.product-tools-root');if(!target){target=document.createElement('div');target.className='product-tools-root';detail.append(target);} const id=Number(new URLSearchParams(location.search).get('id')||1);if(products.some(p=>p.id===id))items.push({target,id});} setTargets(items); }; refresh(); const observer=new MutationObserver(refresh); grids.forEach(grid=>observer.observe(grid,{childList:true})); return ()=>observer.disconnect(); },[]);
  return targets.map(({target,id})=>createPortal(<ProductTools id={id}/>,target,`${id}-${target.closest('.product-detail')?'detail':'card'}`));
}
function Favorites({ standalone = false }) {
  const [ids, toggle] = useCollection('shop-favorites-v1');
  return (
    <section className="shop-panel" aria-label="Избранные товары">
      {!standalone && <h2>Избранное</h2>}
      {ids.length ? (
        <ul className="saved-products">
          {ids.map(id => {
            const item = products.find(product => product.id === id);
            return (
              <li key={id}>
                <a href={`product.html?id=${id}`}>{item.title}</a>
                <span>{item.price.toLocaleString('ru-RU')} руб.</span>
                <button className="button button--secondary" type="button" onClick={() => toggle(id)} aria-label={`Убрать из избранного: ${item.title}`}>Удалить</button>
              </li>
            );
          })}
        </ul>
      ) : (
        <>
          <p>Пока нет избранных товаров.</p>
          {standalone && <a className="button button--primary" href="catalog.html">Открыть каталог</a>}
        </>
      )}
    </section>
  );
}
function Comparison() { useEffect(()=>{ if(location.hash === '#comparison') document.getElementById('comparison')?.scrollIntoView(); },[]); const [ids,toggle]=useCollection('shop-compare-v1'); const items=ids.map(id=>products.find(p=>p.id===id)); const features=[...new Set(items.flatMap(p=>(productSpecifications[p.id]||[]).map(([name])=>name)))]; return <section className="shop-panel comparison" id="comparison"><h2>Сравнение товаров ({items.length}/4)</h2>{!items.length ? <p>Добавьте товары к сравнению с помощью кнопки в карточке.</p> : <div className="comparison-scroll" tabIndex="0" role="region" aria-label="Сравнение товаров"><table className="comparison-table"><tbody><tr><th scope="row">Товар</th>{items.map(p=><td key={p.id}><a href={`product.html?id=${p.id}`}>{p.title}</a><br/><button className="button button--secondary" type="button" onClick={()=>toggle(p.id)} aria-label={`Убрать из сравнения: ${p.title}`}>Удалить</button></td>)}</tr><tr><th scope="row">Цена</th>{items.map(p=><td key={p.id}>{p.price.toLocaleString('ru-RU')} руб.</td>)}</tr><tr><th scope="row">Категория</th>{items.map(p=><td key={p.id}>{p.categoryTitle}</td>)}</tr>{features.map(name=><tr key={name}><th scope="row">{name}</th>{items.map(p=><td key={p.id}>{(productSpecifications[p.id]||[]).find(([n])=>n===name)?.[1] || '—'}</td>)}</tr>)}</tbody></table></div>}</section>; }
function SearchHistory() {
  const [history,setHistory]=useStored('shop-search-history-v1',[]); const timerRef=useRef();
  useEffect(()=>{const input=document.getElementById('product-search');const form=document.getElementById('catalog-filters'); const save=()=>{const q=input.value.trim().slice(0,100);if(!q)return;let previous=[]; try { const saved=JSON.parse(localStorage.getItem('shop-search-history-v1')); if(Array.isArray(saved)) previous=saved; } catch {} setHistory([q,...previous.filter(x=>typeof x==='string' && x.toLocaleLowerCase('ru')!==q.toLocaleLowerCase('ru')).slice(0,9)]);}; const onInput=()=>{clearTimeout(timerRef.current);timerRef.current=setTimeout(save,1000)}; const onSubmit=()=>{clearTimeout(timerRef.current);save()};input.addEventListener('input',onInput);form.addEventListener('submit',onSubmit);return ()=>{clearTimeout(timerRef.current);input.removeEventListener('input',onInput);form.removeEventListener('submit',onSubmit)};},[]);
  if(!Array.isArray(history)||!history.length)return null; return <div className="search-history"><p>Недавние запросы</p><ul>{history.map(q=><li key={q}><button type="button" className="history-query" onClick={()=>{const input=document.getElementById('product-search');input.value=q;input.dispatchEvent(new Event('input',{bubbles:true}));input.focus();}}>{q}</button><button type="button" className="history-remove" aria-label={`Удалить запрос: ${q}`} onClick={()=>{clearTimeout(timerRef.current);if(setHistory(history.filter(x=>x!==q)))window.shopNotify('Запрос удалён из истории.');}}>×</button></li>)}</ul><button type="button" className="history-clear" onClick={()=>{clearTimeout(timerRef.current);if(setHistory([]))window.shopNotify('История поиска очищена.');}}>Очистить историю</button></div>;
}
const detail = document.getElementById('product-detail-page');
mount(document.getElementById('product-reviews'), Reviews);
if (document.getElementById('product-reviews')) mount(detail, Recent);
const addressSlot = document.getElementById('account-addresses');
if (addressSlot) createRoot(addressSlot).render(<Addresses />);
mount(document.getElementById('account-recent'), Recent);
if(document.getElementById('checkout-panel')) { const promo=document.createElement('div'); document.getElementById('checkout-panel').before(promo); createRoot(promo).render(<Promo/>); mount(document.getElementById('checkout-form'),AddressSelect); }
const grid = document.getElementById('catalog-grid');
const viewSlot = document.getElementById('catalog-view');
if (grid && viewSlot) createRoot(viewSlot).render(<View grid={grid} />);

if (document.querySelector('[data-products], #product-detail-page')) mount(document.body, ProductToolsMount);
if (grid) { const root=document.createElement('div'); grid.closest('.catalog-products').append(root); createRoot(root).render(<Comparison/>); }
const search=document.getElementById('product-search'); if(search) { const root=document.createElement('div'); search.parentElement.append(root); createRoot(root).render(<SearchHistory/>); }

const favoritesPage = document.getElementById('favorites-page');
if (favoritesPage) createRoot(favoritesPage).render(<Favorites standalone />);
