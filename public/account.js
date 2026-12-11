const tabs = document.querySelectorAll(".account-tab");
const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const verificationPanel = document.getElementById("verificationPanel");
const notice = document.getElementById("notice");

function showTab(tab) {
  loginForm.classList.toggle("hidden", tab !== "login");
  registerForm.classList.toggle("hidden", tab !== "register");
  verificationPanel.classList.add("hidden");
  tabs.forEach(button => button.classList.toggle("active", button.dataset.tab === tab));
}
tabs.forEach(button => button.addEventListener("click", () => showTab(button.dataset.tab)));

function showUnavailable(event) {
  event.preventDefault();
  notice.textContent = "Account security is not connected yet. No account has been created and no password or verification code has been sent. Please check back after the authentication service is configured.";
  notice.scrollIntoView({ behavior: "smooth", block: "nearest" });
}
loginForm.addEventListener("submit", showUnavailable);
registerForm.addEventListener("submit", event => {
  event.preventDefault();
  const password = document.getElementById("registerPassword").value;
  const confirm = document.getElementById("confirmPassword").value;
  if (password !== confirm) {
    notice.textContent = "The passwords do not match. Please check them and try again.";
    return;
  }
  showUnavailable(event);
});
document.getElementById("year").textContent = new Date().getFullYear();