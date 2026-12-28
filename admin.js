
import { db } from "./config.js";
import { state, loadAllData } from "./data.js";
import { renderAll } from "./render.js";
import { $, notify, showError, category } from "./utils.js";

let session = null;

const BUCKET_ESCUDOS = "escudos-equipos";

export function setSession(value) {
  session = value;

  if (session) {
    $("loginPanel").style.display = "none";
    $("adminPanel").classList.add("active");
  } else {
    $("loginPanel").style.display = "block";
    $("adminPanel").classList.remove("active");
  }
}

export async function login() {
  const email = $("adminEmail").value.trim();
  const password = $("adminPassword").value;

  if (!email || !password) {
    return notify("Escribe tu correo y contraseña.");
  }

  $("estadoAdmin").textContent = "Verificando acceso...";

  const { data, error } = await db.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    $("estadoAdmin").textContent = error.message;
    return;
  }

  setSession(data.session);
  notify("Sesión iniciada.");
}

export async function logout() {
  const { error } = await db.auth.signOut();

  if (error) return showError(error);

  setSession(null);
  notify("Sesión cerrada.");
}

// SUBIR ESCUDO A SUPABASE STORAGE
async function uploadTeamCrest(file, teamName) {
  if (!file) return null;

  const allowedTypes = [
    "image/png",
    "image/jpeg",
    "image/webp"
  ];

  if (!allowedTypes.includes(file.type)) {
    throw new Error("Selecciona una imagen PNG, JPG o WEBP.");
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error("El escudo no puede superar los 5 MB.");
  }

  const safeName = String(teamName)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9-]/g, "-")
    .toLowerCase();

  const extension = file.type === "image/png"
    ? "png"
    : file.type === "image/webp"
      ? "webp"
      : "jpg";

  const filePath =
    `${Date.now()}-${safeName}.${extension}`;

  const { error: uploadError } = await db.storage
    .from(BUCKET_ESCUDOS)
    .upload(filePath, file, {
      cacheControl: "3600",
      contentType: file.type,
      upsert: false
    });

  if (uploadError) throw uploadError;

  const { data } = db.storage
    .from(BUCKET_ESCUDOS)
    .getPublicUrl(filePath);

  return data.publicUrl;
}

// REGISTRAR EQUIPO CON ESCUDO
export async function saveTeam() {
  try {
    if (!session) {
      return notify("Debes iniciar sesión.");
    }

    const name = $("eqNombre").value.trim();
    const schoolRaw = $("eqEscuela").value.trim();
    const fileInput = $("eqEscudoArchivo");
    const file = fileInput.files[0];

    if (!name) {
      return notify("Escribe el nombre del equipo.");
    }

    const schoolId = schoolRaw === "" ? null : Number(schoolRaw);

    if (
      schoolRaw !== "" &&
      (!Number.isInteger(schoolId) || schoolId < 1)
    ) {
      return notify("El escuela_id debe ser un número entero positivo.");
    }

    const button = $("btnGuardarEquipo");
    button.disabled = true;
    button.textContent = "Guardando equipo...";

    let crestUrl = null;

    if (file) {
      crestUrl = await uploadTeamCrest(file, name);
    }

    const { error } = await db.from("equipos").insert({
      nombre: name,
      "categoría": $("eqCategoria").value,
      escuela_id: schoolId,
      escudo_url: crestUrl
    });

    if (error) throw error;

    $("eqNombre").value = "";
    $("eqEscuela").value = "";
    $("eqCategoria").value = "2010";
    fileInput.value = "";
    $("previewEscudo").innerHTML = "";

    await refreshData();

    notify("Equipo y escudo guardados correctamente.");

  } catch (error) {
    showError(error);
  } finally {
    const button = $("btnGuardarEquipo");
    button.disabled = false;
    button.textContent = "Guardar equipo";
  }
}

// REGISTRAR JUGADOR
export async function savePlayer() {
  const name = $("jugNombre").value.trim();
  const teamId = $("jugEquipo").value;

  if (!name || !teamId) {
    return notify("Escribe el nombre y selecciona un equipo.");
  }

  const team = state.equipos.find(
    item => String(item.id) === String(teamId)
  );

  const { error } = await db.from("jugadores").insert({
    nombre: name,
    equipo_id: Number(teamId),
    escuela_id: team?.escuela_id ?? null,
    dorsal: $("jugDorsal").value
      ? Number($("jugDorsal").value)
      : null,
    fecha_nacimiento: $("jugFecha").value || null,
    foto_url: $("jugFoto").value.trim() || null
  });

  if (error) return showError(error);

  ["jugNombre", "jugDorsal", "jugFecha", "jugFoto"]
    .forEach(id => { $(id).value = ""; });

  await refreshData();
  notify("Jugador registrado.");
}

