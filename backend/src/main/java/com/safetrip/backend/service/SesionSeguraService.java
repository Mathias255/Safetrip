package com.safetrip.backend.service;

import com.safetrip.backend.model.SesionSegura;
import com.safetrip.backend.repository.SesionSeguraRepository;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class SesionSeguraService {

    private static final long MINUTOS_INACTIVIDAD = 15;
    private static final long HORAS_MAXIMAS = 12;

    private final SesionSeguraRepository repository;
    private final MongoTemplate mongoTemplate;
    private final SecureRandom secureRandom = new SecureRandom();

    public SesionSeguraService(SesionSeguraRepository repository, MongoTemplate mongoTemplate) {
        this.repository = repository;
        this.mongoTemplate = mongoTemplate;
    }

    public SesionCreada crear(String usuarioId, String dispositivo, String ipOrigen) {
        byte[] randomToken = new byte[32];
        secureRandom.nextBytes(randomToken);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(randomToken);
        Instant ahora = Instant.now();

        SesionSegura sesion = new SesionSegura();
        sesion.setUsuarioId(usuarioId);
        sesion.setTokenHash(hashToken(token));
        sesion.setDispositivo(limitar(dispositivo, 250));
        sesion.setIpOrigen(limitar(ipOrigen, 64));
        sesion.setCreadoEn(ahora);
        sesion.setUltimoAccesoEn(ahora);
        sesion.setExpiraEn(ahora.plus(HORAS_MAXIMAS, ChronoUnit.HOURS));
        repository.save(sesion);
        return new SesionCreada(token, sesion);
    }

    public Optional<SesionSegura> autenticar(String token) {
        if (token == null || token.isBlank()) return Optional.empty();
        Optional<SesionSegura> encontrada = repository.findByTokenHashAndRevocadaFalse(hashToken(token));
        if (encontrada.isEmpty()) return Optional.empty();

        SesionSegura sesion = encontrada.get();
        Instant ahora = Instant.now();
        if (!estaActiva(sesion, ahora)) {
            mongoTemplate.updateFirst(Query.query(Criteria.where("_id").is(sesion.getId())
                    .and("revocada").is(false)), new Update().set("revocada", true), SesionSegura.class);
            sesion.setRevocada(true);
            return Optional.empty();
        }

        if (sesion.getUltimoAccesoEn().plus(1, ChronoUnit.MINUTES).isBefore(ahora)) {
            var resultado = mongoTemplate.updateFirst(Query.query(Criteria.where("_id").is(sesion.getId())
                            .and("revocada").is(false).and("expiraEn").gt(ahora)
                            .and("ultimoAccesoEn").gt(ahora.minus(MINUTOS_INACTIVIDAD, ChronoUnit.MINUTES))),
                    new Update().set("ultimoAccesoEn", ahora), SesionSegura.class);
            if (resultado.getMatchedCount() == 0) return Optional.empty();
            sesion.setUltimoAccesoEn(ahora);
        }
        return Optional.of(sesion);
    }

    public void cerrar(String token) {
        repository.findByTokenHashAndRevocadaFalse(hashToken(token)).ifPresent(sesion -> {
            sesion.setRevocada(true);
            repository.save(sesion);
        });
    }

    public void cerrarOtras(String usuarioId, String tokenActual) {
        String hashActual = hashToken(tokenActual);
        repository.findByUsuarioIdAndRevocadaFalse(usuarioId).stream()
                .filter(sesion -> !sesion.getTokenHash().equals(hashActual))
                .forEach(sesion -> {
                    sesion.setRevocada(true);
                    repository.save(sesion);
                });
    }

    public void cerrarTodas(String usuarioId) {
        repository.findByUsuarioIdAndRevocadaFalse(usuarioId).forEach(sesion -> {
            sesion.setRevocada(true);
            repository.save(sesion);
        });
    }

    public List<Map<String, Object>> listar(String usuarioId) {
        Instant ahora = Instant.now();
        return repository.findByUsuarioIdOrderByCreadoEnDesc(usuarioId).stream()
                .map(sesion -> Map.<String, Object>of(
                        "id", sesion.getId(),
                        "dispositivo", sesion.getDispositivo(),
                        "ipOrigen", sesion.getIpOrigen(),
                        "ubicacionAproximada", esIpLocal(sesion.getIpOrigen())
                                ? "Red local (demostración)" : "No disponible sin servicio de geolocalización",
                        "creadoEn", sesion.getCreadoEn(),
                        "ultimoAccesoEn", sesion.getUltimoAccesoEn(),
                        "activa", estaActiva(sesion, ahora)
                ))
                .toList();
    }

    private boolean estaActiva(SesionSegura sesion, Instant ahora) {
        return !sesion.isRevocada()
                && !sesion.getExpiraEn().isBefore(ahora)
                && !sesion.getUltimoAccesoEn().plus(MINUTOS_INACTIVIDAD, ChronoUnit.MINUTES).isBefore(ahora);
    }

    private boolean esIpLocal(String ip) {
        if (ip == null || ip.equals("::1") || ip.startsWith("127.") || ip.startsWith("10.")
                || ip.startsWith("192.168.") || ip.startsWith("169.254.")
                || ip.startsWith("fc") || ip.startsWith("fd") || ip.startsWith("fe80:")) return true;
        String[] octetos = ip.split("\\.");
        if (octetos.length != 4 || !"172".equals(octetos[0])) return false;
        try {
            int segundo = Integer.parseInt(octetos[1]);
            return segundo >= 16 && segundo <= 31;
        } catch (NumberFormatException e) {
            return false;
        }
    }

    private String limitar(String valor, int maximo) {
        if (valor == null) return "No disponible";
        return valor.length() <= maximo ? valor : valor.substring(0, maximo);
    }

    private String hashToken(String token) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (Exception e) {
            throw new IllegalStateException("No se pudo procesar la sesión.", e);
        }
    }

    public record SesionCreada(String token, SesionSegura sesion) {}
}
