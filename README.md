# Nosotros — Agenda y espacio en pareja en tiempo real

Aplicación web instalable (**PWA**) diseñada para **Android y escritorio** con enfoque de cero fricción: apuntar cualquier cita o recordatorio en 2 segundos y ver los cambios de tu pareja al instante.

## Qué incluye

- **Captura rápida en 2 segundos** (botón `+` o `Ctrl+K`): escribe en español normal como *"Médico 24 dic 10:30"*, *"Cada día pastilla 09:00"* o *"Comprar leche"* y la app interpreta fecha, hora, repetición, quién es y si va al calendario o a la lista de la compra.
- **Portada "Hoy y Mañana"**: al abrir la app ves de un vistazo lo de hoy, mañana, notas fijadas, cuentas atrás y la actividad reciente de tu pareja.
- **Calendario compartido completo**: vista mensual con puntos de color por persona (tú, ella o los dos), filtros y soporte para eventos recurrentes (diarios, semanales, mensuales, anuales).
- **1 toque a Google Calendar / `.ics`** y notificaciones nativas del navegador en Android.
- **Listas compartidas**, **Tablón de notas rápidas** y **Cuentas atrás** para fechas especiales.
- **Sincronización en tiempo real**: funciona inmediatamente en modo local (con sincronización instantánea entre pestañas) y se conecta gratis a **Supabase Realtime** para sincronizar ambos móviles al segundo.

---

## Probar en local ahora mismo

```bash
npm install
npm run dev
```

> **Truco para probar el tiempo real en local**: abre dos pestañas del navegador con la misma URL, selecciona tu perfil en una y el de tu pareja en la otra. Cualquier cambio que hagas en una aparecerá al instante en la otra.

---

## Guía de 3 minutos: Sincronización gratis entre ambos móviles (Supabase)

1. Crea una cuenta gratuita en [supabase.com](https://supabase.com) y pulsa **New Project**.
2. En el menú izquierdo entra en **SQL Editor -> New query**, pega el contenido de [`supabase/schema.sql`](./supabase/schema.sql) y pulsa **Run**.
3. Ve a **Project Settings -> API** y copia:
   - **Project URL** (`https://xxxx.supabase.co`)
   - **anon / public key**
4. Abre la app en ambos móviles, entra en **Ajustes -> Sincronización en tiempo real**, pega la URL, la clave y elegid un **Nombre secreto de espacio** idéntico en ambos teléfonos (ej. `javi-y-ella-2026`). ¡Listo!

---

## Subir gratis a GitHub Pages

1. Crea un repositorio en tu GitHub y sube esta carpeta a la rama `main`.
2. En tu repositorio ve a **Settings -> Pages -> Build and deployment -> Source** y elige **GitHub Actions**.
3. *(Opcional)* Si quieres que la app venga ya conectada a Supabase sin pegar claves en cada móvil, añade en **Settings -> Secrets and variables -> Actions** los 3 secretos: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` y `VITE_SPACE_KEY`.
4. Cada `git push` desplegará automáticamente tu web en `https://tu-usuario.github.io/nombre-repo/`.

### Instalar en Android como app nativa
Abre la URL en **Google Chrome** en vuestros Android -> pulsa **Instalar** en Ajustes (o menú `⋮` -> **Instalar aplicación**). Aparecerá con su propio icono en la pantalla de inicio y sin barra del navegador.
