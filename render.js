
import { state } from "./data.js";
import { $, safe, category, getValue, prettyDate } from "./utils.js";

// ==============================
// EQUIPOS
// ==============================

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

// ==============================
// ESCUDOS
// ==============================

function teamCrest(team, className = "team-crest") {
  if (team?.escudo_url) {
    return `
      <img class="${className}"
        src="${safe(team.escudo_url)}"
        alt="Escudo de ${safe(team.nombre)}"
        loading="lazy"
        onerror="this.outerHTML='<div class=${className}-placeholder>⚽</div>'">
    `;
  }

  return `<div class="${className}-placeholder">⚽</div>`;
}

// ==============================
// FOTOGRAFÍAS
// ==============================

function playerPhoto(player) {
  if (player?.foto_url) {
    return `
      <img class="scorer-photo"
        src="${safe(player.foto_url)}"
        alt="${safe(player.nombre)}"
        loading="lazy"
        onerror="this.outerHTML='<div class=scorer-photo-placeholder>👤</div>'">
    `;
  }

  return `<div class="scorer-photo-placeholder">👤</div>`;
}

// ==============================
// EQUIPOS DE LOS PARTIDOS
// ==============================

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

// ==============================
// CATEGORÍA DEL PARTIDO
// ==============================

function matchCategory(match) {
  const local = state.equipos.find(
    team => String(team.id) === String(match.equipo_local_id)
  );

  const visitante = state.equipos.find(
    team => String(team.id) === String(match.equipo_visitante_id)
  );

  return (
    match.categoria ||
    match.categoria_nombre ||
    (local ? category(local) : "") ||
    (visitante ? category(visitante) : "") ||
    "Sin categoría"
  );
}

// ==============================
// ESCUELAS
// ==============================

export function renderSchools() {
  const groups = new Map();

  state.equipos.forEach(team => {
    if (team.escuela_id == null || team.escuela_id === "") return;

    const key = String(team.escuela_id);

    if (!groups.has(key)) groups.set(key, []);

    groups.get(key).push(team);
  });

  const entries = [...groups.entries()].sort(
    (a, b) => Number(a[0]) - Number(b[0])
  );

  $("totalEscuelas").textContent = entries.length;

  $("listaEscuelas").innerHTML = entries.length
    ? entries.map(([id, teams]) => `
        <div class="card">
          <h3>Escuela #${safe(id)}</h3>
          <small>${teams.length} equipo(s) asociado(s)</small>
          <p>${teams.map(t => safe(t.nombre)).join(" · ")}</p>
        </div>
      `).join("")
    : '<div class="empty">Todavía no hay escuelas registradas.</div>';
}

// ==============================
// EQUIPOS
// ==============================

