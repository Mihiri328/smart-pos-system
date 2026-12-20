import { useEffect, useMemo, useState } from "react";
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
  Menu,
  X,
  Bell,
  CalendarDays,
  Plus,
  Pencil,
  Trash2,
} from "lucide-react";

import logo from "../img/Dark logo.jpeg";

const getLocalDateString = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const addDays = (dateString, days) => {
  const [year, month, day] = dateString.split("-").map(Number);

  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + days);

  return getLocalDateString(date);
};

const initialOrders = [
  {
    id: "PO-2026-001",
    supplier: "Ceylon Wholesale Traders",
    amount: 76000,
    status: "Pending",
    orderDate: "2026-07-26",
    expectedDate: "2026-07-30",
  },
  {
    id: "PO-2026-002",
    supplier: "Ceylon Wholesale Traders",
    amount: 76000,
    status: "Pending",
    orderDate: "2026-07-26",
    expectedDate: "2026-07-30",
  },
  {
    id: "PO-2026-003",
    supplier: "Ceylon Wholesale Traders",
    amount: 76000,
    status: "Received",
    orderDate: "2026-07-26",
    expectedDate: "2026-07-30",
  },
  {
    id: "PO-2026-004",
    supplier: "Ceylon Wholesale Traders",
    amount: 26000,
    status: "Received",
    orderDate: "2026-07-26",
    expectedDate: "2026-07-30",
  },
  {
    id: "PO-2026-005",
    supplier: "Ceylon Wholesale Traders",
    amount: 35000,
    status: "Cancelled",
    orderDate: "2026-07-26",
    expectedDate: "2026-07-30",
  },
  {
    id: "PO-2026-006",
    supplier: "Ceylon Wholesale Traders",
    amount: 85000,
    status: "Cancelled",
    orderDate: "2026-07-26",
    expectedDate: "2026-07-30",
  },
];

const defaultProducts = [
  { itemId: 1, name: "Rice 5kg", qty: 100, price: 1050 },
  { itemId: 2, name: "Sugar 1kg", qty: 200, price: 235 },
  { itemId: 3, name: "Surtexcel", qty: 100, price: 370 },
  { itemId: 4, name: "Coconut Oil 1L", qty: 100, price: 820 },
];

const menuItems = [
  { label: "Dashboard", page: "dashboard", icon: LayoutDashboard },
  { label: "POS Billing", page: "billing", icon: ShoppingCart },
  { label: "Products Management", page: "products", icon: Package },
  { label: "Inventory", page: "inventory", icon: Warehouse },
  { label: "Suppliers Management", page: "suppliers", icon: Truck },
  { label: "Purchase Orders", page: "purchase_orders", icon: ClipboardList },
  { label: "Customer Management", page: "customers", icon: Users },
  { label: "Sales History", page: "sales-history", icon: History },
  { label: "Reports", page: "reports", icon: ChartNoAxesCombined },
  { label: "Settings", page: "settings", icon: Settings },
];
const pageMap = {
  Dashboard: "dashboard",
  "POS Billing": "pos",
  "Products Management": "products",
  Inventory: "inventory",
  "Suppliers Management": "suppliers",
  "Purchase Orders": "Purchase Orders",
  "Customer Management": "customers",
  "Sales History": "sales",
  Reports: "reports",
  Settings: "settings",
};

