package com.safetrip.backend.repository;

import com.safetrip.backend.model.SesionSegura;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface SesionSeguraRepository extends MongoRepository<SesionSegura, String> {
    Optional<SesionSegura> findByTokenHashAndRevocadaFalse(String tokenHash);
    List<SesionSegura> findByUsuarioIdOrderByCreadoEnDesc(String usuarioId);
    List<SesionSegura> findByUsuarioIdAndRevocadaFalse(String usuarioId);
}