export function renderTeams() {
  $("totalEquipos").textContent = state.equipos.length;

  const contenedor = $("listaEquipos");

  contenedor.classList.add("equipos-riel-container");

  contenedor.innerHTML = state.equipos.length
    ? `
      <div class="escudos-riel" id="escudosRiel">
        ${state.equipos.map(team => `
          <div class="escudo-3d">
            ${teamCrest(team, "team-crest")}
          </div>
        `).join("")}
      </div>
    `
    : '<div class="empty">No hay equipos registrados.</div>';

  iniciarRielEscudos();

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

// ==============================
// ANIMACIÓN DE ESCUDOS
// ==============================

let animacionEscudos = null;
let limpiarRiel = null;

function iniciarRielEscudos() {
  if (animacionEscudos !== null) {
    cancelAnimationFrame(animacionEscudos);
    animacionEscudos = null;
  }

  if (limpiarRiel) {
    limpiarRiel();
    limpiarRiel = null;
  }

  const riel = document.getElementById("escudosRiel");

  if (!riel) return;

  const escudos = [...riel.querySelectorAll(".escudo-3d")];

  if (!escudos.length) return;

  let direccion = 1;
  let pausado = false;
  let posicion = 0;
  let anterior = 0;
  let iniciado = false;
  let arrastrando = false;
  let inicioX = 0;
  let inicioPosicion = 0;

  const movimientoReducido = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  function limites() {
    const centro = riel.clientWidth / 2;
    const primero = escudos[0];
    const ultimo = escudos[escudos.length - 1];

    return {
      max: centro - primero.offsetLeft - primero.offsetWidth / 2,
      min: centro - ultimo.offsetLeft - ultimo.offsetWidth / 2
    };
  }

  function iniciarArrastre(evento) {
    arrastrando = true;
    pausado = true;
    inicioX = evento.clientX;
    inicioPosicion = posicion;
    riel.setPointerCapture(evento.pointerId);
  }

  function moverArrastre(evento) {
    if (!arrastrando) return;

    const rango = limites();

    posicion = Math.max(
      rango.min,
      Math.min(
        rango.max,
        inicioPosicion + evento.clientX - inicioX
      )
    );
  }

  function terminarArrastre() {
    arrastrando = false;
    pausado = false;
  }

  riel.addEventListener("pointerdown", iniciarArrastre);
  riel.addEventListener("pointermove", moverArrastre);
  riel.addEventListener("pointerup", terminarArrastre);
  riel.addEventListener("pointercancel", terminarArrastre);
  riel.addEventListener("lostpointercapture", terminarArrastre);

  limpiarRiel = () => {
    riel.removeEventListener("pointerdown", iniciarArrastre);
    riel.removeEventListener("pointermove", moverArrastre);
    riel.removeEventListener("pointerup", terminarArrastre);
    riel.removeEventListener("pointercancel", terminarArrastre);
    riel.removeEventListener("lostpointercapture", terminarArrastre);
  };

  function animar(tiempo) {
    if (!riel.isConnected) return;

    if (!riel.clientWidth) {
      anterior = tiempo;
      animacionEscudos = requestAnimationFrame(animar);
      return;
    }

    const delta = anterior
      ? Math.min(tiempo - anterior, 40)
      : 0;

    anterior = tiempo;

    const centro = riel.clientWidth / 2;
    const rango = limites();

    if (!iniciado) {
      posicion = rango.max;
      direccion = -1;
      iniciado = true;
    }

    if (!pausado && !movimientoReducido && escudos.length > 1) {
      posicion += direccion * delta * 0.055;

      if (posicion >= rango.max) {
        posicion = rango.max;
        direccion = -1;
      }

      if (posicion <= rango.min) {
        posicion = rango.min;
        direccion = 1;
      }
    }

    riel.style.setProperty("--movimiento", `${posicion}px`);

    escudos.forEach(escudo => {
      const x =
        escudo.offsetLeft +
        escudo.offsetWidth / 2 +
        posicion;

      const distancia = Math.abs(x - centro);

      const intensidad = Math.max(
        0,
        1 - distancia / Math.max(centro, 1)
      );

      const escala = 0.65 + intensidad * 0.65;
      const opacidad = 0.4 + intensidad * 0.6;

      escudo.style.transform = `scale(${escala})`;
      escudo.style.opacity = opacidad;
      escudo.style.zIndex = String(Math.round(intensidad * 100));
    });

    animacionEscudos = requestAnimationFrame(animar);
  }

  animacionEscudos = requestAnimationFrame(animar);
}

// ==============================
// JUGADORES
// ==============================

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

// ==============================
// CALENDARIO DE PARTIDOS
// POR CATEGORÍAS Y ESTADOS
// ==============================

export function renderMatches() {
  $("totalPartidos").textContent = state.partidos.length;

  const contenedor = $("listaPartidos");

  contenedor.classList.remove("grid");
  contenedor.classList.add("calendario-container");

  const grupos = new Map();

  state.partidos.forEach(match => {
    const cat = String(matchCategory(match)).trim();

    if (!grupos.has(cat)) {
      grupos.set(cat, {
        programados: [],
        finalizados: []
      });
    }

    const estado = String(
      match.estado || "Programado"
    ).trim().toLowerCase();

    if (estado === "finalizado") {
      grupos.get(cat).finalizados.push(match);
    } else {
      grupos.get(cat).programados.push(match);
    }
  });

  function tarjetaPartido(match, finalizado) {
    return `
      <article class="cal-match">

        <div class="cal-match-top">

          <span class="cal-date">
            📅 ${safe(prettyDate(match.fecha))}
          </span>

          <span class="cal-status ${
            finalizado ? "cal-done" : "cal-pending"
          }">
            ${finalizado ? "Finalizado" : "Programado"}
          </span>

        </div>

        <div class="cal-match-teams">

          ${matchTeam(match.equipo_local_id)}

          <div class="cal-score ${
            finalizado ? "cal-score-result" : "cal-score-vs"
          }">

            ${
              finalizado
                ? `${safe(match.goles_local ?? "—")} : ${safe(match.goles_visitante ?? "—")}`
                : "VS"
            }

          </div>

          ${matchTeam(match.equipo_visitante_id)}

        </div>

        <div class="cal-venue">
          📍 ${safe(match.cancha || "Cancha pendiente")}
        </div>

      </article>
    `;
  }

  const categorias = [...grupos.entries()].sort(
    (a, b) => a[0].localeCompare(b[0], "es", {
      numeric: true
    })
  );

  contenedor.innerHTML = categorias.length
    ? categorias.map(([cat, partidos]) => `

        <section class="cal-category">

          <div class="cal-category-title">

            <span>⚽</span>

            <h3>Categoría ${safe(cat)}</h3>

          </div>

          <div class="cal-columns">

            <div class="cal-column">

              <div class="cal-column-title pending">

                <span>🟢 Programados</span>

                <span class="cal-count">
                  ${partidos.programados.length}
                </span>

              </div>

              <div class="cal-list">

                ${
                  partidos.programados.length
                    ? partidos.programados
                        .map(m => tarjetaPartido(m, false))
                        .join("")
                    : '<div class="cal-empty">No hay partidos programados.</div>'
                }

              </div>

            </div>

            <div class="cal-column">

              <div class="cal-column-title finished">

                <span>🏆 Finalizados</span>

                <span class="cal-count">
                  ${partidos.finalizados.length}
                </span>

              </div>

              <div class="cal-list">

                ${
                  partidos.finalizados.length
                    ? partidos.finalizados
                        .map(m => tarjetaPartido(m, true))
                        .join("")
                    : '<div class="cal-empty">Todavía no hay resultados.</div>'
                }

              </div>

            </div>

          </div>

        </section>

      `).join("")
    : '<div class="empty">No hay partidos registrados.</div>';

  const options =
    '<option value="">Seleccionar partido</option>' +
    state.partidos.map(match => `
      <option value="${safe(match.id)}">
        ${safe(teamName(match.equipo_local_id))}
        vs
        ${safe(teamName(match.equipo_visitante_id))}
      </option>
    `).join("");

  $("resPartido").innerHTML = options;
  $("golPartido").innerHTML = options;
}

// ==============================
// POSICIONES
// ==============================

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

    const gf = Number(
      getValue(position, "goles_favor", "gf") || 0
    );

    const gc = Number(
      getValue(position, "goles_contra", "gc") || 0
    );

    const dg = Number(
      getValue(position, "diferencia_goles", "dg") ?? gf - gc
    );

    const pts = Number(
      getValue(position, "puntos", "pts") ?? won * 3 + drawn
    );

    return {
      team,
      name: team?.nombre ||
        getValue(position, "equipo", "nombre") || "Equipo",
      category: (team ? category(team) : "") || String(
        getValue(position, "categoria", "categoría") || ""
      ),
      played,
      won,
      drawn,
      lost,
      gf,
      gc,
      dg,
      pts
    };
  })
  .filter(row => !filter || row.category === filter)
  .sort((a, b) =>
    b.pts - a.pts || b.dg - a.dg || b.gf - a.gf
  );

  const medals = ["🥇", "🥈", "🥉"];
  const ranks = ["oro", "plata", "bronce"];

  $("tablaPosiciones").innerHTML = rows.length
    ? rows.map((row, i) => `
        <tr class="pos-row ${ranks[i] || ""}">

          <td>
            <span class="pos-rank">
              ${medals[i] || i + 1}
            </span>
          </td>

          <td>
            <div class="pos-team">
              ${teamCrest(row.team, "pos-crest")}
              <strong>${safe(row.name)}</strong>
            </div>
          </td>

          <td>
            <span class="pos-category">
              ${safe(row.category)}
            </span>
          </td>

          <td>${row.played}</td>
          <td>${row.won}</td>
          <td>${row.drawn}</td>
          <td>${row.lost}</td>
          <td>${row.gf}</td>
          <td>${row.gc}</td>
          <td>${row.dg}</td>

          <td>
            <span class="pos-points">
              ${row.pts}
            </span>
          </td>

        </tr>
      `).join("")
    : '<tr><td colspan="11">No hay posiciones disponibles.</td></tr>';
}

