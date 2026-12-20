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
  Search,
  Bell,
  CalendarDays,
  Filter,
  Plus,
  FileText,
   Pencil,
} from "lucide-react";


import logo from "../img/Dark logo.jpeg";



const money = (amount) =>
  Number(amount).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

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

export default function SupplierManagement({
  onNavigate,
  currentPage = "suppliers",
  onLogout,
}) {
  const [suppliers, setSuppliers] = useState([]);
const [loading, setLoading] = useState(true);

const [summary, setSummary] = useState({
  totalSuppliers: 0,
  activeSuppliers: 0,
  upcomingDeliveries: 0,
});
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [showFilter, setShowFilter] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [notice, setNotice] = useState("");

const [notifications, setNotifications] = useState([]);
const [showNotifications, setShowNotifications] = useState(false);
const [notificationLoading, setNotificationLoading] = useState(false);
const [showPaymentModal, setShowPaymentModal] = useState(false);
const [selectedSupplier, setSelectedSupplier] = useState(null);
const [paymentLoading, setPaymentLoading] = useState(false);
const [showStatusModal, setShowStatusModal] = useState(false);
const [statusLoading, setStatusLoading] = useState(false);
const [newStatus, setNewStatus] = useState("Active");
const [recentReceipts, setRecentReceipts] = useState([]);
const [allReceipts, setAllReceipts] = useState([]);
const [receiptLoading, setReceiptLoading] = useState(false);
const [showAllReceipts, setShowAllReceipts] = useState(false);
const [allReceiptsLoading, setAllReceiptsLoading] = useState(false);


const [paymentForm, setPaymentForm] = useState({
  amount: "",
  payment_date: new Date().toLocaleDateString("en-CA"),
  payment_method: "Cash",
  reference_number: "",
});


  const [newSupplier, setNewSupplier] = useState({
    company: "",
    contact: "",
    phone: "",
    email: "",
    balance: "0",
  });

  useEffect(() => {
  const fetchSuppliers = async () => {
    try {
      const response = await fetch("http://localhost:5000/api/suppliers");

      if (!response.ok) {
        throw new Error("Failed to fetch suppliers.");
      }

      const data = await response.json();

      
const formattedSuppliers = data.map((supplier) => {
  const balance = Number(supplier.balance ?? 0);

  return {
    ...supplier,

    initials: supplier.company
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word[0]?.toUpperCase())
      .join(""),

    balance,

    due:
      balance > 0
        ? "Outstanding"
        : "No outstanding balance",
  };
});


      setSuppliers(formattedSuppliers);

    } catch (error) {
      console.error("Fetch suppliers error:", error);
      showNotice("Unable to load suppliers.");

    } finally {
      setLoading(false);
    }
  };


const fetchNotifications = async () => {
  try {
    setNotificationLoading(true);

    const response = await fetch(
      "http://localhost:5000/api/suppliers/notifications"
    );

    if (!response.ok) {
      throw new Error("Failed to fetch notifications.");
    }

    const data = await response.json();

    setNotifications(data.notifications || []);

  } catch (error) {
    console.error("Fetch notifications error:", error);
    showNotice("Unable to load notifications.");
  } finally {
    setNotificationLoading(false);
  }
};


// Fetch latest 3 stock receipts
const fetchRecentReceipts = async () => {
  try {
    setReceiptLoading(true);

    const response = await fetch(
      "http://localhost:5000/api/suppliers/stock-receipts/recent"
    );

    if (!response.ok) {
      throw new Error("Failed to fetch recent stock receipts.");
    }

    const data = await response.json();

    setRecentReceipts(data);

  } catch (error) {
    console.error("Fetch recent receipts error:", error);
    showNotice("Unable to load recent stock receipts.");
  } finally {
    setReceiptLoading(false);
  }
};


// Fetch all stock receipts
const fetchAllReceipts = async () => {
  try {
    setAllReceiptsLoading(true);

    const response = await fetch(
      "http://localhost:5000/api/suppliers/stock-receipts"
    );

    if (!response.ok) {
      throw new Error("Failed to fetch all stock receipts.");
    }

    const data = await response.json();

    setAllReceipts(data);

  } catch (error) {
    console.error("Fetch all receipts error:", error);
    showNotice("Unable to load all stock receipts.");
  } finally {
    setAllReceiptsLoading(false);
  }
};



  const fetchSummary = async () => {
    try {
      const response = await fetch(
        "http://localhost:5000/api/suppliers/summary"
      );

      if (!response.ok) {
        throw new Error("Failed to fetch supplier summary.");
      }

      const data = await response.json();

      setSummary(data);

    } catch (error) {
      console.error("Fetch supplier summary error:", error);
    }
  };

  fetchSuppliers();
fetchSummary();
fetchNotifications();
fetchRecentReceipts();
}, []);
  const filteredSuppliers = useMemo(() => {
    return suppliers.filter((supplier) => {
      const text =
        `${supplier.company} ${supplier.contact} ${supplier.phone} ${supplier.email}`.toLowerCase();

      const matchesSearch = text.includes(search.toLowerCase());
      const matchesFilter = filter === "All" || supplier.status === filter;

      return matchesSearch && matchesFilter;
    });
  }, [suppliers, search, filter]);

  const pageSize = 4;
  const totalPages = Math.max(
    1,
    Math.ceil(filteredSuppliers.length / pageSize)
  );

  const visibleSuppliers = filteredSuppliers.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

  const totalPayable = suppliers.reduce(
    (sum, supplier) => sum + Number(supplier.balance || 0),
    0
  );

  function showNotice(message, duration = 3000) {
    setNotice(message);
    setTimeout(() => setNotice(""), duration);
  }

  
