import { useState } from "react";
import { supabase } from "../supabaseClient";
import { isApiConfigured } from "../forms/formsService";
import logo from "./images/logo.png";
import harvardShield from "./images/harvard-med.png";

// Brand rings in two corners of the page (decorative). Sized in CSS so they
// sit the same way at any window shape.
function LoginArcs() {
  return (
    <>
      <svg
        className="login-arcs login-arcs-top"
        viewBox="0 0 360 360"
        aria-hidden="true"
      >
        <circle cx="180" cy="180" r="168" fill="none" stroke="#99112D" strokeWidth="20" />
        <circle cx="180" cy="180" r="129" fill="none" stroke="#184D65" strokeWidth="22" />
      </svg>
      <svg
        className="login-arcs login-arcs-bottom"
        viewBox="0 0 940 940"
        aria-hidden="true"
      >
        <circle cx="470" cy="470" r="455" fill="none" stroke="#184D65" strokeWidth="28" />
        <circle cx="470" cy="470" r="396" fill="none" stroke="#99112D" strokeWidth="20" />
      </svg>
    </>
  );
}

// Signs in with a Supabase email and password, then calls onLogin(session).
// In demo mode (no Supabase settings) any email and password, or the SSO
// button, goes straight to the dashboard and onLogin() gets no session.
export default function Login({ onLogin }) {
  const [showResetHelp, setShowResetHelp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    if (!isApiConfigured) {
      onLogin();
      return;
    }
    setBusy(true);
    setError("");
    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setBusy(false);
    if (signInError) {
      setError(
        signInError.status === 400
          ? "That email and password don't match. Try again."
          : "Couldn't sign in: " + signInError.message
      );
      return;
    }
    onLogin(data.session);
  }

  return (
    <div className="login-page">
      <LoginArcs />

      <main className="login-card">
        <div className="login-brand">
          <img className="login-logo" src={logo} alt="Mobile Health Map" />
          <span className="login-divider" aria-hidden="true" />
          <span className="login-title">
            Referral
            <br />
            Dashboard
          </span>
        </div>

        <h1 className="login-heading">Sign in</h1>

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="login-field">
            <label htmlFor="email">Email</label>
            <input
              className="login-input"
              type="email"
              id="email"
              name="email"
              autoComplete="username"
              autoFocus
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="login-field">
            <div className="login-label-row">
              <label htmlFor="password">Password</label>
              <button
                type="button"
                className="login-link"
                aria-expanded={showResetHelp}
                onClick={() => setShowResetHelp((shown) => !shown)}
              >
                Forgot password?
              </button>
            </div>
            <input
              className="login-input"
              type="password"
              id="password"
              name="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {showResetHelp && (
              <p className="login-help" role="status">
                Ask your Mobile Health Map administrator to reset your
                password.
              </p>
            )}
          </div>

          {error && (
            <p className="login-help login-error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="login-submit" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <div className="login-or">or</div>

        <button
          type="button"
          className="sso-btn"
          onClick={() => onLogin()}
          disabled={isApiConfigured}
        >
          <img className="sso-shield" src={harvardShield} alt="" />
          {isApiConfigured
            ? "Harvard Med SSO (coming soon)"
            : "Sign in with Harvard Med SSO"}
        </button>
      </main>
    </div>
  );
}