// ==============================
// GOLEADORES
// ==============================

export function renderScorers() {
  const container = $("listaGoleadores");
  const filterElement = $("filtroGoleadores");

  if (!container) return;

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
      ? selectedCategory : "";
  }

  const totals = {};

  state.goles.forEach(item => {
    const id = String(item.jugador_id);

    totals[id] = (totals[id] || 0) + Number(item.goles || 0);
  });

  const rows = Object.entries(totals).map(([id, goals]) => {
    const player = state.jugadores.find(
      p => String(p.id) === id
    );

    const team = player ? teamForPlayer(player) : null;

    return {
      player,
      team,
      goals,
      category: team ? category(team) : ""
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

  if (!rows.length) {
    container.innerHTML = `
      <div class="empty">
        Todavía no hay goleadores registrados en esta categoría.
      </div>
    `;
    return;
  }

  const medals = ["🥇", "🥈", "🥉"];
  const positions = ["first", "second", "third"];
  const podium = rows.slice(0, 3);

  container.innerHTML = `
    <div class="scorers-podium">
      ${podium.map((item, index) => `
        <article class="podium-card podium-${positions[index]}">

          <div class="podium-medal">${medals[index]}</div>

          <div class="podium-photo">
            ${playerPhoto(item.player)}
          </div>

          <h3>${safe(item.player.nombre)}</h3>

          <div class="podium-team">
            ${teamCrest(item.team, "scorer-team-crest")}
            <span>${safe(item.team?.nombre || "Sin equipo")}</span>
          </div>

          <span class="podium-category">
            ${safe(item.category || "Sin categoría")}
          </span>

          <div class="podium-goals">
            ⚽ ${item.goals} goles
          </div>

          <div class="podium-rank">
            ${index + 1}° LUGAR
          </div>

        </article>
      `).join("")}
    </div>

    ${rows.length > 3 ? `
      <div class="scorers-list">
        <h3>Clasificación de goleadores</h3>

        ${rows.slice(3).map((item, index) => `
          <div class="scorer-list-item">

            <span class="scorer-number">${index + 4}</span>

            ${playerPhoto(item.player)}

            <div class="scorer-list-info">
              <strong>${safe(item.player.nombre)}</strong>
              <small>${safe(item.team?.nombre || "Sin equipo")}</small>
            </div>

            <span class="scorer-list-goals">
              ⚽ ${item.goals}
            </span>

          </div>
        `).join("")}
      </div>
    ` : ""}
  `;
}

// ==============================
// RENDERIZAR TODO
// ==============================

export function renderAll() {
  renderSchools();
  renderTeams();
  renderPlayers();
  renderMatches();
  renderStandings();
  renderScorers();
  renderDeleteOptions();
}

// ==============================
// ELIMINAR REGISTROS
// ==============================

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
