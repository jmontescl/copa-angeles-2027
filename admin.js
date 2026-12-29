
import { db } from "./config.js";
import { state, loadAllData } from "./data.js";
import { renderAll } from "./render.js";
import { $, notify, showError, category } from "./utils.js";

let session = null;

const BUCKET_ESCUDOS = "escudos-equipos";
const BUCKET_FOTOS = "fotos-jugadores";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp"
];

// ======================================
// SESIÓN DE ADMINISTRADOR
// ======================================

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

  const { data, error } =
    await db.auth.signInWithPassword({ email, password });

  if (error) {
    $("estadoAdmin").textContent = error.message;
    return;
  }

  setSession(data.session);
  notify("Sesión iniciada correctamente.");
}

export async function logout() {
  const { error } = await db.auth.signOut();

  if (error) return showError(error);

  setSession(null);
  notify("Sesión cerrada.");
}

// ======================================
// FUNCIONES PARA SUBIR IMÁGENES
// ======================================

function validateImage(file, description) {
  if (!file) return;

  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error(
      `Selecciona una imagen PNG, JPG o WEBP para ${description}.`
    );
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error(
      `La imagen de ${description} no puede superar los 5 MB.`
    );
  }
}

function safeFileName(name) {
  return String(name || "imagen")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9-]/g, "-")
    .toLowerCase()
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function fileExtension(file) {
  if (file.type === "image/png") return "png";
  if (file.type === "image/webp") return "webp";
  return "jpg";
}

async function uploadImage(file, bucket, name) {
  if (!file) return null;

  validateImage(file, name);

  const filePath =
    `${Date.now()}-${Math.random().toString(36).slice(2, 9)}-${safeFileName(name)}.${fileExtension(file)}`;

  const { error } = await db.storage
    .from(bucket)
    .upload(filePath, file, {
      cacheControl: "3600",
      contentType: file.type,
      upsert: false
    });

  if (error) throw error;

  const { data } = db.storage.from(bucket).getPublicUrl(filePath);

  if (!data?.publicUrl) {
    throw new Error("No se pudo obtener la URL de la imagen.");
  }

  return data.publicUrl;
}

// ======================================
// REGISTRAR EQUIPO Y ESCUDO
// ======================================

