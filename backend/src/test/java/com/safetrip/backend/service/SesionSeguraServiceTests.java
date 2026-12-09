package com.safetrip.backend.service;

import com.safetrip.backend.model.SesionSegura;
import com.safetrip.backend.repository.SesionSeguraRepository;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class SesionSeguraServiceTests {

    private final SesionSeguraRepository repository = mock(SesionSeguraRepository.class);
    private final SesionSeguraService service = new SesionSeguraService(repository);

    @Test
    void persisteSoloElHashDelTokenDeSesion() {
        when(repository.save(any(SesionSegura.class))).thenAnswer(invocation -> invocation.getArgument(0));

        SesionSeguraService.SesionCreada creada = service.crear("usuario-1", "Navegador de prueba", "127.0.0.1");

        assertNotEquals(creada.token(), creada.sesion().getTokenHash());
        assertTrue(creada.token().length() >= 40);
    }

    @Test
    void revocaLaSesionTrasQuinceMinutosInactiva() {
        SesionSegura sesion = new SesionSegura();
        sesion.setUsuarioId("usuario-1");
        sesion.setTokenHash("hash");
        sesion.setCreadoEn(Instant.now().minusSeconds(3600));
        sesion.setUltimoAccesoEn(Instant.now().minusSeconds(16 * 60));
        sesion.setExpiraEn(Instant.now().plusSeconds(3600));
        when(repository.findByTokenHashAndRevocadaFalse(anyString())).thenReturn(Optional.of(sesion));

        assertFalse(service.autenticar("token-de-prueba").isPresent());
        assertTrue(sesion.isRevocada());
        verify(repository).save(sesion);
    }
}
