import { PublicClientApplication, BrowserCacheLocation, InteractionRequiredAuthError } from "https://cdn.jsdelivr.net/npm/@azure/msal-browser@3.28.1/+esm";
import { privateProfileConfig as config } from "./config.js";

const status = document.getElementById("profile-status");
const signIn = document.getElementById("profile-sign-in");
const signOut = document.getElementById("profile-sign-out");
const content = document.getElementById("profile-content");
let msal;
let account;

function message(value, error = false) {
  status.textContent = value;
  status.classList.toggle("error", error);
}
function readyConfig() {
  if (!config.clientId || !config.tenantId || !config.apiScope || !config.apiUrl) return false;
  if (!/^api:\/\/[0-9a-f-]{36}\/Profile\.Read$/i.test(config.apiScope)) return false;
  try {
    const endpoint = new URL(config.apiUrl);
    const trustedHost = endpoint.hostname === "api.skunkworks.africa" || endpoint.hostname.endsWith(".azurewebsites.net");
    return endpoint.protocol === "https:" && trustedHost && endpoint.pathname === "/api/private-profile" &&
      !endpoint.username && !endpoint.password && !endpoint.port && endpoint.search === "" && endpoint.hash === "";
  } catch { return false; }
}
function addText(parent, tag, value, className = "") {
  const node = document.createElement(tag);
  node.textContent = String(value);
  if (className) node.className = className;
  parent.append(node);
  return node;
}
function section(title, entries, renderItem) {
  if (!Array.isArray(entries) || entries.length === 0) return;
  addText(content, "h2", title);
  const grid = document.createElement("div");
  grid.className = "profile-grid";
  for (const item of entries) {
    const card = document.createElement("article");
    card.className = "profile-item";
    renderItem(card, item);
    grid.append(card);
  }
  content.append(grid);
}
function renderProfile(profile) {
  content.replaceChildren();
  addText(content, "p", profile.displayName, "eyebrow");
  addText(content, "h2", profile.title);
  addText(content, "p", profile.professionalSummary, "lead");
  section("Work history", profile.workHistory, (card, item) => {
    addText(card, "h3", item.role);
    if (item.organisation) addText(card, "p", item.organisation);
    if (item.period) addText(card, "p", item.period);
    if (item.summary) addText(card, "p", item.summary);
  });
  section("Education", profile.education, (card, item) => {
    addText(card, "h3", item.qualification);
    if (item.institution) addText(card, "p", item.institution);
    if (item.period) addText(card, "p", item.period);
  });
  section("Skills", profile.skills, (card, item) => addText(card, "p", item));
  section("Languages", profile.languages, (card, item) => addText(card, "p", item));
  section("Development plan", profile.developmentPlan, (card, item) => {
    addText(card, "h3", item.area);
    if (item.goal) addText(card, "p", item.goal);
    if (item.actions) addText(card, "p", item.actions);
  });
  content.hidden = false;
}
async function fetchProfile() {
  try {
    if (!account) {
      await msal.loginRedirect({ scopes: [config.apiScope], prompt: "select_account" });
      return;
    }
    let token;\n    try {\n      token = await msal.acquireTokenSilent({ scopes: [config.apiScope], account });\n    } catch (error) {\n      if (error instanceof InteractionRequiredAuthError) {\n        await msal.acquireTokenRedirect({ scopes: [config.apiScope], account });\n        return;\n      }\n      throw error;\n    }
    const response = await fetch(config.apiUrl, {
      method: "GET",
      headers: { Authorization: "Bearer " + token.accessToken },
      cache: "no-store",
      credentials: "omit",
      redirect: "error"
    });
    if (response.status === 401 || response.status === 403) {
      content.replaceChildren();
      content.hidden = true;
      message("This account is not authorised to view this profile.", true);
      return;
    }
    if (!response.ok) throw new Error("Profile service unavailable");
    const profile = await response.json();
    renderProfile(profile);
    message("Your private professional profile is available.");
    signOut.hidden = false;
  } catch {
    content.replaceChildren();
    content.hidden = true;
    message("Profile access could not be completed. Please try again later.", true);
  }
}
signIn.addEventListener("click", () => fetchProfile());
signOut.addEventListener("click", () => {
  content.replaceChildren();
  content.hidden = true;
  msal.logoutRedirect({ account, postLogoutRedirectUri: location.origin + config.redirectPath }).catch(() => {\n    message("Sign-out could not be completed. Please close this page and sign out of your Microsoft account.", true);\n  });
});
window.addEventListener("pagehide", () => content.replaceChildren());

if (!readyConfig()) {
  message("Private profile access is not configured yet. Sign-in and profile retrieval will be enabled after the secure API is deployed.", true);
} else {
  msal = new PublicClientApplication({
    auth: {
      clientId: config.clientId,
      authority: "https://login.microsoftonline.com/" + config.tenantId,
      redirectUri: location.origin + config.redirectPath,
      postLogoutRedirectUri: location.origin + config.redirectPath,
      navigateToLoginRequestUrl: false
    },
    cache: { cacheLocation: BrowserCacheLocation.SessionStorage, storeAuthStateInCookie: false }
  });
  try {
    await msal.initialize();
    const result = await msal.handleRedirectPromise();
    if (result?.account) msal.setActiveAccount(result.account);
    const accounts = msal.getAllAccounts();
    account = msal.getActiveAccount() || (accounts.length === 1 ? accounts[0] : null);
    signIn.disabled = false;
    signOut.hidden = !account;
    message(account ? "Checking your private profile access…" : "Sign in with your Skunkworks Microsoft account.");
    if (account) await fetchProfile();
  } catch {
    message("Microsoft sign-in could not be initialised. Please contact the Skunkworks administrator.", true);
  }
}
