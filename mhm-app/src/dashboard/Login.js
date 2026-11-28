import { useState } from "react";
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

// Prototype only: there's no real authentication yet. Any username and
// password, or the SSO button, goes straight to the dashboard.
export default function Login({ onLogin }) {
  const [showResetHelp, setShowResetHelp] = useState(false);

  function handleSubmit(e) {
    e.preventDefault();
    onLogin();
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
            <label htmlFor="username">Username or email</label>
            <input
              className="login-input"
              type="text"
              id="username"
              name="username"
              autoComplete="username"
              autoFocus
              required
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
            />
            {showResetHelp && (
              <p className="login-help" role="status">
                Ask your Mobile Health Map administrator to reset your
                password, or sign in with Harvard Med SSO below.
              </p>
            )}
          </div>

          <button type="submit" className="login-submit">
            Sign in
          </button>
        </form>

        <div className="login-or">or</div>

        <button type="button" className="sso-btn" onClick={onLogin}>
          <img className="sso-shield" src={harvardShield} alt="" />
          Sign in with Harvard Med SSO
        </button>
      </main>
    </div>
  );
}
