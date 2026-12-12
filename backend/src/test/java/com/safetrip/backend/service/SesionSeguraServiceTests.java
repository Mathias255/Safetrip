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
        assertEquals(12 * 60 * 60, creada.sesion().getExpiraEn().getEpochSecond()
                - creada.sesion().getCreadoEn().getEpochSecond());
    }

    @Test
    void cierreIndividualRevocaSesion() {
        SesionSegura sesion = sesionValida(10);
        when(repository.findByTokenHashAndRevocadaFalse(anyString())).thenReturn(Optional.of(sesion));
        when(repository.save(any(SesionSegura.class))).thenAnswer(call -> call.getArgument(0));
        service.cerrar("token-de-prueba");
        assertTrue(sesion.isRevocada());
        verify(repository).save(sesion);
    }

    @Test
    void cerrarOtrasSesionesConservaLaActualYRevocaElResto() {
        when(repository.save(any(SesionSegura.class))).thenAnswer(call -> call.getArgument(0));
        var actual = service.crear("usuario-1", "Actual", "127.0.0.1");
        SesionSegura otra = sesionValida(20);
        otra.setTokenHash("hash-de-otra-sesion");
        when(repository.findByUsuarioIdAndRevocadaFalse("usuario-1")).thenReturn(List.of(actual.sesion(), otra));

        service.cerrarOtras("usuario-1", actual.token());

        assertFalse(actual.sesion().isRevocada());
        assertTrue(otra.isRevocada());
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

    @Test
    void clasificaTodoElRangoPrivado172DieciseisADiecisiete() {
        for (String ip : List.of("172.16.0.1", "172.20.10.5", "172.31.255.254")) {
            SesionSegura sesion = sesionValida(10);
            sesion.setIpOrigen(ip);
            when(repository.findByUsuarioIdOrderByCreadoEnDesc("usuario-1")).thenReturn(List.of(sesion));
            assertEquals("Red local (demostración)", service.listar("usuario-1").get(0).get("ubicacionAproximada"));
        }
        SesionSegura publica = sesionValida(10);
        publica.setIpOrigen("172.32.0.1");
        when(repository.findByUsuarioIdOrderByCreadoEnDesc("usuario-1")).thenReturn(List.of(publica));
        assertEquals("No disponible sin servicio de geolocalización",
                service.listar("usuario-1").get(0).get("ubicacionAproximada"));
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
