import logo from "./images/logo.png";
import harvardMed from "./images/harvard-med.png";

// Prototype only: there's no real authentication yet. Submitting the form
// (Enter key) or clicking the SSO button goes straight to the dashboard.
export default function Login({ onLogin }) {
  function handleSubmit(e) {
    e.preventDefault();
    onLogin();
  }

  return (
    <div className="login-page">
      {/* Decorative arcs behind the card */}
      <svg
        className="bg-arcs"
        viewBox="0 0 1110 782"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        {/* top-right rings */}
        <circle cx="835" cy="206" r="168" fill="none" stroke="#99112D" strokeWidth="20" />
        <circle cx="835" cy="206" r="129" fill="none" stroke="#184D65" strokeWidth="22" />
        {/* left arcs */}
        <circle cx="185" cy="871" r="455" fill="none" stroke="#184D65" strokeWidth="28" />
        <circle cx="185" cy="871" r="396" fill="none" stroke="#99112D" strokeWidth="20" />
        {/* bottom arcs */}
        <path d="M450 630 C472 700, 478 745, 470 800" fill="none" stroke="#99112D" strokeWidth="24" />
        <path d="M508 630 C530 700, 538 745, 528 800" fill="none" stroke="#184D65" strokeWidth="30" />
      </svg>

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

        <form className="login-form" onSubmit={handleSubmit} autoComplete="on">
          <label htmlFor="username">Username/Email</label>
          <input
            className="login-input"
            type="text"
            id="username"
            name="username"
            autoComplete="username"
          />

          <div className="pw-row">
            <label htmlFor="password">Password</label>
            <button type="button" className="forgot">
              forgot?
            </button>
          </div>
          <input
            className="login-input"
            type="password"
            id="password"
            name="password"
            autoComplete="current-password"
          />

          {/* invisible, lets the Enter key submit the form */}
          <button type="submit" className="sr-only">
            Log in
          </button>
        </form>

        <div className="or">or</div>

        <button type="button" className="sso-btn" onClick={onLogin}>
          <img src={harvardMed} alt="" />
          <span>Harvard Med SSO</span>
        </button>
      </main>
    </div>
  );
}
