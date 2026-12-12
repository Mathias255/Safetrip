package com.safetrip.backend.service;

import com.safetrip.backend.model.CodigoMfa;
import com.safetrip.backend.model.LogSeguridad;
import com.safetrip.backend.model.Usuario;
import com.safetrip.backend.repository.CodigoMfaRepository;
import com.safetrip.backend.repository.LogSeguridadRepository;
import com.safetrip.backend.repository.UsuarioRepository;
import com.safetrip.backend.security.HmacSha256;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import java.security.SecureRandom;
import java.security.MessageDigest;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.Map;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;

@Service
public class AuthService {

    private static final String HASH_CONTRASENA_FALSA = new BCryptPasswordEncoder().encode("safetrip-usuario-inexistente");
    private final UsuarioRepository usuarioRepository;
    private final CodigoMfaRepository codigoMfaRepository;
    private final LogSeguridadRepository logSeguridadRepository;
    private final PasswordEncoder passwordEncoder;
    private final SesionSeguraService sessionService;
    private final MongoTemplate mongoTemplate;
    private final boolean exponerOtp;
    private final String otpPepper;
    private final SecureRandom random = new SecureRandom();

    public AuthService(UsuarioRepository usuarioRepository,
                       CodigoMfaRepository codigoMfaRepository,
                       LogSeguridadRepository logSeguridadRepository,
                       PasswordEncoder passwordEncoder,
                       SesionSeguraService sessionService,
                       MongoTemplate mongoTemplate,
                       @org.springframework.beans.factory.annotation.Value("${safetrip.demo.exponer-otp:false}") boolean exponerOtp,
                       @org.springframework.beans.factory.annotation.Value("${safetrip.otp.pepper}") String otpPepper) {
        this.usuarioRepository = usuarioRepository;
        this.codigoMfaRepository = codigoMfaRepository;
        this.logSeguridadRepository = logSeguridadRepository;
        this.passwordEncoder = passwordEncoder;
        this.sessionService = sessionService;
        this.mongoTemplate = mongoTemplate;
        this.exponerOtp = exponerOtp;
        HmacSha256.validarSecreto(otpPepper, "safetrip.otp.pepper");
        this.otpPepper = otpPepper;
    }

    public Usuario registrar(String nombre, String email, String password, String ipOrigen, String dispositivo) {
        if (nombre == null || nombre.isBlank() || nombre.length() > 100) {
            throw new IllegalArgumentException("Ingresa un nombre válido.");
        }
        if (email == null || !email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
            throw new IllegalArgumentException("Ingresa un correo electrónico válido.");
        }
        validarContrasena(password);

        email = email.trim().toLowerCase();
        if (usuarioRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("No se pudo completar el registro.");
        }

        Usuario usuario = new Usuario();
        usuario.setNombre(nombre.trim());
        usuario.setEmail(email);
        usuario.setPasswordHash(passwordEncoder.encode(password));
        usuario.setRol("USER");
        usuario.setMfaHabilitado(true);
        usuario.setMetodoMfa("OTP_EMAIL");
        usuario.setIntentosFallidos(0);
        usuario.setEstadoCuenta("ACTIVA");
        usuario.setBloqueadaHasta(null);
        usuario.setUltimoCambioClave(Instant.now());
        usuario.setCreadoEn(Instant.now());

        Usuario guardado;
        try {
            guardado = usuarioRepository.save(usuario);
        } catch (DuplicateKeyException e) {
            throw new IllegalArgumentException("No se pudo completar el registro.");
        }
        registrarLog("REGISTRO_USUARIO", "BAJA", guardado.getId(), ipOrigen, dispositivo,
                "Cuenta creada con MFA activo");
        return guardado;
    }

