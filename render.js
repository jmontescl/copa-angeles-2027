
import { state } from "./data.js";
import { $, safe, category, getValue, prettyDate } from "./utils.js";

// NOMBRE DEL EQUIPO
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

// ESCUDOS
function teamCrest(team, className = "team-crest") {
  if (team?.escudo_url) {
    return `
      <img class="${className}"
        src="${safe(team.escudo_url)}"
        alt="Escudo de ${safe(team.nombre)}"
        draggable="false"
        loading="lazy"
        onerror="this.outerHTML='<div class=${className}-placeholder>⚽</div>'">
    `;
  }

  return `<div class="${className}-placeholder">⚽</div>`;
}

// FOTOGRAFÍAS
function playerPhoto(player) {
  if (player?.foto_url) {
    return `
      <img class="scorer-photo"
        src="${safe(player.foto_url)}"
        alt="${safe(player.nombre)}"
        loading="lazy"
        onerror="this.outerHTML='<div class=\\'scorer-photo-placeholder\\'>👤</div>'">
    `;
  }

  return `<div class="scorer-photo-placeholder">👤</div>`;
}

// PARTIDOS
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

// ========================================
// EQUIPOS - RIEL 3D DE ESCUDOS
// ========================================

let limpiarRiel = null;

export function renderTeams() {
  $("totalEquipos").textContent = state.equipos.length;

  const container = $("listaEquipos");

  if (limpiarRiel) {
    limpiarRiel();
    limpiarRiel = null;
  }

  container.innerHTML = state.equipos.length
    ? `
      <div class="escudos-riel" aria-label="Riel de escudos">
        ${state.equipos.map((team, index) => `
          <button
            type="button"
            class="escudo-item"
            data-index="${index}"
            aria-label="Centrar escudo de ${safe(team.nombre)}"
          >
            <div class="escudo-3d">
              ${teamCrest(team, "team-crest")}
            </div>
          </button>
        `).join("")}
      </div>
    `
    : '<div class="empty">No hay equipos registrados.</div>';

  const riel = container.querySelector(".escudos-riel");

  if (riel) {
    const items = [...riel.querySelectorAll(".escudo-item")];

    let frame = 0;
    let arrastrando = false;
    let inicioX = 0;
    let inicioScroll = 0;
    let movimiento = 0;
    let cancelarClick = false;

    // EFECTO DE PROFUNDIDAD
    function actualizarEscudos() {
      frame = 0;

      const area = riel.getBoundingClientRect();

      if (!area.width) return;

      const centro = area.left + area.width / 2;

      let masCercano = null;
      let distanciaMinima = Infinity;

      items.forEach(item => {
        const rect = item.getBoundingClientRect();

        const centroItem = rect.left + rect.width / 2;
        const distancia = centroItem - centro;

        const distanciaAbsoluta = Math.abs(distancia);

        if (distanciaAbsoluta < distanciaMinima) {
          distanciaMinima = distanciaAbsoluta;
          masCercano = item;
        }

        const progreso = Math.min(
          distanciaAbsoluta / Math.max(rect.width, 1),
          3
        );

        const escala = Math.max(
          0.48,
          1.35 - progreso * 0.32
        );

        const opacidad = Math.max(
          0.35,
          1 - progreso * 0.27
        );

        const giro = Math.min(progreso * 18, 30);
        const direccion = distancia < 0 ? 1 : -1;

        const escudo = item.querySelector(".escudo-3d");

        escudo.style.transform = `
          perspective(900px)
          scale(${escala})
          rotateY(${giro * direccion}deg)
        `;

        escudo.style.opacity = String(opacidad);

        item.style.zIndex = String(
          Math.round(100 - progreso * 20)
        );
      });

      items.forEach(item => {
        item.classList.toggle("central", item === masCercano);
      });
    }

    function solicitarActualizacion() {
      if (!frame) {
        frame = requestAnimationFrame(actualizarEscudos);
      }
    }

    // CENTRAR UN ESCUDO
    function centrarEscudo(item, suave = true) {
      const area = riel.getBoundingClientRect();
      const rect = item.getBoundingClientRect();

      const desplazamiento =
        rect.left + rect.width / 2 -
        (area.left + area.width / 2);

      riel.scrollBy({
        left: desplazamiento,
        behavior: suave ? "smooth" : "instant"
      });

      solicitarActualizacion();
    }

    // DESPLAZAMIENTO
    riel.addEventListener("scroll", solicitarActualizacion, {
      passive: true
    });

    // CLIC EN LOS ESCUDOS
    items.forEach(item => {
      item.addEventListener("click", event => {
        if (cancelarClick) {
          event.preventDefault();
          cancelarClick = false;
          return;
        }

        centrarEscudo(item);
      });

      item.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          centrarEscudo(item);
        }

        if (event.key === "ArrowRight") {
          event.preventDefault();

          const siguiente = item.nextElementSibling;

          if (siguiente) {
            siguiente.focus({ preventScroll: true });
            centrarEscudo(siguiente);
          }
        }

        if (event.key === "ArrowLeft") {
          event.preventDefault();

          const anterior = item.previousElementSibling;

          if (anterior) {
            anterior.focus({ preventScroll: true });
            centrarEscudo(anterior);
          }
        }
      });
    });

    // ARRASTRAR CON EL RATÓN
    function iniciarArrastre(event) {
      if (event.pointerType !== "mouse" || event.button !== 0) {
        return;
      }

      arrastrando = true;
      inicioX = event.clientX;
      inicioScroll = riel.scrollLeft;
      movimiento = 0;
      cancelarClick = false;
    }

    function moverArrastre(event) {
      if (!arrastrando) return;

      movimiento = event.clientX - inicioX;

      if (Math.abs(movimiento) > 5) {
        cancelarClick = true;

        riel.classList.add("arrastrando");
        riel.scrollLeft = inicioScroll - movimiento;

        event.preventDefault();
      }
    }

    function terminarArrastre() {
      if (!arrastrando) return;

      arrastrando = false;
      riel.classList.remove("arrastrando");

      if (Math.abs(movimiento) > 5) {
        const central = riel.querySelector(".escudo-item.central");

        if (central) centrarEscudo(central);
      }
    }

    riel.addEventListener("pointerdown", iniciarArrastre);
    window.addEventListener("pointermove", moverArrastre);
    window.addEventListener("pointerup", terminarArrastre);
    window.addEventListener("pointercancel", terminarArrastre);

    // ADAPTAR AL TAMAÑO DE LA PANTALLA
    const observer = new ResizeObserver(() => {
      solicitarActualizacion();
    });

    observer.observe(riel);

    // CENTRAR EL PRIMER ESCUDO
    const inicioFrame = requestAnimationFrame(() => {
      if (items.length && riel.clientWidth) {
        centrarEscudo(items[0], false);
        actualizarEscudos();
      }
    });

    // LIMPIAR EVENTOS AL ACTUALIZAR LOS EQUIPOS
    limpiarRiel = () => {
      cancelAnimationFrame(inicioFrame);
      cancelAnimationFrame(frame);

      observer.disconnect();

      riel.removeEventListener("scroll", solicitarActualizacion);
      riel.removeEventListener("pointerdown", iniciarArrastre);

      window.removeEventListener("pointermove", moverArrastre);
      window.removeEventListener("pointerup", terminarArrastre);
      window.removeEventListener("pointercancel", terminarArrastre);
    };
  }

  // SELECTORES DE ADMINISTRACIÓN
  const options =
    '<option value="">Seleccionar equipo</option>' +
    state.equipos.map(team => `
      <option value="${safe(team.id)}">
        ${safe(team.nombre)} (${safe(category(team))})
      </option>
    `).join("");

  ["jugEquipo", "parLocal", "parVisitante"].forEach(id => {
    const select = $(id);

    if (select) select.innerHTML = options;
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
      <option value="${safe(player.id)}">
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
                ? "finalizado" : ""
            }">
              ${safe(match.estado || "Programado")}
            </span>
          </div>

          <div class="match-teams">
            ${matchTeam(match.equipo_local_id)}

            <div class="score">
              ${safe(match.goles_local ?? "—")} :
              ${safe(match.goles_visitante ?? "—")}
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
      <option value="${safe(match.id)}">
        ${safe(teamName(match.equipo_local_id))}
        vs
        ${safe(teamName(match.equipo_visitante_id))}
      </option>
    `).join("");

  $("resPartido").innerHTML = options;
  $("golPartido").innerHTML = options;
}

// POSICIONES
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
      name: team?.nombre || getValue(position, "equipo", "nombre") || "Equipo",
      category: category(team) || String(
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

  $("tablaPosiciones").innerHTML = rows.length
    ? rows.map((row, i) => `
        <tr>
          <td>${i + 1}</td>
          <td>${safe(row.name)}</td>
          <td>${safe(row.category)}</td>
          <td>${row.played}</td>
          <td>${row.won}</td>
          <td>${row.drawn}</td>
          <td>${row.lost}</td>
          <td>${row.gf}</td>
          <td>${row.gc}</td>
          <td>${row.dg}</td>
          <td><b>${row.pts}</b></td>
        </tr>
      `).join("")
    : '<tr><td colspan="11">No hay posiciones disponibles.</td></tr>';
}

// GOLEADORES CON PODIO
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
          <div class="podium-medal">
            ${medals[index]}
          </div>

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

// RENDERIZAR TODO
export function renderAll() {
  renderSchools();
  renderTeams();
  renderPlayers();
  renderMatches();
  renderStandings();
  renderScorers();
  renderDeleteOptions();
}

// ELIMINAR REGISTROS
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
      <option value="${safe(id)}">
        ${safe(name)} (#${safe(id)})
      </option>
    `).join("");
}
