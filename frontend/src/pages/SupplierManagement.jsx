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
  Filter,
  Plus,
  FileText,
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
    showNotice("Supplier added successfully!");
  } catch (error) {
    console.error("Error adding supplier:", error);
    showNotice(error.message || "Unable to add supplier.");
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
          <p>Manage your suppliers and keep track of their contact details and payment information.</p>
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
            onClick={() => showNotice("You have 4 notifications.")}
          >
            <Bell size={19} />
            <span>4</span>
          </button>

          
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
                    </tr>
                  ))}

                  {visibleSuppliers.length === 0 && (
                    <tr>
                      <td colSpan="4" className="empty-row">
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
    onClick={() =>
      showNotice("All stock receipts view is not connected yet.")
    }
  >
    View All
  </button>
</div>


            {[1, 2, 3].map((item) => (
              <article className="grn-card" key={item}>
                <div className={`grn-icon grn-${item}`}>
                  <FileText size={20} />
                </div>

                <div className="grn-name">
                  <strong>Name 123</strong>
                  <span>sri lanka</span>
                  <span>PLC</span>
                </div>

                <div className="grn-amount">
                  <strong>Rs. 400.00</strong>
                  <span>Today, 10.45</span>
                  <span>AM</span>
                </div>
              </article>
            ))}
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
    </div>
  );
}