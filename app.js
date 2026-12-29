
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

// ======================================
// NAVEGACIÓN
// ======================================

const VISTAS = [
  "inicio",
  "escuelas",
  "equipos",
  "jugadores",
  "partidos",
  "posiciones",
  "goleadores",
  "administracion"
];

function showView(viewId, updateUrl = true) {

  if (!VISTAS.includes(viewId)) {
    viewId = "inicio";
  }

  // Ocultar todas las secciones
  document.querySelectorAll(".section").forEach(section => {
    section.hidden = true;
  });

  // Ocultar inicio
  const hero = document.querySelector(".hero");
  const stats = document.querySelector(".stats");

  if (hero) hero.hidden = viewId !== "inicio";
  if (stats) stats.hidden = viewId !== "inicio";

  // Mostrar ventana seleccionada
  if (viewId !== "inicio") {
    const section = document.getElementById(viewId);

    if (section) {
      section.hidden = false;
    }
  }

  // Actualizar menú
  document.querySelectorAll("nav a").forEach(link => {
    link.classList.toggle(
      "active",
      link.getAttribute("href") === `#${viewId}`
    );
  });

  // Actualizar dirección
  if (updateUrl) {
    history.replaceState(null, "", `#${viewId}`);
  }

  window.scrollTo({
    top: 0,
    behavior: "auto"
  });
}

// ======================================
// CONECTAR NAVEGACIÓN
// ======================================

function connectNavigation() {

  // Todos los enlaces que llevan a una ventana
  document.addEventListener("click", event => {

    const link = event.target.closest('a[href^="#"]');

    if (!link) return;

    const viewId = link.getAttribute("href").substring(1);

    if (!VISTAS.includes(viewId)) return;

    event.preventDefault();

    showView(viewId);
  });

  // Permitir navegar usando atrás y adelante
  window.addEventListener("hashchange", () => {
    const viewId = location.hash.substring(1) || "inicio";
    showView(viewId, false);
  });
}

// ======================================
// CONECTAR BOTONES
// ======================================

function conectar(id, evento, funcion) {

  const elemento = $(id);

  if (!elemento) {
    console.warn(`No se encontró el elemento: ${id}`);
    return;
  }

  elemento.addEventListener(evento, funcion);
}

function connectEvents() {

  // FILTROS
  conectar("filtroJugadores", "change", renderPlayers);
  conectar("filtroPosiciones", "change", renderStandings);
  conectar("filtroGoleadores", "change", renderScorers);

  // ADMINISTRACIÓN
  conectar("btnLogin", "click", login);
  conectar("btnLogout", "click", logout);

  // EQUIPOS
  conectar("btnGuardarEquipo", "click", saveTeam);

  // JUGADORES
  conectar("btnGuardarJugador", "click", savePlayer);

  // PARTIDOS
  conectar("btnGuardarPartido", "click", saveMatch);

  // RESULTADOS
  conectar("btnGuardarResultado", "click", saveResult);

  // GOLEADORES
  conectar("golPartido", "change", updateGoalPlayers);
  conectar("btnGuardarGoles", "click", saveGoals);

  // ELIMINAR REGISTROS
  conectar("eliminarTipo", "change", renderDeleteOptions);
  conectar("btnEliminar", "click", deleteRecord);

  // ====================================
  // VISTA PREVIA DEL ESCUDO
  // ====================================

  conectar("eqEscudoArchivo", "change", event => {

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

    reader.onerror = () => {
      alert("No se pudo leer la imagen.");
    };

    reader.readAsDataURL(file);
  });
}

// ======================================
// INICIAR APLICACIÓN
// ======================================

async function startApp() {

  // Primero conectar navegación
  connectNavigation();

  // Conectar botones
  connectEvents();

  // Mostrar ventana inicial
  const initialView =
    location.hash.substring(1) || "inicio";

  showView(initialView, false);

  // Comprobar sesión
  try {

    const { data, error } = await db.auth.getSession();

    if (error) throw error;

    setSession(data.session);

    db.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    // Cargar información
    await loadAllData();

    // Actualizar página
    renderAll();

    console.log("COPA ÁNGELES: datos cargados correctamente.");

  } catch (error) {

    console.error(
      "Error al iniciar COPA ÁNGELES:",
      error
    );

    showError(error);
  }
}

// ======================================
// EJECUTAR
// ======================================

startApp();
