
import { db } from "./config.js";
import { loadAllData } from "./data.js";

import {
  renderAll,
  renderPlayers,
  renderStandings,
  renderScorers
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

function connectEvents() {
  $("filtroJugadores").addEventListener("change", renderPlayers);

  $("filtroPosiciones").addEventListener("change", renderStandings);

  const filtroGoleadores = $("filtroGoleadores");

  if (filtroGoleadores) {
    filtroGoleadores.addEventListener("change", renderScorers);
  }

  $("btnLogin").addEventListener("click", login);
  $("btnLogout").addEventListener("click", logout);

  $("btnGuardarEquipo").addEventListener("click", saveTeam);
  $("btnGuardarJugador").addEventListener("click", savePlayer);
  $("btnGuardarPartido").addEventListener("click", saveMatch);
  $("btnGuardarResultado").addEventListener("click", saveResult);

  $("golPartido").addEventListener("change", updateGoalPlayers);

  $("btnGuardarGoles").addEventListener("click", saveGoals);

  $("eliminarTipo").addEventListener("change", () =>
    import("./render.js").then(module => module.renderDeleteOptions())
  );

  $("btnEliminar").addEventListener("click", deleteRecord);

  // VISTA PREVIA DEL ESCUDO
  $("eqEscudoArchivo").addEventListener("change", event => {
    const file = event.target.files[0];
    const preview = $("previewEscudo");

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

async function startApp() {
  connectEvents();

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
