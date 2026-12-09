# SafeTrip

Portal demostrativo para explorar viajes, administrar reservas y probar controles de seguridad con autenticación multifactor.

## Requisitos

- Java 21 o superior
- Node.js y npm
- MongoDB activo en `localhost:27017`

## Ejecutar localmente

Desde la carpeta del proyecto, abre una terminal para el backend:

```powershell
Set-Location backend
.\mvnw.cmd spring-boot:run
```

En otra terminal, inicia el frontend:

```powershell
Set-Location frontend
npm install
npm start
```

Abre <http://localhost:4200/>. Angular reenvía las solicitudes `/api` al backend en el puerto `8080`. MongoDB utiliza la base de datos `safetrip_db`.

## Funciones

- Catálogo ficticio de vuelos y hoteles con filtros.
- Registro, inicio de sesión con MFA y recuperación de contraseña.
- Reservas de demostración, autorización de pago OTP y cancelación.
- Actividad de cuenta, sesiones revocables y bitácora exportable.
- Simulaciones de phishing y ransomware, con restauración de reservas de prueba.

## Pruebas

Backend:

```powershell
Set-Location backend
.\mvnw.cmd test
```

Frontend:

```powershell
Set-Location frontend
npm test -- --watch=false
npm run build
```

## Importante

Este proyecto es solo una demostración. Los OTP se muestran en pantalla; no se envían por correo. Las ofertas, los pasajeros, los pagos y los respaldos son ficticios. No ingreses documentos personales ni información financiera real.
