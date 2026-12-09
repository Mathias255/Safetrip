package com.safetrip.backend.repository;

import com.safetrip.backend.model.Reserva;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;
import java.util.Optional;

public interface ReservaRepository extends MongoRepository<Reserva, String> {
    List<Reserva> findByUsuarioId(String usuarioId);
    Optional<Reserva> findByCodigoReserva(String codigoReserva);
}