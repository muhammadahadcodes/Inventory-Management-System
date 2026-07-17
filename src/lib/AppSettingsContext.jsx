import React, { createContext, useContext, useState, useEffect } from "react";

// ─── Translations ────────────────────────────────────────────────────────────
export const translations = {
  en: {
    // Nav
    dashboard: "Dashboard", products: "Products", billing: "Billing",
    customers: "Customers", suppliers: "Suppliers", reports: "Reports",
    alerts: "Alerts", returns: "Returns", settings: "Settings", signOut: "Sign Out",
    adminEdition: "Admin Edition", staffEdition: "Staff Edition",
    // Common
    search: "Search", save: "Save", cancel: "Cancel", delete: "Delete",
    edit: "Edit", add: "Add", export: "Export", refresh: "Refresh",
    loading: "Loading…", noData: "No data", actions: "Actions",
    status: "Status", name: "Name", price: "Price", quantity: "Quantity",
    category: "Category", date: "Date", total: "Total", notes: "Notes",
    // Dashboard
    totalProducts: "Total Products", todaySales: "Today's Sales",
    todayRevenue: "Today's Revenue", todayProfit: "Today's Profit",
    lowStockItems: "Low Stock Items", customers: "Customers",
    revenueTrend: "Revenue Trend", last7Days: "Last 7 days",
    categories: "Categories", productDist: "Product distribution",
    topProducts: "Top Products", byRevenue: "By revenue",
    recentTransactions: "Recent Transactions", latestSales: "Latest sales",
    newSale: "New Sale", restockRequired: "Restock Required", viewAll: "View All",
    welcomeBack: "Welcome back!", happeningToday: "Here's what's happening today.",
    needsRestocking: "product(s) need restocking",
    // Billing
    pointOfSale: "Point of Sale", createSale: "Create new sale transaction",
    searchProducts: "Search & Add Products", customer: "Customer",
    cart: "Cart", items: "items", discountTax: "Discount & Tax",
    paymentMethod: "Payment Method", orderSummary: "Order Summary",
    subtotal: "Subtotal", discount: "Discount", tax: "GST", loyaltyDiscount: "Loyalty Discount",
    completeSale: "Complete Sale", processing: "Processing…",
    cashReceived: "Cash received (Rs.)", change: "Change",
    // Settings
    appearance: "Appearance", language: "Language", notifications: "Notifications",
    dataSettings: "Data Settings", profile: "Profile", usersRoles: "Users & Roles",
    activityLog: "Activity Log", darkMode: "Dark Mode", lightMode: "Light Mode",
    darkModeActive: "Dark mode is active", lightModeActive: "Light mode is active",
    themeColor: "Theme Color", chooseAccent: "Choose your accent color",
    fontSize: "Font Size", selectFontSize: "Select interface font size",
    small: "Small", medium: "Medium", large: "Large",
    selectLanguage: "Select interface language",
    leftToRight: "Left-to-Right", rightToLeft: "Right-to-Left",
    lowStockAlerts: "Low Stock Alerts", soundAlerts: "Sound Alerts",
    receiveAlerts: "Receive low stock notifications",
    playSounds: "Play sound on alerts",
    exportData: "Export Full Backup", exportDesc: "Download all data as JSON backup file",
    downloadBackup: "Download Backup (.json)", systemInfo: "System Information",
    changeUsername: "Change Username", changePassword: "Change Password",
    newUsername: "New Username", currentPassword: "Current Password",
    newPassword: "New Password", updateProfile: "Update Profile",
    // Alerts
    stockAlerts: "Stock Alerts", monitorInventory: "Monitor inventory levels & AI predictions",
    outOfStock: "Out of Stock", critical: "Critical", warning: "Warning", healthy: "Healthy",
    notifyAdmin: "Notify Admin", notified: "Notified",
    // Reports
    salesReports: "Sales Reports & Analytics", businessIntelligence: "Comprehensive business intelligence",
    transactions: "Transactions", itemsSold: "Items Sold", totalRevenue: "Total Revenue",
    avgOrderValue: "Avg Order Value", exportCSV: "Export CSV",
    today: "Today", weekly: "7 Days", monthly: "30 Days", allTime: "All Time", custom: "Custom",
    transactionHistory: "Transaction History",
  },
  ur: {
    // Nav
    dashboard: "ڈیش بورڈ", products: "مصنوعات", billing: "بلنگ",
    customers: "گاہک", suppliers: "سپلائرز", reports: "رپورٹس",
    alerts: "الرٹس", returns: "واپسی", settings: "ترتیبات", signOut: "لاگ آوٹ",
    adminEdition: "ایڈمن ایڈیشن", staffEdition: "اسٹاف ایڈیشن",
    // Common
    search: "تلاش", save: "محفوظ کریں", cancel: "منسوخ", delete: "حذف",
    edit: "ترمیم", add: "اضافہ", export: "برآمد", refresh: "تازہ کریں",
    loading: "لوڈ ہو رہا ہے…", noData: "کوئی ڈیٹا نہیں", actions: "اقدامات",
    status: "حیثیت", name: "نام", price: "قیمت", quantity: "مقدار",
    category: "زمرہ", date: "تاریخ", total: "کل", notes: "نوٹس",
    // Dashboard
    totalProducts: "کل مصنوعات", todaySales: "آج کی فروخت",
    todayRevenue: "آج کی آمدنی", todayProfit: "آج کا منافع",
    lowStockItems: "کم اسٹاک", customers: "گاہک",
    revenueTrend: "آمدنی کا رجحان", last7Days: "آخری 7 دن",
    categories: "زمرہ جات", productDist: "مصنوعات کی تقسیم",
    topProducts: "سرفہرست مصنوعات", byRevenue: "آمدنی کے مطابق",
    recentTransactions: "حالیہ لین دین", latestSales: "تازہ ترین فروخت",
    newSale: "نئی فروخت", restockRequired: "دوبارہ اسٹاک درکار", viewAll: "سب دیکھیں",
    welcomeBack: "خوش آمدید!", happeningToday: "آج کیا ہو رہا ہے۔",
    needsRestocking: "مصنوعات کو دوبارہ اسٹاک کی ضرورت ہے",
    // Billing
    pointOfSale: "پوائنٹ آف سیل", createSale: "نیا سیل ٹرانزیکشن بنائیں",
    searchProducts: "مصنوعات تلاش کریں", customer: "گاہک",
    cart: "ٹوکری", items: "اشیاء", discountTax: "چھوٹ اور ٹیکس",
    paymentMethod: "ادائیگی کا طریقہ", orderSummary: "آرڈر خلاصہ",
    subtotal: "ذیلی کل", discount: "چھوٹ", tax: "جی ایس ٹی", loyaltyDiscount: "وفاداری چھوٹ",
    completeSale: "فروخت مکمل کریں", processing: "پروسیسنگ…",
    cashReceived: "وصول نقد (Rs.)", change: "واپسی",
    // Settings
    appearance: "ظاہری شکل", language: "زبان", notifications: "اطلاعات",
    dataSettings: "ڈیٹا ترتیبات", profile: "پروفائل", usersRoles: "صارفین اور کردار",
    activityLog: "سرگرمی لاگ", darkMode: "ڈارک موڈ", lightMode: "لائٹ موڈ",
    darkModeActive: "ڈارک موڈ فعال ہے", lightModeActive: "لائٹ موڈ فعال ہے",
    themeColor: "تھیم رنگ", chooseAccent: "اپنا لہجہ رنگ منتخب کریں",
    fontSize: "فونٹ سائز", selectFontSize: "انٹرفیس فونٹ سائز منتخب کریں",
    small: "چھوٹا", medium: "درمیانہ", large: "بڑا",
    selectLanguage: "انٹرفیس زبان منتخب کریں",
    leftToRight: "بائیں سے دائیں", rightToLeft: "دائیں سے بائیں",
    lowStockAlerts: "کم اسٹاک الرٹس", soundAlerts: "آواز الرٹس",
    receiveAlerts: "کم اسٹاک اطلاعات وصول کریں",
    playSounds: "الرٹس پر آواز بجائیں",
    exportData: "مکمل بیک اپ برآمد", exportDesc: "تمام ڈیٹا JSON بیک اپ کے طور پر ڈاؤن لوڈ کریں",
    downloadBackup: "بیک اپ ڈاؤن لوڈ (.json)", systemInfo: "سسٹم معلومات",
    changeUsername: "صارف نام تبدیل کریں", changePassword: "پاس ورڈ تبدیل کریں",
    newUsername: "نیا صارف نام", currentPassword: "موجودہ پاس ورڈ",
    newPassword: "نیا پاس ورڈ", updateProfile: "پروفائل اپ ڈیٹ کریں",
    // Alerts
    stockAlerts: "اسٹاک الرٹس", monitorInventory: "انوینٹری سطح اور AI پیشگوئیاں",
    outOfStock: "ختم", critical: "نازک", warning: "انتباہ", healthy: "صحت مند",
    notifyAdmin: "ایڈمن کو مطلع کریں", notified: "مطلع کر دیا",
    // Reports
    salesReports: "سیلز رپورٹس", businessIntelligence: "جامع کاروباری ذہانت",
    transactions: "لین دین", itemsSold: "اشیاء فروخت", totalRevenue: "کل آمدنی",
    avgOrderValue: "اوسط آرڈر قدر", exportCSV: "CSV برآمد",
    today: "آج", weekly: "7 دن", monthly: "30 دن", allTime: "سب وقت", custom: "مخصوص",
    transactionHistory: "لین دین کی تاریخ",
  },
};

