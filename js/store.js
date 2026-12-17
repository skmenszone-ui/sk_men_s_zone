const settings = Object.assign({}, DEFAULT_SETTINGS, getStoreData(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS));
const categoriesData = normalizeCategories(getStoreData(STORAGE_KEYS.CATEGORIES, DEFAULT_CATEGORIES));
const banners = getStoreData(STORAGE_KEYS.BANNERS, DEFAULT_BANNERS);
const products = getStoreData(STORAGE_KEYS.PRODUCTS, DEFAULT_PRODUCTS);
let bag = getStoreData(STORAGE_KEYS.BAG, []);

let activeCategory = 'ALL';
let searchQuery = '';
let sortMode = 'featured';
let currentSlide = 0;
let selectedSizes = {};
let qvProduct = null;
let qvSelectedSize = '';

// Apply Brand, Contact & Social Settings
function applyBranding() {
  document.title = `${settings.storeName} | Streetwear Store`;
  document.getElementById('headerStoreName').textContent = settings.storeName;
  document.getElementById('headerTagline').textContent = settings.tagline;
  document.getElementById('footerStoreName').textContent = settings.storeName;
  document.getElementById('copyrightName').textContent = settings.storeName;
  document.getElementById('yearSpan').textContent = new Date().getFullYear();

  const cleanWa = String(settings.whatsapp || '').replace(/[^0-9]/g, '');
  const waQuickUrl = `https://wa.me/${cleanWa}?text=${encodeURIComponent(`Hi ${settings.storeName}, I want to place an order!`)}`;

  const phoneEl = document.getElementById('footerPhoneLink');
  phoneEl.textContent = settings.phone;
  phoneEl.href = `tel:${settings.phone.replace(/\s+/g, '')}`;

  const waTextEl = document.getElementById('footerWhatsappText');
  waTextEl.textContent = `+${cleanWa}`;
  waTextEl.href = waQuickUrl;

  const emailEl = document.getElementById('footerEmailLink');
  emailEl.textContent = settings.email;
  emailEl.href = `mailto:${settings.email}`;

  const instaHandleEl = document.getElementById('footerInstaHandle');
  instaHandleEl.textContent = settings.instagramHandle || '@skmenszone';
  instaHandleEl.href = settings.instagramUrl || 'https://instagram.com';

  document.getElementById('footerInstaLink').href = settings.instagramUrl || 'https://instagram.com';
  document.getElementById('footerWaLink').href = waQuickUrl;
  document.getElementById('floatingWhatsappBtn').href = waQuickUrl;

  const logoImg = document.getElementById('headerLogoImg');
  if (settings.logo) {
    logoImg.src = settings.logo;
    logoImg.classList.remove('hidden');
  } else {
    logoImg.classList.add('hidden');
  }
}

// Render Hero Slider
function renderBanners() {
  const slider = document.getElementById('heroSlider');
  const dots = document.getElementById('sliderDots');
  if (!banners.length) {
    slider.innerHTML = `<div class="hero-overlay"><h1>${settings.storeName}</h1><p>${settings.tagline}</p></div>`;
    return;
  }

  slider.innerHTML = banners.map((b, idx) => `
    <div class="hero-slide ${idx === 0 ? 'active' : ''}">
      <img src="${b.image}" alt="${b.title}" />
      <div class="hero-overlay">
        <h1>${b.title}</h1>
        <p>${b.subtitle || ''}</p>
        <button class="primary-btn" onclick="jumpToCategory('${b.category || 'ALL'}', true)">${b.btnText || 'SHOP NOW'}</button>
      </div>
    </div>
  `).join('');

  dots.innerHTML = banners.map((_, idx) => `
    <button class="dot ${idx === 0 ? 'active' : ''}" onclick="goToSlide(${idx})"></button>
  `).join('');
}

function goToSlide(index) {
  const slides = document.querySelectorAll('.hero-slide');
  const dots = document.querySelectorAll('.dot');
  if (!slides.length) return;
  currentSlide = (index + slides.length) % slides.length;
  slides.forEach((s, i) => s.classList.toggle('active', i === currentSlide));
  dots.forEach((d, i) => d.classList.toggle('active', i === currentSlide));
}

document.getElementById('prevSlide').addEventListener('click', () => goToSlide(currentSlide - 1));
document.getElementById('nextSlide').addEventListener('click', () => goToSlide(currentSlide + 1));
setInterval(() => goToSlide(currentSlide + 1), 5000);

