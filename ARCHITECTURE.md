# Arquitectura del Sistema: Navegación GPS Santo Domingo

## 1. Vista General de la Arquitectura

```text
+-------------------------------------------------------------+
|                Aplicación Móvil (React Native + Expo)       |
|  - UI / HUD Moderno                                         |
|  - Expo Location (Geolocalización en Tiempo Real)           |
|  - React Native Maps (Renderizado de Mapas)                 |
+------------------------------+------------------------------+
                               |
                               | HTTP / REST (JSON API)
                               v
+-------------------------------------------------------------+
|                    Backend (Python FastAPI)                 |
|  - Router de Autenticación (JWT)                            |
|  - Router de Navegación & Rutas                             |
|  - Router de Historial de Recorridos                        |
|  - Servicio Abstraído: GoogleMapsService / Mock Routing     |
+------------------------------+------------------------------+
                               |
                 +-------------+-------------+
                 |                           |
                 v                           v
+---------------------------------+ +-------------------------+
| Base de Datos PostgreSQL        | | Google Maps Platform    |
| (Dev: SQLite local $0.00)       | | - Routes API            |
| (Prod: Cloud SQL PostgreSQL)    | | - Maps SDK              |
+---------------------------------+ +-------------------------+
```

## 2. Componentes Clave

### Frontend (Mobile)
* **React Native + Expo + TypeScript**: Interfaz nativa reactiva multiplataforma.
* **Modulo GPS**: Captura `latitude`, `longitude`, `speed`, `heading`, `accuracy` y `timestamp`.
* **Motor de Desviación**: Algoritmo del lado del cliente que detecta si el vehículo se aleja de la polilínea asignada antes de llamar al recalculado del backend.

### Backend (API REST FastAPI)
* **Layered Architecture**: Decoupled routes, services, schemas, and models.
* **GoogleMapsService**: Adaptador modular para solicitar rutas a Google Routes API con fallback y caché en memoria/DB.

### Base de Datos
* **ORM SQLAlchemy / Pydantic**: Compatibilidad total tanto en desarrollo local (SQLite / PostgreSQL local) como en producción (Google Cloud SQL PostgreSQL).

---

## 3. Estrategia de Costo Mínimo ($0.00 en Desarrollo)
1. **No Cloud SQL in Dev**: SQLite local por defecto (`dev_navigation.db`).
2. **APIs de Mapas Cheadas**: Se evita facturación innecesaria.
3. **Smart GPS Throttling**: Recalculados solo por desviación real (>35m).
