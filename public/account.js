

// Premium lamp interaction: gently turn the lamp toward the account form on focus.
const lampIntro = document.querySelector(".account-intro");
const accountInputs = document.querySelectorAll(".account-card input:not([type=checkbox])");
accountInputs.forEach(field => {
  field.addEventListener("focus", () => lampIntro?.classList.add("lamp-focus-form"));
  field.addEventListener("blur", () => {
    if (!document.querySelector(".account-card input:focus")) lampIntro?.classList.remove("lamp-focus-form");
  });
});