    public Map<String, Object> iniciarSesion(String email, String password, String ipOrigen, String dispositivo) {
        if (email == null || password == null) {
            throw new IllegalArgumentException("Credenciales inválidas.");
        }
        email = email.trim().toLowerCase();
        Usuario usuario = usuarioRepository.findByEmail(email).orElse(null);
        if (usuario == null) {
            passwordEncoder.matches(password, HASH_CONTRASENA_FALSA);
            throw new IllegalArgumentException("Credenciales inválidas.");
        }

        if ("ADMIN".equalsIgnoreCase(usuario.getRol())) {
            registrarLog("INTENTO_ACCESO_BLOQUEADO", "MEDIA", usuario.getId(), ipOrigen, dispositivo,
                    "Intento de acceso de administrador por el portal de viajeros");
            throw new IllegalStateException("Esta cuenta es de administrador. Ingresa desde el apartado de administración.");
        }

        if ("BLOQUEADA_PHISHING".equals(usuario.getEstadoCuenta())) {
            registrarLog("INTENTO_ACCESO_BLOQUEADO", "ALTA", usuario.getId(), ipOrigen, dispositivo,
                    "Acceso rechazado: cuenta bloqueada por incidente de phishing");
            throw new IllegalStateException("Cuenta bloqueada por alerta de phishing. Requiere recuperación.");
        }

        if (usuario.getBloqueadaHasta() != null) {
            if (usuario.getBloqueadaHasta().isAfter(Instant.now())) {
                throw new IllegalStateException("Cuenta bloqueada temporalmente por múltiples intentos fallidos.");
            }
            usuario.setIntentosFallidos(0);
            usuario.setEstadoCuenta("ACTIVA");
            usuario.setBloqueadaHasta(null);
            usuarioRepository.save(usuario);
        }

        if (!passwordEncoder.matches(password, usuario.getPasswordHash())) {
            int intentos = usuario.getIntentosFallidos() + 1;
            usuario.setIntentosFallidos(intentos);

            if (intentos >= 3) {
                usuario.setEstadoCuenta("BLOQUEADA_INTENTOS");
                usuario.setBloqueadaHasta(Instant.now().plus(5, ChronoUnit.MINUTES));
                usuarioRepository.save(usuario);
                registrarLog("BLOQUEO_CUENTA", "ALTA", usuario.getId(), ipOrigen, dispositivo,
                        "Cuenta bloqueada 5 minutos tras 3 intentos fallidos");
                throw new IllegalStateException("Credenciales inválidas.");
            }

            usuarioRepository.save(usuario);
            registrarLog("INTENTO_FALLIDO", "MEDIA", usuario.getId(), ipOrigen, dispositivo,
                    "Contraseña incorrecta (intento " + intentos + " de 3)");
            throw new IllegalArgumentException("Credenciales inválidas.");
        }

        usuario.setIntentosFallidos(0);
        usuario.setEstadoCuenta("ACTIVA");
        usuario.setBloqueadaHasta(null);
        usuarioRepository.save(usuario);

        invalidarCodigosPendientes(usuario.getId());
        String codigoOtp = generarYGuardarOtp(usuario.getId(), "LOGIN");
        registrarLog("MFA_GENERADO", "BAJA", usuario.getId(), ipOrigen, dispositivo,
                "Credenciales válidas. OTP generado para segundo factor.");

        Map<String, Object> respuesta = new HashMap<>();
        respuesta.put("requiereMfa", true);
        respuesta.put("usuarioId", usuario.getId());
        respuesta.put("mensaje", "Ingresa el código OTP de 6 dígitos.");
        if (exponerOtp) respuesta.put("codigoOtpSimulado", codigoOtp);
        return respuesta;
    }

    public Map<String, Object> verificarMfa(String usuarioId, String codigoIngresado, String ipOrigen, String dispositivo) {
        Usuario usuario = usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new IllegalArgumentException("Usuario no encontrado."));

        if ("ADMIN".equalsIgnoreCase(usuario.getRol())) {
            registrarLog("INTENTO_ACCESO_BLOQUEADO", "MEDIA", usuario.getId(), ipOrigen, dispositivo,
                    "Intento de acceso de administrador por el portal de viajeros");
            throw new IllegalStateException("Esta cuenta es de administrador. Ingresa desde el apartado de administración.");
        }

