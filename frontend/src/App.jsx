import { useState } from "react";
import ResetPassword from "./pages/ResetPassword";
import Dashboard from "./pages/Dashboard";
import Billing from "./pages/Billing";
import ProductManagement from "./pages/ProductManagement";
import Inventory from "./pages/Inventory";
import SupplierManagement from "./pages/SupplierManagement";
import CustomerManagement from "./pages/CustomerManagement";
import SalesHistory from "./pages/SalesHistory";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";
import LoginPage from "./pages/LoginPage";
import PurchaseOrder from "./pages/PurchaseOrder";

import "./App.css";

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentPage, setCurrentPage] = useState("dashboard");

  // Get the current URL path
  const pathname = window.location.pathname.replace(/\/+$/, "") || "/";

  if (pathname === "/reset-password") {
    return <ResetPassword />;
  }

  if (!isLoggedIn) {
    return (
      <LoginPage
        onLogin={() => {
          setCurrentPage("dashboard");
          setIsLoggedIn(true);
        }}
      />
    );
  }

  const pageProps = {
  currentPage,
  onNavigate: (page) => {
    const pageKeyMap = {
  "Purchase Orders": "purchase_orders",
  "sales-history": "sales_history",
};

    setCurrentPage(pageKeyMap[page] || page);
  },
  onLogout: () => {
    setIsLoggedIn(false);
    setCurrentPage("dashboard");
  },
};

  // Application pages
  const pages = {
    dashboard: <Dashboard {...pageProps} />,
    billing: <Billing {...pageProps} />,
    products: <ProductManagement {...pageProps} />,
    inventory: <Inventory {...pageProps} />,
    suppliers: <SupplierManagement {...pageProps} />,
    customers: <CustomerManagement {...pageProps} />,
    sales_history: <SalesHistory {...pageProps} />,
    reports: <Reports {...pageProps} />,
    settings: <Settings {...pageProps} />,
    purchase_orders: <PurchaseOrder {...pageProps} />,
  };

  // Main navigation
  const navigation = [
    ["dashboard", "Dashboard"],
    ["billing", "Billing"],
    ["products", "Products"],
    ["inventory", "Inventory"],
    ["suppliers", "Suppliers"],
    ["customers", "Customer Management"],
    ["sales_history", "Sales History"],
    ["reports", "Reports"],
    ["settings", "Settings"],
    ["purchase_orders", "Purchase Orders"],
  ];

  return (
    <div className="app-container">
      {/* Display the selected page */}
      {pages[currentPage] || pages.dashboard}

      {/* Main navigation */}
      <div className="page-navigation">
        {navigation.map(([page, label]) => (
          <button
            key={page}
            type="button"
            className={currentPage === page ? "active" : ""}
            onClick={() => setCurrentPage(page)}
          >
            {label}
          </button>
        ))}

        {/* Logout button */}
        <button
          type="button"
          onClick={pageProps.onLogout}
        >
          Logout
        </button>
      </div>
    </div>
  );
}

export default App;