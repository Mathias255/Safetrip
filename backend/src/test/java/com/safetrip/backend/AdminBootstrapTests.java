package com.safetrip.backend;

import com.safetrip.backend.config.AdminBootstrap;
import com.safetrip.backend.model.Usuario;
import com.safetrip.backend.repository.UsuarioRepository;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AdminBootstrapTests {
    private final UsuarioRepository repository = mock(UsuarioRepository.class);
    private final PasswordEncoder encoder = mock(PasswordEncoder.class);

    @Test
    void usuarioExistenteConservaSuClaveYActivaMfa() {
        Usuario admin = new Usuario();
        admin.setEmail("admin-test@example.invalid");
        admin.setRol("ADMIN");
        admin.setPasswordHash("hash-original");
        admin.setMfaHabilitado(false);
        when(repository.findByEmail("admin-test@example.invalid")).thenReturn(Optional.of(admin));
        when(repository.save(any(Usuario.class))).thenAnswer(call -> call.getArgument(0));

        new AdminBootstrap(repository, encoder, "admin-test@example.invalid", "FakeAdminTest2026!").asegurarAdmin();

        assertEquals("hash-original", admin.getPasswordHash());
        assertTrue(admin.isMfaHabilitado());
        verify(encoder, never()).encode(any());
    }

    @Test
    void altaInicialAdminQuedaConMfaHabilitado() {
        when(repository.findByEmail("admin-test@example.invalid")).thenReturn(Optional.empty());
        when(encoder.encode("FakeAdminTest2026!")).thenReturn("hash-falso");
        when(repository.save(any(Usuario.class))).thenAnswer(call -> call.getArgument(0));

        new AdminBootstrap(repository, encoder, "admin-test@example.invalid", "FakeAdminTest2026!").asegurarAdmin();

        org.mockito.ArgumentCaptor<Usuario> captor = org.mockito.ArgumentCaptor.forClass(Usuario.class);
        verify(repository).save(captor.capture());
        assertTrue(captor.getValue().isMfaHabilitado());
    }
}
