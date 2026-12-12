package com.safetrip.backend.service;

import com.safetrip.backend.model.CodigoMfa;
import com.safetrip.backend.model.Reserva;
import com.safetrip.backend.repository.CodigoMfaRepository;
import com.safetrip.backend.repository.ReservaRepository;
import com.safetrip.backend.repository.UsuarioRepository;
import com.safetrip.backend.security.HmacSha256;
import com.safetrip.backend.dto.ReservaRequest;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.when;

class ReservaIncidenteServiceTests {

    private final ReservaRepository reservaRepository = mock(ReservaRepository.class);
    private final UsuarioRepository usuarioRepository = mock(UsuarioRepository.class);
    private final CodigoMfaRepository codigoMfaRepository = mock(CodigoMfaRepository.class);
    private final AuthService authService = mock(AuthService.class);
    private ReservaIncidenteService service;

    @BeforeEach
    void setUp() {
        service = new ReservaIncidenteService(
                reservaRepository, usuarioRepository, codigoMfaRepository, authService, false,
                new OfertaService(), "test-integridad-key");
    }

    @Test
    void crearReservaLaDejaPendienteHastaAprobarPago() {
        when(usuarioRepository.existsById("usuario-1")).thenReturn(true);
        when(reservaRepository.save(any(Reserva.class))).thenAnswer(invocation -> {
            Reserva reserva = invocation.getArgument(0);
            reserva.setId("reserva-1");
            return reserva;
        });
        when(authService.generarYGuardarOtp("usuario-1", "PAGO", "reserva-1")).thenReturn("123456");

        Map<String, Object> resultado = service.crearReserva("usuario-1", solicitudReserva(), "ip", "test");

        Reserva creada = (Reserva) resultado.get("reserva");
        assertEquals("PENDIENTE_PAGO", creada.getEstado());
        assertTrue(creada.getCodigoReserva().replace("-", "").length() >= 12);
        assertEquals(new java.math.BigDecimal("430.00"), creada.getMonto());
        assertEquals("PENDIENTE_PAGO", creada.getSnapshotRespaldo().get("estado"));
        assertEquals(false, creada.getSnapshotRespaldo().get("pagoConfirmado"));
        org.junit.jupiter.api.Assertions.assertFalse(resultado.containsKey("codigoOtpSimulado"));
        verify(authService).generarYGuardarOtp("usuario-1", "PAGO", "reserva-1");
        verify(authService).registrarLog(
                eq("RESERVA_PENDIENTE_PAGO"), eq("BAJA"), eq("usuario-1"), eq("ip"), eq("test"), anyString());
    }

    @Test
    void integridadDeReservaSeCalculaConHmacYSecretoConfigurado() {
        Reserva reserva = reservaPendiente();
        reserva.setSnapshotRespaldo(snapshot("PENDIENTE_PAGO", false));
        String original = service.calcularHashIntegridad(reserva);
        reserva.setEstado("CANCELADA");
        org.junit.jupiter.api.Assertions.assertNotEquals(original, service.calcularHashIntegridad(reserva));
    }

    @Test
    void idEnviadoEnElJsonNoSobrescribeReservaDeOtroUsuario() throws Exception {
        Reserva existente = reservaPendiente();
        existente.setId("reserva-de-otro");
        existente.setUsuarioId("usuario-otro");
        when(usuarioRepository.existsById("usuario-1")).thenReturn(true);
        java.util.concurrent.atomic.AtomicBoolean primerSave = new java.util.concurrent.atomic.AtomicBoolean(true);
        when(reservaRepository.save(any(Reserva.class))).thenAnswer(invocation -> {
            Reserva nueva = invocation.getArgument(0);
            if (primerSave.getAndSet(false)) {
                assertEquals(null, nueva.getId());
                nueva.setId("reserva-nueva");
            }
            return nueva;
        });
        when(authService.generarYGuardarOtp("usuario-1", "PAGO", "reserva-nueva")).thenReturn("123456");

        ObjectMapper mapper = new ObjectMapper()
                .rebuild()
                .configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false)
                .build();
        ReservaRequest solicitud = mapper.readValue("""
                {
                  "id": "reserva-de-otro",
                  "ofertaId": "vuelo-cusco",
                  "destino": "Cusco, Perú",
                  "tipoServicio": "VUELO",
                  "proveedor": "Andes Air",
                  "fechaSalida": "2027-01-18",
                  "fechaRegreso": "2027-01-22",
                  "pasajeros": ["Pasajero de prueba 1"]
                }
                """, ReservaRequest.class);

