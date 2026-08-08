# Documentación de la API REST - Sistema GPS Santo Domingo

Servidor Base Local: `http://localhost:8000`
Documentación Interactiva Swagger UI: `http://localhost:8000/docs`

---

## Endpoints Principales

### 1. Sistema & Health
* **`GET /`**: Información del sistema y estado operativo.
* **`GET /health`**: Healthcheck del backend y conexión a base de datos.

### 2. Autenticación (Fase 6)
* **`POST /api/v1/auth/register`**: Registro de usuarios.
* **`POST /api/v1/auth/login`**: Inicio de sesión (retorna token JWT).
* **`GET /api/v1/auth/me`**: Perfil del usuario autenticado.

### 3. Rutas y Navegación (Fase 4 & 5)
* **`POST /api/v1/routes/calculate`**:
  * Body: `{ origin: { lat, lng }, destination: { lat, lng } }`
  * Response: Ruta principal, rutas alternativas, tiempo estimado, distancia y polilíneas.
* **`POST /api/v1/routes/recalculate`**:
  * Body: `{ current_location: { lat, lng }, destination: { lat, lng } }`
  * Response: Nueva ruta ajustada.

### 4. Historial de Recorridos (Fase 6)
* **`GET /api/v1/history`**: Obtener lista de recorridos guardados.
* **`POST /api/v1/history`**: Guardar un nuevo recorrido finalizado.
