import { db } from "./config.js";

export const state = {
  equipos: [],
  jugadores: [],
  partidos: [],
  posiciones: [],
  goles: []
};

export async function loadEquipos() {
  const { data, error } = await db.from("equipos").select("*").order("id");
  if (error) throw error;
  state.equipos = data || [];
}

export async function loadJugadores() {
  const { data, error } = await db.from("jugadores").select("*").order("nombre");
  if (error) throw error;
  state.jugadores = data || [];
}

export async function loadPartidos() {
  const { data, error } = await db.from("partidos").select("*").order("fecha", { ascending: true });
  if (error) throw error;
  state.partidos = data || [];
}

export async function loadPosiciones() {
  const { data, error } = await db.from("vista_tabla_posiciones").select("*");
  if (error) throw error;
  state.posiciones = data || [];
}

export async function loadGoles() {
  const { data, error } = await db.from("goleadores").select("jugador_id,goles");
  if (error) throw error;
  state.goles = data || [];
}

export async function loadAllData() {
  // Se cargan primero los equipos porque jugadores, partidos y posiciones los utilizan.
  await loadEquipos();
  await loadJugadores();
  await loadPartidos();
  await loadPosiciones();
  await loadGoles();
}
