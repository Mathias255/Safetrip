package com.safetrip.backend.service;

import com.safetrip.backend.model.CodigoMfa;
import com.safetrip.backend.model.Usuario;
import com.safetrip.backend.repository.CodigoMfaRepository;
import com.safetrip.backend.repository.LogSeguridadRepository;
import com.safetrip.backend.repository.UsuarioRepository;
import com.safetrip.backend.security.HmacSha256;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.Optional;
import java.time.Instant;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class AuthServiceTests {

    private static final String EMAIL_ADMIN_PRUEBA = "admin-test@example.invalid";
    private static final String CLAVE_ADMIN_PRUEBA = "FakeAdminTest2026!";
    private static final String CLAVE_USUARIO_PRUEBA = "FakeUserTest2026!";

    private final UsuarioRepository usuarioRepository = mock(UsuarioRepository.class);
    private final CodigoMfaRepository codigoMfaRepository = mock(CodigoMfaRepository.class);
    private final LogSeguridadRepository logRepository = mock(LogSeguridadRepository.class);
    private final PasswordEncoder passwordEncoder = mock(PasswordEncoder.class);
    private final SesionSeguraService sessionService = mock(SesionSeguraService.class);
    private final MongoTemplate mongoTemplate = mock(MongoTemplate.class);
    private final AuthService service = new AuthService(
            usuarioRepository, codigoMfaRepository, logRepository, passwordEncoder, sessionService, mongoTemplate,
            false, "test-otp-pepper");

    @Test
    void bloqueaOtpPendienteDeUnaCuentaMarcadaPorPhishing() {
        Usuario usuario = new Usuario();
        usuario.setEstadoCuenta("BLOQUEADA_PHISHING");
        when(usuarioRepository.findById("usuario-1")).thenReturn(Optional.of(usuario));

        assertThrows(IllegalStateException.class,
                () -> service.verificarMfa("usuario-1", "123456", "127.0.0.1", "Test"));
        verifyNoInteractions(codigoMfaRepository);
    }

    @Test
    void phishingInvalidaTodosLosCodigosMfaPendientes() {
        CodigoMfa loginOtp = new CodigoMfa();
        CodigoMfa pagoOtp = new CodigoMfa();
        when(codigoMfaRepository.findAllByUsuarioIdAndUsadoFalse("usuario-1"))
                .thenReturn(List.of(loginOtp, pagoOtp));

        service.invalidarCodigosPendientes("usuario-1");

        assertTrue(loginOtp.isUsado());
        assertTrue(pagoOtp.isUsado());
        verify(codigoMfaRepository).saveAll(List.of(loginOtp, pagoOtp));
    }

    @Test
    void recuperarClaveNoRevelaSiElCorreoExiste() {
        Usuario existente = new Usuario();
        existente.setId("usuario-1");
        when(usuarioRepository.findByEmail("ana@example.com")).thenReturn(Optional.of(existente));
        when(codigoMfaRepository.findAllByUsuarioIdAndPropositoAndUsadoFalse("usuario-1", "RECUPERACION"))
                .thenReturn(List.of());
        when(codigoMfaRepository.save(org.mockito.ArgumentMatchers.any(CodigoMfa.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        var conocido = service.solicitarRecuperacion("ana@example.com");
        var desconocido = service.solicitarRecuperacion("nadie@example.com");

        assertEquals(conocido.keySet(), desconocido.keySet());
        assertEquals(conocido.get("mensaje"), desconocido.get("mensaje"));
        assertFalse(conocido.containsKey("codigoOtpSimulado"));
        assertFalse(desconocido.containsKey("codigoOtpSimulado"));
    }

    @Test
    void exponerOtpEsOptInParaElPerfilDemo() {
        AuthService servicioDemo = new AuthService(
                usuarioRepository, codigoMfaRepository, logRepository, passwordEncoder, sessionService, mongoTemplate,
                true, "test-otp-pepper");
        Usuario existente = new Usuario();
        existente.setId("usuario-1");
        when(usuarioRepository.findByEmail("ana@example.com")).thenReturn(Optional.of(existente));
        when(codigoMfaRepository.findAllByUsuarioIdAndPropositoAndUsadoFalse("usuario-1", "RECUPERACION"))
                .thenReturn(List.of());
        when(codigoMfaRepository.save(org.mockito.ArgumentMatchers.any(CodigoMfa.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        var conocido = servicioDemo.solicitarRecuperacion("ana@example.com");
        var desconocido = servicioDemo.solicitarRecuperacion("nadie@example.com");

        assertEquals(conocido.keySet(), desconocido.keySet());
        assertEquals(6, ((String) desconocido.get("codigoOtpSimulado")).length());
    }

    @Test
    void otpSeAlmacenaConHmacYSeVerificaConPepper() {
        when(codigoMfaRepository.save(any(CodigoMfa.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        String codigo = service.generarYGuardarOtp("usuario-1", "LOGIN");
        org.mockito.ArgumentCaptor<CodigoMfa> codigoGuardado =
                org.mockito.ArgumentCaptor.forClass(CodigoMfa.class);
        verify(codigoMfaRepository).save(codigoGuardado.capture());

        assertEquals(HmacSha256.calcular("test-otp-pepper", codigo), codigoGuardado.getValue().getCodigoHash());
        assertEquals(64, codigoGuardado.getValue().getCodigoHash().length());
        assertTrue(service.verificarOtp(codigo, codigoGuardado.getValue().getCodigoHash()));
        String codigoIncorrecto = "000000".equals(codigo) ? "000001" : "000000";
        assertFalse(service.verificarOtp(codigoIncorrecto, codigoGuardado.getValue().getCodigoHash()));
    }

    @Test
    void accesoInexistenteYContrasenaIncorrectaUsanElMismoMensaje() {
        Usuario usuario = usuarioParaLogin();
        when(usuarioRepository.findByEmail("ana@example.com")).thenReturn(Optional.of(usuario));
        when(usuarioRepository.findByEmail("nadie@example.com")).thenReturn(Optional.empty());
        when(passwordEncoder.matches("clave-incorrecta", usuario.getPasswordHash())).thenReturn(false);

        var usuarioInexistente = assertThrows(IllegalArgumentException.class,
                () -> service.iniciarSesion("nadie@example.com", "clave-incorrecta", "ip", "test"));
        var claveIncorrecta = assertThrows(IllegalArgumentException.class,
                () -> service.iniciarSesion("ana@example.com", "clave-incorrecta", "ip", "test"));

        assertEquals("Credenciales inválidas.", usuarioInexistente.getMessage());
        assertEquals(usuarioInexistente.getMessage(), claveIncorrecta.getMessage());
        org.mockito.ArgumentCaptor<String> hashFalso = org.mockito.ArgumentCaptor.forClass(String.class);
        verify(passwordEncoder, times(2))
                .matches(org.mockito.ArgumentMatchers.eq("clave-incorrecta"), hashFalso.capture());
        assertTrue(hashFalso.getAllValues().stream().anyMatch(hash -> hash.startsWith("$2a$")));
    }

    @Test
    void reiniciaIntentosAlVencerBloqueoAntesDeComprobarLaSiguienteClave() {
        Usuario usuario = usuarioParaLogin();
        when(usuarioRepository.findByEmail("ana@example.com")).thenReturn(Optional.of(usuario));
        when(passwordEncoder.matches("clave-incorrecta", "hash-guardado")).thenReturn(false);
        when(usuarioRepository.save(any(Usuario.class))).thenAnswer(invocation -> invocation.getArgument(0));

        assertThrows(IllegalArgumentException.class,
                () -> service.iniciarSesion("ana@example.com", "clave-incorrecta", "ip", "test"));
        assertThrows(IllegalArgumentException.class,
                () -> service.iniciarSesion("ana@example.com", "clave-incorrecta", "ip", "test"));
        assertThrows(IllegalStateException.class,
                () -> service.iniciarSesion("ana@example.com", "clave-incorrecta", "ip", "test"));
        assertEquals(3, usuario.getIntentosFallidos());

        usuario.setBloqueadaHasta(Instant.now().minusSeconds(1));
        var siguienteIntento = assertThrows(IllegalArgumentException.class,
                () -> service.iniciarSesion("ana@example.com", "clave-incorrecta", "ip", "test"));

        assertEquals("Credenciales inválidas.", siguienteIntento.getMessage());
        assertEquals(1, usuario.getIntentosFallidos());
        assertEquals("ACTIVA", usuario.getEstadoCuenta());
        assertEquals(null, usuario.getBloqueadaHasta());
    }

    @Test
    void registroDuplicadoUsaRespuestaGenerica() {
        when(usuarioRepository.existsByEmail("ana@example.com")).thenReturn(true);

        var error = assertThrows(IllegalArgumentException.class,
                () -> service.registrar("Ana", "ana@example.com", CLAVE_USUARIO_PRUEBA, "ip", "test"));

        assertEquals("No se pudo completar el registro.", error.getMessage());
    }

    @Test
    void tercerIntentoOtpSeIncrementaAtomicaYMarcaElCodigoComoUsado() {
        CodigoMfa otp = new CodigoMfa();
        otp.setId("otp-1");
        CodigoMfa actualizado = new CodigoMfa();
        actualizado.setId("otp-1");
        actualizado.setIntentosFallidos(3);
        actualizado.setUsado(true);
        when(mongoTemplate.findAndModify(
                org.mockito.ArgumentMatchers.any(Query.class),
                org.mockito.ArgumentMatchers.any(Update.class),
                org.mockito.ArgumentMatchers.any(FindAndModifyOptions.class),
                org.mockito.ArgumentMatchers.eq(CodigoMfa.class)))
                .thenReturn(null)
                .thenReturn(actualizado);

        CodigoMfa resultado = service.incrementarIntentosOtp(otp);

        assertEquals(3, resultado.getIntentosFallidos());
        assertTrue(resultado.isUsado());
        org.mockito.ArgumentCaptor<Update> updates = org.mockito.ArgumentCaptor.forClass(Update.class);
        verify(mongoTemplate, times(2)).findAndModify(
                org.mockito.ArgumentMatchers.any(Query.class),
                updates.capture(),
                org.mockito.ArgumentMatchers.any(FindAndModifyOptions.class),
                org.mockito.ArgumentMatchers.eq(CodigoMfa.class));
        assertEquals(1, updates.getAllValues().get(0).getUpdateObject()
                .get("$inc", org.bson.Document.class).getInteger("intentosFallidos"));
        assertEquals(true, updates.getAllValues().get(1).getUpdateObject()
                .get("$set", org.bson.Document.class).getBoolean("usado"));
    }

    @Test
    void consumoOtpUsaActualizacionAtomicaCondicionadaPorNoUsado() {
        CodigoMfa otp = new CodigoMfa();
        otp.setId("otp-atomico");
        CodigoMfa consumido = new CodigoMfa();
        when(mongoTemplate.findAndModify(any(Query.class), any(Update.class), any(FindAndModifyOptions.class),
                org.mockito.ArgumentMatchers.eq(CodigoMfa.class))).thenReturn(consumido);

        assertTrue(service.consumirOtp(otp));
        assertTrue(otp.isUsado());
        org.mockito.ArgumentCaptor<Query> query = org.mockito.ArgumentCaptor.forClass(Query.class);
        verify(mongoTemplate).findAndModify(query.capture(), any(Update.class), any(FindAndModifyOptions.class),
                org.mockito.ArgumentMatchers.eq(CodigoMfa.class));
        assertTrue(query.getValue().getQueryObject().containsKey("usado"));
    }

    @Test
    void otpReutilizadoNoSeConsumeUnaSegundaVez() {
        CodigoMfa otp = new CodigoMfa();
        otp.setId("otp-reutilizado");
        when(mongoTemplate.findAndModify(any(Query.class), any(Update.class), any(FindAndModifyOptions.class),
                org.mockito.ArgumentMatchers.eq(CodigoMfa.class))).thenReturn(null);
        assertFalse(service.consumirOtp(otp));
        assertFalse(otp.isUsado());
    }

    @Test
    void consumoConcurrenteDelMismoOtpSoloPermiteUnaPeticion() throws Exception {
        CodigoMfa otp = new CodigoMfa();
        otp.setId("otp-concurrente");
        java.util.concurrent.atomic.AtomicBoolean pendiente = new java.util.concurrent.atomic.AtomicBoolean(true);
        when(mongoTemplate.findAndModify(any(Query.class), any(Update.class), any(FindAndModifyOptions.class),
                org.mockito.ArgumentMatchers.eq(CodigoMfa.class))).thenAnswer(call ->
                pendiente.compareAndSet(true, false) ? new CodigoMfa() : null);
        var pool = java.util.concurrent.Executors.newFixedThreadPool(2);
        try {
            var inicio = new java.util.concurrent.CountDownLatch(1);
            var uno = pool.submit(() -> { inicio.await(); return service.consumirOtp(otp); });
            var dos = pool.submit(() -> { inicio.await(); return service.consumirOtp(otp); });
            inicio.countDown();
            assertEquals(1, (uno.get() ? 1 : 0) + (dos.get() ? 1 : 0));
        } finally {
            pool.shutdownNow();
        }
    }

    @Test
    void otpExpiradoNoSeUsaParaMfa() {
        Usuario usuario = usuarioParaLogin();
        when(usuarioRepository.findById("usuario-1")).thenReturn(Optional.of(usuario));
        CodigoMfa otp = new CodigoMfa();
        otp.setId("otp-expirado");
        otp.setExpiraEn(Instant.now().minusSeconds(1));
        when(codigoMfaRepository.findTopByUsuarioIdAndPropositoAndUsadoFalseOrderByCreadoEnDesc("usuario-1", "LOGIN"))
                .thenReturn(Optional.of(otp));
        assertThrows(IllegalStateException.class,
                () -> service.verificarMfa("usuario-1", "123456", "ip", "test"));
        verify(sessionService, org.mockito.Mockito.never()).crear(org.mockito.ArgumentMatchers.anyString(),
                org.mockito.ArgumentMatchers.anyString(), org.mockito.ArgumentMatchers.anyString());
    }

    @Test
    void registroSiempreAsignaRolUser() {
        when(usuarioRepository.existsByEmail("nuevo@example.com")).thenReturn(false);
        when(passwordEncoder.encode(CLAVE_USUARIO_PRUEBA)).thenReturn("hashed");
        when(usuarioRepository.save(any(Usuario.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Usuario guardado = service.registrar("Nuevo", "nuevo@example.com", CLAVE_USUARIO_PRUEBA, "ip", "test");

        assertEquals("USER", guardado.getRol());
    }

    @Test
    void usuarioNormalNoPuedeIngresarAlApartadoAdmin() {
        Usuario normal = usuarioParaLogin();
        normal.setRol("USER");
        when(usuarioRepository.findByEmail("ana@example.com")).thenReturn(Optional.of(normal));

        assertThrows(SecurityException.class,
                () -> service.iniciarSesionAdmin("ana@example.com", "cualquiera", "ip", "test"));
    }

    @Test
    void loginAdminContrasenaCorrectaExigeOtpYNoDevuelveToken() {
        Usuario admin = new Usuario();
        admin.setId("admin-1");
        admin.setNombre("Alexis Administrador");
        admin.setEmail(EMAIL_ADMIN_PRUEBA);
        admin.setPasswordHash("hash-admin");
        admin.setRol("ADMIN");
        admin.setEstadoCuenta("ACTIVA");
        when(usuarioRepository.findByEmail(EMAIL_ADMIN_PRUEBA)).thenReturn(Optional.of(admin));
        when(passwordEncoder.matches(CLAVE_ADMIN_PRUEBA, "hash-admin")).thenReturn(true);
        when(usuarioRepository.save(any(Usuario.class))).thenAnswer(invocation -> invocation.getArgument(0));
        var resultado = service.iniciarSesionAdmin(EMAIL_ADMIN_PRUEBA, CLAVE_ADMIN_PRUEBA, "ip", "test");

        assertEquals(true, resultado.get("requiereMfa"));
        assertEquals("ADMIN", resultado.get("rol"));
        assertFalse(resultado.containsKey("token"));
        verify(codigoMfaRepository).save(any(CodigoMfa.class));
    }

    private Usuario usuarioParaLogin() {
        Usuario usuario = new Usuario();
        usuario.setId("usuario-1");
        usuario.setEmail("ana@example.com");
        usuario.setPasswordHash("hash-guardado");
        usuario.setEstadoCuenta("ACTIVA");
        usuario.setIntentosFallidos(0);
        return usuario;
    }
}
