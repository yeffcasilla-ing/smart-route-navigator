# Sistema Inteligente de Navegación GPS en Tiempo Real (Santo Domingo)

Aplicación multiplataforma de navegación GPS para Android y iOS enfocada inicialmente en Santo Domingo, República Dominicana. Desarrollada con **React Native + Expo + TypeScript** en el frontend y **Python + FastAPI + PostgreSQL** en el backend.

---

## 🌟 Características
* 📍 **GPS en Tiempo Real**: Coordenadas, velocidad, orientación (heading), precisión y altitud.
* 🗺️ **Visualización de Mapas**: Interfaz limpia, oscura y moderna con soporte nativo de Google Maps.
* 🛣️ **Cálculo de Rutas & Alternativas**: Rutas óptimas en Santo Domingo con tiempo estimado de llegada (ETA) y distancia.
* 🔄 **Recalculado Inteligente**: Detección automática de desviación sin sobrecostos de llamadas API.
* 📊 **Historial de Recorridos**: Almacenamiento de trayectos realizados.
* 🛡️ **Costo Mínimo/Cero**: Arquitectura optimizada para desarrollo local sin costo alguno.

---

## 🚀 Requisitos Previos
* **Node.js**: v18+ (Detectado v24.18.0)
* **Python**: 3.10+ (Detectado v3.13.14)
* **Expo Go** app en tu teléfono Android o iOS (para probar GPS real)

---

## 🛠️ Instalación y Configuración

### 1. Backend (FastAPI)
```bash
cd backend
python -m venv venv

# En Windows PowerShell:
.\venv\Scripts\activate

# Instalar dependencias
pip install -r requirements.txt

# Ejecutar el servidor backend en desarrollo
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```
API disponible en: `http://localhost:8000` (Docs Swagger: `http://localhost:8000/docs`)

### Pruebas del Backend
```bash
pytest
```

---

### 2. Aplicación Móvil (React Native + Expo)
```bash
cd mobile
npm install

# Iniciar Expo Dev Server
npx expo start
```
Escanea el código QR desde la app **Expo Go** en tu dispositivo móvil.

---

## 💰 Análisis de Costos y Despliegue en Google Cloud

* **Desarrollo Local**: **$0.00**
  - Servidor FastAPI corriendo localmente.
  - Base de datos local (SQLite dev / PostgreSQL local).
* **Google Cloud (Producción)**:
  - **Cloud Run**: $0.00 (cubierto por el tier gratuito de 2M requests/mes).
  - **Cloud SQL (PostgreSQL)**: Instancia de pago (usar solo en producción final).
  - **Google Maps Routes API**: $200 USD de crédito gratuito mensual proporcionado por Google Cloud.

---

## 📄 Licencia y Autores
Proyecto desarrollado para el Análisis de Movilidad Urbana en Santo Domingo.