        if ("BLOQUEADA_PHISHING".equals(usuario.getEstadoCuenta())) {
            throw new IllegalStateException("Cuenta bloqueada por alerta de phishing. Requiere recuperación.");
        }
        if (usuario.getBloqueadaHasta() != null && usuario.getBloqueadaHasta().isAfter(Instant.now())) {
            throw new IllegalStateException("Cuenta bloqueada temporalmente por múltiples intentos fallidos.");
        }

        CodigoMfa codigoMfa = codigoMfaRepository
                .findTopByUsuarioIdAndPropositoAndUsadoFalseOrderByCreadoEnDesc(usuarioId, "LOGIN")
                .orElseThrow(() -> new IllegalStateException("No hay un código MFA pendiente."));

        if (codigoMfa.getExpiraEn().isBefore(Instant.now())) {
            registrarLog("MFA_EXPIRADO", "MEDIA", usuarioId, ipOrigen, dispositivo, "Intento con código OTP vencido");
            throw new IllegalStateException("El código OTP ha expirado.");
        }

        if (!verificarOtp(codigoIngresado, codigoMfa.getCodigoHash())) {
            int intentos = incrementarIntentosOtp(codigoMfa).getIntentosFallidos();
            registrarLog("MFA_FALLIDO", "ALTA", usuarioId, ipOrigen, dispositivo, "Código OTP incorrecto");
            throw new IllegalArgumentException(intentos >= 3
                    ? "Código OTP invalidado tras 3 intentos. Inicia sesión para solicitar otro."
                    : "Código OTP incorrecto. Intentos: " + intentos + "/3");
        }

        if (!consumirOtp(codigoMfa)) throw new IllegalStateException("El código OTP ya fue utilizado.");

        registrarLog("LOGIN_EXITOSO", "BAJA", usuarioId, ipOrigen, dispositivo, "Acceso concedido tras validación MFA");
        SesionSeguraService.SesionCreada sesion = sessionService.crear(usuarioId, dispositivo, ipOrigen);

