
import { state } from "./data.js";
import { $, safe, category, getValue, prettyDate } from "./utils.js";

export function teamName(id) {
  return state.equipos.find(
    team => String(team.id) === String(id)
  )?.nombre || "Equipo";
}

export function teamForPlayer(player) {
  return state.equipos.find(
    team => String(team.id) === String(player.equipo_id)
  );
}

// ESCUDOS DE EQUIPOS
function teamCrest(team, className = "team-crest") {
  if (team?.escudo_url) {
    return `
      <img
        class="${className}"
        src="${safe(team.escudo_url)}"
        alt="Escudo de ${safe(team.nombre)}"
        loading="lazy"
        onerror="this.style.display='none'"
      >
    `;
  }

  return `<div class="${className}-placeholder">⚽</div>`;
}

// FOTOGRAFÍA DEL JUGADOR
function playerPhoto(player) {
  if (player?.foto_url) {
    return `
      <img
        class="scorer-photo"
        src="${safe(player.foto_url)}"
        alt="${safe(player.nombre)}"
        loading="lazy"
        onerror="this.style.display='none'"
      >
    `;
  }

  return `<div class="scorer-photo-placeholder">👤</div>`;
}

// EQUIPOS EN LOS PARTIDOS
function matchTeam(teamId) {
  const team = state.equipos.find(
    item => String(item.id) === String(teamId)
  );

  return `
    <div class="match-team">
      ${teamCrest(team, "match-crest")}
      <div class="team-name">
        ${safe(team?.nombre || "Equipo")}
      </div>
    </div>
  `;
}

// ESCUELAS
export function renderSchools() {
  const groups = new Map();

  state.equipos.forEach(team => {
    if (
      team.escuela_id === null ||
      team.escuela_id === undefined ||
      team.escuela_id === ""
    ) return;

    const key = String(team.escuela_id);

    if (!groups.has(key)) groups.set(key, []);

    groups.get(key).push(team);
  });

  const entries = [...groups.entries()].sort(
    (a, b) => Number(a[0]) - Number(b[0])
  );

  $("totalEscuelas").textContent = entries.length;

  $("listaEscuelas").innerHTML = entries.length
    ? entries.map(([schoolId, teams]) => `
        <div class="card">
          <h3>Escuela #${safe(schoolId)}</h3>
          <small>${teams.length} equipo(s) asociado(s)</small>
          <p>${teams.map(team => safe(team.nombre)).join(" · ")}</p>
        </div>
      `).join("")
    : '<div class="empty">Todavía no hay equipos asociados a una escuela_id.</div>';
}

