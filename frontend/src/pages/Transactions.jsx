
import { useEffect, useState } from "react";

import {
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  Package,
  Search,
  Download,
  RefreshCw,
  ChevronLeft,
  ChevronRight
} from "lucide-react";

import api from "../services/api";


const PAGE_SIZE = 10;
const FETCH_SIZE = 500;

const transactionLabels = {
  INITIAL: "Initial Stock",
  RESTOCK: "Restock",
  ADJUSTMENT: "Adjustment",
  SALE: "Sale"
};


export default function Transactions() {

  const [transactions, setTransactions] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [search, setSearch] = useState("");

  const [typeFilter, setTypeFilter] = useState("all");

  const [page, setPage] = useState(1);


  async function loadTransactions() {

    setLoading(true);
    setError("");

    try {

      const allTransactions = [];

      let offset = 0;

      while (true) {

        const response = await api.get(
          "/transactions",
          {
            params: {
              limit: FETCH_SIZE,
              offset: offset
            }
          }
        );

        allTransactions.push(...response.data);

        if (response.data.length < FETCH_SIZE) {
          break;
        }

        offset += FETCH_SIZE;

      }

      const uniqueTransactions = Array.from(
        new Map(
          allTransactions.map(item => [item.id, item])
        ).values()
      );

      setTransactions(uniqueTransactions);
      setPage(1);

    } catch (err) {

      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : "Unable to load inventory transactions."
      );

    } finally {

      setLoading(false);

    }

  }


  useEffect(() => {

    loadTransactions();

  }, []);


  const filteredTransactions = transactions.filter(
    transaction => {

      const keyword = search.trim().toLowerCase();

      const matchesSearch = [

        transaction.product_name,

        transaction.username,

        transaction.notes || "",

        String(transaction.id),

        transactionLabels[
          transaction.transaction_type
        ] || transaction.transaction_type

      ].some(value =>
        value.toLowerCase().includes(keyword)
      );


      const matchesType =

        typeFilter === "all" ||

        transaction.transaction_type === typeFilter;


      return matchesSearch && matchesType;

    }
  );


  const totalTransactions =
    filteredTransactions.length;


  const unitsAdded = filteredTransactions.reduce(
    (total, transaction) =>
      total + Math.max(0, transaction.quantity_change),
    0
  );


  const unitsRemoved = filteredTransactions.reduce(
    (total, transaction) =>
      total + Math.abs(
        Math.min(0, transaction.quantity_change)
      ),
    0
  );


  const netMovement = unitsAdded - unitsRemoved;


  const totalPages = Math.max(
    1,
    Math.ceil(totalTransactions / PAGE_SIZE)
  );


  const currentPage = Math.min(page, totalPages);


  const startIndex = (currentPage - 1) * PAGE_SIZE;


  const visibleTransactions =
    filteredTransactions.slice(
      startIndex,
      startIndex + PAGE_SIZE
    );


  const stats = [

    {
      label: "Total Transactions",
      value: totalTransactions,
      icon: Activity,
      color: "blue"
    },

    {
      label: "Units Added",
      value: unitsAdded,
      icon: ArrowUpRight,
      color: "green"
    },

    {
      label: "Units Removed",
      value: unitsRemoved,
      icon: ArrowDownRight,
      color: "red"
    },

    {
      label: "Net Stock Movement",
      value: netMovement > 0
        ? `+${netMovement}`
        : netMovement,
      icon: Package,
      color: "purple"
    }

  ];


  function escapeCSV(value) {

    let text = String(value ?? "");

    // Prevent spreadsheet formula injection
    // from user-controlled text fields.

    if (
      typeof value === "string" &&
      /^[\s]*[=+\-@]/.test(text)
    ) {

      text = "'" + text;

    }

    return `"${text.replace(/"/g, '""')}"`;

  }


  function exportCSV() {

    const headers = [

      "Transaction ID",
      "Product",
      "Transaction Type",
      "Quantity Change",
      "Previous Stock",
      "New Stock",
      "Username",
      "Notes",
      "Date"

    ];


    const rows = filteredTransactions.map(
      transaction => [

        transaction.id,

        transaction.product_name,

        transaction.transaction_type,

        transaction.quantity_change,

        transaction.previous_quantity,

        transaction.new_quantity,

        transaction.username,

        transaction.notes,

        transaction.created_at

      ]
    );


    const csv = [headers, ...rows]

      .map(row => row.map(escapeCSV).join(","))

      .join("\r\n");


    const blob = new Blob(
      ["\uFEFF", csv],
      {
        type: "text/csv;charset=utf-8;"
      }
    );


    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download =

      `inventra_transactions_${
        new Date().toISOString().slice(0, 10)
      }.csv`;


    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

  }


  return (

    <>

      <div className="page-header">

        <div>

          <h1>Inventory Transactions</h1>

          <p>
            Track and monitor inventory movements.
          </p>

        </div>


        <div className="transaction-actions">

          <button
            className="secondary-button"
            onClick={loadTransactions}
            disabled={loading}
          >

            <RefreshCw size={18} />

            Refresh

          </button>


          <button
            className="primary-button"
            onClick={exportCSV}
            disabled={
              loading ||
              Boolean(error) ||
              totalTransactions === 0
            }
          >

            <Download size={18} />

            Export CSV

          </button>

        </div>

      </div>


      {error && (

        <div className="error-message" role="alert">

          {error}

        </div>

      )}


      {loading ? (

        <div className="message">

          Loading inventory transactions...

        </div>

      ) : error ? null : (

        <>

          <div className="stats-grid transaction-stats">

            {stats.map(item => {

              const Icon = item.icon;

              return (

                <div
                  className="stat-card"
                  key={item.label}
                >

                  <div className={`stat-icon ${item.color}`}>

                    <Icon size={24} />

                  </div>

                  <div className="stat-info">

                    <p>{item.label}</p>

                    <h2>{item.value}</h2>

                  </div>

                </div>

              );

            })}

          </div>


          <div className="panel">

            <h3>Transaction History</h3>


            <div className="product-toolbar">

              <div className="search-box">

                <Search size={20} />

                <input
                  type="text"
                  placeholder="Search product, user or notes..."
                  aria-label="Search transactions"
                  value={search}
                  onChange={event => {

                    setSearch(event.target.value);

                    setPage(1);

                  }}
                />

              </div>


              <select
                className="filter-select"
                aria-label="Transaction type"
                value={typeFilter}
                onChange={event => {

                  setTypeFilter(event.target.value);

                  setPage(1);

                }}
              >

                <option value="all">All Types</option>

                <option value="INITIAL">
                  Initial Stock
                </option>

                <option value="RESTOCK">
                  Restock
                </option>

                <option value="ADJUSTMENT">
                  Adjustment
                </option>

                <option value="SALE">
                  Sale
                </option>

              </select>


              <button
                className="secondary-button"
                onClick={() => {

                  setSearch("");

                  setTypeFilter("all");

                  setPage(1);

                }}
              >

                Clear Filters

              </button>

            </div>


            <p className="result-count">

              {totalTransactions} matching transactions

            </p>


            {visibleTransactions.length === 0 ? (

              <div className="empty-state">

                <Activity size={48} />

                <h3>No transactions found</h3>

                <p>
                  Inventory movements will appear here
                  when products are created, updated or sold.
                </p>

              </div>

            ) : (

              <div className="table-container">

                <table>

                  <thead>

                    <tr>

                      <th>ID</th>

                      <th>Product</th>

                      <th>Type</th>

                      <th>Change</th>

                      <th>Previous Stock</th>

                      <th>New Stock</th>

                      <th>User</th>

                      <th>Notes</th>

                      <th>Date & Time</th>

                    </tr>

                  </thead>


                  <tbody>

                    {visibleTransactions.map(transaction => (

                      <tr key={transaction.id}>

                        <td>#{transaction.id}</td>


                        <td>

                          <div className="product-name">

                            <Package size={19} />

                            {transaction.product_name}

                          </div>

                        </td>


                        <td>

                          <span
                            className={`transaction-badge transaction-${
                              transaction.transaction_type.toLowerCase()
                            }`}
                          >

                            {transactionLabels[
                              transaction.transaction_type
                            ] || transaction.transaction_type}

                          </span>

                        </td>


                        <td>

                          <span className={

                            transaction.quantity_change > 0

                              ? "quantity-positive"

                              : transaction.quantity_change < 0

                                ? "quantity-negative"

                                : "quantity-neutral"

                          }>

                            {transaction.quantity_change > 0
                              ? "+"
                              : ""}

                            {transaction.quantity_change}

                          </span>

                        </td>


                        <td>{transaction.previous_quantity}</td>

                        <td>{transaction.new_quantity}</td>

                        <td>{transaction.username}</td>

                        <td className="transaction-notes">

                          {transaction.notes || "—"}

                        </td>

                        <td className="transaction-date">

                          {new Date(
                            transaction.created_at
                          ).toLocaleString()}

                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>

            )}


            <div className="pagination">

              <p>

                Showing {

                  totalTransactions === 0

                    ? 0

                    : startIndex + 1

                }–{

                  Math.min(
                    startIndex + PAGE_SIZE,
                    totalTransactions
                  )

                } of {totalTransactions} transactions

              </p>


              <div className="pagination-controls">

                <button
                  className="secondary-button"
                  aria-label="Previous page"
                  disabled={currentPage <= 1}
                  onClick={() =>
                    setPage(currentPage - 1)
                  }
                >

                  <ChevronLeft size={18} />

                </button>


                <span>

                  Page {currentPage} of {totalPages}

                </span>


                <button
                  className="secondary-button"
                  aria-label="Next page"
                  disabled={currentPage >= totalPages}
                  onClick={() =>
                    setPage(currentPage + 1)
                  }
                >

                  <ChevronRight size={18} />

                </button>

              </div>

            </div>

          </div>


          <div className="transaction-history-note">

            <Activity size={20} />

            <p>

              Transaction history includes inventory movements
              recorded since transaction tracking was enabled.
              Statistics and CSV exports reflect the current filters.

            </p>

          </div>

        </>

      )}

    </>

  );

}
