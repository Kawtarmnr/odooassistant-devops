/* ============================================================
   ENTRÉE PRINCIPALE REACT
   ============================================================ */

import { API, requireAuth, loadUser, configureNavigation, bindLogout, refreshAlertBadge } from "./api/api";
import { initLoginPage } from "./api/api";
import { initDashboardPage } from "./pages/dashboard";
import { initSalesPage } from "./pages/sales";
import { initCrmPage } from "./pages/crm";
import { initProductsPage } from "./pages/products";
import { initRadarPage } from "./pages/radar";
import { initAdminPage } from "./pages/admin";

// Initialisation au chargement
document.addEventListener("DOMContentLoaded", async () => {
  requireAuth();

  // Vérifier si on est sur la page de connexion
  const isLoginPage = document.querySelector("body")?.classList.contains("login-page") || 
                     document.getElementById("form")?. !== null;

  if (isLoginPage) {
    // Page connexion - pas de token requis
    initLoginPage();
  } else {
    // Pages protégées - vérifier l'authentification
    const user = await loadUser();
    configureNavigation(user?.role || "COMMERCIAL");

    // Bootstrap du badge d'alerte après chargement
    refreshAlertBadge();

    // Détecter quelle page afficher selon l'URL
    const path = window.location.pathname;

    if (path === "/") {
      // Page d'accueil - rediriger vers dashboard si connecté
      if (API.token()) window.location.href = "/dashboard.html";
    } else if (path === "/dashboard.html") {
      initDashboardPage();
    } else if (path === "/sales.html") {
      initSalesPage();
    } else if (path === "/crm.html") {
      initCrmPage();
    } else if (path === "/products.html") {
      initProductsPage();
    } else if (path === "/radar.html") {
      initRadarPage();
    } else if (path === "/admin.html") {
      initAdminPage();
    } else {
      // Page par défaut : dashboard
      if (API.token()) window.location.href = "/dashboard.html";
    }
  }
});