// ─── Context ──────────────────────────────────────────────────────────────────
const AppSettingsContext = createContext();

const COLOR_CSS = {
  blue:   { primary: "221 83% 53%", sidebar: "221 83% 60%" },
  green:  { primary: "142 71% 45%", sidebar: "142 71% 52%" },
  purple: { primary: "262 80% 50%", sidebar: "262 80% 57%" },
  orange: { primary: "25 95% 53%",  sidebar: "25 95% 60%" },
  rose:   { primary: "347 77% 50%", sidebar: "347 77% 57%" },
};

const FONT_SIZE_MAP = { small: "13px", medium: "15px", large: "17px" };

function applyTheme(dark) {
  if (dark) {
    document.documentElement.classList.add("dark");
    // Override CSS vars for dark mode on our custom sidebar/cards
    document.documentElement.setAttribute("data-theme", "dark");
  } else {
    document.documentElement.classList.remove("dark");
    document.documentElement.setAttribute("data-theme", "light");
  }
}

function applyColor(key) {
  const c = COLOR_CSS[key] || COLOR_CSS.blue;
  document.documentElement.style.setProperty("--primary", c.primary);
  document.documentElement.style.setProperty("--ring", c.primary);
  document.documentElement.style.setProperty("--sidebar-primary", c.sidebar);
  document.documentElement.style.setProperty("--accent-foreground", c.primary);
}

