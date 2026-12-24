import React, { useMemo, useState, useEffect } from "react";
import logo from "../img/black logo.png";
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Warehouse,
  Truck,
  ClipboardList,
  Users,
  Bell,
  History,
  ChartNoAxesCombined,
  Settings,
  LogOut,
  Menu,
  X,

  // Statistics Icons
  PackageCheck,
  AlertTriangle,
  PackageX,
  TrendingUp,
  CalendarDays,
  Pencil,
  Trash2,
} from "lucide-react";

import sambaRice from "../img/rice.png";
import freshMilk from "../img/freshMilk500ml.png";
import whiteSugar from "../img/sugar.png";
import cookingOil from "../img/oil.png";
import teaBags from "../img/tea.png";
import primaNoodles from "../img/nudles.png";
import salt from "../img/salt.png";
import surfExcel from "../img/surtexcel.png";
import marieBiscuits from "../img/biscuit.png";
import milk500mlImage from "../img/milk.png";

const initialProducts = [
  {
    id: 1,
    name: "Samba Rice (1kg)",
    category: "Grains & Rice",
    unit: "Pack",
    price: 220,
    stock: 50,
    status: "In Stock",
    image: sambaRice,
  },
  {
    id: 2,
    name: "Kothmale fresh milk",
    category: "Daily Products",
    unit: "Bottle",
    price: 450,
    stock: 40,
    status: "Low Stock",
    image: freshMilk,
  },
  {
    id: 3,
    name: "White Sugar",
    category: "Grains & Rice",
    unit: "Kg",
    price: 280,
    stock: 100,
    status: "In Stock",
    image: whiteSugar,
  },
  {
    id: 4,
    name: "Cooking oil (1L)",
    category: "Daily Products",
    unit: "Bottle",
    price: 650,
    stock: 10,
    status: "Low Stock",
    image: cookingOil,
  },
  {
    id: 5,
    name: "Tea Bags (200g)",
    category: "Daily Products",
    unit: "Pack",
    price: 550,
    stock: 200,
    status: "In Stock",
    image: teaBags,
  },
  {
    id: 6,
    name: "Prima Noodles",
    category: "Snacks",
    unit: "Pack",
    price: 120,
    stock: 0,
    status: "Out of Stock",
    image: primaNoodles,
  },
  {
    id: 7,
    name: "Salt (400g)",
    category: "Spices & Masala",
    unit: "Pack",
    price: 100,
    stock: 120,
    status: "In Stock",
    image: salt,
  },
  {
    id: 8,
    name: "Surf Excel (500g)",
    category: "Cleaning Items",
    unit: "Pack",
    price: 390,
    stock: 87,
    status: "Low Stock",
    image: surfExcel,
  },
  {
    id: 9,
    name: "Marie Biscuits",
    category: "Snacks",
    unit: "Pack",
    price: 150,
    stock: 75,
    status: "In Stock",
    image: marieBiscuits,
  },
  { id: 10, 
    name: "Fresh Milk 500ml", 
     category: "Daily Products", 
     unit: "Bottle", 
     price: 280, 
     stock: 5, 
     status: "Low Stock",
     image: milk500mlImage,
     
    
  },
].map((product) => ({
  ...product,
  item_id: product.id,
}));

const initialCategories = [
  "Grains & Rice",
  "Beverages",
  "Snacks",
  "Daily Products",
  "HouseHold",
  "Personal Care",
  "Spices & Masala",
  "Cleaning Items",
  "Other Items",
];

const navigation = [
  { label: "Dashboard", icon: LayoutDashboard, page: "dashboard" },
  { label: "POS Billing", icon: ShoppingCart, page: "billing" },
  { label: "Products Management", icon: Package, page: "products" },
  { label: "Inventory", icon: Warehouse, page: "inventory", count: 5 },
  { label: "Suppliers Management", icon: Truck, page: "suppliers" },
  { label: "Purchase Orders", icon: ClipboardList, page: "purchase_orders" },
  { label: "Customer Management", icon: Users, page: "customers" },
  { label: "Sales History", icon: History, page: "sales_history" },
  { label: "Reports", icon: ChartNoAxesCombined, page: "reports" },
  { label: "Settings", icon: Settings, page: "settings" },
];