// PROGRAMAR PARTIDO
export async function saveMatch() {
  const localId = $("parLocal").value;
  const visitorId = $("parVisitante").value;

  if (!localId || !visitorId) {
    return notify("Selecciona los dos equipos.");
  }

  if (localId === visitorId) {
    return notify("Los equipos deben ser diferentes.");
  }

  const localTeam = state.equipos.find(
    team => String(team.id) === String(localId)
  );

  const visitorTeam = state.equipos.find(
    team => String(team.id) === String(visitorId)
  );

  if (
    !localTeam ||
    !visitorTeam ||
    category(localTeam) !== category(visitorTeam)
  ) {
    return notify("Los equipos deben pertenecer a la misma categoría.");
  }

  const dateValue = $("parFecha").value;

  const { error } = await db.from("partidos").insert({
    equipo_local_id: Number(localId),
    equipo_visitante_id: Number(visitorId),
    fecha: dateValue ? new Date(dateValue).toISOString() : null,
    cancha: $("parCancha").value.trim() || null,
    estado: "Programado",
    goles_local: null,
    goles_visitante: null
  });

  if (error) return showError(error);

  $("parCancha").value = "";
  $("parFecha").value = "";

  await refreshData();
  notify("Partido programado.");
}

// REGISTRAR RESULTADO
export async function saveResult() {
  const matchId = $("resPartido").value;
  const localGoals = $("resLocal").value;
  const visitorGoals = $("resVisitante").value;

  if (
    !matchId ||
    localGoals === "" ||
    visitorGoals === ""
  ) {
    return notify("Selecciona el partido y escribe los dos resultados.");
  }

  const goalsLocalNumber = Number(localGoals);
  const goalsVisitorNumber = Number(visitorGoals);

  if (
    !Number.isInteger(goalsLocalNumber) ||
    !Number.isInteger(goalsVisitorNumber) ||
    goalsLocalNumber < 0 ||
    goalsVisitorNumber < 0
  ) {
    return notify("Los goles deben ser enteros iguales o mayores que cero.");
  }

  const { error } = await db.from("partidos")
    .update({
      goles_local: goalsLocalNumber,
      goles_visitante: goalsVisitorNumber,
      estado: "Finalizado"
    })
    .eq("id", matchId);

  if (error) return showError(error);

  await refreshData();
  notify("Resultado actualizado.");
}

// ACTUALIZAR LISTA DE JUGADORES DEL PARTIDO
export function updateGoalPlayers() {
  const match = state.partidos.find(
    item => String(item.id) === $("golPartido").value
  );

  const teamIds = match
    ? [
        String(match.equipo_local_id),
        String(match.equipo_visitante_id)
      ]
    : [];

  const players = state.jugadores.filter(
    player => teamIds.includes(String(player.equipo_id))
  );

  $("golJugador").innerHTML =
    '<option value="">Seleccionar jugador</option>' +
    players.map(player => `
      <option value="${player.id}">
        ${escapeText(player.nombre)}
      </option>
    `).join("");
}

function escapeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));
}

// REGISTRAR GOLES
export async function saveGoals() {
  const playerId = $("golJugador").value;
  const matchId = $("golPartido").value;
  const count = Number($("golCantidad").value);

  if (!playerId || !matchId) {
    return notify("Selecciona un jugador y un partido.");
  }

  if (!Number.isInteger(count) || count < 1) {
    return notify("La cantidad de goles debe ser al menos 1.");
  }

  const player = state.jugadores.find(
    item => String(item.id) === String(playerId)
  );

  const match = state.partidos.find(
    item => String(item.id) === String(matchId)
  );

  if (!player || !match) {
    return notify("No se encontró el jugador o el partido.");
  }

  if (
    String(player.equipo_id) !== String(match.equipo_local_id) &&
    String(player.equipo_id) !== String(match.equipo_visitante_id)
  ) {
    return notify("El jugador no pertenece a los equipos del partido.");
  }

  if (match.estado !== "Finalizado") {
    return notify("Primero debes finalizar el partido.");
  }

  const { error } = await db.from("goleadores").insert({
    jugador_id: Number(playerId),
    partido_id: Number(matchId),
    goles: count
  });

  if (error) return showError(error);

  $("golCantidad").value = 1;

  await refreshData();
  notify("Goles registrados.");
}

// ELIMINAR REGISTROS
export async function deleteRecord() {
  const table = $("eliminarTipo").value;
  const id = $("eliminarId").value;

  if (!id) return notify("Selecciona un registro.");
  if (!session) return notify("Debes iniciar sesión.");

  if (!window.confirm("¿Seguro que deseas eliminar este registro?")) {
    return;
  }

  const { error } = await db.from(table)
    .delete()
    .eq("id", Number(id));

  if (error) return showError(error);

  await refreshData();
  notify("Registro eliminado.");
}

// ACTUALIZAR DATOS
export async function refreshData() {
  try {
    await loadAllData();
    renderAll();
  } catch (error) {
    showError(error);
  }
}