function applyFontSize(size) {
  document.documentElement.style.fontSize = FONT_SIZE_MAP[size] || FONT_SIZE_MAP.medium;
}

function applyLanguage(lang) {
  document.documentElement.dir = lang === "ur" ? "rtl" : "ltr";
  document.documentElement.lang = lang;
}

export const AppSettingsProvider = ({ children }) => {
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem("ims_dark");
    return saved === "true";
  });
  const [themeColor, setThemeColor] = useState(() => localStorage.getItem("ims_color") || "blue");
  const [language, setLanguage] = useState(() => localStorage.getItem("ims_lang") || "en");
  const [fontSize, setFontSize] = useState(() => localStorage.getItem("ims_font") || "medium");
  const [notifLowStock, setNotifLowStock] = useState(() => localStorage.getItem("ims_notif_stock") !== "false");
  const [notifSound, setNotifSound] = useState(() => localStorage.getItem("ims_notif_sound") === "true");

  // Apply all saved settings on mount
  useEffect(() => {
    applyTheme(darkMode);
    applyColor(themeColor);
    applyFontSize(fontSize);
    applyLanguage(language);
  }, []);

  const toggleDark = () => {
    const next = !darkMode;
    setDarkMode(next);
    localStorage.setItem("ims_dark", String(next));
    applyTheme(next);
  };

  const changeColor = (key) => {
    setThemeColor(key);
    localStorage.setItem("ims_color", key);
    applyColor(key);
  };

  const changeFontSize = (size) => {
    setFontSize(size);
    localStorage.setItem("ims_font", size);
    applyFontSize(size);
  };

  const changeLanguage = (lang) => {
    setLanguage(lang);
    localStorage.setItem("ims_lang", lang);
    applyLanguage(lang);
  };

  const toggleNotifLowStock = () => {
    const next = !notifLowStock;
    setNotifLowStock(next);
    localStorage.setItem("ims_notif_stock", String(next));
  };

  const toggleNotifSound = () => {
    const next = !notifSound;
    setNotifSound(next);
    localStorage.setItem("ims_notif_sound", String(next));
  };

  // Translation helper
  const t = (key) => translations[language]?.[key] ?? translations.en[key] ?? key;

  return (
    <AppSettingsContext.Provider value={{
      darkMode, toggleDark,
      themeColor, changeColor,
      fontSize, changeFontSize,
      language, changeLanguage,
      notifLowStock, toggleNotifLowStock,
      notifSound, toggleNotifSound,
      t,
    }}>
      {children}
    </AppSettingsContext.Provider>
  );
};

export const useAppSettings = () => {
  const ctx = useContext(AppSettingsContext);
  if (!ctx) throw new Error("useAppSettings must be used within AppSettingsProvider");
  return ctx;
};