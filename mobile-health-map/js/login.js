// Prototype only: there's no real authentication yet.
// Pressing Enter in the form or clicking the SSO button goes to the dashboard.
const loginForm = document.getElementById("login-form");
const ssoBtn = document.getElementById("sso-btn");

if (loginForm) {
  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    window.location.href = "dashboard.html";
  });
}

if (ssoBtn) {
  ssoBtn.addEventListener("click", () => {
    window.location.href = "dashboard.html";
  });
}