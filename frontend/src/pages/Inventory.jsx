import React, { useMemo, useState, useEffect } from "react";
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Warehouse,
  Truck,
  ClipboardList,
  Users,
  History,
  ChartNoAxesCombined,
  Settings,
  LogOut,
  Search,
  Bell,
  ChevronDown,
  Menu,
  X,
  Download,
  ChevronLeft,
  ChevronRight,
  Pencil,

  AlertTriangle, 
  PackageX,
   PackageCheck,
  CalendarDays
} from "lucide-react";

import logo from "../img/black logo.png";


const initialItems = [
  {
    id: 1,
    productId: "PRD0001",
    name: "Samba Rice (1kg)",
    category: "Grains & Rice",
    cost: 180,
    price: 220,
    stock: 50,
    status: "Active",
  },
  {
    id: 2,
    productId: "PRD0002",
    name: "Kothmale fresh milk",
    category: "Daily Products",
    cost: 380,
    price: 450,
    stock: 40,
    status: "Reorder",
  },
  {
    id: 3,
    productId: "PRD0003",
    name: "White Sugar",
    category: "Grains & Rice",
    cost: 230,
    price: 280,
    stock: 100,
    status: "Active",
  },
  {
    id: 4,
    productId: "PRD0004",
    name: "Cooking oil (1L)",
    category: "Daily Products",
    cost: 550,
    price: 650,
    stock: 10,
    status: "Active",
  },
  {
    id: 5,
    productId: "PRD0005",
    name: "Tea Bags (200g)",
    category: "Daily Products",
    cost: 450,
    price: 550,
    stock: 200,
    status: "Active",
  },
  {
    id: 6,
    productId: "PRD0006",
    name: "Prima Noodles",
    category: "Snacks",
    cost: 85,
    price: 120,
    stock: 0,
    status: "Low Stock",
  },
  {
    id: 7,
    productId: "PRD0007",
    name: "Salt (400g)",
    category: "Spices & Masala",
    cost: 65,
    price: 100,
    stock: 120,
    status: "Low Stock",
  },
  {
    id: 8,
    productId: "PRD0008",
    name: "Surf Excel (500g)",
    category: "Cleaning Items",
    cost: 280,
    price: 390,
    stock: 87,
    status: "Active",
  },
  {
    id: 9,
    productId: "PRD0009",
    name: "Marie Biscuits",
    category: "Snacks",
    cost: 90,
    price: 150,
    stock: 75,
    status: "Active",
  },
  {
    id: 10,
    productId: "PRD00010",
    name: "Fresh Milk 500ml",
    category: "Daily Products",
    cost: 200,
    price: 280,
    stock: 5,
    status: "Low Stock",
  },
];

const inventoryCategories = [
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

const navItems = [
  { label: "Dashboard", icon: LayoutDashboard, page: "dashboard" },
  { label: "POS Billing", icon: ShoppingCart, page: "billing" },
  { label: "Products Management", icon: Package, page: "products" },
  { label: "Inventory", icon: Warehouse, page: "inventory" },
  { label: "Suppliers Management", icon: Truck, page: "suppliers" },
  { label: "Purchase Orders", icon: ClipboardList, page: "purchase_orders" },
  { label: "Customer Management", icon: Users, page: "customers" },
  { label: "Sales History", icon: History, page: "sales_history" },
  { label: "Reports", icon: ChartNoAxesCombined, page: "reports" },
  { label: "Settings", icon: Settings, page: "settings" },
];

const money = (value) =>
  Number(value).toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });


function getStatus(item) {
  if (Number(item.stock) <= 0) return "Out of Stock";
  if (Number(item.stock) <= 40) return "Low Stock";
  return "Active";
}


function StockBar({ stock }) {
  const width = Math.min(100, Math.max(0, stock));

  
let color = "#10b735";

if (stock === 0) {
  color = "#ef4035";
} else if (stock <= 40) {
  color = "#ff991c";
}


  return (
    <div className="inv-stock-track" title={`${stock} items in stock`}>
      <div
        className="inv-stock-fill"
        style={{ width: `${width}%`, background: color }}
      />
    </div>
  );
}