const getStatus = (stock) => {
  if (Number(stock) === 0) return "Out of Stock";
  if (Number(stock) <= 40) return "Low Stock";
  return "In Stock";
};

const money = (value) =>
  Number(value).toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  
const productImages = import.meta.glob("../img/*", {
  eager: true,
  query: "?url",
  import: "default",
});

// Generate image filename and display name automatically
const productImageOptions = Object.entries(productImages)
  .filter(([path]) => /\.(png|jpe?g|webp|gif)$/i.test(path))
  .map(([path, url]) => {
    const fileName = path.split("/").pop();

    const displayName = fileName
      .replace(/\.[^/.]+$/, "")
      .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
      .replace(/[_-]/g, " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());

    return {
      fileName,
      displayName,
      url,
    };
  });

// Get the image URL using its filename
const getProductImage = (imagePath) => {
  if (!imagePath) return null;

  const fileName = String(imagePath)
    .replace(/\\/g, "/")
    .split("/")
    .pop();

  const matchedImage = productImageOptions.find(
    (image) =>
      image.fileName.toLowerCase() === fileName.toLowerCase() ||
      image.url === imagePath
  );

  return matchedImage ? matchedImage.url : null;
};

// Get the original filename for database storage
const getImageFileName = (imagePath) => {
  if (!imagePath) return "";

  const matchedImage = productImageOptions.find(
    (image) =>
      image.url === imagePath ||
      image.fileName.toLowerCase() ===
        String(imagePath).replace(/\\/g, "/").split("/").pop().toLowerCase()
  );

  return matchedImage ? matchedImage.fileName : "";
};



const API_URL = "http://localhost:5000/api/products";
const SALES_REVENUE_URL = `${API_URL}/today-revenue`;

const apiRequest = async (url, options = {}) => {
  const response = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data;
};

export default function ProductManagement({ onNavigate, onLogout }) {
  const [products, setProducts] = useState([]);
const [categories, setCategories] = useState([]);
const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("All Categories");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [stockFilter, setStockFilter] = useState("All");
  const [notice, setNotice] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [showCategories, setShowCategories] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [todayRevenue, setTodayRevenue] = useState(null);
const [revenueLoading, setRevenueLoading] = useState(true);

  const [form, setForm] = useState({
  name: "",
  category: initialCategories[0],
  unit: "Pack",
  price: "",
  stock: "",
  item_discount: "0",
  image: "",
});

  useEffect(() => {
  const loadProductsAndCategories = async () => {
    try {
      setLoading(true);

      const [productsData, categoriesData] = await Promise.all([
        apiRequest(API_URL),
        apiRequest(`${API_URL}/categories`),
      ]);

      setProducts(
  productsData.map((product) => {
    const imagePath = product.image_path || product.image;

    return {
      ...product,
      image_path: getImageFileName(imagePath),
      image: getProductImage(imagePath),
    };
  })
);
      setCategories(
        categoriesData.map((category) => category.category_name)
      );
    } catch (error) {
      console.error("Load products/categories error:", error);
      setNotice(error.message || "Failed to load products.");
    } finally {
      setLoading(false);
    }
  };

  loadProductsAndCategories();
}, []);


  
useEffect(() => {
  const loadTodayRevenue = async () => {
    try {
      setRevenueLoading(true);

      const data = await apiRequest(SALES_REVENUE_URL);

      setTodayRevenue(Number(data.total_revenue ?? 0));

    } catch (error) {
      console.error("Load today's sales revenue error:", error);
      setTodayRevenue(null);
      setNotice(
        error.message || "Failed to load today's sales revenue."
      );
    } finally {
      setRevenueLoading(false);
    }
  };

  loadTodayRevenue();
}, []);


  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return products.filter((product) => {
      const matchesSearch =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query);

      const matchesCategory =
        selectedCategory === "All Categories" ||
        product.category === selectedCategory;

      const matchesStock =
        stockFilter === "All" ||
        (stockFilter === "In Stock" && product.stock > 40) ||
        (stockFilter === "Low Stock" &&
          product.stock > 0 &&
          product.stock <= 40) ||
        (stockFilter === "Out of Stock" && product.stock === 0);

      return matchesSearch && matchesCategory && matchesStock;
    });
  }, [products, search, selectedCategory, stockFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProducts.length / pageSize)
  );

  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * pageSize;

  const visibleProducts = filteredProducts.slice(
    startIndex,
    startIndex + pageSize
  );

  const lowStockCount = products.filter(
    (product) => product.stock > 0 && product.stock <= 40
  ).length;

  const outOfStockCount = products.filter(
    (product) => product.stock === 0
  ).length;

  

  const openAddModal = () => {
    setEditingProduct(null);

    setForm({
  name: "",
  category: categories[0] || "Other Items",
  unit: "Pack",
  price: "",
  stock: "",
  item_discount: "0",
  image: "",
});

    setShowModal(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);

    setForm({
      name: product.name,
      category: product.category,
      unit: product.unit,
      price: String(product.price),
      stock: String(product.stock),
      item_discount: String(product.item_discount ?? 0),
      image: product.image_path || "",
    });

    setShowModal(true);
  };