// Render Circle Shop Categories
function renderCircleCategories() {
  const row = document.getElementById('circleCategoriesRow');
  row.innerHTML = categoriesData.map(cat => `
    <button class="circle-cat-item ${activeCategory === cat.filterValue ? 'active' : ''}"
      data-cat="${cat.filterValue}"
      onclick="jumpToCategory('${cat.filterValue}', true)">
      <span class="circle-ring">
        <img src="${cat.image}" alt="${cat.label}" />
      </span>
      <span class="circle-cat-label">${cat.label}</span>
    </button>
  `).join('');
}

function syncActiveCategoryUI(cat) {
  document.querySelectorAll('#topCategoryNav .cat-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.cat === cat);
  });
  document.querySelectorAll('#circleCategoriesRow .circle-cat-item').forEach(item => {
    item.classList.toggle('active', item.dataset.cat === cat);
  });
  document.getElementById('currentCatTitle').textContent = cat === 'ALL' ? 'ALL DROPS' : cat.toUpperCase();
}

function jumpToCategory(cat, shouldScroll = true) {
  activeCategory = cat;
  syncActiveCategoryUI(cat);
  renderProducts();
  if (shouldScroll) {
    document.getElementById('catalogSection').scrollIntoView({ behavior: 'smooth' });
  }
}

// Direct Single-Item WhatsApp Order
function orderSingleProductOnWhatsApp(prodId, size) {
  const prod = products.find(p => p.id === prodId);
  if (!prod) return;
  const cleanWa = String(settings.whatsapp || '').replace(/[^0-9]/g, '');
  const msg = `*QUICK WHATSAPP ORDER - ${settings.storeName}*%0AProduct: ${prod.name}%0ASize: ${size}%0APrice: ₹${prod.price}`;
  window.open(`https://wa.me/${cleanWa}?text=${msg}`, '_blank');
}