// EQUIPOS
export function renderTeams() {
  $("totalEquipos").textContent = state.equipos.length;

  $("listaEquipos").innerHTML = state.equipos.length
    ? state.equipos.map(team => `
        <div class="card">
          <div class="team-card-crest">
            ${teamCrest(team, "team-crest")}
          </div>

          <h3>${safe(team.nombre)}</h3>

          <small>
            Categoría: ${safe(category(team))}
          </small>

          <p>
            Escuela:
            ${team.escuela_id == null
              ? "Sin asignar"
              : `#${safe(team.escuela_id)}`}
          </p>
        </div>
      `).join("")
    : '<div class="empty">No hay equipos registrados.</div>';

  const options =
    '<option value="">Seleccionar equipo</option>' +
    state.equipos.map(team => `
      <option value="${team.id}">
        ${safe(team.nombre)} (${safe(category(team))})
      </option>
    `).join("");

  ["jugEquipo", "parLocal", "parVisitante"].forEach(id => {
    $(id).innerHTML = options;
  });
}

// JUGADORES
export function renderPlayers() {
  $("totalJugadores").textContent = state.jugadores.length;

  const filter = $("filtroJugadores").value;

  const rows = state.jugadores.filter(player =>
    !filter || category(teamForPlayer(player)) === filter
  );

  $("tablaJugadores").innerHTML = rows.length
    ? rows.map(player => `
        <tr>
          <td>${safe(player.nombre)}</td>
          <td>${safe(teamName(player.equipo_id))}</td>
          <td>${safe(category(teamForPlayer(player)))}</td>
          <td>${safe(player.dorsal ?? "—")}</td>
        </tr>
      `).join("")
    : '<tr><td colspan="4">No hay jugadores en esta categoría.</td></tr>';

  $("golJugador").innerHTML =
    '<option value="">Seleccionar jugador</option>' +
    state.jugadores.map(player => `
      <option value="${player.id}">
        ${safe(player.nombre)}
      </option>
    `).join("");
}

// PARTIDOS
export function renderMatches() {
  $("totalPartidos").textContent = state.partidos.length;

  $("listaPartidos").innerHTML = state.partidos.length
    ? state.partidos.map(match => `
        <div class="match">

          <div class="match-top">
            <span>${safe(prettyDate(match.fecha))}</span>

            <span class="status ${
              (match.estado || "").toLowerCase() === "finalizado"
                ? "finalizado"
                : ""
            }">
              ${safe(match.estado || "Programado")}
            </span>
          </div>

          <div class="match-teams">

            ${matchTeam(match.equipo_local_id)}

            <div class="score">
              ${match.goles_local ?? "—"} :
              ${match.goles_visitante ?? "—"}
            </div>

            ${matchTeam(match.equipo_visitante_id)}

          </div>

          <div class="match-bottom">
            ${safe(match.cancha || "Cancha pendiente")}
          </div>

        </div>
      `).join("")
    : '<div class="empty">No hay partidos registrados.</div>';

  const options =
    '<option value="">Seleccionar partido</option>' +
    state.partidos.map(match => `
      <option value="${match.id}">
        ${safe(teamName(match.equipo_local_id))}
        vs
        ${safe(teamName(match.equipo_visitante_id))}
      </option>
    `).join("");

  $("resPartido").innerHTML = options;
  $("golPartido").innerHTML = options;
}

// TABLA DE POSICIONES
export function renderStandings() {
  const filter = $("filtroPosiciones").value;

  const rows = state.posiciones.map(position => {
    const id = getValue(position, "equipo_id", "id");

    const team = state.equipos.find(item =>
      String(item.id) === String(id)
    );

    const played = Number(
      getValue(position, "partidos_jugados", "pj") || 0
    );

    const won = Number(
      getValue(position, "ganados", "pg") || 0
    );

    const drawn = Number(
      getValue(position, "empatados", "pe") || 0
    );

    const lost = Number(
      getValue(position, "perdidos", "pp") || 0
    );

    const forGoals = Number(
      getValue(position, "goles_favor", "gf") || 0
    );

    const againstGoals = Number(
      getValue(position, "goles_contra", "gc") || 0
    );

    const difference = Number(
      getValue(position, "diferencia_goles", "dg") ??
      (forGoals - againstGoals)
    );

    const points = Number(
      getValue(position, "puntos", "pts") ??
      (won * 3 + drawn)
    );

    return {
      name: team?.nombre ||
        getValue(position, "equipo", "nombre") || "Equipo",
      category: category(team) ||
        String(getValue(position, "categoria", "categoría") || ""),
      played,
      won,
      drawn,
      lost,
      forGoals,
      againstGoals,
      difference,
      points
    };
  })
  .filter(row => !filter || row.category === filter)
  .sort((a, b) =>
    b.points - a.points ||
    b.difference - a.difference ||
    b.forGoals - a.forGoals
  );

  $("tablaPosiciones").innerHTML = rows.length
    ? rows.map((row, index) => `
        <tr>
          <td>${index + 1}</td>
          <td>${safe(row.name)}</td>
          <td>${safe(row.category)}</td>
          <td>${row.played}</td>
          <td>${row.won}</td>
          <td>${row.drawn}</td>
          <td>${row.lost}</td>
          <td>${row.forGoals}</td>
          <td>${row.againstGoals}</td>
          <td>${row.difference}</td>
          <td><b>${row.points}</b></td>
        </tr>
      `).join("")
    : '<tr><td colspan="11">No hay posiciones disponibles.</td></tr>';
}

// GOLEADORES - NUEVO DISEÑO
export function renderScorers() {
  const filterElement = $("filtroGoleadores");
  const selectedCategory = filterElement?.value || "";

  const categories = [...new Set(
    state.equipos.map(team => category(team)).filter(Boolean)
  )].sort();

  if (filterElement) {
    filterElement.innerHTML =
      '<option value="">Todas las categorías</option>' +
      categories.map(cat => `
        <option value="${safe(cat)}">${safe(cat)}</option>
      `).join("");

    filterElement.value = categories.includes(selectedCategory)
      ? selectedCategory
      : "";
  }

  const totals = {};

  state.goles.forEach(item => {
    const id = String(item.jugador_id);
    totals[id] = (totals[id] || 0) + Number(item.goles || 0);
  });

  const rows = Object.entries(totals).map(([id, goals]) => {
    const player = state.jugadores.find(
      player => String(player.id) === id
    );

    const team = player ? teamForPlayer(player) : null;

    return {
      player,
      team,
      goals,
      category: category(team)
    };
  })
  .filter(item =>
    item.player &&
    (!selectedCategory || item.category === selectedCategory)
  )
  .sort((a, b) =>
    b.goals - a.goals ||
    String(a.player.nombre).localeCompare(String(b.player.nombre))
  );

  $("tablaGoleadores").innerHTML = rows.length
    ? rows.map((item, index) => `
        <tr class="scorer-row ${index === 0 ? "scorer-first" : ""}">

          <td>
            <span class="scorer-position">
              ${index === 0 ? "🥇" :
                index === 1 ? "🥈" :
                index === 2 ? "🥉" : index + 1}
            </span>
          </td>

          <td>
            <div class="scorer-player">
              ${playerPhoto(item.player)}
              <div class="scorer-player-info">
                <strong>${safe(item.player.nombre)}</strong>
                <small>
                  ${item.player.dorsal != null
                    ? `Dorsal #${safe(item.player.dorsal)}`
                    : "Jugador"}
                </small>
              </div>
            </div>
          </td>

          <td>
            <div class="scorer-team">
              ${teamCrest(item.team, "scorer-team-crest")}
              <span>${safe(item.team?.nombre || "Sin equipo")}</span>
            </div>
          </td>

          <td>
            <span class="scorer-category">
              ${safe(item.category || "Sin categoría")}
            </span>
          </td>

          <td>
            <span class="scorer-goals">
              ⚽ ${item.goals}
            </span>
          </td>

        </tr>
      `).join("")
    : '<tr><td colspan="5">No hay goleadores en esta categoría.</td></tr>';
}

// MOSTRAR TODO
export function renderAll() {
  renderSchools();
  renderTeams();
  renderPlayers();
  renderMatches();
  renderStandings();
  renderScorers();
  renderDeleteOptions();
}

// OPCIONES PARA ELIMINAR
export function renderDeleteOptions() {
  const type = $("eliminarTipo").value;
  let records = [];

  if (type === "equipos") {
    records = state.equipos.map(item => [item.id, item.nombre]);
  }

  if (type === "jugadores") {
    records = state.jugadores.map(item => [item.id, item.nombre]);
  }

  if (type === "partidos") {
    records = state.partidos.map(item => [
      item.id,
      `${teamName(item.equipo_local_id)} vs ${teamName(item.equipo_visitante_id)}`
    ]);
  }

  $("eliminarId").innerHTML =
    '<option value="">Seleccionar registro</option>' +
    records.map(([id, name]) => `
      <option value="${id}">
        ${safe(name)} (#${id})
      </option>
    `).join("");
}
