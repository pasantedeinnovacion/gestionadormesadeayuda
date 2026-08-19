# Mesa de Ayuda HUN — Frontend

Esta carpeta contiene únicamente el frontend del aplicativo.

## Incluye
- Páginas HTML
- CSS
- JavaScript del frontend
- Logo institucional
- `index.html` para abrir el aplicativo en Vercel
- `js/api-config.js` como punto de conexión con Google Apps Script

## Pendiente
Cuando se despliegue la API de Google Apps Script, colocar su URL `/exec` en:

`js/api-config.js`

No incluye Node.js, Express, Excel local ni archivos de backend.

## Endpoints requeridos por el backend (Google Apps Script)

Además de los ya existentes (`/resumen`, `/solicitudes`, `/solicitudes/:id`), esta
versión del frontend agrega el seguimiento por "casos" (una persona = un caso, y
dentro de ese caso quedan todas sus mesas de ayuda). El backend debe exponer:

### GET /casos?q=&estado=&fechaSolicitud=
Lista de personas/casos agrupados.
```json
{
  "casos": [
    { "nombre": "Miguel Torres", "cargo": "Docente", "contacto": "m.torres@hun.edu.co",
      "totalMesas": 3, "pendientes": 1, "estado": "En proceso", "ultimaActividad": "2026-08-10" }
  ],
  "total": 1
}
```

### GET /casos/:nombre
Detalle de un caso: datos de la persona + todas sus mesas de ayuda.
```json
{
  "persona": { "nombre": "Miguel Torres", "cargo": "Docente", "contacto": "m.torres@hun.edu.co" },
  "mesas": [
    { "ID Solicitud": "MDA-000128", "Tipo de solicitud": "Creación de usuario REDCap",
      "Fecha de solicitud": "2026-08-08", "Fecha de montaje": "2026-08-09",
      "Fecha de respuesta": "2026-08-10", "Estado": "Resuelta", "Responsable": "Carlos Jiménez" }
  ]
}
```

### Campos nuevos en POST /solicitudes y en cada fila de /solicitudes
El formulario "Nueva solicitud" ahora también envía:
- `fechaSolicitud` — fecha en que la persona hace la solicitud (obligatoria)
- `fechaMontaje` — fecha en que se monta la mesa de ayuda (opcional, se puede llenar después)
- `fechaRespuesta` — fecha en que responden la mesa de ayuda (opcional, se puede llenar después)

Estos deben guardarse en la hoja de cálculo como `Fecha de solicitud`, `Fecha de
montaje` y `Fecha de respuesta`, y devolverse con esos mismos nombres de columna
en `/solicitudes` y `/casos/:nombre`, ya que el frontend los lee por esas llaves
exactas (ver `js/app.js`).


## Login
La entrada del frontend es `login.html`. El frontend envía `nombre`, `correo`, `password` y `rol` al endpoint `POST /login` de Google Apps Script. La API debe validar las credenciales y devolver, como mínimo:
```json
{ "ok": true, "usuario": { "nombre": "Miguel Torres", "correo": "m.torres@hun.edu.co", "rol": "Administrador" } }
```
Las páginas internas requieren una sesión de frontend y los enlaces de Panel, Reportes, Configuración y Casos se ocultan para usuarios con rol `Usuario`. La autorización real debe hacerse también en Google Apps Script; ocultar enlaces no es una medida de seguridad.