export async function saveTeam() {
  const button = $("btnGuardarEquipo");

  try {
    if (!session) return notify("Debes iniciar sesión.");

    const name = $("eqNombre").value.trim();
    const schoolRaw = $("eqEscuela").value.trim();
    const fileInput = $("eqEscudoArchivo");
    const file = fileInput?.files?.[0];

    if (!name) {
      return notify("Escribe el nombre del equipo.");
    }

    const schoolId =
      schoolRaw === "" ? null : Number(schoolRaw);

    if (
      schoolRaw !== "" &&
      (!Number.isInteger(schoolId) || schoolId < 1)
    ) {
      return notify(
        "El escuela_id debe ser un número entero positivo."
      );
    }

    button.disabled = true;
    button.textContent = "Guardando equipo...";

    let crestUrl = null;

    if (file) {
      crestUrl = await uploadImage(
        file,
        BUCKET_ESCUDOS,
        name
      );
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

    if (fileInput) fileInput.value = "";

    const previewEscudo = $("previewEscudo");

    if (previewEscudo) {
      previewEscudo.innerHTML = "";
    }

    await refreshData();

    notify("Equipo y escudo guardados correctamente.");

  } catch (error) {
    showError(error);

  } finally {
    button.disabled = false;
    button.textContent = "Guardar equipo";
  }
}

// ======================================
// REGISTRAR JUGADOR CON FOTOGRAFÍA
// ======================================

export async function savePlayer() {
  const button = $("btnGuardarJugador");

  try {
    if (!session) return notify("Debes iniciar sesión.");

    const name = $("jugNombre").value.trim();
    const teamId = $("jugEquipo").value;

    const fileInput = $("jugFotoArchivo");
    const photoFile = fileInput?.files?.[0];

    if (!name || !teamId) {
      return notify(
        "Escribe el nombre y selecciona un equipo."
      );
    }

    const team = state.equipos.find(
      item => String(item.id) === String(teamId)
    );

    if (!team) {
      return notify("No se encontró el equipo seleccionado.");
    }

    button.disabled = true;
    button.textContent = "Guardando jugador...";

    let photoUrl = null;

    if (photoFile) {
      photoUrl = await uploadImage(
        photoFile,
        BUCKET_FOTOS,
        name
      );
    }

    const { error } = await db.from("jugadores").insert({
      nombre: name,
      equipo_id: Number(teamId),
      escuela_id: team.escuela_id ?? null,
      dorsal: $("jugDorsal").value
        ? Number($("jugDorsal").value)
        : null,
      fecha_nacimiento: $("jugFecha").value || null,
      foto_url: photoUrl
    });

    if (error) throw error;

    ["jugNombre", "jugDorsal", "jugFecha"].forEach(id => {
      $(id).value = "";
    });

    if (fileInput) {
      fileInput.value = "";
    }

    const preview = $("previewJugador");
    const previewImage = $("imagenPreviewJugador");

    if (preview) {
      preview.classList.remove("active");
    }

    if (previewImage) {
      previewImage.removeAttribute("src");
    }

    await refreshData();

    notify("Jugador y fotografía registrados correctamente.");

  } catch (error) {
    showError(error);

  } finally {
    button.disabled = false;
    button.textContent = "Guardar jugador";
  }
}

// ======================================
// PROGRAMAR PARTIDO
// ======================================

export async function saveMatch() {
  try {
    if (!session) return notify("Debes iniciar sesión.");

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
      return notify(
        "Los equipos deben pertenecer a la misma categoría."
      );
    }

    const dateValue = $("parFecha").value;

    const { error } = await db.from("partidos").insert({
      equipo_local_id: Number(localId),
      equipo_visitante_id: Number(visitorId),
      fecha: dateValue
        ? new Date(dateValue).toISOString()
        : null,
      cancha: $("parCancha").value.trim() || null,
      estado: "Programado",
      goles_local: null,
      goles_visitante: null
    });

    if (error) throw error;

    $("parCancha").value = "";
    $("parFecha").value = "";

    await refreshData();

    notify("Partido programado correctamente.");

  } catch (error) {
    showError(error);
  }
}

// ======================================
// REGISTRAR RESULTADO
// ======================================

export async function saveResult() {
  try {
    if (!session) return notify("Debes iniciar sesión.");

    const matchId = $("resPartido").value;
    const localGoals = $("resLocal").value;
    const visitorGoals = $("resVisitante").value;

    if (
      !matchId ||
      localGoals === "" ||
      visitorGoals === ""
    ) {
      return notify(
        "Selecciona el partido y escribe los dos resultados."
      );
    }

    const goalsLocalNumber = Number(localGoals);
    const goalsVisitorNumber = Number(visitorGoals);

    if (
      !Number.isInteger(goalsLocalNumber) ||
      !Number.isInteger(goalsVisitorNumber) ||
      goalsLocalNumber < 0 ||
      goalsVisitorNumber < 0
    ) {
      return notify(
        "Los goles deben ser enteros iguales o mayores que cero."
      );
    }

    const { error } = await db
      .from("partidos")
      .update({
        goles_local: goalsLocalNumber,
        goles_visitante: goalsVisitorNumber,
        estado: "Finalizado"
      })
      .eq("id", matchId);

    if (error) throw error;

    await refreshData();

    notify("Resultado actualizado correctamente.");

  } catch (error) {
    showError(error);
  }
}

// ======================================
// ACTUALIZAR JUGADORES DEL PARTIDO
// ======================================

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

// ======================================
// REGISTRAR GOLES
// ======================================

