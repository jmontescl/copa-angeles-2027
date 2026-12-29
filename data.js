
import { db } from "./config.js";

export const state = {
  equipos: [],
  jugadores: [],
  partidos: [],
  posiciones: [],
  goles: []
};

// ======================================
// EQUIPOS
// ======================================

export async function loadEquipos() {
  const { data, error } = await db
    .from("equipos")
    .select("*")
    .order("id");

  if (error) throw error;

  state.equipos = data || [];
}

// ======================================
// JUGADORES
// ======================================

export async function loadJugadores() {
  const { data, error } = await db
    .from("jugadores")
    .select("*")
    .order("nombre");

  if (error) throw error;

  state.jugadores = data || [];
}

// ======================================
// PARTIDOS
// ======================================

export async function loadPartidos() {
  const { data, error } = await db
    .from("partidos")
    .select("*")
    .order("fecha", { ascending: true });

  if (error) throw error;

  state.partidos = data || [];
}

// ======================================
// POSICIONES
// ======================================

export async function loadPosiciones() {
  const { data, error } = await db
    .from("vista_tabla_posiciones")
    .select("*")
    .order("puntos", { ascending: false });

  if (error) throw error;

  state.posiciones = data || [];
}

// ======================================
// GOLEADORES
// ======================================

export async function loadGoles() {
  const { data, error } = await db
    .from("goleadores")
    .select("jugador_id,goles");

  if (error) throw error;

  state.goles = data || [];
}

// ======================================
// CARGAR TODOS LOS DATOS
// ======================================

export async function loadAllData() {
  await Promise.all([
    loadEquipos(),
    loadJugadores(),
    loadPartidos(),
    loadPosiciones(),
    loadGoles()
  ]);
}
