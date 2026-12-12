# SafeTrip

Portal demostrativo para explorar viajes, administrar reservas y probar controles de seguridad con autenticación multifactor.

## Requisitos

- JDK 21 (el Maven Enforcer rechaza otras versiones de Java)
- Maven 3.9.6 o superior (o el Maven Wrapper incluido)
- Node.js y npm
- MongoDB activo en `localhost:27017`

## Ejecutar localmente

Para usar las simulaciones, inicia el backend con el perfil `demo`; sus secretos de integridad/OTP son valores de demostración, y el OTP se muestra en la respuesta. No uses este perfil con datos reales. La aplicación usa `prod` si no se especifica un perfil. Configura `SPRING_PROFILES_ACTIVE=demo` solo en desarrollo local.

```powershell
Set-Location backend
$env:SPRING_PROFILES_ACTIVE = "demo"
$env:SAFETRIP_ADMIN_EMAIL = "admin@example.invalid"
$env:SAFETRIP_ADMIN_PASSWORD = "FakeAdminLocal2026!"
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

## Perfiles y configuración segura

- `demo`: habilita las simulaciones de incidentes y la exposición de OTP. Los valores de respaldo para los secretos solo sirven para desarrollo; se pueden reemplazar con variables de entorno.
- `prod`: oculta los OTP y no proporciona valores predeterminados para `SAFETRIP_INTEGRIDAD_SECRETO`, `SAFETRIP_OTP_PEPPER`, `SAFETRIP_CORS_ORIGENES`, `SAFETRIP_ADMIN_EMAIL` ni `SAFETRIP_ADMIN_PASSWORD`. La aplicación debe arrancar con secretos únicos, credenciales admin únicas y orígenes frontend explícitos configurados. AdminBootstrap crea una cuenta inicial solo si falta y no cambia la contraseña de una cuenta existente.
- `application.properties` admite `MONGODB_URI` y `MONGODB_DATABASE`; `SAFETRIP_CORS_ORIGENES` acepta una lista separada por comas.
- Retención de datos: MongoDB elimina logs de seguridad a los 180 días y sesiones al vencer su expiración absoluta de 12 horas. Los registros de auditoría no deben incluir cédulas completas; almacena solo el identificador de usuario y el motivo necesario.
- `.env.example` es una plantilla de referencia, no se carga automáticamente. Configura las variables en el entorno del proceso. `server.forward-headers-strategy=framework` solo debe usarse detrás de un proxy inverso conocido que elimine encabezados `Forwarded`/`X-Forwarded-*` del cliente y establezca sus propios valores. No confíes en esos encabezados desde clientes directos.
- Los límites iniciales por cada 60 segundos son: login 10, MFA 8, recuperación 5 y registro 5 solicitudes por IP. El límite usa una interfaz sustituible por un almacén compartido como Redis; la implementación incluida es local a cada proceso.

Ejemplo de inicio del perfil productivo desde PowerShell, una vez configurados los valores secretos en el entorno:

```powershell
$env:SPRING_PROFILES_ACTIVE = "prod"
Set-Location backend
.\mvnw.cmd spring-boot:run
```

## Importante

Este proyecto es solo una demostración. Los OTP se muestran en pantalla; no se envían por correo. Las ofertas, los pasajeros, los pagos y los respaldos son ficticios. No ingreses documentos personales ni información financiera real.
