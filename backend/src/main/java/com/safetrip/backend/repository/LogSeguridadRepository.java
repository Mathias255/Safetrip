package com.safetrip.backend.repository;

import com.safetrip.backend.model.LogSeguridad;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface LogSeguridadRepository extends MongoRepository<LogSeguridad, String> {
    List<LogSeguridad> findAllByOrderByFechaEventoDesc();
    List<LogSeguridad> findByUsuarioIdOrderByFechaEventoDesc(String usuarioId);
    Page<LogSeguridad> findByUsuarioIdOrderByFechaEventoDesc(String usuarioId, Pageable pageable);
}