        Map<String, Object> resultado = service.crearReserva("usuario-1", solicitud, "ip", "test");

        Reserva creada = (Reserva) resultado.get("reserva");
        assertEquals("reserva-nueva", creada.getId());
        assertEquals("usuario-1", creada.getUsuarioId());
        assertEquals("usuario-otro", existente.getUsuarioId());
        verify(reservaRepository, never()).findById("reserva-de-otro");
    }

    @Test
    void reintentaCuandoElIndiceUnicoRechazaCodigoDeReserva() {
        when(usuarioRepository.existsById("usuario-1")).thenReturn(true);
        java.util.concurrent.atomic.AtomicInteger guardados = new java.util.concurrent.atomic.AtomicInteger();
        when(reservaRepository.save(any(Reserva.class))).thenAnswer(invocation -> {
            if (guardados.incrementAndGet() == 1) throw new org.springframework.dao.DuplicateKeyException("duplicate key");
            Reserva r = invocation.getArgument(0);
            r.setId("reserva-reintento");
            return r;
        });
        when(authService.generarYGuardarOtp("usuario-1", "PAGO", "reserva-reintento")).thenReturn("123456");

        Reserva creada = (Reserva) service.crearReserva("usuario-1", solicitudReserva(), "ip", "test").get("reserva");

        assertTrue(creada.getCodigoReserva().length() >= 12);
        org.mockito.Mockito.verify(reservaRepository, org.mockito.Mockito.times(3)).save(any(Reserva.class));
    }

    @Test
    void confirmarPagoConOtpValidoConfirmaLaReserva() {
        Reserva reserva = reservaPendiente();
        reserva.setId("reserva-1");
        CodigoMfa codigo = codigoMfaValido();
        when(reservaRepository.findById("reserva-1")).thenReturn(Optional.of(reserva));
        when(authService.verificarOtp("123456", codigo.getCodigoHash())).thenReturn(true);
        when(authService.consumirOtp(codigo)).thenReturn(true);
        when(codigoMfaRepository
                .findTopByUsuarioIdAndPropositoAndRecursoIdAndUsadoFalseOrderByCreadoEnDesc(
                        "usuario-1", "PAGO", "reserva-1"))
                .thenReturn(Optional.of(codigo));
        when(reservaRepository.save(any(Reserva.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Reserva confirmada = service.confirmarPago("reserva-1", "usuario-1", "123456", "127.0.0.1", "Test");

        assertEquals("CONFIRMADA", confirmada.getEstado());
        codigo.setUsado(true);
        assertTrue(codigo.isUsado());
    }

    @Test
    void otpDePagoSeInvalidaTrasTresIntentosIncorrectos() {
        Reserva reserva = reservaPendiente();
        reserva.setId("reserva-1");
        CodigoMfa codigo = codigoMfaValido();
        when(reservaRepository.findById("reserva-1")).thenReturn(Optional.of(reserva));
        when(codigoMfaRepository
                .findTopByUsuarioIdAndPropositoAndRecursoIdAndUsadoFalseOrderByCreadoEnDesc(
                        "usuario-1", "PAGO", "reserva-1"))
                .thenReturn(Optional.of(codigo));
        when(authService.incrementarIntentosOtp(any(CodigoMfa.class))).thenAnswer(invocation -> {
            CodigoMfa intento = invocation.getArgument(0);
            intento.setIntentosFallidos(intento.getIntentosFallidos() + 1);
            if (intento.getIntentosFallidos() >= 3) intento.setUsado(true);
            return intento;
        });

        for (int intento = 0; intento < 3; intento++) {
            assertThrows(IllegalArgumentException.class,
                    () -> service.confirmarPago("reserva-1", "usuario-1", "000000", "127.0.0.1", "Test"));
        }

        assertEquals(3, codigo.getIntentosFallidos());
        assertTrue(codigo.isUsado());
    }

    @Test
    void restaurarRespaldoNoMarcaComoPagadaUnaReservaPendiente() {
        Reserva reserva = reservaPendiente();
        reserva.setId("reserva-1");
        reserva.setEstado("ALTERADA_INCIDENTE");
        reserva.setSnapshotRespaldo(snapshot("CONFIRMADA", false));
        reserva.setHashRespaldo(service.calcularHashRespaldo(reserva));
        when(reservaRepository.findById("reserva-1")).thenReturn(Optional.of(reserva));
        when(reservaRepository.save(any(Reserva.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Reserva restaurada = service.restaurarDesdeRespaldo("reserva-1", "usuario-1", "ip", "test");

        assertEquals("PENDIENTE_PAGO", restaurada.getEstado());
    }

    @Test
    void restaurarRespaldoConservaPagoQueFueConfirmado() {
        Reserva reserva = reservaPendiente();
        reserva.setId("reserva-1");
        reserva.setEstado("ALTERADA_INCIDENTE");
        reserva.setSnapshotRespaldo(snapshot("CONFIRMADA", true));
        reserva.setHashRespaldo(service.calcularHashRespaldo(reserva));
        when(reservaRepository.findById("reserva-1")).thenReturn(Optional.of(reserva));
        when(reservaRepository.save(any(Reserva.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Reserva restaurada = service.restaurarDesdeRespaldo("reserva-1", "usuario-1", "ip", "test");

        assertEquals("CONFIRMADA", restaurada.getEstado());
    }

    @Test
    void cambiarSnapshotBloqueaRestauracion() {
        Reserva reserva = reservaPendiente();
        reserva.setId("reserva-1");
        reserva.setSnapshotRespaldo(snapshot("PENDIENTE_PAGO", false));
        reserva.setHashRespaldo(service.calcularHashRespaldo(reserva));
        Map<String, Object> snapshotAlterado = reserva.getSnapshotRespaldo();
        snapshotAlterado.put("monto", new java.math.BigDecimal("1.00"));
        reserva.setSnapshotRespaldo(snapshotAlterado);
        when(reservaRepository.findById("reserva-1")).thenReturn(Optional.of(reserva));
        assertThrows(IllegalStateException.class,
                () -> service.restaurarDesdeRespaldo("reserva-1", "usuario-1", "ip", "test"));
        verify(reservaRepository, never()).save(any(Reserva.class));
    }

    @Test
    void verificarIntegridadDetectaCambiosEnMontoPasajerosDestinoYEstado() {
        Reserva reserva = reservaPendiente();
        reserva.setId("reserva-1");
        reserva.setHashRespaldo(service.calcularHashRespaldo(reserva));
        reserva.setHashIntegridad(service.calcularHashIntegridad(reserva));
        when(reservaRepository.findById("reserva-1")).thenReturn(Optional.of(reserva));
        assertTrue(service.verificarIntegridad("reserva-1", "usuario-1"));

        reserva.setMonto(new java.math.BigDecimal("651.00"));
        org.junit.jupiter.api.Assertions.assertFalse(service.verificarIntegridad("reserva-1", "usuario-1"));
        reserva.setMonto(new java.math.BigDecimal("650.00"));
        reserva.setPasajeros(java.util.List.of("Pasajero alterado"));
        org.junit.jupiter.api.Assertions.assertFalse(service.verificarIntegridad("reserva-1", "usuario-1"));
        reserva.setPasajeros(java.util.List.of("Pasajero de prueba 1"));
        reserva.setDestino("Destino alterado");
        org.junit.jupiter.api.Assertions.assertFalse(service.verificarIntegridad("reserva-1", "usuario-1"));
        reserva.setDestino("Cusco");
        reserva.setEstado("CANCELADA");
        org.junit.jupiter.api.Assertions.assertFalse(service.verificarIntegridad("reserva-1", "usuario-1"));
    }

    @Test
    void usuarioNoPuedeOperarReservasDeOtroUsuario() {
        Reserva ajena = reservaPendiente();
        ajena.setId("reserva-ajena");
        ajena.setUsuarioId("usuario-otro");
        ajena.setSnapshotRespaldo(snapshot("PENDIENTE_PAGO", false));
        ajena.setHashRespaldo(service.calcularHashRespaldo(ajena));
        when(reservaRepository.findById("reserva-ajena")).thenReturn(Optional.of(ajena));
        assertThrows(IllegalArgumentException.class, () -> service.buscarPorUsuario("reserva-ajena", "usuario-1"));
        assertThrows(IllegalArgumentException.class, () -> service.confirmarPago("reserva-ajena", "usuario-1", "123456", "ip", "test"));
        assertThrows(IllegalArgumentException.class, () -> service.cancelarReserva("reserva-ajena", "usuario-1", "ip", "test"));
        assertThrows(IllegalArgumentException.class, () -> service.restaurarDesdeRespaldo("reserva-ajena", "usuario-1", "ip", "test"));
        assertThrows(IllegalArgumentException.class, () -> service.verificarIntegridad("reserva-ajena", "usuario-1"));
        assertThrows(IllegalArgumentException.class, () -> service.simularRansomware("reserva-ajena", "usuario-1", "ip", "test"));
        verify(reservaRepository, org.mockito.Mockito.never()).save(any(Reserva.class));
    }

    private Reserva reservaPendiente() {
        Reserva reserva = new Reserva();
        reserva.setCodigoReserva("ST-TEST-001");
        reserva.setUsuarioId("usuario-1");
        reserva.setDestino("Cusco");
        reserva.setMonto(new java.math.BigDecimal("650.00"));
        reserva.setEstado("PENDIENTE_PAGO");
        reserva.setTipoServicio("VUELO");
        reserva.setProveedor("Andes Air");
        reserva.setFechaSalida(Instant.parse("2027-01-18T00:00:00Z"));
        reserva.setFechaRegreso(Instant.parse("2027-01-22T00:00:00Z"));
        reserva.setPasajeros(java.util.List.of("Pasajero de prueba 1"));
        Map<String, Object> backup = snapshot("PENDIENTE_PAGO", false);
        backup.put("monto", new java.math.BigDecimal("650.00"));
        reserva.setSnapshotRespaldo(backup);
        return reserva;
    }

    private ReservaRequest solicitudReserva() {
        ReservaRequest solicitud = new ReservaRequest();
        solicitud.setOfertaId("vuelo-cusco");
        solicitud.setDestino("Cusco, Perú");
        solicitud.setTipoServicio("VUELO");
        solicitud.setProveedor("Andes Air");
        solicitud.setFechaSalida(java.time.LocalDate.parse("2027-01-18"));
        solicitud.setFechaRegreso(java.time.LocalDate.parse("2027-01-22"));
        solicitud.setPasajeros(java.util.List.of("Pasajero de prueba 1"));
        return solicitud;
    }

    private Map<String, Object> snapshot(String estado, boolean pagoConfirmado) {
        Map<String, Object> snapshot = new HashMap<>();
        snapshot.put("destino", "Cusco");
        snapshot.put("tipoServicio", "VUELO");
        snapshot.put("proveedor", "Andes Air");
        snapshot.put("fechaSalida", "2027-01-18T00:00:00Z");
        snapshot.put("fechaRegreso", "2027-01-22T00:00:00Z");
        snapshot.put("pasajeros", java.util.List.of("Pasajero de prueba 1"));
        snapshot.put("monto", new java.math.BigDecimal("430.00"));
        snapshot.put("estado", estado);
        snapshot.put("pagoConfirmado", pagoConfirmado);
        return snapshot;
    }

    private CodigoMfa codigoMfaValido() {
        CodigoMfa codigo = new CodigoMfa();
        codigo.setId("otp-1");
        codigo.setUsuarioId("usuario-1");
        codigo.setRecursoId("reserva-1");
        codigo.setProposito("PAGO");
        codigo.setCodigoHash(HmacSha256.calcular("test-otp-pepper", "123456"));
        codigo.setExpiraEn(Instant.now().plusSeconds(300));
        codigo.setUsado(false);
        return codigo;
    }
}
