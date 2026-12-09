package com.safetrip.backend.controller;

import com.safetrip.backend.model.LogSeguridad;
import com.safetrip.backend.model.Reserva;
import com.safetrip.backend.model.Usuario;
import com.safetrip.backend.repository.LogSeguridadRepository;
import com.safetrip.backend.service.ReservaIncidenteService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class IncidenteLogController {

    private final ReservaIncidenteService incidenteService;
    private final LogSeguridadRepository logRepository;

    public IncidenteLogController(ReservaIncidenteService incidenteService,
                                  LogSeguridadRepository logRepository) {
        this.incidenteService = incidenteService;
        this.logRepository = logRepository;
    }

    @PostMapping("/incidentes/phishing/{usuarioId}")
    public ResponseEntity<?> simularPhishing(@PathVariable String usuarioId, Authentication authentication) {
        if (!authentication.getName().equals(usuarioId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Acceso denegado."));
        }
        try {
            Usuario u = incidenteService.simularPhishing(usuarioId);
            u.setPasswordHash(null);
            return ResponseEntity.ok(Map.of("mensaje", "Incidente de phishing simulado. Cuenta bloqueada.", "usuario", u));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/incidentes/phishing/{usuarioId}/recuperar")
    public ResponseEntity<?> recuperarPhishing(@PathVariable String usuarioId, Authentication authentication) {
        if (!authentication.getName().equals(usuarioId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Acceso denegado."));
        }
        try {
            Usuario u = incidenteService.recuperarCuentaPhishing(usuarioId);
            u.setPasswordHash(null);
            return ResponseEntity.ok(Map.of("mensaje", "Cuenta recuperada y desbloqueada.", "usuario", u));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/incidentes/ransomware/{reservaId}")
    public ResponseEntity<?> simularRansomware(@PathVariable String reservaId, Authentication authentication) {
        try {
            Reserva r = incidenteService.simularRansomware(reservaId, authentication.getName());
            return ResponseEntity.ok(Map.of("mensaje", "Simulación de ransomware ejecutada sobre la reserva.", "reserva", r));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/incidentes/ransomware/{reservaId}/restaurar")
    public ResponseEntity<?> restaurarRansomware(@PathVariable String reservaId, Authentication authentication) {
        try {
            Reserva r = incidenteService.restaurarDesdeRespaldo(reservaId, authentication.getName());
            return ResponseEntity.ok(Map.of("mensaje", "Reserva restaurada desde respaldo limpio.", "reserva", r));
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/logs")
    public ResponseEntity<List<LogSeguridad>> listarLogs(Authentication authentication) {
        return ResponseEntity.ok(logRepository.findByUsuarioIdOrderByFechaEventoDesc(authentication.getName()));
    }
}