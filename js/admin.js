const firebaseConfig = {
  apiKey: "AIzaSyCwGjyB-dgTDShmwj9vNT6ujGGs-xxU0NQ",
  authDomain: "sk-mens-zone.firebaseapp.com",
  projectId: "sk-mens-zone",
  storageBucket: "sk-mens-zone.firebasestorage.app",
  messagingSenderId: "371948893795",
  appId: "1:371948893795:web:8377c8f4780f2f7a802a56"
};

if (typeof firebase !== "undefined" && !firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

// ===== Admin login: Username + Password (Firebase Email/Password) =====
// Firebase Console -> Authentication -> Users-la indha email-oda admin user create pannanum.
const ADMIN_LOGIN_EMAIL = "skmenszone@gmail.com";
const ADMIN_USERNAME = "skmenszone";

function resolveLoginEmail(input) {
  const v = String(input || "").trim().toLowerCase();
  if (!v) return "";
  if (v.includes("@")) return v;
  if (v === ADMIN_USERNAME.toLowerCase()) return ADMIN_LOGIN_EMAIL.toLowerCase();
  return "";
}

function maskEmail(email) {
  const [u, d] = String(email).split("@");
  if (!d) return email;
  return u.slice(0, 1) + "*".repeat(Math.max(u.length - 2, 1)) + u.slice(-1) + "@" + d;
}

function showLoginError(msg) {
  const errEl = document.getElementById("pinError");
  if (!errEl) return;
  errEl.textContent = msg;
  errEl.classList.remove("hidden");
}

function clearLoginError() {
  const errEl = document.getElementById("pinError");
  if (!errEl) return;
  errEl.textContent = "";
  errEl.classList.add("hidden");
}

function setLoginStatus(msg) {
  const statusEl = document.getElementById("otpStatusMsg");
  if (!statusEl) return;
  statusEl.textContent = msg || "";
}

let adminStudioOpened = false;
function openAdminStudio() {
  clearLoginError();
  setLoginStatus("");
  document.getElementById("pinGate")?.classList.add("hidden");
  document.getElementById("adminDashboard")?.classList.remove("hidden");
  if (!adminStudioOpened) {
    adminStudioOpened = true;
    initAdmin();
  }
}

let settings = Object.assign({}, DEFAULT_SETTINGS, getStoreData(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS));
const loginLogoEl = document.getElementById("loginLogoImg");
const adminHeaderLogoEl = document.getElementById("adminHeaderLogo");
if (loginLogoEl && settings.logo) loginLogoEl.src = settings.logo;
if (adminHeaderLogoEl && settings.logo) adminHeaderLogoEl.src = settings.logo;

let categoriesData = normalizeCategories(getStoreData(STORAGE_KEYS.CATEGORIES, DEFAULT_CATEGORIES));
let banners = getStoreData(STORAGE_KEYS.BANNERS, DEFAULT_BANNERS);
let products = getStoreData(STORAGE_KEYS.PRODUCTS, DEFAULT_PRODUCTS);
let orders = getStoreData(STORAGE_KEYS.ORDERS, []);
let adminCatFilter = "ALL";
let prodImgs = [];

// Product form, product filter & banner dropdown-ellaam category list-la irundhu fill aagum
function refreshCategoryDropdowns() {
  const cats = categoriesData.filter((c) => c.filterValue && c.filterValue !== "ALL");
  const fill = (id, firstOpts) => {
    const el = document.getElementById(id);
    if (!el) return;
    const keep = el.value;
    const opts = firstOpts.concat(cats.map((c) => ({ value: c.filterValue, label: c.label || c.filterValue })));
    el.innerHTML = opts.map((o) => `<option value="${o.value}">${o.label}</option>`).join("");
    if (opts.some((o) => o.value === keep)) el.value = keep;
  };
  fill("prodCat", []);
  fill("adminCatFilter", [{ value: "ALL", label: "All Categories" }]);
  fill("bannerCat", [{ value: "ALL", label: "ALL DROPS" }]);
}

function ensureOption(selectId, value) {
  const el = document.getElementById(selectId);
  if (!el || !value) return;
  if (![...el.options].some((o) => o.value === value)) {
    el.insertAdjacentHTML("beforeend", `<option value="${value}">${value}</option>`);
  }
}

function renderProdImgPreview() {
  const box = document.getElementById("prodImgPreview");
  if (!box) return;
  const labels = ["FRONT", "BACK", "SIDE"];
  box.innerHTML = prodImgs
    .map(
      (src, i) => `
    <div class="pimg-item">
      <img src="${src}" alt="" />
      <span class="pimg-label">${labels[i] || "VIEW " + (i + 1)}</span>
      <div class="pimg-actions">
        ${i > 0 ? `<button type="button" onclick="moveProdImg(${i})" title="Move left">&#9664;</button>` : ""}
        <button type="button" onclick="removeProdImg(${i})" title="Remove">&#10005;</button>
      </div>
    </div>`
    )
    .join("");
}

window.removeProdImg = function (i) {
  prodImgs.splice(i, 1);
  renderProdImgPreview();
};

window.moveProdImg = function (i) {
  if (i < 1) return;
  const t = prodImgs[i - 1];
  prodImgs[i - 1] = prodImgs[i];
  prodImgs[i] = t;
  renderProdImgPreview();
};

document.getElementById("prodFile")?.addEventListener("change", async (e) => {
  const files = Array.from(e.target.files || []);
  for (const f of files) {
    if (prodImgs.length >= 6) {
      alert("Maximum 6 photos mattum.");
      break;
    }
    try {
      prodImgs.push(await compressImageFile(f, 800, 0.72));
    } catch (err) {
      console.error(err);
    }
  }
  e.target.value = "";
  renderProdImgPreview();
});

// ===== Sign In / Forgot Password =====
const modeSignInBtn = document.getElementById("modeSignInBtn");
const modeForgotBtn = document.getElementById("modeForgotBtn");
const signInView = document.getElementById("signInView");
const forgotView = document.getElementById("forgotView");
const loginUserInput = document.getElementById("loginUserInput");
const loginPassInput = document.getElementById("loginPassInput");
const keepSignedIn = document.getElementById("keepSignedIn");
const signInBtn = document.getElementById("signInBtn");
const sendResetBtn = document.getElementById("sendResetBtn");
const resetUserInput = document.getElementById("resetUserInput");

function switchLoginView(view) {
  const isForgot = view === "forgot";
  clearLoginError();
  setLoginStatus("");
  signInView?.classList.toggle("hidden", isForgot);
  forgotView?.classList.toggle("hidden", !isForgot);
  modeSignInBtn?.classList.toggle("active", !isForgot);
  modeForgotBtn?.classList.toggle("active", isForgot);
  if (isForgot && resetUserInput && loginUserInput) resetUserInput.value = loginUserInput.value;
}

modeSignInBtn?.addEventListener("click", () => switchLoginView("signin"));
modeForgotBtn?.addEventListener("click", () => switchLoginView("forgot"));
document.getElementById("forgotLink")?.addEventListener("click", (e) => { e.preventDefault(); switchLoginView("forgot"); });
document.getElementById("backToSignInLink")?.addEventListener("click", (e) => { e.preventDefault(); switchLoginView("signin"); });

document.getElementById("togglePassBtn")?.addEventListener("click", (e) => {
  const show = loginPassInput.type === "password";
  loginPassInput.type = show ? "text" : "password";
  e.currentTarget.textContent = show ? "HIDE" : "SHOW";
});

function loginErrorText(err) {
  switch (err && err.code) {
    case "auth/invalid-credential":
    case "auth/invalid-login-credentials":
    case "auth/wrong-password":
    case "auth/user-not-found":
    case "auth/invalid-email":
      return "Invalid username or password.";
    case "auth/too-many-requests":
      return "Romba attempts. Konjam neram kazhichu try pannunga, illana Forgot Password use pannunga.";
    case "auth/network-request-failed":
      return "Internet connection check pannunga.";
    case "auth/operation-not-allowed":
      return "Firebase-la Email/Password sign-in enable aagala.";
    case "auth/unauthorized-domain":
      return "Indha domain Firebase Authorized domains-la illa.";
    default:
      return "Login failed" + (err && err.code ? " (" + err.code + ")" : "") + ".";
  }
}

async function doSignIn() {
  clearLoginError();
  const email = resolveLoginEmail(loginUserInput?.value);
  const pass = loginPassInput?.value || "";
  if (!loginUserInput?.value.trim() || !pass) {
    showLoginError("Username and password rendum enter pannunga.");
    return;
  }
  if (!email) {
    showLoginError("Invalid username or password.");
    return;
  }
  if (typeof firebase === "undefined" || !firebase.apps?.length) {
    showLoginError("Firebase initialize aagala. Page-a refresh pannunga.");
    return;
  }

  signInBtn.disabled = true;
  setLoginStatus("Signing in...");
  try {
    const auth = firebase.auth();
    await auth.setPersistence(
      keepSignedIn?.checked ? firebase.auth.Auth.Persistence.LOCAL : firebase.auth.Auth.Persistence.SESSION
    );
    const cred = await auth.signInWithEmailAndPassword(email, pass);
    if ((cred.user.email || "").toLowerCase() !== ADMIN_LOGIN_EMAIL.toLowerCase()) {
      await auth.signOut();
      showLoginError("Invalid username or password.");
      return;
    }
    loginPassInput.value = "";
    openAdminStudio();
  } catch (err) {
    console.error("Sign-in error:", err);
    showLoginError(loginErrorText(err));
  } finally {
    signInBtn.disabled = false;
    setLoginStatus("");
  }
}

signInBtn?.addEventListener("click", doSignIn);
[loginUserInput, loginPassInput].forEach((el) =>
  el?.addEventListener("keypress", (e) => { if (e.key === "Enter") doSignIn(); })
);

sendResetBtn?.addEventListener("click", async () => {
  clearLoginError();
  const raw = resetUserInput?.value || "";
  if (!raw.trim()) {
    showLoginError("Username illa email enter pannunga.");
    return;
  }
  const email = resolveLoginEmail(raw);
  sendResetBtn.disabled = true;
  try {
    // Admin email-ku mattum anuppum. Vera yaarukum anuppaadhu.
    if (email === ADMIN_LOGIN_EMAIL.toLowerCase()) {
      await firebase.auth().sendPasswordResetEmail(ADMIN_LOGIN_EMAIL);
    }
    setLoginStatus("Registered email (" + maskEmail(ADMIN_LOGIN_EMAIL) + ")-ku password reset link anuppirukkom. Inbox / Spam paarunga.");
  } catch (err) {
    console.error("Reset error:", err);
    showLoginError(loginErrorText(err));
  } finally {
    sendResetBtn.disabled = false;
  }
});

// Munnaadi "Keep me signed in" panni irundha, page open aana udane dashboard open aagum
if (typeof firebase !== "undefined" && firebase.apps?.length) {
  firebase.auth().onAuthStateChanged((user) => {
    if (user && (user.email || "").toLowerCase() === ADMIN_LOGIN_EMAIL.toLowerCase()) {
      openAdminStudio();
    }
  });
}

// Logout back to Login screen
document.getElementById("logoutAdminBtn")?.addEventListener("click", async () => {
  try { await firebase.auth().signOut(); } catch (e) { console.error(e); }
  adminStudioOpened = false;
  document.getElementById("adminDashboard")?.classList.add("hidden");
  document.getElementById("pinGate")?.classList.remove("hidden");
  if (loginPassInput) loginPassInput.value = "";
  switchLoginView("signin");
});

// Tabs
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.add("hidden"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.tab)?.classList.remove("hidden");
  });
});

function updateStats() {
  document.getElementById("statProducts").textContent = products.length;
  document.getElementById("statCategories").textContent = categoriesData.length;
  document.getElementById("statOrders").textContent = orders.length;
}

// 1. BRAND, CONTACT & SOCIALS
function loadBrandForm() {
  document.getElementById("cfgStoreName").value = settings.storeName || "";
  document.getElementById("cfgTagline").value = settings.tagline || "";
  document.getElementById("cfgLogoPath").value =
    settings.logo && !settings.logo.startsWith("data:") ? settings.logo : "";
  document.getElementById("cfgPhone").value = settings.phone || "+91 98765 43210";
  document.getElementById("cfgWhatsapp").value = settings.whatsapp || "919876543210";
  document.getElementById("cfgEmail").value = settings.email || "skmenszone@gmail.com";
  document.getElementById("cfgInstagramUrl").value = settings.instagramUrl || "";
  document.getElementById("cfgInstagramHandle").value = settings.instagramHandle || "@skmenszone";

  const preview = document.getElementById("cfgLogoPreview");
  if (settings.logo) {
    preview.src = settings.logo;
    preview.classList.remove("hidden");
    if (loginLogoEl) loginLogoEl.src = settings.logo;
    if (adminHeaderLogoEl) adminHeaderLogoEl.src = settings.logo;
  } else {
    preview.classList.add("hidden");
  }
}

document.getElementById("removeLogoBtn")?.addEventListener("click", () => {
  settings.logo = "";
  setStoreData(STORAGE_KEYS.SETTINGS, settings);
  loadBrandForm();
  alert("Logo removed!");
});

document.getElementById("brandForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const logoFile = document.getElementById("cfgLogoFile").files[0];
  const logoPath = resolveMediaPath(document.getElementById("cfgLogoPath").value);

  if (logoFile) {
    settings.logo = await compressImageFile(logoFile, 400, 0.85);
  } else if (logoPath) {
    settings.logo = logoPath;
  }

  settings.storeName = document.getElementById("cfgStoreName").value.trim();
  settings.tagline = document.getElementById("cfgTagline").value.trim();
  settings.phone = document.getElementById("cfgPhone").value.trim();
  settings.whatsapp = document.getElementById("cfgWhatsapp").value.trim();
  settings.email = document.getElementById("cfgEmail").value.trim();
  settings.instagramUrl = document.getElementById("cfgInstagramUrl").value.trim();
  settings.instagramHandle = document.getElementById("cfgInstagramHandle").value.trim();

  setStoreData(STORAGE_KEYS.SETTINGS, settings);
  loadBrandForm();
  alert("Brand & Contact settings saved!");
});

// 2. CIRCLE CATEGORIES (ADD NEW + DIRECT CARD EDIT/UPLOAD/SAVE/DELETE)
document.getElementById("addCircleCatForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const label = document.getElementById("newCatLabel").value.trim();
  const value = document.getElementById("newCatValue").value.trim() || label;
  const file = document.getElementById("newCatFile").files[0];
  const pathVal = resolveMediaPath(document.getElementById("newCatPath").value);

  let image = pathVal || "assets/logo/logo.jpg";
  if (file) {
    image = await compressImageFile(file, 400, 0.82);
  }

  if (categoriesData.some((c) => c.filterValue.toLowerCase() === value.toLowerCase())) {
    return alert("Indha category already irukku.");
  }

  categoriesData.push({
    id: label.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + Date.now(),
    label,
    filterValue: value,
    image
  });

  setStoreData(STORAGE_KEYS.CATEGORIES, categoriesData);
  e.target.reset();
  refreshCategoryDropdowns();
  renderAdminCircleCategories();
  updateStats();
  alert("New circle category added!");
});

function renderAdminCircleCategories() {
  const list = document.getElementById("adminCircleCatList");
  if (!list) return;

  list.innerHTML = categoriesData
    .map(
      (cat, idx) => `
    <div class="admin-item-card">
      <img src="${cat.image}" alt="${cat.label}" />
      <div class="admin-item-body">
        <label style="font-size:11px;color:#b5ae9b;">Label</label>
        <input type="text" id="circleLabel_${idx}" value="${cat.label || ""}" />
        <label style="font-size:11px;color:#b5ae9b;">Filter Value</label>
        <input type="text" id="circleValue_${idx}" value="${cat.filterValue || cat.label || ""}" />
        <label style="font-size:11px;color:#b5ae9b;">Circle Image Path / URL</label>
        <input type="text" id="circlePath_${idx}" value="${cat.image && !cat.image.startsWith("data:") ? cat.image : ""}" placeholder="assets/categories/..." />
        <label style="font-size:11px;color:#b5ae9b;">Or Upload Photo</label>
        <input type="file" id="circleFile_${idx}" accept="image/*" />
        <div class="btn-group">
          <button type="button" class="primary-btn small-btn" onclick="saveCircleCategory(${idx})">Save Circle</button>
          ${
            categoriesData.length > 1
              ? `<button type="button" class="danger-btn small-btn" onclick="deleteCircleCategory(${idx})">Delete</button>`
              : ""
          }
        </div>
      </div>
    </div>
  `
    )
    .join("");
}

window.saveCircleCategory = async function (idx) {
  const file = document.getElementById(`circleFile_${idx}`).files[0];
  const pathVal = resolveMediaPath(document.getElementById(`circlePath_${idx}`).value);
  const labelVal = document.getElementById(`circleLabel_${idx}`).value.trim();
  const valueVal = document.getElementById(`circleValue_${idx}`)?.value.trim();

  if (file) {
    categoriesData[idx].image = await compressImageFile(file, 400, 0.82);
  } else if (pathVal) {
    categoriesData[idx].image = pathVal;
  }
  if (labelVal) categoriesData[idx].label = labelVal;
  const oldValue = categoriesData[idx].filterValue;
  if (valueVal && valueVal !== oldValue && oldValue !== "ALL") {
    categoriesData[idx].filterValue = valueVal;
    // pazhaiya category-la irundha products / banners-um puthu per-ku maarum
    let changed = false;
    products.forEach((p) => { if (p.category === oldValue) { p.category = valueVal; changed = true; } });
    banners.forEach((b) => { if (b.category === oldValue) { b.category = valueVal; } });
    if (changed) setStoreData(STORAGE_KEYS.PRODUCTS, products);
    setStoreData(STORAGE_KEYS.BANNERS, banners);
  }

  setStoreData(STORAGE_KEYS.CATEGORIES, categoriesData);
  refreshCategoryDropdowns();
  renderAdminCircleCategories();
  renderAdminProducts();
  alert("Circle category updated!");
};

window.deleteCircleCategory = function (idx) {
  if (!confirm("Delete this circle category?")) return;
  categoriesData.splice(idx, 1);
  setStoreData(STORAGE_KEYS.CATEGORIES, categoriesData);
  refreshCategoryDropdowns();
  renderAdminCircleCategories();
  updateStats();
};

// 3. BANNERS (ADD, EDIT & DELETE)
function renderAdminBanners() {
  const list = document.getElementById("adminBannerList");
  list.innerHTML = banners
    .map(
      (b, idx) => `
    <div class="admin-item-card">
      <img src="${b.image}" alt="${b.title}" />
      <div class="admin-item-body">
        <strong>${b.title}</strong>
        <p style="font-size:11px;color:#b5ae9b;word-break:break-all;">Path: ${b.image.startsWith("data:") ? "[Uploaded File]" : b.image}</p>
        <p style="font-size:12px;color:#b5ae9b;">Category: ${b.category}</p>
        <div class="btn-group">
          <button type="button" class="secondary-btn small-btn" onclick="editBanner(${idx})">Edit</button>
          <button type="button" class="danger-btn small-btn" onclick="deleteBanner(${idx})">Delete Banner</button>
        </div>
      </div>
    </div>
  `
    )
    .join("");
}

window.editBanner = function (idx) {
  const b = banners[idx];
  document.getElementById("editBannerId").value = b.id;
  document.getElementById("bannerFormHeading").textContent = "EDIT HERO BANNER";
  document.getElementById("saveBannerBtn").textContent = "UPDATE BANNER";
  document.getElementById("bannerPath").value = b.image && !b.image.startsWith("data:") ? b.image : "";
  document.getElementById("bannerFile").value = "";
  document.getElementById("bannerTitle").value = b.title || "";
  document.getElementById("bannerSub").value = b.subtitle || "";
  document.getElementById("bannerBtnText").value = b.btnText || "SHOP NOW";
  ensureOption("bannerCat", b.category);
  document.getElementById("bannerCat").value = b.category || "ALL";
  document.getElementById("cancelBannerEditBtn").classList.remove("hidden");
  document.getElementById("bannerForm").scrollIntoView({ behavior: "smooth" });
};

function resetBannerForm() {
  document.getElementById("bannerForm").reset();
  document.getElementById("editBannerId").value = "";
  document.getElementById("bannerFormHeading").textContent = "ADD NEW HERO BANNER";
  document.getElementById("saveBannerBtn").textContent = "ADD BANNER SLIDE";
  document.getElementById("bannerBtnText").value = "SHOP NOW";
  document.getElementById("cancelBannerEditBtn").classList.add("hidden");
}

document.getElementById("cancelBannerEditBtn")?.addEventListener("click", resetBannerForm);

window.deleteBanner = function (idx) {
  if (!confirm("Delete this banner?")) return;
  const deletedId = banners[idx] && banners[idx].id;
  banners.splice(idx, 1);
  if (deletedId && document.getElementById("editBannerId").value === deletedId) {
    resetBannerForm();
  }
  setStoreData(STORAGE_KEYS.BANNERS, banners);
  renderAdminBanners();
  updateStats();
};

document.getElementById("bannerForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const editId = document.getElementById("editBannerId").value;
  const file = document.getElementById("bannerFile").files[0];
  const pathVal = resolveMediaPath(document.getElementById("bannerPath").value);
  const existingBanner = editId ? banners.find((b) => b.id === editId) : null;

  let image = pathVal || (existingBanner ? existingBanner.image : "");

  if (file) {
    image = await compressImageFile(file, 1400, 0.8);
  }
  if (!image) return alert("Please enter a banner image path/URL or upload a file.");

  const bannerObj = {
    id: editId || "b" + Date.now(),
    title: document.getElementById("bannerTitle").value.trim(),
    subtitle: document.getElementById("bannerSub").value.trim(),
    btnText: document.getElementById("bannerBtnText").value.trim() || "SHOP NOW",
    category: document.getElementById("bannerCat").value,
    image
  };

  if (editId) {
    const idx = banners.findIndex((b) => b.id === editId);
    if (idx !== -1) banners[idx] = bannerObj;
  } else {
    banners.push(bannerObj);
  }

  setStoreData(STORAGE_KEYS.BANNERS, banners);
  resetBannerForm();
  renderAdminBanners();
  updateStats();
  alert(editId ? "Hero banner updated!" : "New hero banner added!");
});

// 4. PRODUCTS (ADD, EDIT & DELETE)
document.getElementById("adminCatFilter")?.addEventListener("change", (e) => {
  adminCatFilter = e.target.value;
  renderAdminProducts();
});

function renderAdminProducts() {
  const list = document.getElementById("adminProductList");
  const filtered = products
    .map((p, realIdx) => ({ p, realIdx }))
    .filter((entry) => adminCatFilter === "ALL" || entry.p.category === adminCatFilter);

  if (!filtered.length) {
    list.innerHTML = `<p style="color:#b5ae9b;">No products in this category yet.</p>`;
    return;
  }

  list.innerHTML = filtered
    .map(
      ({ p, realIdx }) => `
    <div class="admin-item-card">
      <img src="${p.image}" alt="${p.name}" />
      <div class="admin-item-body">
        <span class="badge">${p.category}</span>
        <strong>${p.name}</strong>
        <p style="font-size:11px;color:#b5ae9b;word-break:break-all;">Photos: ${(p.images && p.images.length) || 1}</p>
        <p>Price: ₹${p.price} ${p.mrp ? `<del style="color:#b5ae9b;">₹${p.mrp}</del>` : ""}</p>
        <p style="font-size:12px;color:${p.inStock ? "#4ade80" : "#f87171"};">
          ${p.inStock ? "In Stock" : "Sold Out"}
        </p>
        <div class="btn-group">
          <button class="secondary-btn small-btn" onclick="editProduct(${realIdx})">Edit</button>
          <button class="danger-btn small-btn" onclick="deleteProduct(${realIdx})">Delete</button>
        </div>
      </div>
    </div>
  `
    )
    .join("");
}

window.editProduct = function (idx) {
  const p = products[idx];
  document.getElementById("editProdId").value = p.id;
  document.getElementById("prodFormHeading").textContent = "EDIT PRODUCT (NAME, PRICE & IMAGE)";
  document.getElementById("saveProdBtn").textContent = "UPDATE PRODUCT";
  document.getElementById("prodName").value = p.name;
  ensureOption("prodCat", p.category);
  document.getElementById("prodCat").value = p.category;
  document.getElementById("prodPrice").value = p.price;
  document.getElementById("prodMrp").value = p.mrp || "";
  document.getElementById("prodBadge").value = p.badge || "";
  document.getElementById("prodPath").value = "";
  prodImgs = (Array.isArray(p.images) && p.images.length ? p.images : [p.image]).filter(Boolean);
  renderProdImgPreview();
  document.getElementById("prodSizes").value = Array.isArray(p.sizes) ? p.sizes.join(", ") : "S, M, L, XL";
  document.getElementById("prodStock").value = String(p.inStock);
  document.getElementById("prodDesc").value = p.description || "";
  document.getElementById("cancelEditBtn").classList.remove("hidden");
  document.getElementById("productForm").scrollIntoView({ behavior: "smooth" });
};

document.getElementById("cancelEditBtn")?.addEventListener("click", () => {
  document.getElementById("productForm").reset();
  prodImgs = [];
  renderProdImgPreview();
  document.getElementById("editProdId").value = "";
  document.getElementById("prodFormHeading").textContent = "ADD NEW PRODUCT";
  document.getElementById("saveProdBtn").textContent = "SAVE PRODUCT";
  document.getElementById("cancelEditBtn").classList.add("hidden");
});

window.deleteProduct = function (idx) {
  if (!confirm("Are you sure you want to delete this product?")) return;
  products.splice(idx, 1);
  setStoreData(STORAGE_KEYS.PRODUCTS, products);
  renderAdminProducts();
  updateStats();
};

document.getElementById("productForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const editId = document.getElementById("editProdId").value;
  const pathVal = resolveMediaPath(document.getElementById("prodPath").value);

  const images = prodImgs.slice();
  if (pathVal && !images.includes(pathVal)) images.push(pathVal);
  if (!images.length) return alert("Please upload at least 1 product photo (front).");
  const image = images[0];

  const prodObj = {
    id: editId || "p" + Date.now(),
    name: document.getElementById("prodName").value.trim(),
    category: document.getElementById("prodCat").value,
    price: Number(document.getElementById("prodPrice").value),
    mrp: Number(document.getElementById("prodMrp").value) || null,
    badge: document.getElementById("prodBadge").value,
    sizes: document
      .getElementById("prodSizes")
      .value.split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    inStock: document.getElementById("prodStock").value === "true",
    description: document.getElementById("prodDesc").value.trim(),
    image,
    images
  };

  if (editId) {
    const idx = products.findIndex((p) => p.id === editId);
    if (idx !== -1) products[idx] = prodObj;
  } else {
    products.unshift(prodObj);
  }

  setStoreData(STORAGE_KEYS.PRODUCTS, products);
  document.getElementById("cancelEditBtn").click();
  renderAdminProducts();
  updateStats();
  alert(editId ? "Product updated successfully!" : "New product added successfully!");
});

// 5. ORDERS
function renderAdminOrders() {
  const container = document.getElementById("adminOrdersList");
  if (!orders.length) {
    container.innerHTML = `<p style="color:#b5ae9b;">No customer orders yet.</p>`;
    return;
  }

  container.innerHTML = orders
    .map(
      (o, idx) => `
    <div class="order-card">
      <div>
        <span class="badge">${o.id}</span>
        <strong style="margin-left:8px;">${o.customer} (${o.phone})</strong>
        ${o.email ? `<p style="font-size:12px;color:#b5ae9b;">Email: ${o.email}</p>` : ""}
        <p style="font-size:13px;color:#b5ae9b;margin-top:4px;">${o.address}</p>
        <p style="font-size:13px;margin-top:6px;">
          ${o.items.map((i) => `${i.name} [${i.size}] x${i.qty}`).join(", ")}
        </p>
        <p style="font-weight:700;margin-top:6px;">Total: ₹${o.total} • ${o.payment}</p>
      </div>
      <div>
        <select onchange="updateOrderStatus(${idx}, this.value)">
          <option value="Pending" ${o.status === "Pending" ? "selected" : ""}>Pending</option>
          <option value="Shipped" ${o.status === "Shipped" ? "selected" : ""}>Shipped</option>
          <option value="Delivered" ${o.status === "Delivered" ? "selected" : ""}>Delivered</option>
        </select>
      </div>
    </div>
  `
    )
    .join("");
}

window.updateOrderStatus = function (idx, status) {
  orders[idx].status = status;
  setStoreData(STORAGE_KEYS.ORDERS, orders);
  if (window.cloudUpdateOrderStatus) {
    window.cloudUpdateOrderStatus(orders[idx].id, status).catch((e) => console.error(e));
  }
};

// Reset Demo Data
document.getElementById("resetDefaultBtn")?.addEventListener("click", async () => {
  if (!confirm("Reset all store settings, categories, banners, and products to default data? (Cloud-layum reset aagum)")) return;
  localStorage.removeItem(STORAGE_KEYS.SETTINGS);
  localStorage.removeItem(STORAGE_KEYS.CATEGORIES);
  localStorage.removeItem(STORAGE_KEYS.BANNERS);
  localStorage.removeItem(STORAGE_KEYS.PRODUCTS);
  if (window.cloudSave) {
    await window.cloudSave(STORAGE_KEYS.CATEGORIES, DEFAULT_CATEGORIES);
    await window.cloudSave(STORAGE_KEYS.BANNERS, DEFAULT_BANNERS);
    await window.cloudSave(STORAGE_KEYS.PRODUCTS, DEFAULT_PRODUCTS);
  }
  location.reload();
});

function initAdmin() {
  // Cloud-la data illana, ippo irukkura data-va (old uploads) cloud-ku anuppum
  if (window.cloudPushIfEmpty) {
    const cur = {};
    cur[STORAGE_KEYS.SETTINGS] = settings;
    cur[STORAGE_KEYS.CATEGORIES] = categoriesData;
    cur[STORAGE_KEYS.BANNERS] = banners;
    cur[STORAGE_KEYS.PRODUCTS] = products;
    window.cloudPushIfEmpty(cur);
  }
  // Customer orders cloud-la irundhu edukkum (admin login venum)
  if (window.cloudLoadOrders) {
    window.cloudLoadOrders().then((list) => {
      orders = list;
      renderAdminOrders();
      updateStats();
    }).catch((e) => console.warn('Orders load failed (admin login venum):', e));
  }
  refreshCategoryDropdowns();
  updateStats();
  loadBrandForm();
  renderAdminCircleCategories();
  renderAdminBanners();
  renderAdminProducts();
  renderAdminOrders();
}