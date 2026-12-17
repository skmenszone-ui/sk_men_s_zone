const STORAGE_KEYS = {
  SETTINGS: 'sk_mens_zone_settings_v10',
  CATEGORIES: 'sk_mens_zone_categories_v10',
  BANNERS: 'sk_mens_zone_banners_v10',
  PRODUCTS: 'sk_mens_zone_products_v10',
  ORDERS: 'sk_mens_zone_orders_v10',
  BAG: 'sk_mens_zone_bag_v10'
};

const DEFAULT_SETTINGS = {
  storeName: "SK MEN'S ZONE",
  tagline: "STREETWEAR & LUXURY ESSENTIALS",
  logo: "assets/logo/logo.jpg",
  phone: "+91 7200048460",
  whatsapp: "917200048460",
  email: "skmenszone@gmail.com",
  instagramUrl:"https://www.instagram.com/skmenszone_idappadi/",
  instagramHandle: "skmenszone_idappadi",
  adminUsername: "skmenszone",
  pin: "648427"
};

const DEFAULT_CATEGORIES = [
  {
    id: "c_all",
    label: "ALL DROPS",
    filterValue: "ALL",
    image: "assets/categories/all.jpg"
  },
  {
    id: "c_tshirt",
    label: "T-SHIRT",
    filterValue: "T-Shirt",
    image: "assets/categories/tshirt.jpg"
  },
  {
    id: "c_shirt",
    label: "SHIRT",
    filterValue: "Shirt",
    image: "assets/categories/shirt.jpg"
  },
  {
    id: "c_hoodies",
    label: "HOODIES",
    filterValue: "Hoodies",
    image: "assets/categories/hoodies.jpg"
  },
  {
    id: "c_bottoms",
    label: "BOTTOMS",
    filterValue: "Bottoms",
    image: "assets/categories/bottoms.jpg"
  },
  {
    id: "c_accessories",
    label: "ACCESSORIES",
    filterValue: "Accessories",
    image: "assets/categories/accessories.jpg"
  }
];

const DEFAULT_BANNERS = [
  {
    id: "b1",
    title: "SK MEN'S ZONE STREETWEAR DROP",
    subtitle: "T-Shirts, Shirts, Hoodies, Bottoms & Accessories",
    btnText: "SHOP NOW",
    category: "ALL",
    image: "assets/banners/banner1.jpeg"
  },
  {
    id: "b2",
    title: "FRESH SHIRTS & TEES COLLECTION",
    subtitle: "Tap Any Circle Category Below to Filter Products",
    btnText: "SHOP SHIRT",
    category: "Shirt",
    image: "assets/banners/banner2.png"
  }
];

