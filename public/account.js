import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const tabs = document.querySelectorAll(".account-tab");
const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const notice = document.getElementById("notice");

function showTab(tab) {
  loginForm.classList.toggle("hidden", tab !== "login");
  registerForm.classList.toggle("hidden", tab !== "register");
  tabs.forEach(button => button.classList.toggle("active", button.dataset.tab === tab));
}

function showMessage(message) {
  notice.textContent = message;
  notice.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

tabs.forEach(button => button.addEventListener("click", () => showTab(button.dataset.tab)));
document.getElementById("year").textContent = new Date().getFullYear();

let supabase;

async function initialiseAuth() {
  const response = await fetch("/api/config", { cache: "no-store" });
  if (!response.ok) {
    throw new Error("Supabase is not connected yet. Check SUPABASE_URL and SUPABASE_ANON_KEY in Render.");
  }

  const config = await response.json();
  supabase = createClient(config.supabaseUrl, config.supabaseAnonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });

  const { data } = await supabase.auth.getSession();
  if (data.session) {
    window.location.replace("/dashboard");
    return;
  }

  if (new URLSearchParams(window.location.search).get("confirmed") === "1") {
    showMessage("Your email confirmation link has been opened. You can now sign in.");
  } else if (new URLSearchParams(window.location.search).has("setup")) {
    showMessage("Account setup needs attention. Please check the Supabase settings and try again.");
  } else {
    showMessage("Create an account to receive an email confirmation. SMS verification is not active yet.");
  }
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!supabase) return showMessage("Authentication is still connecting. Refresh this page and try again.");

  const button = loginForm.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = "Signing in...";

  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value;

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  button.disabled = false;
  button.textContent = "Continue securely";

  if (error) {
    showMessage(error.message);
    return;
  }

  if (!data.session) {
    showMessage("Sign-in did not create a session. Please confirm your email and try again.");
    return;
  }

  window.location.assign("/dashboard");
});

registerForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!supabase) return showMessage("Authentication is still connecting. Refresh this page and try again.");

  const fullName = document.getElementById("fullName").value.trim();
  const email = document.getElementById("registerEmail").value.trim();
  const phone = document.getElementById("phone").value.trim().replace(/[\s()-]/g, "");
  const password = document.getElementById("registerPassword").value;
  const confirmPassword = document.getElementById("confirmPassword").value;

  if (password !== confirmPassword) {
    showMessage("The passwords do not match. Please check them and try again.");
    return;
  }

  if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
    showMessage("Enter your phone number in international format, for example +2547XXXXXXXX.");
    return;
  }

  const button = registerForm.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = "Creating account...";

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${window.location.origin}/account?confirmed=1`,
      data: { full_name: fullName, phone }
    }
  });

  button.disabled = false;
  button.textContent = "Create account";

  if (error) {
    showMessage(error.message);
    return;
  }

  if (data.session) {
    window.location.assign("/dashboard");
    return;
  }

  showMessage("Your registration request was received. Check your email and open the confirmation link before signing in. If no email arrives, check your spam folder and Supabase email settings.");
  showTab("login");
});

initialiseAuth().catch(error => {
  showMessage(error.message || "Could not connect to Supabase. Please try again later.");
});