async function addSupplier(event) {
  event.preventDefault();

  try {
    const response = await fetch("http://localhost:5000/api/suppliers", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
  company: newSupplier.company,
  contact: newSupplier.contact,
  phone: newSupplier.phone,
  email: newSupplier.email,
  outstanding_balance: Number(newSupplier.balance || 0),
}),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to add supplier.");
    }

    const supplier = {
      ...data.supplier,
      initials: data.supplier.company
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => word[0]?.toUpperCase())
        .join(""),
      balance: Number(data.supplier.balance ?? 0),
due:
  Number(data.supplier.balance ?? 0) > 0
    ? "Outstanding"
    : "No outstanding balance",
    };

    setSuppliers((current) => [supplier, ...current]);

    // Refresh supplier summary
    const summaryResponse = await fetch(
      "http://localhost:5000/api/suppliers/summary"
    );

    if (summaryResponse.ok) {
      const summaryData = await summaryResponse.json();
      setSummary(summaryData);
    }

    setNewSupplier({
      company: "",
      contact: "",
      phone: "",
      email: "",
      balance: "",
    });

    setPage(1);
    setShowModal(false);
    await fetchNotifications();
    showNotice("Supplier added successfully!");
  } catch (error) {
    console.error("Error adding supplier:", error);
    showNotice(error.message || "Unable to add supplier.");
  }
}


async function recordPayment(event) {
  event.preventDefault();

  if (!selectedSupplier) return;

  const amount = Number(paymentForm.amount);

  if (!amount || amount <= 0) {
    showNotice("Please enter a valid payment amount.");
    return;
  }

  if (amount > Number(selectedSupplier.balance)) {
    showNotice("Payment cannot exceed the outstanding balance.");
    return;
  }

  try {
    setPaymentLoading(true);

    const response = await fetch(
      `http://localhost:5000/api/suppliers/${selectedSupplier.id}/payments`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount,
          payment_date: paymentForm.payment_date,
          payment_method: paymentForm.payment_method,
          reference_number: paymentForm.reference_number,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to record payment.");
    }

    // Refresh suppliers
    const suppliersResponse = await fetch(
      "http://localhost:5000/api/suppliers"
    );

    if (!suppliersResponse.ok) {
      throw new Error("Payment saved, but supplier refresh failed.");
    }

    const suppliersData = await suppliersResponse.json();

    const formattedSuppliers = suppliersData.map((supplier) => {
      const balance = Number(supplier.balance ?? 0);

      return {
        ...supplier,
        initials: supplier.company
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .map((word) => word[0]?.toUpperCase())
          .join(""),
        balance,
        due:
          balance > 0
            ? "Outstanding"
            : "No outstanding balance",
      };
    });

    setSuppliers(formattedSuppliers);

    // Refresh summary
    const summaryResponse = await fetch(
      "http://localhost:5000/api/suppliers/summary"
    );

    if (summaryResponse.ok) {
      setSummary(await summaryResponse.json());
    }

    // Refresh notifications
    const notificationResponse = await fetch(
      "http://localhost:5000/api/suppliers/notifications"
    );

    if (notificationResponse.ok) {
      const notificationData = await notificationResponse.json();
      setNotifications(notificationData.notifications || []);
    }

    setShowPaymentModal(false);
    setSelectedSupplier(null);

    setPaymentForm({
      amount: "",
      payment_date: new Date().toLocaleDateString("en-CA"),
      payment_method: "Cash",
      reference_number: "",
    });

    showNotice("Payment recorded successfully!");

  } catch (error) {
    console.error("Record payment error:", error);
    showNotice(error.message || "Unable to record payment.");
  } finally {
    setPaymentLoading(false);
  }
}

