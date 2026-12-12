package com.safetrip.backend.controller;

import com.safetrip.backend.dto.LogSeguridadResponse;
import com.safetrip.backend.repository.LogSeguridadRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Page;
import org.springframework.web.bind.annotation.RequestParam;

@RestController
@RequestMapping("/api/logs")
public class LogController {

    private final LogSeguridadRepository logRepository;

    public LogController(LogSeguridadRepository logRepository) {
        this.logRepository = logRepository;
    }

    @GetMapping
    public ResponseEntity<Page<LogSeguridadResponse>> listar(Authentication authentication,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "50") int size) {
        validarPaginacion(page, size);
        return ResponseEntity.ok(logRepository.findByUsuarioIdOrderByFechaEventoDesc(authentication.getName(), PageRequest.of(page, size))
                .map(LogSeguridadResponse::desde));
    }

    private void validarPaginacion(int page, int size) {
        if (page < 0 || size < 1 || size > 50) throw new IllegalArgumentException("Parámetros de paginación no válidos.");
    }
}