export async function saveGoals() {
  try {
    if (!session) return notify("Debes iniciar sesión.");

    const playerId = $("golJugador").value;
    const matchId = $("golPartido").value;
    const count = Number($("golCantidad").value);

    if (!playerId || !matchId) {
      return notify(
        "Selecciona un jugador y un partido."
      );
    }

    if (!Number.isInteger(count) || count < 1) {
      return notify(
        "La cantidad de goles debe ser al menos 1."
      );
    }

    const player = state.jugadores.find(
      item => String(item.id) === String(playerId)
    );

    const match = state.partidos.find(
      item => String(item.id) === String(matchId)
    );

    if (!player || !match) {
      return notify(
        "No se encontró el jugador o el partido."
      );
    }

    if (
      String(player.equipo_id) !== String(match.equipo_local_id) &&
      String(player.equipo_id) !== String(match.equipo_visitante_id)
    ) {
      return notify(
        "El jugador no pertenece a los equipos del partido."
      );
    }

    if (match.estado !== "Finalizado") {
      return notify(
        "Primero debes finalizar el partido."
      );
    }

    const { error } = await db.from("goleadores").insert({
      jugador_id: Number(playerId),
      partido_id: Number(matchId),
      goles: count
    });

    if (error) throw error;

    $("golCantidad").value = 1;

    await refreshData();

    notify("Goles registrados correctamente.");

  } catch (error) {
    showError(error);
  }
}

// ======================================
// ELIMINAR GOLES DE UN PARTIDO
// ======================================

async function deleteMatchGoals(matchId) {
  const { error } = await db
    .from("goleadores")
    .delete()
    .eq("partido_id", matchId);

  if (error) throw error;
}

// ======================================
// ELIMINAR GOLES DE UN JUGADOR
// ======================================

async function deletePlayerGoals(playerId) {
  const { error } = await db
    .from("goleadores")
    .delete()
    .eq("jugador_id", playerId);

  if (error) throw error;
}

// ======================================
// ELIMINAR PARTIDO Y SUS GOLES
// ======================================

async function deleteMatch(matchId) {
  await deleteMatchGoals(matchId);

  const { data, error } = await db
    .from("partidos")
    .delete()
    .eq("id", matchId)
    .select("id");

  if (error) throw error;

  if (!data?.length) {
    throw new Error(
      "No se pudo eliminar el partido. Revisa los permisos de Supabase."
    );
  }
}

// ======================================
// ELIMINAR JUGADOR Y SUS GOLES
// ======================================

async function deletePlayer(playerId) {
  await deletePlayerGoals(playerId);

  const { data, error } = await db
    .from("jugadores")
    .delete()
    .eq("id", playerId)
    .select("id");

  if (error) throw error;

  if (!data?.length) {
    throw new Error(
      "No se pudo eliminar el jugador. Revisa los permisos de Supabase."
    );
  }
}

// ======================================
// OBTENER JUGADORES DE UN EQUIPO
// ======================================

async function getTeamPlayers(teamId) {
  const { data, error } = await db
    .from("jugadores")
    .select("id")
    .eq("equipo_id", teamId);

  if (error) throw error;

  return data || [];
}

// ======================================
// ELIMINAR EQUIPO CONSERVANDO GOLES
// DE LOS JUGADORES CONTRARIOS
// ======================================

async function deleteTeam(teamId, players) {

  const playerIds = players.map(player => Number(player.id));

  // 1. BUSCAR LOS PARTIDOS DEL EQUIPO

  const { data: matches, error: matchesError } = await db
    .from("partidos")
    .select("id")
    .or(
      `equipo_local_id.eq.${teamId},equipo_visitante_id.eq.${teamId}`
    );

  if (matchesError) throw matchesError;

  const matchIds = (matches || []).map(match => match.id);

  // 2. DESVINCULAR LOS GOLES DE LOS JUGADORES CONTRARIOS
  // Sus goles se conservan, pero partido_id pasa a NULL.

  if (matchIds.length > 0) {

    let query = db
      .from("goleadores")
      .update({ partido_id: null })
      .in("partido_id", matchIds);

    // Excluir los goles de los jugadores del equipo eliminado.

    if (playerIds.length > 0) {
      query = query.not(
        "jugador_id",
        "in",
        `(${playerIds.join(",")})`
      );
    }

    const { error } = await query;

    if (error) throw error;
  }

  // 3. ELIMINAR SOLAMENTE LOS GOLES
  // DE LOS JUGADORES DEL EQUIPO ELIMINADO.

  if (playerIds.length > 0) {

    const { error } = await db
      .from("goleadores")
      .delete()
      .in("jugador_id", playerIds);

    if (error) throw error;
  }

  // 4. ELIMINAR LOS PARTIDOS DEL EQUIPO.

  if (matchIds.length > 0) {

    const { data, error } = await db
      .from("partidos")
      .delete()
      .in("id", matchIds)
      .select("id");

    if (error) throw error;

    if ((data || []).length !== matchIds.length) {
      throw new Error(
        "No se pudieron eliminar todos los partidos del equipo. Revisa los permisos."
      );
    }
  }

  // 5. ELIMINAR LOS JUGADORES DEL EQUIPO.

  if (playerIds.length > 0) {

    const { data, error } = await db
      .from("jugadores")
      .delete()
      .in("id", playerIds)
      .select("id");

    if (error) throw error;

    if ((data || []).length !== playerIds.length) {
      throw new Error(
        "No se pudieron eliminar todos los jugadores del equipo. Revisa los permisos."
      );
    }
  }

  // 6. ELIMINAR EL EQUIPO.

  const { data, error } = await db
    .from("equipos")
    .delete()
    .eq("id", teamId)
    .select("id");

  if (error) throw error;

  if (!data?.length) {
    throw new Error(
      "No se pudo eliminar el equipo. Revisa los permisos de Supabase."
    );
  }
}

