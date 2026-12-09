# SafeTrip Frontend

## Ejecutar en desarrollo

Se requiere Java 21, Node.js/npm y MongoDB activo en `localhost:27017`. Desde la raíz del proyecto, inicia primero Spring Boot:

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

En otra terminal, desde la raíz del proyecto, inicia Angular:

```powershell
cd frontend
npm start
```

Abre `http://localhost:4200/`. El proxy de desarrollo reenvía `/api` a Spring Boot en el puerto `8080`. Si aparece un error de ruta, confirma que ambos procesos sigan activos.

El OTP se muestra en pantalla únicamente para facilitar la demostración; no hay envío por correo ni procesamiento real de pagos. Aunque el backend revoca las sesiones tras 15 minutos de inactividad, el token bearer se mantiene solo en memoria del navegador. Antes de usar datos reales se requiere configurar un canal de OTP y una pasarela de pago.

Incluye catálogo ficticio de vuelos/hoteles, resumen de reservas y alertas, detalle/cancelación de itinerarios, actividad de sesiones, recuperación por OTP de demostración, filtros y exportación CSV de la bitácora, y restauración desde snapshots de prueba. El backend usa sesiones bearer revocables con inactividad de 15 minutos; el navegador mantiene el token solo en memoria. La ubicación se limita a la IP/red local y no se consulta geolocalización.

La portada permite explorar ofertas sin iniciar sesión; el botón superior abre el acceso en un modal. Ya dentro, el logotipo SafeTrip vuelve al resumen sin recargar la aplicación ni cerrar la sesión. La sesión se conserva al navegar entre secciones, pero se pierde al recargar o cerrar la pestaña porque el token no se guarda en almacenamiento persistente.

## Build y pruebas

```powershell
npm run build
npm test
```
