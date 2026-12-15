const tabs = document.querySelectorAll(".account-tab");
const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const resetForm = document.getElementById("resetForm");
const notice = document.getElementById("notice");
const params = new URLSearchParams(window.location.search);
const plan = (params.get("plan") || "").toLowerCase();
let supabase;
let authReady = false;

function showTab(tab) {
  loginForm.classList.toggle("hidden", tab !== "login");
  registerForm.classList.toggle("hidden", tab !== "register");
  resetForm.classList.add("hidden");
  tabs.forEach(button => {
    const active = button.dataset.tab === tab;
    button.classList.toggle("active", active);
    button.setAttribute("aria-selected", String(active));
  });
}
function showMessage(message, type = "info") {
  notice.textContent = message;
  notice.dataset.type = type;
  notice.scrollIntoView({ behavior: "auto", block: "nearest" });
}
function setBusy(button, busy, label) {
  button.disabled = busy;
  if (label) button.textContent = busy ? label : button.dataset.originalLabel || button.textContent;
}
tabs.forEach(button => button.addEventListener("click", () => showTab(button.dataset.tab)));
document.getElementById("year").textContent = new Date().getFullYear();

document.querySelectorAll("[data-toggle]").forEach(button => {
  button.addEventListener("click", () => {
    const field = document.getElementById(button.dataset.toggle);
    const show = field.type === "password";
    field.type = show ? "text" : "password";
    button.textContent = show ? "Hide" : "Show";
    button.setAttribute("aria-label", (show ? "Hide " : "Show ") + "password");
  });
});

const planNames = {free:"Free",starter:"Starter",business:"Business",pro:"Pro"};
if (planNames[plan]) {
  const planNotice = document.getElementById("planNotice");
  planNotice.textContent = "You selected the " + planNames[plan] + " plan. Paid plans are not accepting payments yet; creating an account does not charge you.";
  planNotice.classList.remove("hidden");
}

const passwordField = document.getElementById("registerPassword");
passwordField.addEventListener("input", () => {
  const value = passwordField.value;
  let score = 0;
  if (value.length >= 12) score++;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score++;
  if (/\d/.test(value)) score++;
  if (/[^A-Za-z0-9]/.test(value)) score++;
  const labels = ["Weak","Fair","Good","Strong"];
  document.getElementById("passwordStrength").textContent = value ? "Password strength: " + labels[Math.max(0,score-1)] : "Password strength: not entered";
  document.getElementById("strengthBar").style.width = (score * 25) + "%";
});

async function initialiseAuth() {
  showMessage("Connecting to secure account services...");
  const configResponse = await Promise.race([
    fetch("/api/config", { cache: "no-store" }),
    new Promise((_, reject) => setTimeout(() => reject(new Error("The account service took too long to respond. Please refresh and try again.")), 12000))
  ]);
  if (!configResponse.ok) throw new Error("Account services are temporarily unavailable. Please try again later or contact WhatsApp support.");
  const config = await configResponse.json();
  if (!config.supabaseUrl || !config.supabaseAnonKey || !/^https:\/\//.test(config.supabaseUrl)) {
    throw new Error("Account services are not configured correctly. Please contact support.");
  }
  const module = await Promise.race([
    import("https://esm.sh/@supabase/supabase-js@2"),
    new Promise((_, reject) => setTimeout(() => reject(new Error("The secure sign-in library could not load. Check your connection and refresh.")), 12000))
  ]);
  supabase = module.createClient(config.supabaseUrl, config.supabaseAnonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  authReady = true;
  if (params.get("reset") === "1") { loginForm.classList.add("hidden"); registerForm.classList.add("hidden"); resetForm.classList.remove("hidden"); showMessage("Choose a new password to finish account recovery."); return; }
  if (data.session) { window.location.replace("/dashboard"); return; }
  if (params.get("confirmed") === "1") showMessage("Email confirmation received. You can now sign in.", "success");
  else showMessage("Account services are ready. Sign in or create an account. Email confirmation is required for new registrations.");
}

loginForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (!authReady) return showMessage("Account services are not ready. Please wait a moment and try again.", "error");
  const button = loginForm.querySelector('button[type="submit"]');
  button.disabled = true; button.textContent = "Signing in...";
  try {
    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    if (!data.session) throw new Error("No active session was created. Confirm your email and try again.");
    window.location.assign("/dashboard");
  } catch (error) { showMessage(error.message || "Sign-in failed. Please try again.", "error"); }
  finally { button.disabled = false; button.innerHTML = 'Sign in securely <span aria-hidden="true">→</span>'; }
});

registerForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (!authReady) return showMessage("Account services are not ready. Please wait and try again.", "error");
  const fullName = document.getElementById("fullName").value.trim();
  const email = document.getElementById("registerEmail").value.trim();
  const phoneInput = document.getElementById("phone").value.trim().replace(/[\s()-]/g, "");
  const phone = phoneInput.startsWith("0") ? "+254" + phoneInput.slice(1) : phoneInput;
  const password = document.getElementById("registerPassword").value;
  const confirmPassword = document.getElementById("confirmPassword").value;
  if (!/^\+254[17]\d{8}$/.test(phone)) return showMessage("Enter a valid Kenyan mobile number, for example +254712345678.", "error");
  if (password.length < 12) return showMessage("Use at least 12 characters for your password.", "error");
  if (password !== confirmPassword) return showMessage("The passwords do not match. Please check them.", "error");
  if (!document.querySelector('.terms input[type="checkbox"]').checked) return showMessage("Please agree to the Terms and read the Privacy Notice to continue.", "error");
  const button = registerForm.querySelector('button[type="submit"]');
  button.disabled = true; button.textContent = "Creating account...";
  try {
    const { data, error } = await supabase.auth.signUp({
      email, password,
      options: { emailRedirectTo: window.location.origin + "/account?confirmed=1", data: { full_name: fullName, phone } }
    });
    if (error) throw error;
    if (data.session) { window.location.assign("/dashboard"); return; }
    showMessage("Registration received. Check your email and open the confirmation link before signing in. Check spam if it does not arrive.", "success");
    showTab("login");
    document.getElementById("loginEmail").value = email;
  } catch (error) { showMessage(error.message || "Registration failed. Please try again.", "error"); }
  finally { button.disabled = false; button.innerHTML = 'Create account <span aria-hidden="true">→</span>'; }
});

document.getElementById("forgotPassword").addEventListener("click", async () => {
  if (!authReady) return showMessage("Account services are not ready yet.", "error");
  const email = document.getElementById("loginEmail").value.trim();
  if (!email) return showMessage("Enter your email address above first, then choose Forgot password.", "error");
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + "/account?reset=1" });
    if (error) throw error;
    showMessage("If the email is registered, a password reset link has been sent. Check your inbox and spam folder.", "success");
  } catch (error) { showMessage(error.message || "Could not request a password reset.", "error"); }
});

document.getElementById("resendConfirmation").addEventListener("click", async () => {
  if (!authReady) return showMessage("Account services are not ready yet.", "error");
  const email = document.getElementById("loginEmail").value.trim();
  if (!email) return showMessage("Enter the email address you used to register first.", "error");
  try {
    const { error } = await supabase.auth.resend({ type: "signup", email, options: { emailRedirectTo: window.location.origin + "/account?confirmed=1" } });
    if (error) throw error;
    showMessage("If this account needs confirmation, a new confirmation email has been requested.", "success");
  } catch (error) { showMessage(error.message || "Could not resend confirmation. Check the email address and try again.", "error"); }
});

initialiseAuth().catch(error => {
  console.error("Account page initialisation failed:", error);
  showMessage(error.message || "Account services are unavailable. Please try again later or contact support.", "error");
});

resetForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (!authReady) return showMessage("Account services are not ready yet.", "error");
  const password = document.getElementById("newPassword").value;
  const confirm = document.getElementById("newPasswordConfirm").value;
  if (password.length < 12) return showMessage("Use at least 12 characters for your new password.", "error");
  if (password !== confirm) return showMessage("The new passwords do not match.", "error");
  const button = resetForm.querySelector('button[type="submit"]');
  button.disabled = true; button.textContent = "Updating...";
  try {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
    showMessage("Your password has been updated. You can now sign in.", "success");
    resetForm.classList.add("hidden"); showTab("login");
    await supabase.auth.signOut();
  } catch (error) { showMessage(error.message || "Could not update your password. Request a new recovery link.", "error"); }
  finally { button.disabled = false; button.textContent = "Update password"; }
});

// Premium lamp interaction: gently turn the lamp toward the account form on focus.
const lampIntro = document.querySelector(".account-intro");
const accountInputs = document.querySelectorAll(".account-card input:not([type=checkbox])");
accountInputs.forEach(field => {
  field.addEventListener("focus", () => lampIntro?.classList.add("lamp-focus-form"));
  field.addEventListener("blur", () => {
    if (!document.querySelector(".account-card input:focus")) lampIntro?.classList.remove("lamp-focus-form");
  });
});
