import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

async function startDashboard() {
  const response = await fetch("/api/config", { cache: "no-store" });
  if (!response.ok) {
    window.location.replace("/account?setup=missing");
    return;
  }

  const config = await response.json();
  const supabase = createClient(config.supabaseUrl, config.supabaseAnonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    window.location.replace("/account");
    return;
  }

  const user = data.user;
  const name = user.user_metadata?.full_name || user.email || "Customer";
  const heading = document.querySelector(".workspace-head h1");
  if (heading) heading.textContent = `Welcome, ${name}`;

  const intro = document.querySelector(".workspace-head p");
  if (intro) intro.textContent = user.email || "Your signed-in customer workspace.";

  const notice = document.querySelector(".notice-box");
  if (notice) {
    notice.textContent = "Your account is connected to Supabase. Project creation, payments, domain ordering and publishing are still being built and are not active yet.";
  }

  const signInLink = document.querySelector('.side nav a[href="/account"]');
  if (signInLink) {
    signInLink.textContent = "Sign out";
    signInLink.href = "#signout";
    signInLink.addEventListener("click", async (event) => {
      event.preventDefault();
      await supabase.auth.signOut();
      window.location.replace("/account");
    });
  }

  document.body.style.visibility = "visible";
}

startDashboard().catch(() => {
  window.location.replace("/account?setup=error");
});
