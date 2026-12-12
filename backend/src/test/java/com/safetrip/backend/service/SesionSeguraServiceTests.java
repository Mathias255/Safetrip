package com.safetrip.backend.service;

import com.safetrip.backend.model.SesionSegura;
import com.safetrip.backend.repository.SesionSeguraRepository;
import org.springframework.data.mongodb.core.MongoTemplate;
import com.mongodb.client.result.UpdateResult;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.mock;

class SesionSeguraServiceTests {

    private final SesionSeguraRepository repository = mock(SesionSeguraRepository.class);
    private final MongoTemplate mongoTemplate = mock(MongoTemplate.class);
    private final SesionSeguraService service = new SesionSeguraService(repository, mongoTemplate);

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
        sesion.setId("sesion-1");
        sesion.setUsuarioId("usuario-1");
        sesion.setTokenHash("hash");
        sesion.setDispositivo("Navegador de prueba");
        sesion.setIpOrigen("192.168.1.10");
        sesion.setCreadoEn(Instant.now().minusSeconds(3600));
        sesion.setUltimoAccesoEn(Instant.now().minusSeconds(16 * 60));
        sesion.setExpiraEn(Instant.now().plusSeconds(3600));
        when(repository.findByTokenHashAndRevocadaFalse(anyString())).thenReturn(Optional.of(sesion));

        assertFalse(service.autenticar("token-de-prueba").isPresent());
        assertTrue(sesion.isRevocada());
        verify(mongoTemplate).updateFirst(any(), any(), org.mockito.ArgumentMatchers.eq(SesionSegura.class));
    }

    @Test
    void noPersisteUltimoAccesoAntesDeUnMinuto() {
        SesionSegura sesion = sesionValida(30);
        when(repository.findByTokenHashAndRevocadaFalse(anyString())).thenReturn(Optional.of(sesion));

        assertTrue(service.autenticar("token-de-prueba").isPresent());

        verify(repository, never()).save(any(SesionSegura.class));
    }

    @Test
    void actualizaUltimoAccesoDespuesDeUnMinuto() {
        SesionSegura sesion = sesionValida(61);
        Instant ultimoAccesoAnterior = sesion.getUltimoAccesoEn();
        when(repository.findByTokenHashAndRevocadaFalse(anyString())).thenReturn(Optional.of(sesion));
        when(mongoTemplate.updateFirst(any(), any(), org.mockito.ArgumentMatchers.eq(SesionSegura.class)))
                .thenReturn(UpdateResult.acknowledged(1, 1L, null));

        assertTrue(service.autenticar("token-de-prueba").isPresent());

        assertNotEquals(ultimoAccesoAnterior, sesion.getUltimoAccesoEn());
        verify(mongoTemplate).updateFirst(any(), any(), org.mockito.ArgumentMatchers.eq(SesionSegura.class));
    }

    @Test
    void revocacionConcurrenteImpideAutenticarDuranteActualizacionDeAcceso() {
        SesionSegura sesion = sesionValida(61);
        when(repository.findByTokenHashAndRevocadaFalse(anyString())).thenReturn(Optional.of(sesion));
        when(mongoTemplate.updateFirst(any(), any(), org.mockito.ArgumentMatchers.eq(SesionSegura.class)))
                .thenReturn(UpdateResult.acknowledged(0, 0L, null));
        assertTrue(service.autenticar("token-de-prueba").isEmpty());
    }

    @Test
    void listarIndicaSesionesVencidasSinEscribirEnRepositorio() {
        SesionSegura sesion = sesionValida(16 * 60);
        when(repository.findByUsuarioIdOrderByCreadoEnDesc("usuario-1")).thenReturn(List.of(sesion));

        var sesiones = service.listar("usuario-1");

        assertEquals(false, sesiones.get(0).get("activa"));
        assertFalse(sesion.isRevocada());
        verify(repository, never()).save(any(SesionSegura.class));
    }

    private SesionSegura sesionValida(long segundosInactiva) {
        SesionSegura sesion = new SesionSegura();
        sesion.setId("sesion-1");
        sesion.setUsuarioId("usuario-1");
        sesion.setTokenHash("hash");
        sesion.setDispositivo("Navegador de prueba");
        sesion.setIpOrigen("192.168.1.10");
        sesion.setCreadoEn(Instant.now().minusSeconds(3600));
        sesion.setUltimoAccesoEn(Instant.now().minusSeconds(segundosInactiva));
        sesion.setExpiraEn(Instant.now().plusSeconds(3600));
        return sesion;
    }
}
