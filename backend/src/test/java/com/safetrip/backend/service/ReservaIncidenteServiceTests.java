package com.safetrip.backend.service;

import com.safetrip.backend.model.CodigoMfa;
import com.safetrip.backend.model.Reserva;
import com.safetrip.backend.repository.CodigoMfaRepository;
import com.safetrip.backend.repository.ReservaRepository;
import com.safetrip.backend.repository.UsuarioRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Instant;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ReservaIncidenteServiceTests {

    private final ReservaRepository reservaRepository = mock(ReservaRepository.class);
    private final UsuarioRepository usuarioRepository = mock(UsuarioRepository.class);
    private final CodigoMfaRepository codigoMfaRepository = mock(CodigoMfaRepository.class);
    private final AuthService authService = mock(AuthService.class);
    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder(4);
    private ReservaIncidenteService service;

    @BeforeEach
    void setUp() {
        service = new ReservaIncidenteService(
                reservaRepository, usuarioRepository, codigoMfaRepository, authService, passwordEncoder, false);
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

        Map<String, Object> resultado = service.crearReserva(reservaPendiente());

        Reserva creada = (Reserva) resultado.get("reserva");
        assertEquals("PENDIENTE_PAGO", creada.getEstado());
        org.junit.jupiter.api.Assertions.assertFalse(resultado.containsKey("codigoOtpSimulado"));
        verify(authService).generarYGuardarOtp("usuario-1", "PAGO", "reserva-1");
    }

    @Test
    void confirmarPagoConOtpValidoConfirmaLaReserva() {
        Reserva reserva = reservaPendiente();
        reserva.setId("reserva-1");
        CodigoMfa codigo = codigoMfaValido();
        when(reservaRepository.findById("reserva-1")).thenReturn(Optional.of(reserva));
        when(codigoMfaRepository
                .findTopByUsuarioIdAndPropositoAndRecursoIdAndUsadoFalseOrderByCreadoEnDesc(
                        "usuario-1", "PAGO", "reserva-1"))
                .thenReturn(Optional.of(codigo));
        when(reservaRepository.save(any(Reserva.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Reserva confirmada = service.confirmarPago("reserva-1", "usuario-1", "123456", "127.0.0.1", "Test");

        assertEquals("CONFIRMADA", confirmada.getEstado());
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

        for (int intento = 0; intento < 3; intento++) {
            assertThrows(IllegalArgumentException.class,
                    () -> service.confirmarPago("reserva-1", "usuario-1", "000000", "127.0.0.1", "Test"));
        }

        assertEquals(3, codigo.getIntentosFallidos());
        assertTrue(codigo.isUsado());
    }

    private Reserva reservaPendiente() {
        Reserva reserva = new Reserva();
        reserva.setCodigoReserva("ST-TEST-001");
        reserva.setUsuarioId("usuario-1");
        reserva.setDestino("Cusco");
        reserva.setMonto(650);
        reserva.setEstado("PENDIENTE_PAGO");
        reserva.setTipoServicio("VUELO");
        reserva.setProveedor("Andes Air");
        reserva.setFechaSalida(Instant.parse("2027-01-18T00:00:00Z"));
        reserva.setFechaRegreso(Instant.parse("2027-01-22T00:00:00Z"));
        reserva.setPasajeros(java.util.List.of("Pasajero de prueba 1"));
        return reserva;
    }

    private CodigoMfa codigoMfaValido() {
        CodigoMfa codigo = new CodigoMfa();
        codigo.setUsuarioId("usuario-1");
        codigo.setRecursoId("reserva-1");
        codigo.setProposito("PAGO");
        codigo.setCodigoHash(passwordEncoder.encode("123456"));
        codigo.setExpiraEn(Instant.now().plusSeconds(300));
        codigo.setUsado(false);
        return codigo;
    }
}