        Map<String, Object> respuesta = new HashMap<>();
        respuesta.put("autenticado", true);
        respuesta.put("usuarioId", usuario.getId());
        respuesta.put("nombre", usuario.getNombre());
        respuesta.put("email", usuario.getEmail());
        respuesta.put("rol", usuario.getRol());
        respuesta.put("token", sesion.token());
        respuesta.put("sesionId", sesion.sesion().getId());
        respuesta.put("expiraEn", sesion.sesion().getExpiraEn());
        return respuesta;
    }

    public Map<String, Object> iniciarSesionAdmin(String email, String password, String ipOrigen, String dispositivo) {
        if (email == null || password == null || email.isBlank() || password.isBlank()) {
            throw new IllegalArgumentException("Credenciales de administrador inválidas.");
        }
        String emailNormalizado = email.trim().toLowerCase();
        Usuario usuario = usuarioRepository.findByEmail(emailNormalizado).orElse(null);
        if (usuario == null) {
            passwordEncoder.matches(password, HASH_CONTRASENA_FALSA);
            throw new IllegalArgumentException("Credenciales de administrador inválidas.");
        }

        if (!"ADMIN".equalsIgnoreCase(usuario.getRol())) {
            registrarLog("INTENTO_ACCESO_BLOQUEADO", "ALTA", usuario.getId(), ipOrigen, dispositivo,
                    "Usuario sin permisos intentó ingresar al apartado de administrador");
            throw new SecurityException("Acceso denegado: los usuarios normales no tienen permisos de administrador.");
        }

        if ("BLOQUEADA_PHISHING".equals(usuario.getEstadoCuenta())) {
            registrarLog("INTENTO_ACCESO_BLOQUEADO", "ALTA", usuario.getId(), ipOrigen, dispositivo,
                    "Acceso de administrador rechazado: cuenta bloqueada por incidente");
            throw new IllegalStateException("Cuenta de administrador bloqueada.");
        }

        if (usuario.getBloqueadaHasta() != null) {
            if (usuario.getBloqueadaHasta().isAfter(Instant.now())) {
                throw new IllegalStateException("Cuenta de administrador bloqueada temporalmente por intentos fallidos.");
            }
            usuario.setIntentosFallidos(0);
            usuario.setEstadoCuenta("ACTIVA");
            usuario.setBloqueadaHasta(null);
            usuarioRepository.save(usuario);
        }

        if (!passwordEncoder.matches(password, usuario.getPasswordHash())) {
            int intentos = usuario.getIntentosFallidos() + 1;
            usuario.setIntentosFallidos(intentos);
            if (intentos >= 3) {
                usuario.setEstadoCuenta("BLOQUEADA_INTENTOS");
                usuario.setBloqueadaHasta(Instant.now().plus(5, ChronoUnit.MINUTES));
                usuarioRepository.save(usuario);
                registrarLog("BLOQUEO_CUENTA", "ALTA", usuario.getId(), ipOrigen, dispositivo,
                        "Cuenta de administrador bloqueada 5 minutos tras 3 intentos fallidos");
                throw new IllegalStateException("Cuenta de administrador bloqueada temporalmente por intentos fallidos.");
            }
            usuarioRepository.save(usuario);
            registrarLog("INTENTO_FALLIDO", "MEDIA", usuario.getId(), ipOrigen, dispositivo,
                    "Contraseña incorrecta en acceso de administrador (intento " + intentos + " de 3)");
            throw new IllegalArgumentException("Credenciales de administrador inválidas.");
        }

        usuario.setIntentosFallidos(0);
        usuario.setEstadoCuenta("ACTIVA");
        usuario.setBloqueadaHasta(null);
        usuarioRepository.save(usuario);

        usuario.setMfaHabilitado(true);
        usuarioRepository.save(usuario);
        invalidarCodigosPendientes(usuario.getId(), "LOGIN_ADMIN");
        String codigoOtp = generarYGuardarOtp(usuario.getId(), "LOGIN_ADMIN");
        registrarLog("MFA_GENERADO", "BAJA", usuario.getId(), ipOrigen, dispositivo,
                "OTP generado para segundo factor administrativo");
        Map<String, Object> respuesta = new HashMap<>();
        respuesta.put("requiereMfa", true);
        respuesta.put("usuarioId", usuario.getId());
        respuesta.put("rol", "ADMIN");
        respuesta.put("mensaje", "Ingresa el código OTP de administrador.");
        if (exponerOtp) respuesta.put("codigoOtpSimulado", codigoOtp);
        return respuesta;
    }

    public Map<String, Object> verificarMfaAdmin(String usuarioId, String codigoIngresado,
                                                  String ipOrigen, String dispositivo) {
        Usuario usuario = usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new IllegalArgumentException("Credenciales inválidas."));
        if (!"ADMIN".equalsIgnoreCase(usuario.getRol())) throw new SecurityException("Acceso denegado.");
        CodigoMfa otp = codigoMfaRepository
                .findTopByUsuarioIdAndPropositoAndUsadoFalseOrderByCreadoEnDesc(usuarioId, "LOGIN_ADMIN")
                .orElseThrow(() -> new IllegalStateException("No hay un código MFA pendiente."));
        if (otp.getExpiraEn().isBefore(Instant.now())) throw new IllegalStateException("El código OTP ha expirado.");
        if (!verificarOtp(codigoIngresado, otp.getCodigoHash())) {
            int intentos = incrementarIntentosOtp(otp).getIntentosFallidos();
            throw new IllegalArgumentException(intentos >= 3 ? "Código OTP invalidado. Inicia sesión nuevamente." : "Código OTP incorrecto.");
        }
        if (!consumirOtp(otp)) throw new IllegalStateException("El código OTP ya fue utilizado.");
        SesionSeguraService.SesionCreada sesion = sessionService.crear(usuarioId, dispositivo, ipOrigen);
        registrarLog("LOGIN_EXITOSO", "BAJA", usuarioId, ipOrigen, dispositivo, "Acceso administrativo concedido tras MFA");
        Map<String, Object> respuesta = new HashMap<>();
        respuesta.put("autenticado", true);
        respuesta.put("usuarioId", usuarioId);
        respuesta.put("nombre", usuario.getNombre());
        respuesta.put("email", usuario.getEmail());
        respuesta.put("rol", "ADMIN");
        respuesta.put("token", sesion.token());
        respuesta.put("sesionId", sesion.sesion().getId());
        respuesta.put("expiraEn", sesion.sesion().getExpiraEn());
        return respuesta;
    }

    public Map<String, Object> solicitarRecuperacion(String email) {
        Map<String, Object> respuesta = new HashMap<>();
        respuesta.put("mensaje", "Si el correo está registrado, recibirás un código de recuperación.");
        String codigoDemo = String.format("%06d", random.nextInt(1_000_000));
        if (email != null && !email.isBlank()) {
            usuarioRepository.findByEmail(email.trim().toLowerCase()).ifPresent(usuario -> {
                invalidarCodigosPendientes(usuario.getId(), "RECUPERACION");
                String codigoGenerado = generarYGuardarOtp(usuario.getId(), "RECUPERACION");
                if (exponerOtp) respuesta.put("codigoOtpSimulado", codigoGenerado);
            });
        }
        if (exponerOtp && !respuesta.containsKey("codigoOtpSimulado")) {
            respuesta.put("codigoOtpSimulado", codigoDemo);
        }
        return respuesta;
    }

    public void restablecerPassword(String email, String codigoIngresado, String nuevaPassword,
                                   String ipOrigen, String dispositivo) {
        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("Ingresa el correo de la cuenta.");
        }
        validarContrasena(nuevaPassword);
        Usuario usuario = usuarioRepository.findByEmail(email.trim().toLowerCase())
                .orElseThrow(() -> new IllegalArgumentException("Código o correo inválido."));
        CodigoMfa codigoMfa = codigoMfaRepository
                .findTopByUsuarioIdAndPropositoAndUsadoFalseOrderByCreadoEnDesc(usuario.getId(), "RECUPERACION")
                .orElseThrow(() -> new IllegalArgumentException("No hay un código de recuperación pendiente."));
        if (codigoMfa.getExpiraEn().isBefore(Instant.now())) {
            codigoMfa.setUsado(true);
            codigoMfaRepository.save(codigoMfa);
            throw new IllegalArgumentException("El código OTP ha expirado.");
        }
        if (!verificarOtp(codigoIngresado, codigoMfa.getCodigoHash())) {
            int intentos = incrementarIntentosOtp(codigoMfa).getIntentosFallidos();
            throw new IllegalArgumentException(intentos >= 3
                    ? "Código invalidado tras 3 intentos. Solicita uno nuevo."
                    : "Código incorrecto. Intentos: " + intentos + "/3");
        }

        if (!consumirOtp(codigoMfa)) throw new IllegalStateException("El código OTP ya fue utilizado.");
        usuario.setPasswordHash(passwordEncoder.encode(nuevaPassword));
        usuario.setUltimoCambioClave(Instant.now());
        usuario.setIntentosFallidos(0);
        usuario.setBloqueadaHasta(null);
        usuario.setEstadoCuenta("ACTIVA");
        usuarioRepository.save(usuario);
        invalidarCodigosPendientes(usuario.getId());
        revocarSesiones(usuario.getId());
        registrarLog("CLAVE_RESTABLECIDA", "MEDIA", usuario.getId(), ipOrigen, dispositivo,
                "Credenciales restablecidas mediante OTP; sesiones anteriores revocadas.");
    }

    public String generarYGuardarOtp(String usuarioId, String proposito) {
        return generarYGuardarOtp(usuarioId, proposito, null);
    }

    public String generarYGuardarOtp(String usuarioId, String proposito, String recursoId) {
        String codigoPlano = String.format("%06d", random.nextInt(1_000_000));
        CodigoMfa mfa = new CodigoMfa();
        mfa.setUsuarioId(usuarioId);
        mfa.setRecursoId(recursoId);
        mfa.setCodigoHash(HmacSha256.calcular(otpPepper, codigoPlano));
        mfa.setProposito(proposito);
        mfa.setExpiraEn(Instant.now().plus(5, ChronoUnit.MINUTES));
        mfa.setUsado(false);
        mfa.setCreadoEn(Instant.now());
        codigoMfaRepository.save(mfa);
        return codigoPlano;
    }

    public boolean verificarOtp(String codigoIngresado, String codigoHash) {
        if (codigoIngresado == null || codigoHash == null) return false;
        byte[] esperado = HmacSha256.calcular(otpPepper, codigoIngresado).getBytes(StandardCharsets.US_ASCII);
        byte[] almacenado = codigoHash.getBytes(StandardCharsets.US_ASCII);
        return MessageDigest.isEqual(esperado, almacenado);
    }

    public boolean consumirOtp(CodigoMfa otp) {
        if (otp.getId() == null) return false;
        Query pendiente = Query.query(Criteria.where("_id").is(otp.getId())
                .and("usado").is(false).and("expiraEn").gt(Instant.now()));
        CodigoMfa consumido = mongoTemplate.findAndModify(pendiente,
                new Update().set("usado", true), FindAndModifyOptions.options().returnNew(true), CodigoMfa.class);
        if (consumido == null) return false;
        otp.setUsado(true);
        return true;
    }

    public CodigoMfa incrementarIntentosOtp(CodigoMfa codigo) {
        if (codigo.getId() == null) {
            throw new IllegalStateException("El código OTP no tiene identificador persistido.");
        }

        FindAndModifyOptions options = FindAndModifyOptions.options().returnNew(true);
        Query intentosDisponibles = Query.query(Criteria.where("_id").is(codigo.getId())
                .and("usado").is(false)
                .and("intentosFallidos").lt(2));
        CodigoMfa actualizado = mongoTemplate.findAndModify(
                intentosDisponibles, new Update().inc("intentosFallidos", 1), options, CodigoMfa.class);
        if (actualizado != null) return actualizado;

        Query ultimoIntento = Query.query(Criteria.where("_id").is(codigo.getId())
                .and("usado").is(false)
                .and("intentosFallidos").is(2));
        actualizado = mongoTemplate.findAndModify(
                ultimoIntento,
                new Update().inc("intentosFallidos", 1).set("usado", true),
                options,
                CodigoMfa.class);
        if (actualizado != null) return actualizado;

        throw new IllegalStateException("El código OTP ya no acepta intentos.");
    }

    public void invalidarCodigosPendientes(String usuarioId) {
        var codigosPendientes = codigoMfaRepository.findAllByUsuarioIdAndUsadoFalse(usuarioId);
        codigosPendientes.forEach(codigo -> codigo.setUsado(true));
        if (!codigosPendientes.isEmpty()) {
            codigoMfaRepository.saveAll(codigosPendientes);
        }
    }

    public void invalidarCodigosPendientes(String usuarioId, String proposito) {
        var codigosPendientes = codigoMfaRepository
                .findAllByUsuarioIdAndPropositoAndUsadoFalse(usuarioId, proposito);
        codigosPendientes.forEach(codigo -> codigo.setUsado(true));
        if (!codigosPendientes.isEmpty()) {
            codigoMfaRepository.saveAll(codigosPendientes);
        }
    }

    public void revocarSesiones(String usuarioId) {
        sessionService.cerrarTodas(usuarioId);
    }

    public void registrarLog(String tipoEvento, String severidad, String usuarioId,
                             String ipOrigen, String dispositivo, String detalle) {
        LogSeguridad log = new LogSeguridad();
        log.setTipoEvento(tipoEvento);
        log.setSeveridad(severidad);
        log.setUsuarioId(usuarioId);
        log.setIpOrigen(ipOrigen != null && !ipOrigen.isBlank() ? ipOrigen : "desconocida");
        log.setDispositivo(dispositivo != null && !dispositivo.isBlank() ? dispositivo : "No especificado");
        log.setDetalle(detalle);
        log.setFechaEvento(Instant.now());
        logSeguridadRepository.save(log);
    }

    private void validarContrasena(String password) {
        if (password == null || password.length() < 12
                || !password.matches(".*[A-Z].*")
                || !password.matches(".*[a-z].*")
                || !password.matches(".*\\d.*")
                || !password.matches(".*[^A-Za-z0-9].*")) {
            throw new IllegalArgumentException(
                    "La contraseña debe tener 12 caracteres e incluir mayúscula, minúscula, número y símbolo.");
        }
    }
}
