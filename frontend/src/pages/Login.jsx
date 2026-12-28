
import { useState } from "react";

import {
  Navigate,
  useNavigate
} from "react-router-dom";

import {
  Eye,
  EyeOff,
  LogIn,
  PlayCircle,
  ShieldCheck
} from "lucide-react";

import AuthLayout from "../components/AuthLayout";

import { useAuth } from "../context/AuthContext";


export default function Login() {

  const {
    login,
    loginDemo,
    user,
    loading
  } = useAuth();

  const navigate = useNavigate();

  const [username, setUsername] = useState("");

  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [submitting, setSubmitting] =
    useState(false);

  const [error, setError] = useState("");


  async function handleSubmit(event) {

    event.preventDefault();

    setError("");

    setSubmitting(true);

    try {

      await login(username, password);

      navigate("/", { replace: true });

    } catch (err) {

      const detail = err.response?.data?.detail;

      setError(

        typeof detail === "string"

          ? detail

          : "Unable to sign in. Please try again."

      );

    } finally {

      setSubmitting(false);

    }

  }


  function handleDemoLogin() {

    setError("");

    setSubmitting(true);

    try {

      loginDemo();

      navigate("/", { replace: true });

    } catch {

      setError(
        "Unable to start demo mode. Please try again."
      );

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

        <h1>Welcome back</h1>

        <p>
          Sign in to your Inventra AI account.
        </p>

      </div>


      {error && (

        <div className="error-message" role="alert">

          {error}

        </div>

      )}


      <form onSubmit={handleSubmit}>

        <div className="form-group">

          <label htmlFor="login-username">
            Username
          </label>

          <input
            id="login-username"
            type="text"
            placeholder="Enter your username"
            value={username}
            onChange={event =>
              setUsername(event.target.value)
            }
            autoComplete="username"
            maxLength={50}
            required
          />

        </div>


        <div className="form-group">

          <label htmlFor="login-password">
            Password
          </label>

          <div className="password-input">

            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              value={password}
              onChange={event =>
                setPassword(event.target.value)
              }
              autoComplete="current-password"
              maxLength={128}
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

        </div>


        <button
          className="primary-button auth-submit"
          type="submit"
          disabled={submitting}
        >

          <LogIn size={19} />

          {submitting
            ? "Signing in..."
            : "Sign In"
          }

        </button>

      </form>


      {/* Interactive demo access */}

      <div className="demo-divider">
        <span>or</span>
      </div>


      <button
        className="demo-login-button"
        type="button"
        onClick={handleDemoLogin}
        disabled={submitting}
      >

        <PlayCircle size={20} />

        Try Live Demo

      </button>


      <div className="demo-login-info">

        <ShieldCheck size={17} />

        <p>
          No account required. Explore all supported
          demo features using temporary inventory data.
          Your changes will not affect the live database.
        </p>

      </div>


      <p className="auth-switch">
        Need an account? Contact your administrator.
      </p>

    </AuthLayout>

  );

}
