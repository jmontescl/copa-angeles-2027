
import { db } from "./config.js";
import { loadAllData } from "./data.js";
import { renderAll } from "./render.js";
import { $, notify, showError } from "./utils.js";

const BUCKETS = [
  "escudos-equipos",
  "fotos-jugadores"
];

let ejecutando = false;

// ======================================
// OBTENER ARCHIVOS DE STORAGE
// ======================================

async function obtenerArchivos(bucket, carpeta = "") {
  const archivos = [];
  let offset = 0;

  while (true) {
    const { data, error } = await db.storage
      .from(bucket)
      .list(carpeta, {
        limit: 100,
        offset,
        sortBy: {
          column: "name",
          order: "asc"
        }
      });

    if (error) throw error;

    if (!data || data.length === 0) break;

    for (const item of data) {
      const ruta = carpeta
        ? `${carpeta}/${item.name}`
        : item.name;

      if (item.id === null) {
        const internos = await obtenerArchivos(
          bucket,
          ruta
        );

        archivos.push(...internos);
      } else {
        archivos.push(ruta);
      }
    }

    if (data.length < 100) break;

    offset += 100;
  }

  return archivos;
}

// ======================================
// ELIMINAR IMÁGENES
// ======================================

async function vaciarBucket(bucket) {
  const archivos = await obtenerArchivos(bucket);

  for (let i = 0; i < archivos.length; i += 100) {
    const grupo = archivos.slice(i, i + 100);

    const { error } = await db.storage
      .from(bucket)
      .remove(grupo);

    if (error) throw error;
  }

  return archivos.length;
}

// ======================================
// ELIMINAR TODOS LOS REGISTROS
// ======================================

async function eliminarTabla(tabla, columna = "id") {
  const { count, error: errorConteo } = await db
    .from(tabla)
    .select(columna, {
      count: "exact",
      head: true
    })
    .gt(columna, 0);

  if (errorConteo) throw errorConteo;

  const { data, error } = await db
    .from(tabla)
    .delete()
    .gt(columna, 0)
    .select(columna);

  if (error) throw error;

  const eliminados = data?.length || 0;

  if (eliminados !== (count || 0)) {
    throw new Error(
      `No se pudieron eliminar todos los registros de ${tabla}.`
    );
  }

  return eliminados;
}

// ======================================
// REINICIO TOTAL
// ======================================

export async function resetTournament() {
  if (ejecutando) return;

  const button = $("btnReiniciarTorneo");

  try {
    // COMPROBAR SESIÓN
    const { data, error } = await db.auth.getSession();

    if (error) throw error;

    if (!data.session) {
      return notify("Debes iniciar sesión como administrador.");
    }

    // PRIMERA CONFIRMACIÓN
    const respuesta = window.prompt(
      "ATENCIÓN: REINICIO TOTAL DEL TORNEO\n\n" +
      "Se eliminarán:\n" +
      "- Todos los goleadores.\n" +
      "- Todos los partidos y resultados.\n" +
      "- Todos los jugadores.\n" +
      "- Todos los equipos.\n" +
      "- Todas las escuelas asociadas.\n" +
      "- Todos los escudos y fotografías.\n\n" +
      "Tu cuenta de administrador se conservará.\n\n" +
      "Escribe REINICIAR para continuar:"
    );

    if (respuesta !== "REINICIAR") {
      return notify("Reinicio cancelado.");
    }

    // SEGUNDA CONFIRMACIÓN
    if (!window.confirm(
      "ÚLTIMA ADVERTENCIA\n\n" +
      "Se borrarán todos los datos del torneo.\n\n" +
      "¿Confirmas que deseas continuar?"
    )) {
      return notify("Reinicio cancelado.");
    }

    ejecutando = true;

    button.disabled = true;

    // ==================================
    // 1. GOLEADORES
    // ==================================

    button.textContent = "Eliminando goleadores...";

    await eliminarTabla(
      "goleadores",
      "jugador_id"
    );

    // ==================================
    // 2. PARTIDOS
    // ==================================

    button.textContent = "Eliminando partidos...";

    await eliminarTabla("partidos");

    // ==================================
    // 3. JUGADORES
    // ==================================

    button.textContent = "Eliminando jugadores...";

    await eliminarTabla("jugadores");

    // ==================================
    // 4. EQUIPOS
    // ==================================

    button.textContent = "Eliminando equipos...";

    await eliminarTabla("equipos");

    // ==================================
    // 5. ACTUALIZAR LA PÁGINA
    // ==================================

    await loadAllData();

    renderAll();

    // ==================================
    // 6. ELIMINAR ESCUDOS Y FOTOGRAFÍAS
    // ==================================

    let totalImagenes = 0;

    for (const bucket of BUCKETS) {
      button.textContent = `Limpiando ${bucket}...`;

      totalImagenes += await vaciarBucket(bucket);
    }

    notify(
      `Reinicio completado. Se eliminaron todos los registros y ${totalImagenes} imágenes.`
    );

  } catch (error) {
    console.error("Error al reiniciar el torneo:", error);

    try {
      await loadAllData();
      renderAll();
    } catch (refreshError) {
      console.error(refreshError);
    }

    showError(error);

  } finally {
    ejecutando = false;

    if (button) {
      button.disabled = false;
      button.textContent = "REINICIAR TODO EL TORNEO";
    }
  }
}
