package com.safetrip.backend.repository;

import com.safetrip.backend.model.LogSeguridad;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;

public interface LogSeguridadRepository extends MongoRepository<LogSeguridad, String> {
    List<LogSeguridad> findAllByOrderByFechaEventoDesc();
    List<LogSeguridad> findByUsuarioIdOrderByFechaEventoDesc(String usuarioId);
}