async function saveSupplierStatus() {
  if (!selectedSupplier) return;

  try {
    setStatusLoading(true);

    const response = await fetch(
      `http://localhost:5000/api/suppliers/${selectedSupplier.id}/status`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status: newStatus,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to update supplier status.");
    }

    // Update supplier status in the table
    setSuppliers((current) =>
      current.map((supplier) =>
        supplier.id === selectedSupplier.id
          ? { ...supplier, status: newStatus }
          : supplier
      )
    );

    // Refresh supplier summary
    const summaryResponse = await fetch(
      "http://localhost:5000/api/suppliers/summary"
    );

    if (summaryResponse.ok) {
      setSummary(await summaryResponse.json());
    }

    setShowStatusModal(false);
    setSelectedSupplier(null);

    showNotice("Supplier status updated successfully!");

  } catch (error) {
    console.error("Update supplier status error:", error);
    showNotice(error.message || "Unable to update supplier status.");
  } finally {
    setStatusLoading(false);
  }
}

  function handleNavigation(item) {
    setMobileMenu(false);

    if (item.page === "logout") {
      if (onLogout) {
        onLogout();
      } else {
        showNotice("Logout is not connected yet.");
      }
      return;
    }

    if (onNavigate) {
      onNavigate(item.page);
    } else {
      showNotice(`${item.label} page navigation is not connected yet.`);
    }
  }

  return (
    <div className="supplier-app">
      {mobileMenu && (
        <button
          type="button"
          className="sp-backdrop"
          aria-label="Close navigation menu"
          onClick={() => setMobileMenu(false)}
        />
      )}

      <aside
  className={`sp-sidebar ${mobileMenu ? "sp-sidebar-open" : ""} no-print`}
>
  <div className="sp-brand">
    <img src={logo} alt="Smart POS Logo" className="brand-logo" />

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
            currentPage === item.page ? "selected" : ""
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
    {/* Need Help Card */}
    <div className="sp-help-card">
      <strong>Need help?</strong>
      <p>
        Check your stock and sales insights to make better decisions.
      </p>
    </div>

    {/* Logout Button */}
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

      <main className="supplier-main">
        
<header className="supplier-topbar">
  <button
    type="button"
    className="sp-mobile-menu"
    aria-label="Open navigation menu"
    onClick={() => setMobileMenu(true)}
  >
    <Menu size={21} />
  </button>

  <div className="sp-page-heading sh-heading">
    <h1>Supplier Management</h1>

    <p>
      <CalendarDays size={14} />
      {new Date().toLocaleDateString("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })}
      <span className="billing-heading-dot">.</span>
      Manage your suppliers and keep track of their contact details and payment information.
    </p>
  </div>

  <div className="global-search">
    <input
      aria-label="Search suppliers"
      placeholder="Search anything ..."
      value={search}
      onChange={(e) => {
        setSearch(e.target.value);
        setPage(1);
      }}
    />
    <Search size={19} />
  </div>

  
<button
  type="button"
  className="notification"
  aria-label="Notifications"
  onClick={() => {
    setShowNotifications((current) => !current);
    fetchNotifications();
  }}
>
  <Bell size={19} />

  {notifications.length > 0 && (
    <span>{notifications.length}</span>
  )}
</button>


{showNotifications && (
  <div className="supplier-notification-panel">

    <div className="supplier-notification-heading">
      <h3>Notifications</h3>

      <button
        type="button"
        onClick={() => setShowNotifications(false)}
        aria-label="Close notifications"
      >
        ×
      </button>
    </div>

    {notificationLoading ? (
      <p className="notification-empty">
        Loading notifications...
      </p>
    ) : notifications.length === 0 ? (
      <p className="notification-empty">
        No new notifications.
      </p>
    ) : (
      <div className="supplier-notification-list">

        {notifications.map((notification) => (
          <div
            className="supplier-notification-item"
            key={notification.id}
          >

            <div
              className={`supplier-notification-icon ${
                notification.type === "payment"
                  ? "payment-notification"
                  : "delivery-notification"
              }`}
            >
              {notification.type === "payment" ? (
                <FileText size={19} />
              ) : (
                <Truck size={19} />
              )}
            </div>

            <div className="supplier-notification-content">
              <strong>{notification.title}</strong>

              <p>{notification.message}</p>
            </div>

          </div>
        ))}

      </div>
    )}

  </div>
)}


</header>


        {notice && <div className="supplier-toast">{notice}</div>}

        



{/* Summary cards */}
<section className="summary-grid">

  {/* Outstanding Supplier Payments */}
  <div className="summary-card">
    <div className="summary-icon blue">
      <FileText size={21} />
    </div>

    <div className="summary-info">
      <strong>Unpaid Supplier Payments</strong>
      <h2>Rs. {money(totalPayable)}</h2>
      <p className="summary-description">
        Total amount still owed to suppliers.
      </p>
    </div>
  </div>

  {/* Active Suppliers */}
  <div className="summary-card">
    <div className="summary-icon green">
      <Users size={21} />
    </div>

    <div className="summary-info">
      <strong>Current Suppliers</strong>
      <h2>
        {summary.activeSuppliers}
      </h2>
      <p className="summary-description">
        Number of suppliers currently available.
      </p>
    </div>
  </div>

  {/* Pending Deliveries */}
  <div className="summary-card">
    <div className="summary-icon red">
      <Truck size={21} />
    </div>

    <div className="summary-info">
      <strong>Upcoming Deliveries</strong>
      <h2>{summary.upcomingDeliveries}</h2>
      <p className="summary-description">
        Deliveries not yet received.
      </p>
    </div>
  </div>

 

</section>



        <section className="supplier-content">
          <div className="directory-panel">
            <div className="directory-heading">
              <div>
                <h2>Supplier Directory</h2>
                <p>Manage your supplier relationships and balances</p>
              </div>

              <div className="directory-actions">
                <button
                  className="filter-button"
                  type="button"
                  onClick={() => setShowFilter((current) => !current)}
                >
                  <Filter size={15} />
                  Filter
                </button>

                <button
                  className="add-button"
                  type="button"
                  onClick={() => setShowModal(true)}
                >
                  <Plus size={16} />
                  Add Supplier
                </button>
              </div>
            </div>

            {showFilter && (
              <div className="filter-row">
                <label htmlFor="supplier-status">Supplier status</label>

                <select
                  id="supplier-status"
                  value={filter}
                  onChange={(e) => {
                    setFilter(e.target.value);
                    setPage(1);
                  }}
                >
                  <option>All</option>
                  <option>Active</option>
                  <option>On hold</option>
                </select>

                <button
                  type="button"
                  onClick={() => {
                    setFilter("All");
                    setPage(1);
                  }}
                >
                  Clear
                </button>
              </div>
            )}

            <div className="supplier-table-wrap">
              <table className="supplier-table">
                <thead>
                  <tr>
                    <th>
                      	Supplier Details
                    </th>
                    <th>Contact Information</th>
                    <th>
                      Outstanding Balance
                    </th>
                    <th>Supplier Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {visibleSuppliers.map((supplier) => (
                    <tr key={supplier.id}>
                      <td>
                        <div className="company-cell">
                          <div className="company-avatar">
                            {supplier.initials}
                          </div>

                          <div className="company-details">
                            <strong>{supplier.company}</strong>
                            <span>{supplier.contact}</span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <div className="communication-cell">
                          <span>{supplier.phone}</span>
                          <span>{supplier.email}</span>
                        </div>
                      </td>

                      <td>
                        <div className="balance-cell">
                          <strong>Rs. {money(supplier.balance)}</strong>
                          <span
                            className={
                              Number(supplier.balance) > 0
                                ? "due-red"
                                : "due-green"
                            }
                          >
                            {supplier.due}
                          </span>
                        </div>
                      </td>

                      <td>
                        <span
                          className={`status-pill ${
                            supplier.status === "Active" ? "active" : "hold"
                          }`}
                        >
                          {supplier.status}
                        </span>
                      </td>

                      <td>
  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
    {Number(supplier.balance) > 0 ? (
      <button
        type="button"
        className="supplier-edit-button"
        title="Record Supplier Payment"
        aria-label={`Record payment for ${supplier.company}`}
        onClick={() => {
          setSelectedSupplier(supplier);
          setPaymentForm({
            amount: "",
            payment_date: new Date().toLocaleDateString("en-CA"),
            payment_method: "Cash",
            reference_number: "",
          });
          setShowPaymentModal(true);
        }}
      >
        <Pencil size={17} />
      </button>
    ) : (
      <span className="due-green">No Due</span>
    )}

    <button
      type="button"
      className="supplier-edit-button"
      title="Manage Supplier Status"
      aria-label={`Manage status for ${supplier.company}`}
      onClick={() => {
        setSelectedSupplier(supplier);
        setNewStatus(supplier.status || "Active");
        setShowStatusModal(true);
      }}
    >
      <Settings size={17} />
    </button>
  </div>
</td>


                    </tr>
                  ))}

                  {visibleSuppliers.length === 0 && (
                    <tr>
                      <td colSpan="5" className="empty-row">
                        No suppliers found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <footer className="directory-footer">
              <span>
                Showing{" "}
                {filteredSuppliers.length === 0
                  ? 0
                  : (page - 1) * pageSize + 1}
                -
                {Math.min(page * pageSize, filteredSuppliers.length)} of{" "}
                {filteredSuppliers.length} suppliers
              </span>

              <div className="pagination">
                <button
                  type="button"
                  disabled={page === 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  &lt;
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (number) => (
                    <button
                      type="button"
                      key={number}
                      className={page === number ? "current-page" : ""}
                      onClick={() => setPage(number)}
                    >
                      {number}
                    </button>
                  )
                )}

                <button
                  type="button"
                  disabled={page === totalPages}
                  onClick={() =>
                    setPage((p) => Math.min(totalPages, p + 1))
                  }
                >
                  &gt;
                </button>
              </div>
            </footer>
          </div>

          
<aside className="grn-panel">

  <div className="grn-heading">
    <h3>Recent Stock Receipts</h3>

    <button
      type="button"
      onClick={async () => {
        setShowAllReceipts(true);
        await fetchAllReceipts();
      }}
    >
      View All
    </button>
  </div>

  {receiptLoading ? (
    <p className="notification-empty">
      Loading stock receipts...
    </p>
  ) : recentReceipts.length === 0 ? (
    <p className="notification-empty">
      No stock receipts found.
    </p>
  ) : (
    recentReceipts.map((receipt, index) => (
      <article
        className="grn-card"
        key={receipt.purchase_order_id}
      >
        <div className={`grn-icon grn-${(index % 3) + 1}`}>
          <FileText size={20} />
        </div>

        <div className="grn-name">
          <strong>{receipt.supplier_name}</strong>
          <span>{receipt.order_no}</span>
          <span>Stock Received</span>
        </div>

        <div className="grn-amount">
          <strong>
            Rs. {money(receipt.received_amount)}
          </strong>

          <span>
            {new Date(
              String(receipt.received_date).replace(" ", "T")
            ).toLocaleDateString("en-GB")}
          </span>

          <span>
            {new Date(
              String(receipt.received_date).replace(" ", "T")
            ).toLocaleTimeString("en-GB", {
              hour: "2-digit",
              minute: "2-digit",
              hour12: true,
            })}
          </span>
        </div>
      </article>
    ))
  )}

</aside>

        </section>
      </main>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <section
            className="supplier-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-supplier-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-heading">
              <h2 id="add-supplier-title">Add Supplier</h2>

              <button
                type="button"
                aria-label="Close dialog"
                onClick={() => setShowModal(false)}
              >
                ×
              </button>
            </div>
            
{showAllReceipts && (
  <div
    className="modal-overlay"
    onClick={() => setShowAllReceipts(false)}
  >
    <section
      className="supplier-modal stock-receipts-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="all-stock-receipts-title"
      onClick={(e) => e.stopPropagation()}
    >

      <div className="modal-heading">
        <div>
          <h2 id="all-stock-receipts-title">
            All Stock Receipts
          </h2>

          <p>Complete received stock history</p>
        </div>

        <button
          type="button"
          aria-label="Close dialog"
          onClick={() => setShowAllReceipts(false)}
        >
          ×
        </button>
      </div>

      {allReceiptsLoading ? (
        <p className="notification-empty">
          Loading stock receipts...
        </p>
      ) : allReceipts.length === 0 ? (
        <p className="notification-empty">
          No stock receipts found.
        </p>
      ) : (
        <div className="stock-receipts-table-wrap">

          <table className="supplier-table stock-receipts-table">
            <thead>
              <tr>
                <th>PO Number</th>
                <th>Supplier</th>
                <th>Received Amount</th>
                <th>Received Date</th>
              </tr>
            </thead>

            <tbody>
              {allReceipts.map((receipt) => (
                <tr key={receipt.purchase_order_id}>
                  <td>
                    <strong>{receipt.order_no}</strong>
                  </td>

                  <td>{receipt.supplier_name}</td>

                  <td>
                    <strong>
                      Rs. {money(receipt.received_amount)}
                    </strong>
                  </td>

                  <td>
                    {new Date(
                      String(receipt.received_date).replace(" ", "T")
                    ).toLocaleString("en-GB")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

        </div>
      )}

      <div className="modal-actions">
        <button
          type="button"
          className="cancel-button"
          onClick={() => setShowAllReceipts(false)}
        >
          Close
        </button>
      </div>

    </section>
  </div>
)}

            <form onSubmit={addSupplier}>
              <label>
                Company name *
                <input
                  required
                  value={newSupplier.company}
                  onChange={(e) =>
                    setNewSupplier({
                      ...newSupplier,
                      company: e.target.value,
                    })
                  }
                  placeholder="Enter company name"
                />
              </label>

              <label>
                Contact person *
                <input
                  required
                  value={newSupplier.contact}
                  onChange={(e) =>
                    setNewSupplier({
                      ...newSupplier,
                      contact: e.target.value,
                    })
                  }
                  placeholder="Enter contact person"
                />
              </label>

              <label>
                Phone number
                <input
                  value={newSupplier.phone}
                  onChange={(e) =>
                    setNewSupplier({
                      ...newSupplier,
                      phone: e.target.value,
                    })
                  }
                  placeholder="Enter phone number"
                />
              </label>

              <label>
                Email address
                <input
                  type="email"
                  value={newSupplier.email}
                  onChange={(e) =>
                    setNewSupplier({
                      ...newSupplier,
                      email: e.target.value,
                    })
                  }
                  placeholder="Enter email"
                />
              </label>

              <label>
                Outstanding Balance (Rs.)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={newSupplier.balance}
                  onChange={(e) =>
                    setNewSupplier({
                      ...newSupplier,
                      balance: e.target.value,
                    })
                  }
                />
              </label>

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="add-button">
                  Save Supplier
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {showPaymentModal && selectedSupplier && (
  <div
    className="modal-overlay"
    onClick={() => setShowPaymentModal(false)}
  >
    <section
      className="supplier-modal"
      role="dialog"
      aria-modal="true"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="modal-heading">
        <h2>Record Supplier Payment</h2>

        <button
          type="button"
          onClick={() => setShowPaymentModal(false)}
        >
          ×
        </button>
      </div>

      <form onSubmit={recordPayment}>
        <label>
          Supplier Name
          <input
            value={selectedSupplier.company}
            readOnly
          />
        </label>

        <label>
          Outstanding Balance (Rs.)
          <input
            value={money(selectedSupplier.balance)}
            readOnly
          />
        </label>

        <label>
          Payment Amount (Rs.)
          <input
            type="number"
            min="0.01"
            max={selectedSupplier.balance}
            step="0.01"
            required
            value={paymentForm.amount}
            onChange={(e) =>
              setPaymentForm({
                ...paymentForm,
                amount: e.target.value,
              })
            }
            placeholder="Enter payment amount"
          />
        </label>

        <label>
          Payment Date
          <input
            type="date"
            required
            value={paymentForm.payment_date}
            onChange={(e) =>
              setPaymentForm({
                ...paymentForm,
                payment_date: e.target.value,
              })
            }
          />
        </label>

        <label>
          Payment Method
          <select
            value={paymentForm.payment_method}
            onChange={(e) =>
              setPaymentForm({
                ...paymentForm,
                payment_method: e.target.value,
              })
            }
          >
            <option value="Cash">Cash</option>
            <option value="Bank Transfer">Bank Transfer</option>
            <option value="Cheque">Cheque</option>
          </select>
        </label>

        <label>
          Reference Number (Optional)
          <input
            value={paymentForm.reference_number}
            onChange={(e) =>
              setPaymentForm({
                ...paymentForm,
                reference_number: e.target.value,
              })
            }
            placeholder="Enter reference number"
          />
        </label>

        <div className="modal-actions">
          <button
            type="button"
            className="cancel-button"
            onClick={() => setShowPaymentModal(false)}
          >
            Cancel
          </button>

          <button
  type="submit"
  className="add-button"
  disabled={paymentLoading}
>
  {paymentLoading ? "Saving..." : "Save Payment"}
</button>
        </div>
      </form>
    </section>
  </div>
)}


{showStatusModal && selectedSupplier && (
  <div
    className="modal-overlay"
    onClick={() => setShowStatusModal(false)}
  >
    <section
      className="supplier-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="manage-status-title"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="modal-heading">
        <h2 id="manage-status-title">Manage Supplier Status</h2>

        <button
          type="button"
          onClick={() => setShowStatusModal(false)}
        >
          ×
        </button>
      </div>

      <div className="supplier-status-form">

        <label>
          Supplier Details
          <input
            value={selectedSupplier.company}
            readOnly
          />
        </label>

        <div className="status-current-field">
          <span>Current Status</span>

          <span
            className={`status-pill ${
              selectedSupplier.status === "Active" ? "active" : "hold"
            }`}
          >
            {selectedSupplier.status || "Active"}
          </span>
        </div>

        <div className="supplier-status-options">
          <p>Change Supplier Status</p>

          <label>
            <input
              type="radio"
              name="supplier-status"
              value="Active"
              checked={newStatus === "Active"}
              onChange={(e) => setNewStatus(e.target.value)}
            />
            Active
          </label>

          <label>
            <input
              type="radio"
              name="supplier-status"
              value="On hold"
              checked={newStatus === "On hold"}
              onChange={(e) => setNewStatus(e.target.value)}
            />
            On Hold
          </label>
        </div>

        {newStatus === "On hold" && (
          <p className="status-help-text">
            This supplier will not be available for new purchase orders
            until reactivated.
          </p>
        )}

        <div className="modal-actions">
          <button
            type="button"
            className="cancel-button"
            onClick={() => setShowStatusModal(false)}
          >
            Cancel
          </button>

          <button
  type="button"
  className="add-button"
  onClick={saveSupplierStatus}
  disabled={statusLoading || newStatus === selectedSupplier.status}
>
  {statusLoading ? "Saving..." : "Save Changes"}
</button>
        </div>

      </div>
    </section>
  </div>
)}
    </div>
  );
}