const money = (amount) =>
  Number(amount || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const formatMoney = (amount) => `Rs. ${money(amount)}`;

const formatDate = (date) => {
  if (!date) return "—";

  return new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

export default function PurchaseOrder({
  onNavigate,
  currentPage = "Purchase Orders",
  onLogout,
}) {
  const [orders, setOrders] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  

  const [supplier, setSupplier] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [poNumber, setPoNumber] = useState("");
  const today = getLocalDateString();

  const [orderDate, setOrderDate] = useState("");
  const [expectedDate, setExpectedDate] = useState("");

  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);

  const [products, setProducts] = useState(defaultProducts);
  const [showCreateForm, setShowCreateForm] = useState(false);

  const API_URL = "http://localhost:5000/api/purchase-orders";

const loadPurchaseOrders = async () => {
  try {
    const response = await fetch(API_URL);

    if (!response.ok) {
      throw new Error("Failed to load purchase orders.");
    }

    const data = await response.json();

    setOrders(data);

    setSelectedId((currentId) => {
      if (data.length === 0) return null;

      const stillExists = data.some((order) => order.id === currentId);

      return stillExists ? currentId : data[0].id;
    });

    if (data.length > 0) {
      const selected = data.find((order) => order.id === selectedId) || data[0];
      setProducts(selected.products || []);
    } else {
      setProducts(defaultProducts);
    }
  } catch (error) {
    console.error("Purchase Orders Loading Error:", error);
    setNotice(error.message);
  }
};

useEffect(() => {
  loadPurchaseOrders();
}, []);

  const selectedOrder =
  orders.find((order) => order.id === selectedId) ||
  orders[0] || {
    id: "",
    supplier: "",
    amount: 0,
    status: "Pending",
    orderDate: "",
    expectedDate: "",
    products: [],
  };

  const subtotal = products.reduce(
    (sum, product) =>
      sum + Number(product.qty || 0) * Number(product.price || 0),
    0
  );

  const tax = subtotal * 0.118;
  const grandTotal = subtotal + tax;

  const filteredOrders = useMemo(
    () =>
      orders.filter((order) =>
        `${order.id} ${order.supplier} ${order.status}`
          .toLowerCase()
          .includes(search.toLowerCase())
      ),
    [orders, search]
  );

  const activeOrders = orders.filter(
    (order) => order.status === "Pending"
  ).length;

  const resetForm = () => {
    const nextNumber =
      Math.max(
        0,
        ...orders.map((order) =>
          Number(order.id.split("-").pop())
        )
      ) + 1;

    setSupplier("");
    setPoNumber("");
    const today = getLocalDateString();

       setOrderDate("");
       setExpectedDate("");
    setEditingId(null);
    setShowCreateForm(false);
  };

  const handleNavigation = (item) => {
  setMobileMenu(false);

  if (item.page === "logout") {
    if (onLogout) {
      onLogout();
    } else {
      setNotice("Logout is not connected yet.");
    }
    return;
  }

  if (onNavigate) {
    onNavigate(item.page);
  } else {
    setNotice(`${item.label} page navigation is not connected yet.`);
  }
};

  const handleSubmit = async (event) => {
  event.preventDefault();

  if (!supplier || !poNumber || !orderDate || !expectedDate) {
    setNotice("Please fill in all required fields.");
    return;
  }

  if (expectedDate < orderDate) {
    setNotice("Expected delivery date cannot be before the order date.");
    return;
  }

  if (!products.length) {
    setNotice("Please add at least one product.");
    return;
  }

  const orderData = {
    orderNo: poNumber.trim(),
    supplier: supplier.trim(),
    orderDate,
    expectedDate,
    products: products.map((product) => ({
      itemId: product.itemId,
      qty: Number(product.qty),
    })),
  };

  try {
    const isEditing = Boolean(editingId);

    const response = await fetch(
      isEditing
        ? `${API_URL}/${encodeURIComponent(editingId)}`
        : API_URL,
      {
        method: isEditing ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(orderData),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Unable to save purchase order.");
    }

    const refreshedOrders = await loadPurchaseOrders();

if (!isEditing) {
  const newOrder = refreshedOrders.find(
    (order) => order.id === poNumber.trim()
  );

  setSelectedId(poNumber.trim());

  if (newOrder) {
    setProducts(newOrder.products || []);
  }
}

    setNotice(result.message || "Purchase order saved successfully.");
    resetForm();
  } catch (error) {
    console.error("Save Purchase Order Error:", error);
    setNotice(error.message);
  }
};

  const handleEdit = (order) => {
  setEditingId(order.id);
  setSelectedId(order.id);

  setSupplier(order.supplier);
  setPoNumber(order.id);
  setOrderDate(order.orderDate);
  setExpectedDate(order.expectedDate);

  setProducts(order.products || []);
  return data;
  setShowCreateForm(true);
};

  const handleCancel = async (orderId) => {
  try {
    const response = await fetch(
      `${API_URL}/${encodeURIComponent(orderId)}/cancel`,
      {
        method: "PATCH",
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Unable to cancel purchase order.");
    }

    await loadPurchaseOrders();

    setNotice(result.message || "Purchase order cancelled successfully.");
  } catch (error) {
    console.error("Cancel Purchase Order Error:", error);
    setNotice(error.message);
  }
};

  const handleDelete = async (order) => {
  if (!window.confirm(`Are you sure you want to delete ${order.id}?`)) {
    return;
  }

  try {
    const response = await fetch(
      `${API_URL}/${encodeURIComponent(order.id)}`,
      {
        method: "DELETE",
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Unable to delete purchase order.");
    }

    await loadPurchaseOrders();

    setNotice(result.message || "Purchase order deleted successfully.");
  } catch (error) {
    console.error("Delete Purchase Order Error:", error);
    setNotice(error.message);
  }
};

  const handleReceiveStock = async () => {
  if (!selectedOrder) return;

  try {
    const response = await fetch(
      `${API_URL}/${encodeURIComponent(selectedOrder.id)}/receive`,
      {
        method: "PATCH",
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Unable to receive stock.");
    }

    await loadPurchaseOrders();

    setNotice(result.message || "Stock received successfully.");
  } catch (error) {
    console.error("Receive Stock Error:", error);
    setNotice(error.message);
  }
};

  const updateProduct = (index, field, value) => {
    setProducts((current) =>
      current.map((product, i) =>
        i === index
          ? {
              ...product,
              [field]:
                field === "name"
                  ? value
                  : Math.max(0, Number(value) || 0),
            }
          : product
      )
    );
  };

  const handleViewOrder = (order) => {
  setSelectedId(order.id);
  setProducts(order.products || []);
};

  

  return (
    
  <div className="supplier-app purchase-app">

        {/* SIDEBAR */}
        {mobileMenu && (
  <button
    type="button"
    className="sp-backdrop"
    aria-label="Close navigation menu"
    onClick={() => setMobileMenu(false)}
  />
)}

<aside
  className={`sp-sidebar ${
    mobileMenu ? "sp-sidebar-open" : ""
  } no-print`}
>
  <div className="sp-brand">
    <img
      src={logo}
      alt="Smart POS Logo"
      className="brand-logo"
    />

    <button
      type="button"
      className="sp-close-menu"
      aria-label="Close menu"
      onClick={() => setMobileMenu(false)}
    >
      <X size={20} />
    </button>
  </div>

  <p className="sp-nav-label">MAIN MENU</p>

  <nav className="sp-nav">
    {menuItems.map((item) => {
      const Icon = item.icon;

      return (
        <button
          type="button"
          key={item.page}
          className={`sp-nav-item ${
            item.page === "purchase-orders" &&
            (currentPage === "Purchase Orders" ||
              currentPage === "purchase-orders")
              ? "selected"
              : currentPage === item.page
              ? "selected"
              : ""
          }`}
          onClick={() => handleNavigation(item)}
        >
          <Icon size={18} />
          <span>{item.label}</span>
        </button>
      );
    })}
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
      onClick={() =>
        handleNavigation({
          label: "Logout",
          page: "logout",
        })
      }
    >
      <LogOut size={18} />
      <span>Logout</span>
    </button>
  </div>
</aside>

        {/* MAIN CONTENT */}
        <main className="supplier-main purchase-main">

<header className="supplier-topbar purchase-topbar">

  <button
    type="button"
    className="sp-mobile-menu"
    aria-label="Open navigation menu"
    onClick={() => setMobileMenu(true)}
  >
    <Menu size={21} />
  </button>

  <div className="sp-page-heading sh-heading">
    <h1>Purchase Order Management</h1>

    <p>
      <CalendarDays size={14} />
      {new Date().toLocaleDateString("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })}
      <span className="billing-heading-dot">.</span>
      Create and manage your supplier purchase orders.
    </p>
  </div>

  <div className="global-search purchase-global-search">
    <input
      aria-label="Search purchase orders"
      placeholder="Search anything ..."
      value={search}
      onChange={(event) => {
  const newDate = event.target.value;

  setOrderDate(newDate);
  setExpectedDate(addDays(newDate, 3));
}}
    />
    <span>⌕</span>
  </div>

  <div className="purchase-notification-wrap">
    <button
      type="button"
      className="notification"
      aria-label="Notifications"
      onClick={() =>
        setShowNotifications((current) => !current)
      }
    >
      <Bell size={20} />
      <span>{activeOrders}</span>
    </button>

    {showNotifications && (
      <div className="purchase-notification-popover">
        <strong>Notifications</strong>
        <p>
          {activeOrders} purchase order(s) are waiting for
          receiving.
        </p>
      </div>
    )}
  </div>

</header>


          {/* PAGE MESSAGE */}
          {notice && (
            <div className="purchase-toast" role="status">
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

          

  {/* CREATE ORDER FORM */}
  {showCreateForm && (
    <section className="purchase-form-card">

      <div className="purchase-form-heading">
        <div>
          <h2>
            {editingId ? "Update Purchase Order" : "Create New Purchase Order"}
          </h2>
          <p>Enter the supplier and delivery information below.</p>
        </div>

        <button
          type="button"
          className="purchase-form-close"
          onClick={resetForm}
          aria-label="Close form"
        >
          <X size={20} />
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="purchase-form-grid">

          {/* Supplier */}
          <div className="purchase-field">
            <label htmlFor="po-supplier">Supplier</label>
            <input
              id="po-supplier"
              type="text"
              value={supplier}
              onChange={(event) => setSupplier(event.target.value)}
              placeholder="Enter supplier name"
              required
            />
          </div>

          {/* PO Number */}
          <div className="purchase-field">
            <label htmlFor="po-number">PO Number</label>
            <input
                id="po-number"
                type="text"
                value={poNumber}
                onChange={(event) => setPoNumber(event.target.value)}
                placeholder="Enter PO number"
                disabled={!!editingId}
                required
              />
          </div>

          {/* Order Date */}
          <div className="purchase-field">
            <label htmlFor="po-order-date">Order Date</label>
            <input
              id="po-order-date"
              type="date"
              value={orderDate}
              onChange={(event) => setOrderDate(event.target.value)}
              required
            />
          </div>

          {/* Expected Date */}
          <div className="purchase-field">
            <label htmlFor="po-expected-date">Expected Delivery Date</label>
            <input
              id="po-expected-date"
              type="date"
              value={expectedDate}
              onChange={(event) => setExpectedDate(event.target.value)}
              min={orderDate}
              required
            />
          </div>

        </div>

        <div className="purchase-form-actions">

          <button
            type="button"
            className="purchase-cancel-edit"
            onClick={resetForm}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="purchase-create-button"
          >
            {editingId ? "Update Order" : "Create Order"}
          </button>

        </div>
      </form>
    </section>
  )}

  <div className="purchase-workspace">


              {/* LEFT COLUMN */}
              <div className="purchase-main-column">

                {/* CREATE PURCHASE ORDER */}
                





                {/* ORDERS TABLE */}
                <section className="purchase-table-card">
                  <div className="purchase-table-scroll">
                    <table className="purchase-table">
                      <thead>
                        <tr>
                          <th>PO Number</th>
                          <th>Supplier</th>
                          <th>Total Amount</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>

                      <tbody>
                        {filteredOrders.map((order) => (
                          <tr
                            key={order.id}
                            className={
                              selectedId === order.id
                                ? "purchase-selected-row"
                                : ""
                            }
                            onClick={() => handleViewOrder(order)}
                          >
                            <td className="purchase-po-id">
                              {order.id}
                            </td>

                            <td className="purchase-supplier-cell">
                              {order.supplier}
                            </td>

                            <td className="purchase-amount">
                              {formatMoney(order.amount)}
                            </td>

                            <td>
                              <span
                                className={`purchase-status ${order.status.toLowerCase()}`}
                              >
                                {order.status}
                              </span>
                            </td>

                            <td>
                              <div
  className="purchase-row-actions"
  onClick={(event) => event.stopPropagation()}
>
  

  <button
    type="button"
    className="purchase-action-btn edit"
    title="Edit Order"
    aria-label="Edit Order"
    onClick={() => handleEdit(order)}
  >
    <Pencil size={16} />
  </button>

  <button
    type="button"
    className="purchase-action-btn delete"
    title="Delete Order"
    aria-label="Delete Order"
    onClick={() => handleDelete(order)}
  >
    <Trash2 size={16} />
  </button>
</div>
                            </td>
                          </tr>
                        ))}

                        {filteredOrders.length === 0 && (
                          <tr>
                            <td
                              colSpan="5"
                              className="purchase-empty"
                            >
                              No purchase orders found.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>

              
              {/* RIGHT ORDER DETAILS PANEL */}
<div className="purchase-details-column">

  <div className="purchase-details-action">
    <button
      type="button"
      className="purchase-create-button"
      onClick={() => {
        if (!editingId) resetForm();
        setShowCreateForm(true);
      }}
    >
      <Plus size={18} />
      Create New Order
    </button>
  </div>

  
              <aside className="purchase-details-card">
                {selectedOrder && (
                  <>
                    <div className="purchase-details-heading">
  <span className="purchase-details-label">
    SELECTED PURCHASE ORDER
  </span>

  <h2>{selectedOrder.id}</h2>

  <p>{selectedOrder.supplier}</p>

  <span
    className={`purchase-status ${selectedOrder.status.toLowerCase()}`}
  >
    {selectedOrder.status}
  </span>
</div>

                    <div className="purchase-products-heading">
                      <span>Products</span>
                      <span>Qty</span>
                    </div>

                    <div className="purchase-products-list">
                      {products.map((product, index) => (
                        <div
                          className="purchase-product"
                          key={`${product.name}-${index}`}
                        >
                          <div className="purchase-product-info">
                            <strong>{product.name}</strong>
                            <span>
                              {product.qty} Qty -{" "}
                              {formatMoney(product.price)}
                            </span>
                          </div>

                          <strong>
                            {formatMoney(product.qty * product.price)}
                          </strong>
                        </div>
                      ))}
                    </div>

                    <div className="purchase-totals">
                      <div>
                        <span>Subtotal</span>
                        <strong>{formatMoney(subtotal)}</strong>
                      </div>

                      <div>
                        <span>Tax (11.8%)</span>
                        <strong>{formatMoney(tax)}</strong>
                      </div>

                      <div className="purchase-grand-total">
                        <span>Grand Total</span>
                        <strong>
                          {formatMoney(
                            selectedOrder.amount || grandTotal
                          )}
                        </strong>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="purchase-receive-button"
                      onClick={handleReceiveStock}
                      disabled={
                        selectedOrder.status === "Received" ||
                        selectedOrder.status === "Cancelled"
                      }
                    >
                      {selectedOrder.status === "Received"
                        ? "Stock Received"
                        : selectedOrder.status === "Cancelled"
                          ? "Order Cancelled"
                          : "Receiving Stock"}
                    </button>

                    <div className="purchase-timeline">
                      <div className="purchase-timeline-item active">
                        <span className="purchase-timeline-dot" />
                        <div>
                          <strong>Order Updated</strong>
                          <p>{formatDate(selectedOrder.orderDate)}</p>
                        </div>
                      </div>

                      <div
                        className={`purchase-timeline-item ${
                          selectedOrder.status === "Received"
                            ? "active"
                            : ""
                        }`}
                      >
                        <span className="purchase-timeline-dot" />
                        <div>
                          <strong>
                            {selectedOrder.status === "Received"
                              ? "Stock Received"
                              : selectedOrder.status === "Cancelled"
                                ? "Order Cancelled"
                                : "Expected Delivery"}
                          </strong>
                          <p>
                            {formatDate(selectedOrder.expectedDate)}
                          </p>
                        </div>
                      </div>

                      <div className="purchase-timeline-item">
                        <span className="purchase-timeline-dot" />
                        <div>
                          <strong>Current Status</strong>
                          <p>{selectedOrder.status}</p>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </aside>

            </div>
          </div>
        </main>
      </div>
  
  );
}
