// Conexión del proyecto. La clave publishable/anon puede estar en el navegador.
const SUPABASE_URL = "https://aolfniosatftgedybfcn.supabase.co";
const SUPABASE_KEY = "sb_publishable_jQJZ9CzilxypNeHw03fguA_Dofo6NlC";

export const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
