# COPA ÁNGELES 2027

## Estructura
- `index.html`: estructura de la página.
- `css/styles.css`: estilos.
- `js/config.js`: conexión de Supabase.
- `js/utils.js`: funciones auxiliares.
- `js/data.js`: consultas a Supabase.
- `js/render.js`: muestra escuelas agrupadas por `escuela_id`, equipos, jugadores, partidos, posiciones y goleadores.
- `js/admin.js`: operaciones del administrador.
- `js/app.js`: inicio y eventos de la página.

## Importante sobre escuelas
Esta versión NO consulta una tabla llamada `escuelas` ni intenta insertar registros en ella. La sección Escuelas agrupa los equipos por el valor existente de `equipos.escuela_id` y muestra `Escuela #1`, etc. No puede mostrar nombres reales de escuelas porque no hay una columna con esos nombres en la tabla `equipos`.

En el formulario de equipos se puede indicar un `escuela_id` que ya exista y sea válido para la relación configurada en Supabase. Si no corresponde a un registro válido, Supabase rechazará el guardado por la clave foránea. También se puede dejar vacío.

## Publicar en GitHub
Sube `index.html`, la carpeta `css` y la carpeta `js` a la raíz del repositorio, conservando los nombres y las rutas. No subas únicamente el archivo ZIP.

## Nota
El código conserva los nombres de tablas y columnas usados en el código que compartiste: `equipos`, `jugadores`, `partidos`, `vista_tabla_posiciones`, `goleadores`, y campos como `categoría`, `escuela_id`, `equipo_local_id`, etc. Si algún nombre real en Supabase es distinto, habrá que ajustar esa consulta concreta.
