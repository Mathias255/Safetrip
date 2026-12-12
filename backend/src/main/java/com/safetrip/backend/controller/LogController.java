package com.safetrip.backend.controller;

import com.safetrip.backend.dto.LogSeguridadResponse;
import com.safetrip.backend.repository.LogSeguridadRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/logs")
public class LogController {

    private final LogSeguridadRepository logRepository;

    public LogController(LogSeguridadRepository logRepository) {
        this.logRepository = logRepository;
    }

    @GetMapping
    public ResponseEntity<List<LogSeguridadResponse>> listar(Authentication authentication) {
        return ResponseEntity.ok(logRepository.findByUsuarioIdOrderByFechaEventoDesc(authentication.getName())
                .stream().map(LogSeguridadResponse::desde).toList());
    }
}
