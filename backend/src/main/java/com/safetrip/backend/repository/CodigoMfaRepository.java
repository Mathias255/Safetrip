package com.safetrip.backend.repository;

import com.safetrip.backend.model.CodigoMfa;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;
import java.util.Optional;

public interface CodigoMfaRepository extends MongoRepository<CodigoMfa, String> {
    Optional<CodigoMfa> findTopByUsuarioIdAndPropositoAndUsadoFalseOrderByCreadoEnDesc(
        String usuarioId, String proposito
    );

    Optional<CodigoMfa> findTopByUsuarioIdAndPropositoAndRecursoIdAndUsadoFalseOrderByCreadoEnDesc(
        String usuarioId, String proposito, String recursoId
    );

    List<CodigoMfa> findAllByUsuarioIdAndUsadoFalse(String usuarioId);
    List<CodigoMfa> findAllByUsuarioIdAndPropositoAndUsadoFalse(String usuarioId, String proposito);
}