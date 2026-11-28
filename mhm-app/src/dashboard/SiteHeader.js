import logo from "./images/logo.png";
import { ProfileIcon } from "./icons";

export default function SiteHeader({ userName, onHome }) {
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
      <ProfileIcon className="profile-icon" label={"Account: " + userName} />
    </header>
  );
}
