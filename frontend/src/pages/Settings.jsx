
import { useEffect, useState } from "react";
import {
  Settings as SettingsIcon,
  Database,
  Server,
  Save,
  RefreshCw,
  Info,
  RotateCcw,
} from "lucide-react";

import api from "../services/api";

const defaultSettings = {
  businessName: "Inventra AI",
  defaultReorderLevel: 10,
  defaultReportPeriod: "all",
};

function readSettings() {
  try {
    const saved = localStorage.getItem("inventra_settings");

    return saved
      ? { ...defaultSettings, ...JSON.parse(saved) }
      : { ...defaultSettings };
  } catch {
    return { ...defaultSettings };
  }
}

export default function Settings() {
  const [settings, setSettings] = useState(readSettings);
  const [connection, setConnection] = useState("Checking");
  const [checking, setChecking] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  async function checkConnection() {
    setChecking(true);
    setConnection("Checking");

    try {
      await api.get("/statistics");
      setConnection("Connected");
    } catch {
      setConnection("Disconnected");
    } finally {
      setChecking(false);
    }
  }

  useEffect(() => {
    checkConnection();
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;

    setSettings((previous) => ({
      ...previous,
      [name]: value,
    }));

    setSuccess("");
    setError("");
  }

  function saveSettings(event) {
    event.preventDefault();
    setSuccess("");
    setError("");

    const reorderLevel = Number(
      settings.defaultReorderLevel
    );

    if (
      !settings.businessName.trim() ||
      !Number.isInteger(reorderLevel) ||
      reorderLevel < 0
    ) {
      setError("Please enter valid settings.");
      return;
    }

    const updatedSettings = {
      ...settings,
      businessName: settings.businessName.trim(),
      defaultReorderLevel: reorderLevel,
    };

    try {
      localStorage.setItem(
        "inventra_settings",
        JSON.stringify(updatedSettings)
      );

      setSettings(updatedSettings);
      setSuccess("Settings saved successfully.");
    } catch {
      setError("Unable to save settings.");
    }
  }

  function resetSettings() {
    try {
      localStorage.removeItem("inventra_settings");
      setSettings({ ...defaultSettings });
      setError("");
      setSuccess("Default settings restored.");
    } catch {
      setError("Unable to reset settings.");
    }
  }

  return (
    <div>
      <header className="page-header">
        <div>
          <h1>Settings</h1>
          <p>
            Manage application preferences and system information.
          </p>
        </div>
      </header>

      {success && (
        <div className="success-message">{success}</div>
      )}

      {error && (
        <div className="error-message">{error}</div>
      )}

      <div className="settings-grid">
        <section className="panel">
          <div className="settings-heading">
            <SettingsIcon size={22} />
            <h3>General Preferences</h3>
          </div>

          <form onSubmit={saveSettings}>
            <div className="form-group">
              <label htmlFor="businessName">
                Business Name
              </label>
              <input
                id="businessName"
                name="businessName"
                value={settings.businessName}
                onChange={handleChange}
                required
                maxLength={100}
              />
            </div>

            <div className="form-group">
              <label htmlFor="defaultReorderLevel">
                Default Reorder Level
              </label>
              <input
                id="defaultReorderLevel"
                type="number"
                name="defaultReorderLevel"
                min="0"
                step="1"
                value={settings.defaultReorderLevel}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="defaultReportPeriod">
                Default Report Period
              </label>
              <select
                id="defaultReportPeriod"
                name="defaultReportPeriod"
                value={settings.defaultReportPeriod}
                onChange={handleChange}
              >
                <option value="all">All Time</option>
                <option value="7">Last 7 Days</option>
                <option value="30">Last 30 Days</option>
                <option value="90">Last 90 Days</option>
              </select>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={resetSettings}
              >
                <RotateCcw size={16} />
                Reset
              </button>

              <button
                type="submit"
                className="primary-button"
              >
                <Save size={16} />
                Save Settings
              </button>
            </div>
          </form>
        </section>

        <section className="panel">
          <div className="settings-heading">
            <Server size={22} />
            <h3>System Status</h3>
          </div>

          <div className="settings-row">
            <span>Backend API</span>
            <span className={
              connection === "Connected"
                ? "status healthy"
                : connection === "Checking"
                  ? "status warning"
                  : "status danger"
            }>
              {connection}
            </span>
          </div>

          <div className="settings-row">
            <span>Frontend</span>
            <span className="status healthy">
              Running
            </span>
          </div>

          <div className="settings-row">
            <span>Database access via API</span>
            <strong>{connection}</strong>
          </div>

          <div className="settings-row">
            <span>API Address</span>
            <strong>127.0.0.1:8000</strong>
          </div>

          <button
            className="secondary-button connection-button"
            onClick={checkConnection}
            disabled={checking}
          >
            <RefreshCw size={16} />
            {checking
              ? "Checking..."
              : "Test Connection"}
          </button>
        </section>

        <section className="panel">
          <div className="settings-heading">
            <Database size={22} />
            <h3>Technology Stack</h3>
          </div>

          {[
            ["Frontend", "React + Vite"],
            ["Backend", "Python + FastAPI"],
            ["Database", "PostgreSQL"],
            ["ORM", "SQLAlchemy"],
            ["Charts", "Recharts"],
            ["Machine Learning", "Planned"],
          ].map(([label, value]) => (
            <div className="settings-row" key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}
        </section>

        <section className="panel">
          <div className="settings-heading">
            <Info size={22} />
            <h3>About Inventra AI</h3>
          </div>

          <div className="settings-row">
            <span>Application</span>
            <strong>Inventra AI</strong>
          </div>

          <div className="settings-row">
            <span>Version</span>
            <strong>1.0.0-dev</strong>
          </div>

          <div className="settings-row">
            <span>Developer</span>
            <strong>Shiv Patel</strong>
          </div>

          <p className="about-description">
            Inventra AI is a smart inventory management
            platform designed to streamline inventory
            operations, monitor sales, identify stock
            shortages, and support future AI-powered
            demand forecasting.
          </p>
        </section>
      </div>
    </div>
  );
}