// ======================================
// ELIMINAR REGISTROS
// ======================================

export async function deleteRecord() {
  const button = $("btnEliminar");

  try {
    const table = $("eliminarTipo").value;
    const id = $("eliminarId").value;

    if (!session) {
      return notify("Debes iniciar sesión.");
    }

    if (!id) {
      return notify("Selecciona un registro.");
    }

    if (
      !["equipos", "jugadores", "partidos"].includes(table)
    ) {
      return notify("Tipo de registro no válido.");
    }

    const recordId = Number(id);

    if (!Number.isInteger(recordId) || recordId < 1) {
      return notify("El identificador no es válido.");
    }

    let players = [];
    let message = "";

    // CONFIRMACIÓN PARA ELIMINAR EQUIPO

    if (table === "equipos") {

      const team = state.equipos.find(
        item => String(item.id) === String(id)
      );

      players = await getTeamPlayers(recordId);

      message =
        `¿Seguro que deseas eliminar el equipo "${team?.nombre || id}"?\n\n` +

        `Se eliminarán:\n` +
        `• El equipo seleccionado.\n` +
        `• Sus ${players.length} jugador(es).\n` +
        `• Los goles de esos jugadores.\n` +
        `• Todos sus partidos programados y finalizados.\n\n` +

        `Se conservarán los goles de los jugadores contrarios.\n` +
        `Los demás equipos y sus estadísticas se conservarán.\n\n` +

        `Esta acción no se puede deshacer.`;
    }

    // CONFIRMACIÓN PARA ELIMINAR PARTIDO

    if (table === "partidos") {
      message =
        "¿Seguro que deseas eliminar este partido?\n\n" +
        "También se eliminarán los goles registrados en ese partido.\n\n" +
        "Los equipos y jugadores se conservarán.\n\n" +
        "Esta acción no se puede deshacer.";
    }

    // CONFIRMACIÓN PARA ELIMINAR JUGADOR

    if (table === "jugadores") {

      const player = state.jugadores.find(
        item => String(item.id) === String(id)
      );

      message =
        `¿Seguro que deseas eliminar al jugador "${player?.nombre || id}"?\n\n` +
        `También se eliminarán sus goles registrados.\n\n` +
        `Esta acción no se puede deshacer.`;
    }

    if (!window.confirm(message)) return;

    button.disabled = true;
    button.textContent = "Eliminando...";

    // EJECUTAR ELIMINACIÓN

    if (table === "equipos") {
      await deleteTeam(recordId, players);
    }

    if (table === "partidos") {
      await deleteMatch(recordId);
    }

    if (table === "jugadores") {
      await deletePlayer(recordId);
    }

    await refreshData();

    notify("Registro eliminado correctamente.");

  } catch (error) {
    showError(error);

    try {
      await refreshData();
    } catch (refreshError) {
      console.error(refreshError);
    }

  } finally {
    button.disabled = false;
    button.textContent = "Eliminar registro";
  }
}

// ======================================
// ACTUALIZAR DATOS
// ======================================

export async function refreshData() {
  try {
    await loadAllData();
    renderAll();

  } catch (error) {
    showError(error);
  }
}
