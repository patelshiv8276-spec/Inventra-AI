import { useEffect, useState } from "react";

import {
  Activity,
  Users,
  LogIn,
  PackagePlus,
  Archive,
  RefreshCw,
  ShoppingCart,
  UserPlus,
  Search,
  Download,
  ChevronLeft,
  ChevronRight
} from "lucide-react";

import api from "../services/api";


const PAGE_SIZE = 10;
const FETCH_SIZE = 500;


const actionConfig = {

  LOGIN: {
    label: "Successful Login",
    icon: LogIn,
    color: "green"
  },

  CREATE_PRODUCT: {
    label: "Product Created",
    icon: PackagePlus,
    color: "purple"
  },

  ARCHIVE_PRODUCT: {
    label: "Product Archived",
    icon: Archive,
    color: "red"
  },

  UPDATE_STOCK: {
    label: "Stock Updated",
    icon: RefreshCw,
    color: "orange"
  },

  RECORD_SALE: {
    label: "Sale Recorded",
    icon: ShoppingCart,
    color: "blue"
  },

  CREATE_USER: {
    label: "Staff Account Created",
    icon: UserPlus,
    color: "purple"
  }

};


export default function ActivityLogs() {

  const [logs, setLogs] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [search, setSearch] = useState("");

  const [actionFilter, setActionFilter] = useState("all");

  const [userFilter, setUserFilter] = useState("all");

  const [page, setPage] = useState(1);


  async function loadLogs() {

    setLoading(true);
    setError("");

    try {

      const allLogs = [];

      let offset = 0;

      while (true) {

        const response = await api.get(
          "/activity-logs",
          {
            params: {
              limit: FETCH_SIZE,
              offset: offset
            }
          }
        );

        allLogs.push(...response.data);

        if (response.data.length < FETCH_SIZE) {
          break;
        }

        offset += FETCH_SIZE;

      }


      const uniqueLogs = Array.from(

        new Map(
          allLogs.map(log => [log.id, log])
        ).values()

      );


      setLogs(uniqueLogs);

      setPage(1);

    } catch (err) {

      const detail = err.response?.data?.detail;

      setError(

        typeof detail === "string"

          ? detail

          : "Unable to load activity logs."

      );

    } finally {

      setLoading(false);

    }

  }


  useEffect(() => {

    loadLogs();

  }, []);


  const availableUsers = Array.from(

    new Map(

      logs.map(log => [
        log.user_id,
        log.username
      ])

    ).entries()

  ).sort((a, b) => a[1].localeCompare(b[1]));


  const filteredLogs = logs.filter(log => {

    const keyword = search.trim().toLowerCase();


    const matchesSearch = [

      log.username,

      log.description,

      log.action,

      actionConfig[log.action]?.label || "",

      log.entity_type || "",

      String(log.entity_id ?? "")

    ].some(value =>
      value.toLowerCase().includes(keyword)
    );


    const matchesAction =

      actionFilter === "all" ||

      log.action === actionFilter;


    const matchesUser =

      userFilter === "all" ||

      String(log.user_id) === userFilter;


    return (

      matchesSearch &&

      matchesAction &&

      matchesUser

    );

  });


  const totalActivities = filteredLogs.length;


  const activeUsers = new Set(

    filteredLogs.map(log => log.user_id)

  ).size;


  const loginEvents = filteredLogs.filter(

    log => log.action === "LOGIN"

  ).length;


  const totalPages = Math.max(

    1,

    Math.ceil(totalActivities / PAGE_SIZE)

  );


  const currentPage = Math.min(page, totalPages);


  const startIndex = (currentPage - 1) * PAGE_SIZE;


  const visibleLogs = filteredLogs.slice(

    startIndex,

    startIndex + PAGE_SIZE

  );


  const stats = [

    {
      label: "Total Activities",
      value: totalActivities,
      icon: Activity,
      color: "blue"
    },

    {
      label: "Users with Activity",
      value: activeUsers,
      icon: Users,
      color: "purple"
    },

    {
      label: "Successful Logins",
      value: loginEvents,
      icon: LogIn,
      color: "green"
    }

  ];


  function escapeCSV(value) {

    let text = String(value ?? "");

    // Protect against spreadsheet formula injection.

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

      "Activity ID",

      "User ID",

      "Username",

      "Action",

      "Entity Type",

      "Entity ID",

      "Description",

      "Date"

    ];


    const rows = filteredLogs.map(log => [

      log.id,

      log.user_id,

      log.username,

      log.action,

      log.entity_type,

      log.entity_id,

      log.description,

      log.created_at

    ]);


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

      `inventra_activity_logs_${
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

          <h1>Activity Logs</h1>

          <p>
            Monitor user actions and system activity.
          </p>

        </div>


        <div className="transaction-actions">

          <button
            className="secondary-button"
            onClick={loadLogs}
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
              totalActivities === 0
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

          Loading activity logs...

        </div>

      ) : error ? null : (

        <>

          <div className="stats-grid">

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

            <h3>Activity History</h3>


            <div className="product-toolbar">

              <div className="search-box">

                <Search size={20} />

                <input
                  type="text"
                  placeholder="Search activity..."
                  aria-label="Search activity logs"
                  value={search}
                  onChange={event => {

                    setSearch(event.target.value);

                    setPage(1);

                  }}
                />

              </div>


              <select
                className="filter-select"
                aria-label="Filter by action"
                value={actionFilter}
                onChange={event => {

                  setActionFilter(event.target.value);

                  setPage(1);

                }}
              >

                <option value="all">
                  All Actions
                </option>


                {Object.entries(actionConfig).map(

                  ([value, config]) => (

                    <option
                      key={value}
                      value={value}
                    >

                      {config.label}

                    </option>

                  )

                )}

              </select>


              <select
                className="filter-select"
                aria-label="Filter by user"
                value={userFilter}
                onChange={event => {

                  setUserFilter(event.target.value);

                  setPage(1);

                }}
              >

                <option value="all">
                  All Users
                </option>


                {availableUsers.map(

                  ([id, username]) => (

                    <option key={id} value={id}>

                      {username}

                    </option>

                  )

                )}

              </select>


              <button
                className="secondary-button"
                onClick={() => {

                  setSearch("");

                  setActionFilter("all");

                  setUserFilter("all");

                  setPage(1);

                }}
              >

                Clear Filters

              </button>

            </div>


            <p className="result-count">

              {totalActivities} matching activities

            </p>


            {visibleLogs.length === 0 ? (

              <div className="empty-state">

                <Activity size={48} />

                <h3>No activity found</h3>

                <p>
                  User actions will appear here
                  when recorded by the system.
                </p>

              </div>

            ) : (

              <div className="activity-list">

                {visibleLogs.map(log => {

                  const config =

                    actionConfig[log.action] || {

                      label: log.action,

                      icon: Activity,

                      color: "blue"

                    };


                  const Icon = config.icon;


                  return (

                    <div
                      className="activity-item"
                      key={log.id}
                    >

                      <div
                        className={`activity-icon ${config.color}`}
                      >

                        <Icon size={22} />

                      </div>


                      <div className="activity-content">

                        <div className="activity-heading">

                          <h4>{config.label}</h4>

                          <span className="activity-id">

                            #{log.id}

                          </span>

                        </div>


                        <p>{log.description}</p>


                        <div className="activity-meta">

                          <span>

                            <Users size={14} />

                            {log.username}

                          </span>


                          {log.entity_type && (

                            <span>

                              {log.entity_type}

                              {log.entity_id !== null
                                ? ` #${log.entity_id}`
                                : ""}

                            </span>

                          )}

                        </div>

                      </div>


                      <div className="activity-time">

                        {new Date(
                          log.created_at
                        ).toLocaleDateString()}

                        <span>

                          {new Date(
                            log.created_at
                          ).toLocaleTimeString()}

                        </span>

                      </div>

                    </div>

                  );

                })}

              </div>

            )}


            <div className="pagination">

              <p>

                Showing {

                  totalActivities === 0

                    ? 0

                    : startIndex + 1

                }–{

                  Math.min(

                    startIndex + PAGE_SIZE,

                    totalActivities

                  )

                } of {totalActivities} activities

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

              Activity logs record supported successful user
              actions since activity tracking was enabled.
              Statistics and exports reflect the current filters.
              Only administrators can access this page.

            </p>

          </div>

        </>

      )}

    </>

  );

}