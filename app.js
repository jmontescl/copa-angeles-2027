
import { db } from "./config.js";
import { loadAllData } from "./data.js";

import {
  renderAll,
  renderPlayers,
  renderStandings,
  renderScorers,
  renderDeleteOptions
} from "./render.js";

import { $, showError } from "./utils.js";

import {
  setSession,
  login,
  logout,
  saveTeam,
  savePlayer,
  saveMatch,
  saveResult,
  updateGoalPlayers,
  saveGoals,
  deleteRecord
} from "./admin.js";

// NAVEGACIÓN ENTRE VENTANAS
function showView(viewId, updateUrl = true) {
  const validViews = [
    "inicio",
    "escuelas",
    "equipos",
    "jugadores",
    "partidos",
    "posiciones",
    "goleadores",
    "administracion"
  ];

  if (!validViews.includes(viewId)) {
    viewId = "inicio";
  }

  // Ocultar todas las secciones
  document.querySelectorAll(".section").forEach(section => {
    section.hidden = true;
  });

  document.querySelector(".hero").hidden = true;
  document.querySelector(".stats").hidden = true;

  // Mostrar la vista seleccionada
  if (viewId === "inicio") {
    document.querySelector(".hero").hidden = false;
    document.querySelector(".stats").hidden = false;
  } else {
    const selectedSection = document.getElementById(viewId);

    if (selectedSection) {
      selectedSection.hidden = false;
    }
  }

  // Marcar opción activa
  document.querySelectorAll("nav a").forEach(link => {
    link.classList.toggle(
      "active",
      link.getAttribute("href") === `#${viewId}`
    );
  });

  // Actualizar dirección sin recargar
  if (updateUrl) {
    history.replaceState(null, "", `#${viewId}`);
  }

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

// CONECTAR EVENTOS
function connectEvents() {

  // Navegación
  document.querySelectorAll("nav a[href^='#']").forEach(link => {
    link.addEventListener("click", event => {
      event.preventDefault();

      const viewId = link.getAttribute("href").substring(1);

      showView(viewId);
    });
  });

  // Filtros
  $("filtroJugadores").addEventListener("change", renderPlayers);
  $("filtroPosiciones").addEventListener("change", renderStandings);

  const filtroGoleadores = $("filtroGoleadores");

  if (filtroGoleadores) {
    filtroGoleadores.addEventListener("change", renderScorers);
  }

  // Administración
  $("btnLogin").addEventListener("click", login);
  $("btnLogout").addEventListener("click", logout);

  $("btnGuardarEquipo").addEventListener("click", saveTeam);
  $("btnGuardarJugador").addEventListener("click", savePlayer);
  $("btnGuardarPartido").addEventListener("click", saveMatch);
  $("btnGuardarResultado").addEventListener("click", saveResult);

  $("golPartido").addEventListener("change", updateGoalPlayers);
  $("btnGuardarGoles").addEventListener("click", saveGoals);

  $("eliminarTipo").addEventListener("change", renderDeleteOptions);
  $("btnEliminar").addEventListener("click", deleteRecord);

  // VISTA PREVIA DEL ESCUDO
  $("eqEscudoArchivo").addEventListener("change", event => {
    const file = event.target.files[0];
    const preview = $("previewEscudo");

    if (!preview) return;

    preview.innerHTML = "";

    if (!file) return;

    const allowedTypes = [
      "image/png",
      "image/jpeg",
      "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {
      event.target.value = "";
      alert("Selecciona una imagen PNG, JPG o WEBP.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      event.target.value = "";
      alert("La imagen no puede superar los 5 MB.");
      return;
    }

    const image = document.createElement("img");
    image.alt = "Vista previa del escudo";

    const reader = new FileReader();

    reader.onload = () => {
      image.src = reader.result;
      preview.appendChild(image);
    };

    reader.readAsDataURL(file);
  });
}

// INICIAR APLICACIÓN
async function startApp() {
  connectEvents();

  // Abrir Inicio o la vista indicada en la dirección
  const initialView = location.hash.replace("#", "") || "inicio";
  showView(initialView, false);

  db.auth.onAuthStateChange((_event, session) => {
    setSession(session);
  });

  try {
    const { data, error } = await db.auth.getSession();

    if (error) throw error;

    setSession(data.session);

    await loadAllData();

    renderAll();

  } catch (error) {
    showError(error);
  }
}

startApp();