// Render Products
function renderProducts() {
  const grid = document.getElementById('productGrid');
  let list = products.filter(p => {
    const matchCat = activeCategory === 'ALL' || p.category === activeCategory;
    const matchSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        p.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  if (sortMode === 'low') list.sort((a, b) => a.price - b.price);
  if (sortMode === 'high') list.sort((a, b) => b.price - a.price);

  if (!list.length) {
    grid.innerHTML = `<p style="color:#9ca3af;">No products found in this category.</p>`;
    return;
  }

  grid.innerHTML = list.map(p => {
    const off = p.mrp && p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0;
    const imgs = productImages(p);
    return `
      <article class="product-card" onclick="openQuickView('${p.id}')">
        <div class="prod-img-box">
          <img src="${imgs[0] || ''}" alt="${p.name}" loading="lazy" />
          ${p.badge ? `<span class="badge prod-badge">${p.badge}</span>` : ''}
          ${imgs.length > 1 ? `<span class="img-count">&#9638; ${imgs.length}</span>` : ''}
          ${!p.inStock ? `<div class="sold-out-tag">SOLD OUT</div>` : ''}
        </div>
        <div class="prod-body">
          <h3 class="prod-title">${p.name}</h3>
          <div class="price-row">
            <span class="price">&#8377;${p.price}</span>
            ${p.mrp ? `<span class="mrp">&#8377;${p.mrp}</span>` : ''}
            ${off ? `<span class="off-pct">${off}% off</span>` : ''}
          </div>
        </div>
      </article>
    `;
  }).join('');
}

// All images of a product (front, back, side...). Old products only have "image".
function productImages(p) {
  const list = Array.isArray(p.images) && p.images.length ? p.images : [p.image];
  return list.filter(Boolean);
}

function selectCardSize(prodId, size) {
  selectedSizes[prodId] = size;
  renderProducts();
}

// Top menu categories-a admin category list-la irundhu build pannum
function renderTopNav() {
  const nav = document.getElementById('topCategoryNav');
  if (!nav) return;
  nav.innerHTML = categoriesData.map(cat => `
    <button class="cat-btn ${activeCategory === cat.filterValue ? 'active' : ''}" data-cat="${cat.filterValue}">${cat.label}</button>
  `).join('');
}
renderTopNav();

// Top Nav Category Listeners
document.querySelectorAll('#topCategoryNav .cat-btn').forEach(btn => {
  btn.addEventListener('click', () => jumpToCategory(btn.dataset.cat, true));
});

document.getElementById('searchInput').addEventListener('input', (e) => {
  searchQuery = e.target.value;
  renderProducts();
});

document.getElementById('sortSelect').addEventListener('change', (e) => {
  sortMode = e.target.value;
  renderProducts();
});

// Product Page (gallery like Flipkart)
let ppIndex = 0;
let ppCount = 0;

function ppGo(i) {
  const slides = document.getElementById('ppSlides');
  if (!ppCount) return;
  ppIndex = (i + ppCount) % ppCount;
  slides.scrollTo({ left: slides.clientWidth * ppIndex, behavior: 'smooth' });
  ppSync();
}

function ppSync() {
  document.getElementById('ppCounter').textContent = `${ppIndex + 1}/${ppCount}`;
  document.querySelectorAll('#ppDots .pp-dot').forEach((d, i) => d.classList.toggle('active', i === ppIndex));
  document.querySelectorAll('#ppThumbs .pp-thumb').forEach((t, i) => t.classList.toggle('active', i === ppIndex));
}

document.getElementById('ppSlides').addEventListener('scroll', () => {
  const slides = document.getElementById('ppSlides');
  if (!slides.clientWidth) return;
  const i = Math.round(slides.scrollLeft / slides.clientWidth);
  if (i !== ppIndex) { ppIndex = i; ppSync(); }
});
document.getElementById('ppPrev').addEventListener('click', () => ppGo(ppIndex - 1));
document.getElementById('ppNext').addEventListener('click', () => ppGo(ppIndex + 1));

function openQuickView(prodId) {
  const p = products.find(item => item.id === prodId);
  if (!p) return;
  qvProduct = p;
  const sizes = Array.isArray(p.sizes) ? p.sizes : ['S', 'M', 'L', 'XL'];
  qvSelectedSize = selectedSizes[p.id] || sizes[0];
  const imgs = productImages(p);
  const labels = ['FRONT', 'BACK', 'SIDE'];

  ppCount = imgs.length;
  ppIndex = 0;
  document.getElementById('ppSlides').innerHTML = imgs.map((src, i) =>
    `<div class="pp-slide"><img src="${src}" alt="${p.name} ${labels[i] || 'VIEW ' + (i + 1)}" /></div>`
  ).join('');
  document.getElementById('ppDots').innerHTML = imgs.map((_, i) =>
    `<button type="button" class="pp-dot" onclick="ppGo(${i})"></button>`).join('');
  document.getElementById('ppThumbs').innerHTML = imgs.map((src, i) =>
    `<button type="button" class="pp-thumb" onclick="ppGo(${i})"><img src="${src}" alt="" /><small>${labels[i] || 'VIEW ' + (i + 1)}</small></button>`).join('');
  const multi = imgs.length > 1;
  ['ppPrev', 'ppNext', 'ppDots', 'ppThumbs', 'ppCounter'].forEach(id =>
    document.getElementById(id).classList.toggle('hidden', !multi));
  document.getElementById('ppSlides').scrollLeft = 0;
  ppSync();

  const off = p.mrp && p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0;
  const badgeEl = document.getElementById('qvBadge');
  badgeEl.textContent = p.badge || p.category;
  document.getElementById('qvTitle').textContent = p.name;
  document.getElementById('qvPrice').textContent = `₹${p.price}`;
  document.getElementById('qvMrp').textContent = p.mrp ? `₹${p.mrp}` : '';
  document.getElementById('qvOff').textContent = off ? `${off}% off` : '';
  document.getElementById('qvDesc').textContent = p.description || '';

  document.getElementById('qvSizes').innerHTML = sizes.map(sz => `
    <button class="size-chip ${qvSelectedSize === sz ? 'selected' : ''}"
      onclick="setQvSize('${sz}')">${sz}</button>
  `).join('');

  const addBtn = document.getElementById('qvAddToBagBtn');
  addBtn.disabled = !p.inStock;
  addBtn.textContent = p.inStock ? 'ADD TO BAG' : 'SOLD OUT';
  document.getElementById('qvDirectWaBtn').disabled = !p.inStock;

  document.getElementById('quickViewModal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeProductPage() {
  document.getElementById('quickViewModal').classList.add('hidden');
  document.body.style.overflow = '';
}

function setQvSize(sz) {
  qvSelectedSize = sz;
  selectedSizes[qvProduct.id] = sz;
  document.querySelectorAll('#qvSizes .size-chip').forEach(b => {
    b.classList.toggle('selected', b.textContent === sz);
  });
}

document.getElementById('closeQuickView').addEventListener('click', closeProductPage);
document.getElementById('quickViewModal').addEventListener('click', (e) => {
  if (e.target.id === 'quickViewModal') closeProductPage();
});

document.getElementById('qvAddToBagBtn').addEventListener('click', () => {
  if (qvProduct) {
    addToBag(qvProduct.id, qvSelectedSize);
    closeProductPage();
  }
});

document.getElementById('qvDirectWaBtn').addEventListener('click', () => {
  if (qvProduct) {
    orderSingleProductOnWhatsApp(qvProduct.id, qvSelectedSize);
  }
});

// Shopping Bag Logic
function addToBag(prodId, size) {
  const prod = products.find(p => p.id === prodId);
  if (!prod) return;
  const existing = bag.find(item => item.id === prodId && item.size === size);
  if (existing) {
    existing.qty += 1;
  } else {
    bag.push({ id: prod.id, name: prod.name, price: prod.price, image: prod.image, size, qty: 1 });
  }
  saveBag();
  openBagDrawer();
}

function updateBagQty(index, delta) {
  bag[index].qty += delta;
  if (bag[index].qty <= 0) bag.splice(index, 1);
  saveBag();
}

function saveBag() {
  setStoreData(STORAGE_KEYS.BAG, bag);
  renderBag();
}

function renderBag() {
  const count = bag.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = bag.reduce((sum, item) => sum + item.price * item.qty, 0);
  document.getElementById('bagCount').textContent = count;
  document.getElementById('bagSubtotal').textContent = `₹${subtotal}`;

  const container = document.getElementById('bagItemsContainer');
  if (!bag.length) {
    container.innerHTML = `<p style="color:#9ca3af;">Your bag is empty. Add some fresh drops!</p>`;
    return;
  }

  container.innerHTML = bag.map((item, idx) => `
    <div class="bag-item">
      <img src="${item.image}" alt="${item.name}" />
      <div class="bag-item-info">
        <strong>${item.name}</strong>
        <p style="font-size:12px;color:#9ca3af;">Size: ${item.size} • ₹${item.price}</p>
        <div class="btn-group" style="margin-top:6px;">
          <button class="size-chip" onclick="updateBagQty(${idx}, -1)">-</button>
          <span>${item.qty}</span>
          <button class="size-chip" onclick="updateBagQty(${idx}, 1)">+</button>
        </div>
      </div>
    </div>
  `).join('');
}

function openBagDrawer() {
  document.getElementById('bagDrawer').classList.add('open');
  document.getElementById('bagBackdrop').classList.remove('hidden');
}

function closeBagDrawer() {
  document.getElementById('bagDrawer').classList.remove('open');
  document.getElementById('bagBackdrop').classList.add('hidden');
}

document.getElementById('openBagBtn').addEventListener('click', openBagDrawer);
document.getElementById('closeBagBtn').addEventListener('click', closeBagDrawer);
document.getElementById('bagBackdrop').addEventListener('click', closeBagDrawer);

// Checkout & WhatsApp Order
document.getElementById('openCheckoutBtn').addEventListener('click', () => {
  if (!bag.length) return alert('Your bag is empty!');
  closeBagDrawer();
  document.getElementById('checkoutModal').classList.remove('hidden');
});

document.getElementById('closeCheckoutBtn').addEventListener('click', () => {
  document.getElementById('checkoutModal').classList.add('hidden');
});

document.getElementById('checkoutForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = document.getElementById('custName').value.trim();
  const phone = document.getElementById('custPhone').value.trim();
  const email = document.getElementById('custEmail').value.trim();
  const address = document.getElementById('custAddress').value.trim();
  const payment = document.getElementById('custPayment').value;
  const total = bag.reduce((sum, item) => sum + item.price * item.qty, 0);

  const orderObj = {
    id: 'ORD-' + Date.now().toString().slice(-6),
    date: new Date().toLocaleString(),
    customer: name,
    phone,
    email,
    address,
    payment,
    items: [...bag],
    total,
    status: 'Pending'
  };

  const orders = getStoreData(STORAGE_KEYS.ORDERS, []);
  orders.unshift(orderObj);
  setStoreData(STORAGE_KEYS.ORDERS, orders);
  if (window.cloudAddOrder) window.cloudAddOrder(orderObj);

  const cleanWa = String(settings.whatsapp || '').replace(/[^0-9]/g, '');
  const itemLines = bag.map(i => `• ${i.name} (${i.size}) x${i.qty} = ₹${i.price * i.qty}`).join('%0A');
  const emailLine = email ? `%0AEmail: ${email}` : '';
  const msg = `*NEW ORDER - ${settings.storeName}*%0AOrder ID: ${orderObj.id}%0AName: ${name}%0APhone: ${phone}${emailLine}%0AAddress: ${address}%0APayment: ${payment}%0A%0A*Items:*%0A${itemLines}%0A%0A*Total: ₹${total}*`;

  bag = [];
  saveBag();
  document.getElementById('checkoutModal').classList.add('hidden');
  window.open(`https://wa.me/${cleanWa}?text=${msg}`, '_blank');
});

// Boot
applyBranding();
renderBanners();
renderCircleCategories();
renderProducts();
renderBag();
