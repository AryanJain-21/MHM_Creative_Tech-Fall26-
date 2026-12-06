import logo from "./images/logo.png";
import { ProfileIcon } from "./icons";

export default function SiteHeader({ userName, onHome, onSignOut }) {
  return (
    <header className="site-header">
      <button className="brand" onClick={onHome}>
        <img className="logo" src={logo} alt="Mobile Health Map" />
        <span className="brand-divider" aria-hidden="true" />
        <span className="brand-title">
          Referral
          <br />
          Dashboard
        </span>
      </button>
      <div className="account">
        <ProfileIcon className="profile-icon" label={"Account: " + userName} />
        {onSignOut && (
          <button type="button" className="sign-out-btn" onClick={onSignOut}>
            Sign out
          </button>
        )}
      </div>
    </header>
  );
}
