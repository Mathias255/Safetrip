package com.safetrip.backend.service;

import com.safetrip.backend.model.CodigoMfa;
import com.safetrip.backend.model.Usuario;
import com.safetrip.backend.repository.CodigoMfaRepository;
import com.safetrip.backend.repository.LogSeguridadRepository;
import com.safetrip.backend.repository.UsuarioRepository;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class AuthServiceTests {

    private final UsuarioRepository usuarioRepository = mock(UsuarioRepository.class);
    private final CodigoMfaRepository codigoMfaRepository = mock(CodigoMfaRepository.class);
    private final LogSeguridadRepository logRepository = mock(LogSeguridadRepository.class);
    private final PasswordEncoder passwordEncoder = mock(PasswordEncoder.class);
    private final SesionSeguraService sessionService = mock(SesionSeguraService.class);
    private final AuthService service = new AuthService(
            usuarioRepository, codigoMfaRepository, logRepository, passwordEncoder, sessionService, false);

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
                usuarioRepository, codigoMfaRepository, logRepository, passwordEncoder, sessionService, true);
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
}