const categoryColors = [
  "#397cc1",
  "#f4772d",
  "#ffb52b",
  "#20a66b",
  "#9b6bd3",
  "#e45d85",
  "#28a6a6",
  "#8b95a5",
  "#64748b",
];

function CategoryDonutChart({ title, data, unit, note }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);

  let currentPercentage = 0;

  const segments = data.map((item) => {
    const start = currentPercentage;
    const percentage = total > 0 ? (item.value / total) * 100 : 0;
    currentPercentage += percentage;

    return `${item.color} ${start}% ${currentPercentage}%`;
  });

  const chartBackground =
    total > 0
      ? `conic-gradient(${segments.join(", ")})`
      : "#e9edf4";

  return (
    <div className="inv-category-chart">
      <h4>{title}</h4>

      <div className="inv-donut-wrap">
        <div
          className="inv-donut"
          style={{ background: chartBackground }}
          role="img"
          aria-label={`${title}. Total ${total} ${unit}.`}
        >
          <div className="inv-donut-center">
            <strong>{total}</strong>
            <span>{unit}</span>
          </div>
        </div>
      </div>

      <div className="inv-category-legend">
        {data.map((item) => (
          <div className="inv-legend-item" key={item.name}>
            <span
              className="inv-legend-dot"
              style={{ background: item.color }}
            />

            <span className="inv-legend-name" title={item.name}>
              {item.name}
            </span>

            <strong>{item.value}</strong>
          </div>
        ))}
      </div>

      {note && <p className="inv-chart-note">{note}</p>}
    </div>
  );
}

