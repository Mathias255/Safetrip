package com.safetrip.backend.repository;

import com.safetrip.backend.model.Destino;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface DestinoRepository extends MongoRepository<Destino, String> {
    List<Destino> findAllByActivoTrueOrderByNombreAsc();
    List<Destino> findAllByOrderByNombreAsc();
}