const handleSave = async (event) => {
  event.preventDefault();

  const name = form.name.trim();
const price = Number(form.price);
const stock = Number(form.stock);
const itemDiscount = Number(form.item_discount);

  if (
    !name ||
    form.price === "" ||
    form.stock === "" ||
    !form.category ||
    !form.unit
  ) {
    setNotice("Please fill in all required fields.");
    return;
  }

  if (!Number.isFinite(price) || price < 0) {
    setNotice("Please enter a valid price.");
    return;
  }

  if (!Number.isInteger(stock) || stock < 0) {
    setNotice("Stock must be a whole number greater than or equal to 0.");
    return;
  }

  if (
  !Number.isFinite(itemDiscount) ||
  itemDiscount < 0 ||
  itemDiscount > 100
) {
  setNotice("Discount must be between 0% and 100%.");
  return;
}

  const productData = {
  name,
  category: form.category,
  unit: form.unit,
  price,
  stock,
  item_discount: itemDiscount,
  image: form.image || null,
};

  try {
    if (editingProduct) {
      const data = await apiRequest(
        `${API_URL}/${editingProduct.id}`,
        {
          method: "PUT",
          body: JSON.stringify(productData),
        }
      );

      setProducts((previous) =>
  previous.map((product) =>
    product.id === editingProduct.id
      ? {
          ...data.product,
          image_path: data.product.image_path,
          image: getProductImage(data.product.image_path),
        }
      : product
  )
);

      setNotice("Product updated successfully.");

    } else {
      const data = await apiRequest(API_URL, {
        method: "POST",
        body: JSON.stringify(productData),
      });

      setProducts((previous) => [
  ...previous,
  {
    ...data.product,
    image_path: data.product.image_path,
    image: getProductImage(data.product.image_path),
  },
]);

      setNotice("New product added successfully.");
    }

    setShowModal(false);
    setEditingProduct(null);

  } catch (error) {
    console.error("Save product error:", error);
    setNotice(error.message || "Failed to save product.");
  }
};


  const handleDelete = async (product) => {
  if (!window.confirm(`Delete "${product.name}"?`)) return;

  try {
    await apiRequest(`${API_URL}/${product.id}`, {
      method: "DELETE",
    });

    setProducts((previous) =>
      previous.filter((item) => item.id !== product.id)
    );

    setSelectedIds((previous) =>
      previous.filter((id) => id !== product.id)
    );

    setNotice("Product deleted successfully.");
  } catch (error) {
    console.error("Delete product error:", error);
    setNotice(error.message || "Failed to delete product.");
  }
};

  const exportProducts = () => {
    const headers = [
  "Product ID",
  "Product Name",
  "Category",
  "Unit",
  "Price (Rs.)",
  "Stock",
  "Status",
];

    const rows = filteredProducts.map((product) => [
  product.product_code,
  product.name,
  product.category,
  product.unit,
  product.price,
  product.stock,
  getStatus(product.stock),
]);

    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "smart-pos-products.csv";
    link.click();

    URL.revokeObjectURL(url);

    setNotice("Products exported successfully.");
  };

  const addCategory = async () => {
  const name = newCategory.trim();

  if (!name) {
    setNotice("Please enter a category name.");
    return;
  }

  if (
    categories.some(
      (category) => category.toLowerCase() === name.toLowerCase()
    )
  ) {
    setNotice("This category already exists.");
    return;
  }

  try {
    const data = await apiRequest(`${API_URL}/categories`, {
      method: "POST",
      body: JSON.stringify({
        category_name: name,
      }),
    });

    setCategories((previous) => [
      ...previous,
      data.category.category_name,
    ]);

    setNewCategory("");
    setNotice("Category added successfully.");
  } catch (error) {
    console.error("Add category error:", error);
    setNotice(error.message || "Failed to add category.");
  }
};

  const deleteSelected = async () => {
  if (selectedIds.length === 0) return;

  if (
    !window.confirm(
      `Delete ${selectedIds.length} selected products?`
    )
  ) {
    return;
  }

  try {
    await Promise.all(
      selectedIds.map((id) =>
        apiRequest(`${API_URL}/${id}`, {
          method: "DELETE",
        })
      )
    );

    setProducts((previous) =>
      previous.filter(
        (product) => !selectedIds.includes(product.id)
      )
    );

    setSelectedIds([]);
    setNotice("Selected products deleted successfully.");
  } catch (error) {
    console.error("Delete selected products error:", error);
    setNotice(
      error.message ||
        "Some products could not be deleted. Please refresh the page."
    );
  }
};

  return (
    <div className="sh-page pm-app">
      {/* Shared Navigation - Same active style as Sales History */}
      <aside
        className={`sp-sidebar ${
          mobileMenu ? "sp-sidebar-open" : ""
        }`}
      >
        <div className="sp-brand">
          <img
            src={logo}
            alt="Smart POS Logo"
            className="brand-logo"
          />

          <button
            className="sp-close-menu"
            type="button"
            onClick={() => setMobileMenu(false)}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <div className="sp-nav-label">MAIN MENU</div>

        <nav className="sp-nav">
          {navigation.map(({ label, icon: Icon, page, count }) => (
            <button
              type="button"
              key={page}
              className={`sp-nav-item ${
                page === "products" ? "selected" : ""
              }`}
              onClick={() => {
                setMobileMenu(false);

                if (page === "products") return;

                if (onNavigate) {
                  onNavigate(page);
                } else {
                  setNotice(`${page} page is not connected yet.`);
                }
              }}
            >
              <Icon size={18} />
              <span>{label}</span>

              
            </button>
          ))}
        </nav>

        <div className="sp-sidebar-bottom">
          <div className="sp-help-card">
            <strong>Need help?</strong>
            <p>
              Check your stock and sales insights to make better decisions.
            </p>
          </div>

          <button
            type="button"
            className="sp-nav-item"
            onClick={() => {
              setMobileMenu(false);

              if (onLogout) {
                onLogout();
              } else if (onNavigate) {
                onNavigate("login");
              } else {
                setNotice("Logout is not connected yet.");
              }
            }}
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {mobileMenu && (
        <button
          type="button"
          className="sp-backdrop"
          onClick={() => setMobileMenu(false)}
          aria-label="Close navigation"
        />
      )}

      {/* Product Management Content */}
      <main className="sp-main pm-main">
         <header className="pm-header">
  <button
    className="sp-mobile-menu pm-mobile-menu"
    type="button"
    onClick={() => setMobileMenu(true)}
    aria-label="Open navigation"
  >
    <Menu size={21} />
  </button>

  <div className="sp-page-heading sh-heading">
    <h1>Product Management</h1>

    <p>
      <CalendarDays size={14} />
      {new Date().toLocaleDateString("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })}
      <span className="billing-heading-dot">.</span>
      Add, Edit and manage your store products
    </p>
  </div>

  <div className="pm-header-actions">
    <div className="pm-notification-wrap">
      <button
        type="button"
        className="pm-notification"
        title="Notifications"
        aria-label="Notifications"
        onClick={() =>
          setShowNotifications((current) => !current)
        }
      >
        <Bell size={19} />
        <span>{lowStockCount + outOfStockCount}</span>
      </button>

      {showNotifications && (
  <div className="pm-notification-pop">
    <strong>Notifications</strong>

    {lowStockCount === 0 && outOfStockCount === 0 ? (
      <p>No stock alerts.</p>
    ) : (
      <>
        {lowStockCount > 0 && (
          <p>
            {lowStockCount}{" "}
            {lowStockCount === 1 ? "product is" : "products are"}{" "}
            low stock.
          </p>
        )}

        {outOfStockCount > 0 && (
          <p>
            {outOfStockCount}{" "}
            {outOfStockCount === 1 ? "product is" : "products are"}{" "}
            out of stock.
          </p>
        )}
      </>
    )}
  </div>
)}
    </div>
  </div>
</header>

        {/* Summary Cards */}
<section className="pm-stats">


  
{/* Today's Sales */}
<div className="pm-stat-card">
  <div className="pm-stat-icon blue">
    <TrendingUp size={22} />
  </div>

  <div className="pm-stat-content">
    <strong>Today's Sales Revenue</strong>

    <h2>
      {revenueLoading
        ? "Loading..."
        : todayRevenue === null
        ? "—"
        : `Rs. ${money(todayRevenue)}`}
    </h2>

    <p>Total revenue from all products today</p>
  </div>
</div>


  {/* Action Products */}
  <div className="pm-stat-card">
    <div className="pm-stat-icon green">
      <PackageCheck size={22} />
    </div>

    <div className="pm-stat-content">
      <strong>Total Products</strong>
      <h2>{products.length}</h2>
      <p>Products currently added to the system</p>
    </div>
  </div>

  {/* Low Stock Items */}
  <div className="pm-stat-card">
    <div className="pm-stat-icon orange">
      <AlertTriangle size={22} />
    </div>

    <div className="pm-stat-content">
      <strong>Low Stock Items</strong>
      <h2>{lowStockCount}</h2>
      <p className="orange-text">Stock quantity: 1–40 units</p>
    </div>
  </div>

  {/* Out of Stock */}
  <div className="pm-stat-card pm-stat-out">
    <div className="pm-stat-icon red">
      <PackageX size={22} />
    </div>

    <div className="pm-stat-content">
      <strong>Out of Stock</strong>
      <h2>{outOfStockCount}</h2>
      <p className="red-text">Stock quantity: 0 units</p>
    </div>
  </div>

</section>

        {/* Product Workspace */}
        <section className="pm-workspace">
          {/* Categories */}
          <aside className="pm-category-panel">
            <div className="pm-category-header">
              <h3>Categories</h3>
            </div>

            {showCategories && (
              <div className="pm-add-category">
                <input
                  value={newCategory}
                  onChange={(event) => setNewCategory(event.target.value)}
                  placeholder="Category name"
                  onKeyDown={(event) => {
                    if (event.key === "Enter") addCategory();
                  }}
                />

                <button
                  type="button"
                  className="pm-primary"
                  onClick={addCategory}
                >
                  Add
                </button>
              </div>
            )}

            <div className="pm-category-list">
              <button
                type="button"
                className={`pm-category-item ${
                  selectedCategory === "All Categories" ? "selected" : ""
                }`}
                onClick={() => {
                  setSelectedCategory("All Categories");
                  setPage(1);
                }}
              >
                <span>All Categories</span>
                <span>{products.length}</span>
              </button>

              {categories.map((category) => (
                <button
                  type="button"
                  key={category}
                  className={`pm-category-item ${
                    selectedCategory === category ? "selected" : ""
                  }`}
                  onClick={() => {
                    setSelectedCategory(category);
                    setPage(1);
                  }}
                >
                  <span>{category}</span>
                  <span>
                    {
                      products.filter(
                        (product) => product.category === category
                      ).length
                    }
                  </span>
                </button>
              ))}
            </div>

            <div className="pm-category-footer">
              <button
                type="button"
                className="pm-primary pm-manage-btn"
                onClick={() => setShowCategories(!showCategories)}
              >
                Manage Categories
              </button>
            </div>
          </aside>

          {/* Products Table */}
          <section className="pm-products-panel">
            <div className="pm-table-toolbar">
              <div>
                <h3>All Products</h3>

                {selectedIds.length > 0 && (
                  <small className="pm-selection-info">
                    {selectedIds.length} selected
                  </small>
                )}
              </div>

              <div className="pm-toolbar-actions">
                  {/* Add New Product Button */}
  <button
    type="button"
    className="pm-primary pm-add-top"
    onClick={openAddModal}
  >
    + Add New Product
  </button>
                {selectedIds.length > 0 && (
                  <button
                    type="button"
                    className="pm-outline-btn pm-danger-btn"
                    onClick={deleteSelected}
                  >
                    Delete Selected
                  </button>
                )}

                <div className="pm-filter-wrap">
                  <button
                    type="button"
                    className="pm-outline-btn"
                    onClick={() => setShowFilters(!showFilters)}
                  >
                    Filter
                  </button>

                  {showFilters && (
                    <div className="pm-filter-menu">
                      <label htmlFor="pm-stock-filter">
                        Stock status
                      </label>

                      <select
                        id="pm-stock-filter"
                        value={stockFilter}
                        onChange={(event) => {
                          setStockFilter(event.target.value);
                          setPage(1);
                        }}
                      >
                        <option value="All">All Products</option>
                        <option value="In Stock">In Stock</option>
                        <option value="Low Stock">Low Stock</option>
                        <option value="Out of Stock">Out of Stock</option>
                      </select>

                      <button
                        type="button"
                        className="pm-primary"
                        onClick={() => {
                          setStockFilter("All");
                          setShowFilters(false);
                          setPage(1);
                        }}
                      >
                        Reset
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  className="pm-outline-btn"
                  onClick={exportProducts}
                >
                  Export
                </button>

                <label className="pm-table-search">
                  <input
                    value={search}
                    onChange={(event) => {
                      setSearch(event.target.value);
                      setPage(1);
                    }}
                    placeholder="Search Products..."
                  />
                  <span>⌕</span>
                </label>
              </div>
            </div>

            <div className="pm-table-scroll">
              <table className="pm-table">
                <thead>
                  <tr>
                    
                    <th>Products</th>
                    <th>Product ID</th>
                    <th>Category</th>
                    <th>Unit</th>
                    <th>Price (Rs.)</th>
                    <th>Stock</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {loading ? (
                      <tr>
                        <td colSpan="8" className="pm-empty">
                          Loading products...
                        </td>
                      </tr>
                    ) : (
                 visibleProducts.map((product) => (
                    <tr key={product.id}>
                      <td className="pm-product-cell">
                        <div className="pm-product-info">
                            {product.image ? (
  <img
    src={product.image}
    alt={product.name}
    className="pm-product-image"
  />
) : (
  <div className="pm-product-image pm-no-image">
    No image
  </div>
)}
                               <span className="pm-product-name">{product.name}</span>
                         </div>
                       </td>

                            {/* Product ID */}
                      <td className="pm-small-cell pm-product-id">
                          {product.product_code}
                      </td>

                      <td>
                        <span
                          className={`pm-category-tag tag-${
                            categories.indexOf(product.category) % 6
                          }`}
                        >
                          {product.category}
                        </span>
                      </td>

                      <td className="pm-small-cell">{product.unit}</td>
                      <td className="pm-small-cell pm-price">
                        {money(product.price)}
                      </td>
                      <td className="pm-small-cell">{product.stock}</td>

                      <td>
                        <span
                          className={`pm-status ${
                            product.stock === 0
                              ? "status-out"
                              : product.stock <= 40
                              ? "status-low"
                              : "status-in"
                          }`}
                        >
                          {getStatus(product.stock)}
                        </span>
                      </td>

                       <td>
                          <div className="pm-row-actions">

                      {/* Edit Product */}
                               <button
                                   type="button"
                                   className="pm-action-btn edit"
                                   title="Edit product"
                                   aria-label={`Edit ${product.name}`}
                                   onClick={() => openEditModal(product)}
                                >
                                  <Pencil size={17} />
                               </button>

                     {/* Delete Product */}
                             <button
                               type="button"
                               className="pm-action-btn delete"
                               title="Delete product"
                               aria-label={`Delete ${product.name}`}
                               onClick={() => handleDelete(product)}
                             >
                               <Trash2 size={17} />
                             </button>

                           </div>
                         </td>
                       </tr>
                ))
                 )}

                  {!loading && visibleProducts.length === 0 && (
                    <tr>
                      <td colSpan="8" className="pm-empty">
                        No products found. Try a different search or category.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <footer className="pm-table-footer">
              <div className="pm-pagination-info">
                <span>
                  Showing {filteredProducts.length === 0 ? 0 : startIndex + 1} to{" "}
                  {Math.min(startIndex + pageSize, filteredProducts.length)}{" "}
                  of {filteredProducts.length} products
                </span>

                <label className="pm-page-size-label" htmlFor="pm-page-size">
                  Products per page
                </label>
                <select
                  id="pm-page-size"
                  className="pm-page-size"
                  value={pageSize}
                  aria-label="Products per page"
                  onChange={(event) => {
                    setPageSize(Number(event.target.value));
                    setPage(1);
                  }}
                >
                  <option value={5}>5 / page</option>
                  <option value={10}>10 / page</option>
                  <option value={20}>20 / page</option>
                </select>
              </div>

              <div className="pm-pagination">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => setPage((previous) => previous - 1)}
                >
                  {"<"}
                </button>

                {Array.from(
                  { length: totalPages },
                  (_, index) => index + 1
                )
                  .filter(
                    (number) =>
                      number === 1 ||
                      number === totalPages ||
                      Math.abs(number - currentPage) <= 1
                  )
                  .map((number, index, array) => (
                    <React.Fragment key={number}>
                      {index > 0 &&
                        number - array[index - 1] > 1 && (
                          <span className="pm-page-dots">…</span>
                        )}

                      <button
                        type="button"
                        className={
                          currentPage === number ? "current" : ""
                        }
                        onClick={() => setPage(number)}
                      >
                        {number}
                      </button>
                    </React.Fragment>
                  ))}

                <button
                  type="button"
                  disabled={currentPage === totalPages}
                  onClick={() => setPage((previous) => previous + 1)}
                >
                  {">"}
                </button>
              </div>
            </footer>
          </section>
        </section>
      </main>

      {/* Add / Edit Product Modal */}
      {showModal && (
        <div
          className="pm-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowModal(false);
            }
          }}
        >
          <div
            className="pm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pm-modal-title"
          >
            <div className="pm-modal-header">
              <div>
                <h2 id="pm-modal-title">
                  {editingProduct ? "Edit Product" : "Add New Product"}
                </h2>
                <p>Enter the product details below.</p>
              </div>

              <button
                type="button"
                className="pm-modal-close"
                onClick={() => setShowModal(false)}
                aria-label="Close dialog"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="pm-form-grid">
                <label>
                  Product Name *
                  <input
                    required
                    value={form.name}
                    onChange={(event) =>
                      setForm({ ...form, name: event.target.value })
                    }
                    placeholder="Enter product name"
                  />
                </label>

                <label>
  Product Image

  <select
    value={form.image}
    onChange={(event) =>
      setForm({
        ...form,
        image: event.target.value,
      })
    }
  >
    <option value="">No image</option>

    {productImageOptions.map((image) => (
      <option key={image.fileName} value={image.fileName}>
        {image.displayName}
      </option>
    ))}
  </select>
</label>

                <label>
                  Category *
                  <select
                    value={form.category}
                    onChange={(event) =>
                      setForm({ ...form, category: event.target.value })
                    }
                  >
                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Unit *
                  <select
                    value={form.unit}
                    onChange={(event) =>
                      setForm({ ...form, unit: event.target.value })
                    }
                  >
                    <option>Pack</option>
                    <option>Kg</option>
                    <option>Gram</option>
                    <option>Bottle</option>
                    <option>Piece</option>
                    <option>Box</option>
                    <option>Litre</option>
                  </select>
                </label>

                <label>
                  Price (Rs.) *
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={(event) =>
                      setForm({ ...form, price: event.target.value })
                    }
                    placeholder="0.00"
                  />
                </label>

                <label>
                  Stock Quantity *
                  <input
                    required
                    type="number"
                    min="0"
                    step="1"
                    value={form.stock}
                    onChange={(event) =>
                      setForm({ ...form, stock: event.target.value })
                    }
                    placeholder="Enter quantity"
                  />
                </label>

                <label>
  Discount (%)
  <input
    type="number"
    min="0"
    max="100"
    step="0.01"
    value={form.item_discount}
    onChange={(event) =>
      setForm({
        ...form,
        item_discount: event.target.value,
      })
    }
    placeholder="Enter discount percentage"
  />
</label>
              </div>

              <div className="pm-modal-actions">
                <button
                  type="button"
                  className="pm-outline-btn"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="pm-primary">
                  {editingProduct ? "Save Changes" : "Add Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Notification Message */}
      {notice && (
        <div className="pm-toast" role="status">
          <span>{notice}</span>

          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="Dismiss message"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}