function MonthlySalesStackedChart({ data }) {
 const chartMax = Math.ceil(
  Math.max(
    0,
    ...data.map((item) =>
      item.values.reduce((total, value) => total + value, 0)
    )
  ) / 1000
) * 1000 || 1000;

const yAxisLabels = [
  chartMax,
  chartMax * 0.75,
  chartMax * 0.5,
  chartMax * 0.25,
  0,
];

  return (
    <div className="inv-monthly-chart">
      <div className="inv-monthly-chart-header">
        <div>
          <h3>Monthly Sales by Category</h3>
          <p>Compare monthly sales amounts across all categories.</p>
        </div>
        <span className="inv-chart-unit">Sales Amount (Rs.)</span>
      </div>

      <div className="inv-stacked-chart">
        <div className="inv-y-axis">
          {yAxisLabels.map((value) => (
            <span key={value}>{value}</span>
          ))}
        </div>

        <div className="inv-chart-main">
          <div className="inv-chart-grid-lines">
            {yAxisLabels.map((value) => (
              <div key={value} />
            ))}
          </div>

          <div className="inv-month-columns">
            {data.map((monthData) => {
              const total = monthData.values.reduce(
                (sum, value) => sum + value,
                0
              );

              return (
                <div className="inv-month-column" key={monthData.month}>
                  <div className="inv-stacked-bar-wrap">
                    <div
                      className="inv-stacked-bar"
                      style={{
                        height: `${(total / chartMax) * 100}%`,
                      }}
                      title={`${monthData.month}: ${total} units sold`}
                    >
                      {monthData.values.map((value, index) => (
                        <div
                          key={inventoryCategories[index]}
                          className="inv-stacked-segment"
                          style={{
                            height: `${(value / total) * 100}%`,
                            background: categoryColors[index],
                          }}
                          title={`${inventoryCategories[index]}: ${value} units`}
                        />
                      ))}
                    </div>
                  </div>

                  <span className="inv-month-label">
                    {monthData.month}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="inv-stacked-legend">
        {inventoryCategories.map((category, index) => (
          <div className="inv-stacked-legend-item" key={category}>
            <span
              className="inv-stacked-legend-dot"
              style={{ background: categoryColors[index] }}
            />
            <span>{category}</span>
          </div>
        ))}
      </div>

      <div className="inv-chart-description">
        <strong>Sales Performance Overview</strong>
        <p>
          Shows monthly sales quantities for all 9 product categories.
          Each colour represents a category, making it easy to compare
          sales performance and identify higher-selling categories.
        </p>
      </div>

    </div>
  );
}
export default function Inventory({ onNavigate, onLogout }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [sort, setSort] = useState({ key: "id", direction: "asc" });
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState([]);
  const [modal, setModal] = useState("");
  const [notice, setNotice] = useState("");
  const [editingItem, setEditingItem] = useState(null);
  const [reorderQuantity, setReorderQuantity] = useState("50");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [salesCategoryData, setSalesCategoryData] = useState([]);
const [monthlySalesData, setMonthlySalesData] = useState([]);

  const [form, setForm] = useState({
    name: "",
    category: "Grains & Rice",
    cost: "",
    price: "",
    stock: "",
  });

  useEffect(() => {
  const loadInventoryProducts = async () => {
    try {
      setLoading(true);

      const response = await fetch("http://localhost:5000/api/inventory");

      if (!response.ok) {
        throw new Error("Failed to load products.");
      }

      const productsData = await response.json();

      const inventoryProducts = productsData.map((product) => ({
        id: product.id,
        productId: product.product_code,
        name: product.name,
        category: product.category,
        cost: Number(product.cost) || 0,
        price: Number(product.price) || 0,
        stock: Number(product.stock) || 0,
        status:
          Number(product.stock) === 0
            ? "Out of Stock"
            : Number(product.stock) <= 40
            ? "Low Stock"
            : "Active",
      }));

      setItems(inventoryProducts);
    } catch (error) {
      console.error("Inventory products loading error:", error);
      setNotice("Failed to load products from database.");
    } finally {
      setLoading(false);
    }
  };

  loadInventoryProducts();
},[]);

useEffect(() => {
  const fetchSalesAnalytics = async () => {
    try {
      const response = await fetch(
        "http://localhost:5000/api/inventory/sales-analytics"
      );

      if (!response.ok) {
        throw new Error("Failed to fetch sales analytics");
      }

      const result = await response.json();

      if (result.success) {
        const salesByCategory = result.data.salesByCategory || [];
        const monthlySales = result.data.monthlySales || [];

        // Sales by Category - Donut Chart
        const formattedSalesCategory = salesByCategory.map((item) => {
          const categoryIndex = inventoryCategories.indexOf(item.category);

          return {
            name: item.category,
            value: Number(item.total_sales) || 0,
            color: categoryColors[categoryIndex] || "#999999",
          };
        });

        setSalesCategoryData(formattedSalesCategory);

        // Monthly Sales - Stacked Bar Chart
        const months = [...new Set(
          monthlySales.map((item) => item.month)
        )].sort();

        const formattedMonthlySales = months.map((month) => {
          const monthData = monthlySales.filter(
            (item) => item.month === month
          );

          return {
            month: new Date(`${month}-01T00:00:00`).toLocaleString(
              "en-US",
              { month: "short" }
            ),

            values: inventoryCategories.map((category) => {
              const categoryData = monthData.find(
                (item) => item.category === category
              );

              return Number(categoryData?.total_sales) || 0;
            }),
          };
        });

        setMonthlySalesData(formattedMonthlySales);
      }
    } catch (error) {
      console.error("Sales analytics error:", error);
    }
  };

  fetchSalesAnalytics();
}, []);

    // Product count for each category
  const productCategoryData = inventoryCategories.map((category, index) => ({
    name: category,
    value: items.filter((item) => item.category === category).length,
    color: categoryColors[index],
  }));

  

  const pageSize = 10;

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();

    let result = items.filter((item) => {
      const matchesSearch =
  !query ||
  item.name.toLowerCase().includes(query) ||
  item.category.toLowerCase().includes(query) ||
  item.productId.toLowerCase().includes(query);

      const status = getStatus(item);

      const matchesFilter =
        filter === "All" ||
        (filter === "Low Stock" &&
          ["Low Stock", "Reorder"].includes(status)) ||
        (filter === "Active" && status === "Active") ||
        (filter === "Out of Stock" && status === "Out of Stock");

      return matchesSearch && matchesFilter;
    });

    result = [...result].sort((a, b) => {
      const first = a[sort.key];
      const second = b[sort.key];

      const comparison =
        typeof first === "number"
          ? first - second
          : String(first).localeCompare(String(second), undefined, {
              numeric: true,
            });

      return sort.direction === "asc" ? comparison : -comparison;
    });

    return result;
  }, [items, search, filter, sort]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const currentPageNumber = Math.min(page, totalPages);

  const visibleItems = filteredItems.slice(
    (currentPageNumber - 1) * pageSize,
    currentPageNumber * pageSize
  );

  const lowStockCount = items.filter(
  (item) => Number(item.stock) > 0 && Number(item.stock) <= 40
).length;

const outOfStockCount = items.filter(
  (item) => Number(item.stock) === 0
).length;

const attentionCount = lowStockCount + outOfStockCount;
  

  function chooseNav(pageKey) {
    setMobileMenu(false);

    if (pageKey === "inventory") return;

    if (onNavigate) {
      onNavigate(pageKey);
    } else {
      setNotice(`${pageKey} page is not connected yet.`);
    }
  }

  function handleLogout() {
    setMobileMenu(false);

    if (onLogout) {
      onLogout();
    } else if (onNavigate) {
      onNavigate("login");
    }
  }


  const openEdit = (item) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      category: item.category,
      cost: String(item.cost),
      price: String(item.price),
      stock: String(item.stock),
    });
    setModal("product");
  };


const saveProduct = async (e) => {
  e.preventDefault();

  if (!editingItem) {
    return;
  }

  try {
    const response = await fetch(
      `http://localhost:5000/api/inventory/${editingItem.id}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          cost: Number(form.cost),
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to update Unit Cost.");
    }

    setItems((prevItems) =>
      prevItems.map((item) =>
        item.id === editingItem.id
          ? {
              ...item,
              cost: Number(data.item.cost),
            }
          : item
      )
    );

    setEditingItem(null);
    setModal("");

    setNotice("Unit Cost updated successfully!");

  } catch (error) {
    console.error("Update Unit Cost error:", error);
    setNotice(error.message);
  }
};


  
  const toggleSort = (key) => {
    setSort((previous) => ({
      key,
      direction:
        previous.key === key && previous.direction === "asc" ? "desc" : "asc",
    }));
    setPage(1);
  };

  const toggleSelected = (id) => {
    setSelected((previous) =>
      previous.includes(id)
        ? previous.filter((itemId) => itemId !== id)
        : [...previous, id]
    );
  };

  const exportCSV = () => {
    const headers = [
      "Product ID",
      "Product Name",
      "Category",
      "Unit Cost",
      "Unit Price",
      "Current Stock",
      "Status",
    ];

    const rows = filteredItems.map((item) => [
      item.productId,
      item.name,
      item.category,
      item.cost,
      item.price,
      item.stock,
      getStatus(item),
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
    link.download = "smart-pos-inventory.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    setNotice("Inventory exported successfully.");
  };

  const handleBatchEdit = () => {
    if (!selected.length) {
      setNotice("Select products from the table first.");
      return;
    }

    setForm({
      name: "",
      category: "",
      cost: "",
      price: "",
      stock: "",
    });

    setModal("batch");
  };

  
const applyBatchEdit = async (event) => {
  event.preventDefault();

  const stockValue = form.stock.trim();
  const categoryValue = form.category.trim();

  // Prepare only the fields entered by the user
  const updateData = {
    ids: selected,
  };

  if (stockValue !== "") {
    updateData.stock = Number(stockValue);
  }

  if (categoryValue !== "") {
    updateData.category = categoryValue;
  }

  try {
    const response = await fetch(
      "http://localhost:5000/api/inventory/batch-update",
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(updateData),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Failed to update selected products."
      );
    }

    // Update frontend with database values
    setItems((previousItems) =>
      previousItems.map((item) => {
        const updatedItem = data.items.find(
          (updated) => updated.id === item.id
        );

        if (!updatedItem) return item;

        return {
          ...item,
          category: updatedItem.category,
          stock: Number(updatedItem.stock) || 0,
        };
      })
    );

    setSelected([]);
    setModal("");
    setNotice(data.message || "Selected products updated successfully.");

  } catch (error) {
    console.error("Batch update error:", error);
    setNotice(error.message);
  }
};


  const startReorder = () => {
    const lowItems = items.filter((item) =>
      ["Low Stock", "Reorder", "Out of Stock"].includes(getStatus(item))
    );

    if (lowItems.length === 0) {
      setNotice("No items currently require reordering.");
      return;
    }

    setModal("reorder");
  };

  
const confirmReorder = async () => {
  const quantity = Math.max(1, Number(reorderQuantity) || 50);

  try {
    const response = await fetch(
      "http://localhost:5000/api/inventory/restock",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ quantity }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Failed to restock products."
      );
    }

    // Update frontend with database values
    setItems((previousItems) =>
      previousItems.map((item) => {
        const updatedItem = data.items.find(
          (updated) => updated.id === item.id
        );

        if (!updatedItem) return item;

        return {
          ...item,
          stock: Number(updatedItem.stock) || 0,
        };
      })
    );

    setModal("");

    setNotice(
      data.updatedCount > 0
        ? `${quantity} units added to ${data.updatedCount} products successfully.`
        : "No products currently require restocking."
    );

  } catch (error) {
    console.error("Restock error:", error);
    setNotice(error.message);
  }
};


  return (
    <div className="sp-dashboard sh-page inv-page">
      {/* Sidebar - same navigation layout as Sales History */}
      <aside className={`sp-sidebar ${mobileMenu ? "sp-sidebar-open" : ""}`}>
        <div className="sp-brand">
          <img src={logo} alt="Smart POS Logo" className="brand-logo" />

          <button
            className="sp-close-menu"
            onClick={() => setMobileMenu(false)}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <div className="sp-nav-label">MAIN MENU</div>

        <nav className="sp-nav">
          {navItems.map(({ label, icon: Icon, page: pageKey }) => (
            <button
              type="button"
              key={pageKey}
              className={`sp-nav-item ${
                pageKey === "inventory" ? "selected" : ""
              }`}
              onClick={() => chooseNav(pageKey)}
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
              Check your stock levels and inventory insights to manage your
              store efficiently.
            </p>
          </div>

          <button
            type="button"
            className="sp-nav-item"
            onClick={handleLogout}
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {mobileMenu && (
        <button
          className="sp-backdrop"
          onClick={() => setMobileMenu(false)}
          aria-label="Close navigation"
        />
      )}

      {/* Main content */}
      <main className="sp-main sh-main inv-main">
        <header className="sp-topbar sh-topbar inv-topbar">
          <button
            className="sp-mobile-menu"
            onClick={() => setMobileMenu(true)}
            aria-label="Open menu"
          >
            <Menu size={21} />
          </button>

          
<div className="sp-page-heading sh-heading">
    <h1>Inventory Management</h1>

    <p>
        <CalendarDays size={14} />

        {new Date().toLocaleDateString("en-GB", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        })}

        <span className="billing-heading-dot">
            .
        </span>

        Monitor your products and manage available stock.
    </p>
</div>

          

          <div className="sp-top-actions">
           

            <div className="sp-notification-wrap">
              <button
                className="sp-icon-button"
                onClick={() => setShowNotifications((value) => !value)}
                aria-label="Notifications"
              >
                <Bell size={19} />
                <i>{attentionCount}</i>
              </button>

              {showNotifications && (
  <div className="sp-notification-pop">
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

            <div className="sp-profile">
              <div className="sp-avatar">O</div>
              <div>
                <strong>Owner</strong>
                <small>Store Owner</small>
              </div>
            </div>
          </div>
        </header>

        {notice && (
          <div className="sp-notice">
            <span>{notice}</span>
            <button
              onClick={() => setNotice("")}
              aria-label="Dismiss message"
            >
              <X size={15} />
            </button>
          </div>
        )}

        <section className="inv-content">

  <div className="inv-quick-actions">
    <button
      type="button"
      className="inv-secondary"
      onClick={startReorder}
    >
      Restock Products
    </button>
  </div>

  {/* Summary cards */}
  <section className="inv-stat-cards">

  {/* Total Products */}
  <div className="inv-stat-card">
    <div className="inv-stat-circle inv-green-circle">
  <PackageCheck size={22} />
</div>

    <div className="inv-stat-info">
      <strong>Total Products</strong>
      <h2>{items.length}</h2>
      <p>Number of products added to your inventory.</p>
    </div>
  </div>

  {/* Low Stock Items */}
  <div className="inv-stat-card">
    <div className="inv-stat-circle inv-orange-circle">
      <AlertTriangle size={22} />
    </div>

    <div className="inv-stat-info">
      <strong>Low Stock Items</strong>
      <h2>{lowStockCount}</h2>
      <p className="inv-orange-text">
        Stock quantity: 1-40 units
      </p>
    </div>
  </div>

  {/* Out of Stock */}
  <div className="inv-stat-card">
    <div className="inv-stat-circle inv-red-circle">
      <PackageX size={22} />
    </div>

    <div className="inv-stat-info">
      <strong>Out of Stock</strong>
      <h2>{items.filter((item) => item.stock === 0).length}</h2>
      <p className="inv-red-text">
        Stock quantity: 0 units
      </p>
    </div>
  </div>

</section>

          {/* Filters */}
          <div className="inv-filter-tabs">
            {["All", "Active", "Low Stock", "Out of Stock"].map((name) => (
              <button
                type="button"
                key={name}
                className={filter === name ? "selected" : ""}
                onClick={() => {
                  setFilter(name);
                  setPage(1);
                }}
              >
                {name === "All" ? "All Products" : name}
              </button>
            ))}
          </div>

          <section className="inv-content-grid">
            <div className="inv-table-section">
              <div className="inv-table-heading">
                <div>
                  <h2>Product Inventory</h2>
                  <p>View, search and manage your available products.</p>
                </div>

                <div className="inv-table-tools">
                  <label className="inv-table-search">
                    <Search size={16} />
                    <input
                      value={search}
                      onChange={(event) => {
                        setSearch(event.target.value);
                        setPage(1);
                      }}
                      placeholder="Search products..."
                      aria-label="Search products"
                    />
                  </label>

                  <button className="inv-secondary" onClick={exportCSV}>
                    <Download size={15} />
                    Export CSV
                  </button>
                </div>
              </div>

              {selected.length > 0 && (
                <div className="inv-selection-bar">
                  <span>{selected.length} products selected</span>
                  <button className="inv-secondary" onClick={handleBatchEdit}>
                    Update Selected Products
                  </button>
                  <button
                    className="inv-secondary"
                    onClick={() => setSelected([])}
                  >
                    Deselect All
                  </button>
                </div>
              )}

              <div className="inv-table-card">
                <div className="inv-table-scroll">
                  <table className="inv-table">
                    <thead>
                      <tr>
                        <th className="inv-select-col">
                          <input
                            type="checkbox"
                            aria-label="Select all products on this page"
                            checked={
                              visibleItems.length > 0 &&
                              visibleItems.every((item) =>
                                selected.includes(item.id)
                              )
                            }
                            onChange={() => {
                              const allSelected = visibleItems.every((item) =>
                                selected.includes(item.id)
                              );

                              setSelected((previous) =>
                                allSelected
                                  ? previous.filter(
                                      (id) =>
                                        !visibleItems.some(
                                          (item) => item.id === id
                                        )
                                    )
                                  : [
                                      ...new Set([
                                        ...previous,
                                        ...visibleItems.map(
                                          (item) => item.id
                                        ),
                                      ]),
                                    ]
                              );
                            }}
                          />
                        </th>

                        {[
  ["productId", "Product ID"],
  ["name", "Product Name"],
  ["category", "Category"],
  ["cost", "Unit Cost"],
  ["price", "Unit Price"],
  ["stock", "Current Stock"],
  ["status", "Status"],
].map(([key, label]) => (
                          <th key={key}>
                            <button
                              className="inv-sort-btn"
                              onClick={() => toggleSort(key)}
                            >
                              {label}
                              <span className="inv-sort-icon">
                                {sort.key === key
                                  ? sort.direction === "asc"
                                    ? "▲"
                                    : "▼"
                                  : "↕"}
                              </span>
                            </button>
                          </th>
                        ))}

                       <th>Action</th>

                      
                      </tr>
                    </thead>

                    <tbody>
                      {visibleItems.map((item) => {
                        const status = getStatus(item);

                        return (
                          <tr key={item.id}>
                            <td>
                              <input
                                type="checkbox"
                                aria-label={`Select ${item.name}`}
                                checked={selected.includes(item.id)}
                                onChange={() => toggleSelected(item.id)}
                              />
                            </td>

                            <td>{item.productId}</td>
<td className="inv-product-name">{item.name}</td>
<td>{item.category}</td>
<td>{money(item.cost)}</td>
<td>{money(item.price)}</td>

                            <td>
                              <div className="inv-stock-cell">
                                <span>{item.stock}</span>
                                <StockBar stock={item.stock} />
                              </div>
                            </td>

                            <td>
                              <span
                                className={`inv-status ${
                                  status === "Active"
                                    ? "inv-status-active"
                                    : status === "Out of Stock"
                                    ? "inv-status-out"
                                    : "inv-status-low"
                                }`}
                              >
                                {status}
                              </span>
                            </td>
                             {/* Action */}
                                <td>
                                  {/* Edit Product */}
                                <button
                                  type="button"
                                  className="pm-action-btn edit"
                                  title="Edit product"
                                  aria-label={`Edit ${item.name}`}
                                  onClick={() => openEdit(item)}
                                >
                                  <Pencil size={17} />
                                </button>
                                </td>
                          </tr>
                        );
                      })}

                      {visibleItems.length === 0 && (
                        <tr>
                          <td colSpan="10" className="inv-empty">
                            No inventory items found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="inv-pagination">
                  <span className="inv-results">
                    Showing{" "}
                    {filteredItems.length === 0
                      ? 0
                      : (currentPageNumber - 1) * pageSize + 1}
                    {"–"}
                    {Math.min(
                      currentPageNumber * pageSize,
                      filteredItems.length
                    )}{" "}
                    of {filteredItems.length} products
                  </span>

                  <div className="inv-pagination-buttons">
                    <button
                      disabled={currentPageNumber === 1}
                      onClick={() =>
                        setPage((previous) => Math.max(1, previous - 1))
                      }
                      aria-label="Previous page"
                    >
                      <ChevronLeft size={17} />
                    </button>

                    <button
                      disabled={currentPageNumber === totalPages}
                      onClick={() =>
                        setPage((previous) =>
                          Math.min(totalPages, previous + 1)
                        )
                      }
                      aria-label="Next page"
                    >
                      <ChevronRight size={17} />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            
            {/* Analytics */}
<aside className="inv-analytics">
  <h3>Inventory Insights</h3>

  {/* Product Categories */}
  <div className="inv-analytics-card">
    <CategoryDonutChart
      title="Product Categories"
      data={productCategoryData}
      unit="products"
    />

    <div className="inv-chart-description">
      <strong>Product Overview</strong>
      <p>
        Shows the number of products available in each of the 9 categories.
      </p>
    </div>
  </div>

  {/* Sales by Category */}
  <div className="inv-analytics-card">
    <CategoryDonutChart
      title="Sales by Category"
      data={salesCategoryData}
      unit="Rs."
    />

    <div className="inv-chart-description">
      <strong>Sales Performance</strong>
      <p>
        Shows the total sales amount in rupees for each product category.
      </p>
    </div>
  </div>

</aside>
        <section className="inv-monthly-sales-section">
    <MonthlySalesStackedChart data={monthlySalesData} />
  </section>
          </section>
          
        </section>
      </main>

      {/* Add / Edit / Batch / Reorder modal */}
      {modal && (
        <div
          className="inv-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setModal("");
          }}
        >
          <div className="inv-modal">
            <div className="inv-modal-heading">
              <h2>
                {modal === "product"
                  ? editingItem
                    ? "Edit Inventory Item"
                    : "Add New Product"
                  : modal === "batch"
                  ? "Update Selected Products"
                  : "Restock Products"}
              </h2>

              <button
                type="button"
                onClick={() => setModal("")}
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            {modal === "product" && (
              <form onSubmit={saveProduct}>
                <div className="inv-form-grid">
                  <label>
                    Product Name *
                    <input
                      required
                      value={form.name}
                      onChange={(event) =>
                        setForm({ ...form, name: event.target.value })
                      }
                    />
                  </label>


                  <label>
                    Category
                    <select
  value={form.category}
  onChange={(event) =>
    setForm({ ...form, category: event.target.value })
  }
>
  {inventoryCategories.map((category) => (
    <option key={category} value={category}>
      {category}
    </option>
  ))}
</select>
                  </label>

                  <label>
                    Unit Cost (Rs.)
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.cost}
                      onChange={(event) =>
                        setForm({ ...form, cost: event.target.value })
                      }
                    />
                  </label>

                  <label>
                    Unit Price (Rs.)
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.price}
                      onChange={(event) =>
                        setForm({ ...form, price: event.target.value })
                      }
                    />
                  </label>

                  <label>
                    Current Stock
                    <input
                      type="number"
                      min="0"
                      value={form.stock}
                      onChange={(event) =>
                        setForm({ ...form, stock: event.target.value })
                      }
                    />
                  </label>
                </div>

                <div className="inv-modal-actions">
                  <button
                    type="button"
                    className="inv-secondary"
                    onClick={() => setModal("")}
                  >
                    Cancel
                  </button>

                  <button className="inv-primary" type="submit">
                    {editingItem ? "Save Changes" : "Add Product"}
                  </button>
                </div>
              </form>
            )}

            {modal === "batch" && (
              <form onSubmit={applyBatchEdit}>
                <p>
  You have selected {selected.length} products. You can update
  the category or stock quantity for all selected products at once.
  Leave a field empty if you do not want to change that information.
</p>

                <div className="inv-form-grid">
                  <label>
  Change Category
  <input
    placeholder="Enter a new category (optional)"
    value={form.category}
    onChange={(event) =>
      setForm({ ...form, category: event.target.value })
    }
  />
</label>

                  <label>
  Change Stock Quantity
  <input
    type="number"
    min="0"
    placeholder="Enter new stock quantity (optional)"
    value={form.stock}
    onChange={(event) =>
      setForm({ ...form, stock: event.target.value })
    }
  />
</label>
                </div>

                <div className="inv-modal-actions">
                  <button
                    type="button"
                    className="inv-secondary"
                    onClick={() => setModal("")}
                  >
                    Cancel
                  </button>

                  <button className="inv-primary" type="submit">
                    Apply Changes
                  </button>
                </div>
              </form>
            )}

            {modal === "reorder" && (
              <div>
                <p>
  Some products in your inventory are running low or are out of stock.
  Enter the quantity you want to add to each of these products.
  The same quantity will be added to every product that needs restocking.
</p>

<p>
  <strong>Note:</strong> This is a demonstration only. It updates
  the stock quantities in the inventory. It does not create a
  purchase order or contact a supplier.
</p>

                <label className="inv-reorder-label">
                  Quantity to add to each product
                  <input
                    type="number"
                    min="1"
                    value={reorderQuantity}
                    onChange={(event) =>
                      setReorderQuantity(event.target.value)
                    }
                  />
                </label>

                <div className="inv-modal-actions">
                  <button
                    type="button"
                    className="inv-secondary"
                    onClick={() => setModal("")}
                  >
                    Cancel
                  </button>

                  <button className="inv-primary" onClick={confirmReorder}>
                    Confirm Stock Update
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}