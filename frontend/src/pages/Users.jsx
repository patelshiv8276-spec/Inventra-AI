
import { useEffect, useState } from "react";

import {
  Users as UsersIcon,
  ShieldCheck,
  UserCircle,
  UserPlus,
  X
} from "lucide-react";

import api from "../services/api";


const emptyForm = {
  username: "",
  email: "",
  password: ""
};


export default function Users() {

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);

  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");


  async function loadUsers() {

    try {

      const response = await api.get("/users");

      setUsers(response.data);

    } catch {

      setError("Unable to load users.");

    } finally {

      setLoading(false);

    }

  }


  useEffect(() => {

    loadUsers();

  }, []);


  function openModal() {

    setForm({ ...emptyForm });
    setError("");
    setSuccess("");
    setShowModal(true);

  }


  function handleChange(event) {

    const { name, value } = event.target;

    setForm(previous => ({
      ...previous,
      [name]: value
    }));

  }


  async function handleSubmit(event) {

    event.preventDefault();

    setSaving(true);
    setError("");
    setSuccess("");

    try {

      await api.post("/users", form);

      setShowModal(false);
      setForm({ ...emptyForm });

      setSuccess("Staff account created successfully.");

      await loadUsers();

    } catch (err) {

      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : Array.isArray(detail)
            ? detail.map(item => item.msg).join(" ")
            : "Unable to create staff account."
      );

    } finally {

      setSaving(false);

    }

  }


  const adminCount = users.filter(
    user => user.role === "admin"
  ).length;

  const staffCount = users.filter(
    user => user.role === "staff"
  ).length;


  if (loading) {

    return (
      <div className="message">
        Loading users...
      </div>
    );

  }


  return (

    <>

      <div className="page-header">

        <div>
          <h1>User Management</h1>
          <p>Manage administrator and staff accounts.</p>
        </div>

        <button
          className="primary-button"
          onClick={openModal}
        >
          <UserPlus size={19} />
          Add Staff
        </button>

      </div>


      {success && (
        <div className="success-message">
          {success}
        </div>
      )}

      {error && !showModal && (
        <div className="error-message">
          {error}
        </div>
      )}


      <div className="stats-grid">

        {[
          {
            icon: UsersIcon,
            label: "Total Users",
            value: users.length,
            color: "blue"
          },
          {
            icon: ShieldCheck,
            label: "Administrators",
            value: adminCount,
            color: "purple"
          },
          {
            icon: UserCircle,
            label: "Staff Members",
            value: staffCount,
            color: "green"
          }
        ].map(item => {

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

        <h3>Registered Users</h3>

        <div className="table-container">

          <table>

            <thead>
              <tr>
                <th>ID</th>
                <th>Username</th>
                <th>Email</th>
                <th>Role</th>
                <th>Created At</th>
              </tr>
            </thead>

            <tbody>

              {users.map(user => (

                <tr key={user.id}>

                  <td>{user.id}</td>

                  <td>

                    <div className="product-name">
                      <UserCircle size={23} />
                      {user.username}
                    </div>

                  </td>

                  <td>{user.email}</td>

                  <td>

                    <span className={`role-badge ${
                      user.role === "admin"
                        ? "role-admin"
                        : "role-staff"
                    }`}>

                      {user.role}

                    </span>

                  </td>

                  <td>

                    {new Date(
                      user.created_at
                    ).toLocaleDateString()}

                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        </div>

      </div>


      {showModal && (

        <div className="modal-overlay">

          <div className="modal">

            <div className="modal-header">

              <h2>Create Staff Account</h2>

              <button
                className="icon-button"
                disabled={saving}
                onClick={() => {
                  setShowModal(false);
                  setForm({ ...emptyForm });
                  setError("");
                }}
              >
                <X size={22} />
              </button>

            </div>


            {error && (
              <div className="error-message">
                {error}
              </div>
            )}


            <form onSubmit={handleSubmit}>

              <div className="form-group">

                <label>Username</label>

                <input
                  name="username"
                  value={form.username}
                  onChange={handleChange}
                  minLength={3}
                  maxLength={50}
                  pattern="[a-zA-Z0-9_]+"
                  required
                />

              </div>


              <div className="form-group">

                <label>Email</label>

                <input
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  maxLength={255}
                  required
                />

              </div>


              <div className="form-group">

                <label>Password</label>

                <input
                  name="password"
                  type="password"
                  value={form.password}
                  onChange={handleChange}
                  minLength={12}
                  maxLength={128}
                  autoComplete="new-password"
                  required
                />

                <small className="password-hint">
                  Minimum 12 characters.
                </small>

              </div>


              <div className="form-group">

                <label>Role</label>

                <input value="Staff" disabled />

              </div>


              <div className="modal-actions">

                <button
                  type="button"
                  className="secondary-button"
                  disabled={saving}
                  onClick={() => {
                    setShowModal(false);
                    setForm({ ...emptyForm });
                    setError("");
                  }}
                >
                  Cancel
                </button>

                <button
                  className="primary-button"
                  type="submit"
                  disabled={saving}
                >

                  {saving
                    ? "Creating..."
                    : "Create Staff"}

                </button>

              </div>

            </form>

          </div>

        </div>

      )}

    </>

  );

}