const DEFAULT_PRODUCTS = [
  {
    id: "p_shirt_1",
    name: "Sky Blue Micro-Check Button Down Shirt",
    category: "Shirt",
    price: 999,
    mrp: 1599,
    badge: "NEW DROP",
    sizes: ["S", "M", "L", "XL"],
    inStock: true,
    description: "Crisp blue micro-check casual shirt with chest emblem and tailored fit.",
    image: "assets/products/Shirt1.jpg"
  },
  {
    id: "p_shirt_2",
    name: "Classic Midnight Oxford Casual Shirt",
    category: "Shirt",
    price: 1099,
    mrp: 1799,
    badge: "TRENDING",
    sizes: ["S", "M", "L", "XL"],
    inStock: true,
    description: "Breathable woven shirt crafted for daily street & smart-casual styling.",
    image: ""
  },
  {
    id: "p_shirt_3",
    name: "Urban Slate Striped Street Shirt",
    category: "Shirt",
    price: 1149,
    mrp: 1899,
    badge: "SALE",
    sizes: ["M", "L", "XL"],
    inStock: true,
    description: "Relaxed silhouette shirt with clean button placket and soft cotton feel.",
    image: "assets/products/shirt-blue-check.jpg"
  },
  {
    id: "p_tshirt_1",
    name: "Maroon Acid-Wash Graphic T-Shirt (Front)",
    category: "T-Shirt",
    price: 799,
    mrp: 1399,
    badge: "TRENDING",
    sizes: ["S", "M", "L", "XL"],
    inStock: true,
    description: "Maroon tie-dye / acid-wash oversized street t-shirt with front graphic print.",
    image: "assets/products/T-Shirt1.jpg"
  },
  {
    id: "p_tshirt_2",
    name: "Maroon Acid-Wash Skull Back Print T-Shirt",
    category: "T-Shirt",
    price: 849,
    mrp: 1499,
    badge: "NEW DROP",
    sizes: ["S", "M", "L", "XL"],
    inStock: true,
    description: "Maroon acid-wash streetwear t-shirt featuring bold skull graphic back print.",
    image: "assets/products/tshirt-maroon-back.jpg"
  },
  {
    id: "p_hoodie_1",
    name: "SK Heavyweight Street Hoodie",
    category: "Hoodies",
    price: 1499,
    mrp: 2499,
    badge: "NEW DROP",
    sizes: ["S", "M", "L", "XL"],
    inStock: true,
    description: "Cozy heavyweight hoodie with kangaroo pocket and structured hood.",
    image: "assets/products/hoodies1.jpeg"
  },
  {
    id: "p_bottoms_1",
    name: "Dark Indigo Relaxed Denim Bottoms",
    category: "Bottoms",
    price: 1299,
    mrp: 2099,
    badge: "TRENDING",
    sizes: ["30", "32", "34", "36"],
    inStock: true,
    description: "Relaxed straight-leg dark indigo bottoms with subtle fade wash.",
    image: "assets/products/bottom2.jpg"
  },
  {
    id: "p_acc_1",
    name: "BellaVita White Oud Eau De Parfum (100ml)",
    category: "Accessories",
    price: 699,
    mrp: 1099,
    badge: "SALE",
    sizes: ["100ml"],
    inStock: true,
    description: "BellaVita White Oud Eau De Parfum 100 ml luxury fragrance.",
    image: "assets/products/accessories-white-oud.jpg"
  }
];

// Category-la filterValue illana (old / admin-la add panna), value / label-a use pannum
function normalizeCategories(list) {
  return (Array.isArray(list) ? list : []).map((c) =>
    Object.assign({}, c, { filterValue: c.filterValue || c.value || c.label })
  );
}

function getStoreData(key, fallback) {
  // Cloud (Firestore) data irundha adhuvae mudhalla
  if (window.__CLOUD__ && window.__CLOUD__[key] !== undefined) return window.__CLOUD__[key];
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}

function setStoreData(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn('localStorage full / blocked, cloud-la mattum save aagum', e);
  }
  if (window.cloudSave) window.cloudSave(key, value);
}

if (!localStorage.getItem(STORAGE_KEYS.SETTINGS)) setStoreData(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
if (!localStorage.getItem(STORAGE_KEYS.CATEGORIES)) setStoreData(STORAGE_KEYS.CATEGORIES, DEFAULT_CATEGORIES);
if (!localStorage.getItem(STORAGE_KEYS.BANNERS)) setStoreData(STORAGE_KEYS.BANNERS, DEFAULT_BANNERS);
if (!localStorage.getItem(STORAGE_KEYS.PRODUCTS)) setStoreData(STORAGE_KEYS.PRODUCTS, DEFAULT_PRODUCTS);
if (!localStorage.getItem(STORAGE_KEYS.ORDERS)) setStoreData(STORAGE_KEYS.ORDERS, []);

function resolveMediaPath(path) {
  if (!path) return "";
  return path.trim();
}

function compressImageFile(file, maxWidth = 1000, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let w = img.width;
        let h = img.height;
        if (w > maxWidth) {
          h = Math.round((h * maxWidth) / w);
          w = maxWidth;
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
