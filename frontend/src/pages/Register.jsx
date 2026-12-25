
import { useState } from "react";

import {
  Link,
  Navigate,
  useNavigate
} from "react-router-dom";

import {
  UserPlus,
  Eye,
  EyeOff
} from "lucide-react";

import AuthLayout from "../components/AuthLayout";

import { useAuth } from "../context/AuthContext";


export default function Register() {

  const { register, user, loading } = useAuth();

  const navigate = useNavigate();

  const [form, setForm] = useState({

    username: "",

    email: "",

    password: "",

    confirmPassword: ""

  });

  const [showPassword, setShowPassword] =
    useState(false);

  const [submitting, setSubmitting] =
    useState(false);

  const [error, setError] = useState("");


  function handleChange(event) {

    const { name, value } = event.target;

    setForm(previous => ({

      ...previous,

      [name]: value

    }));

  }


  async function handleSubmit(event) {

    event.preventDefault();

    setError("");


    if (form.password.length < 12) {

      setError(
        "Password must contain at least 12 characters."
      );

      return;

    }


    if (form.password !== form.confirmPassword) {

      setError("Passwords do not match.");

      return;

    }


    setSubmitting(true);


    try {

      await register({

        username: form.username,

        email: form.email,

        password: form.password

      });

      navigate("/login", { replace: true });

    } catch (err) {

      const detail = err.response?.data?.detail;

      if (typeof detail === "string") {

        setError(detail);

      } else if (Array.isArray(detail)) {

        setError(
          detail.map(item => item.msg).join(" ")
        );

      } else {

        setError(
          "Unable to create account. Please try again."
        );

      }

    } finally {

      setSubmitting(false);

    }

  }


  if (loading) {

    return (
      <div className="message">
        Loading...
      </div>
    );

  }


  if (user) {

    return <Navigate to="/" replace />;

  }


  return (

    <AuthLayout>

      <div className="auth-heading">

        <h1>Create an account</h1>

        <p>
          Get started with Inventra AI.
        </p>

      </div>


      {error && (

        <div className="error-message" role="alert">

          {error}

        </div>

      )}


      <form onSubmit={handleSubmit}>

        <div className="form-group">

          <label htmlFor="register-username">
            Username
          </label>

          <input
            id="register-username"
            name="username"
            type="text"
            placeholder="Choose a username"
            value={form.username}
            onChange={handleChange}
            minLength={3}
            maxLength={50}
            pattern="[a-zA-Z0-9_]+"
            autoComplete="username"
            required
          />

        </div>


        <div className="form-group">

          <label htmlFor="register-email">
            Email Address
          </label>

          <input
            id="register-email"
            name="email"
            type="email"
            placeholder="Enter your email"
            value={form.email}
            onChange={handleChange}
            maxLength={255}
            autoComplete="email"
            required
          />

        </div>


        <div className="form-group">

          <label htmlFor="register-password">
            Password
          </label>

          <div className="password-input">

            <input
              id="register-password"
              name="password"
              type={showPassword ? "text" : "password"}
              placeholder="Create a password"
              value={form.password}
              onChange={handleChange}
              minLength={12}
              maxLength={128}
              autoComplete="new-password"
              required
            />

            <button
              type="button"
              aria-label={
                showPassword
                  ? "Hide password"
                  : "Show password"
              }
              onClick={() =>
                setShowPassword(!showPassword)
              }
            >

              {showPassword
                ? <EyeOff size={19} />
                : <Eye size={19} />
              }

            </button>

          </div>

          <small className="password-hint">
            Use at least 12 characters.
          </small>

        </div>


        <div className="form-group">

          <label htmlFor="confirm-password">
            Confirm Password
          </label>

          <input
            id="confirm-password"
            name="confirmPassword"
            type={showPassword ? "text" : "password"}
            placeholder="Confirm your password"
            value={form.confirmPassword}
            onChange={handleChange}
            minLength={12}
            maxLength={128}
            autoComplete="new-password"
            required
          />

        </div>


        <button
          className="primary-button auth-submit"
          type="submit"
          disabled={submitting}
        >

          <UserPlus size={19} />

          {submitting
            ? "Creating account..."
            : "Create Account"
          }

        </button>

      </form>


      <p className="auth-switch">

        Already have an account?

        {" "}

        <Link to="/login">
          Sign in
        </Link>

      </p>

    </AuthLayout>

  );

}
