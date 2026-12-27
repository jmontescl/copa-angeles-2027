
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

  // Filtro de goleadores por categoría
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
