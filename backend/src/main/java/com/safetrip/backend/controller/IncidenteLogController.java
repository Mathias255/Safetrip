package com.safetrip.backend.controller;

import com.safetrip.backend.model.Reserva;
import com.safetrip.backend.model.Usuario;
import com.safetrip.backend.dto.ReservaResponse;
import com.safetrip.backend.service.ReservaIncidenteService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/incidentes")
@Profile("demo")
public class IncidenteLogController {

    private final ReservaIncidenteService incidenteService;

    public IncidenteLogController(ReservaIncidenteService incidenteService) {
        this.incidenteService = incidenteService;
    }

    @PostMapping("/phishing/{usuarioId}")
    public ResponseEntity<?> simularPhishing(@PathVariable String usuarioId, Authentication authentication,
            @RequestHeader(value = "User-Agent", required = false) String dispositivo,
            HttpServletRequest request) {
        if (!authentication.getName().equals(usuarioId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Acceso denegado."));
        }
        try {
            Usuario u = incidenteService.simularPhishing(usuarioId, request.getRemoteAddr(), dispositivo);
            return ResponseEntity.ok(Map.of("mensaje", "Incidente de phishing simulado. Cuenta bloqueada.",
                    "usuario", Map.of("id", u.getId(), "estadoCuenta", u.getEstadoCuenta())));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", "No se pudo simular el incidente."));
        }
    }

    @PostMapping("/ransomware/{reservaId}")
    public ResponseEntity<?> simularRansomware(@PathVariable String reservaId, Authentication authentication,
            @RequestHeader(value = "User-Agent", required = false) String dispositivo,
            HttpServletRequest request) {
        try {
            Reserva r = incidenteService.simularRansomware(
                    reservaId, authentication.getName(), request.getRemoteAddr(), dispositivo);
            return ResponseEntity.ok(Map.of("mensaje", "Simulación de ransomware ejecutada sobre la reserva.", "reserva", ReservaResponse.desde(r)));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "No se pudo procesar la reserva."));
        }
    }

    @PostMapping("/ransomware/{reservaId}/restaurar")
    public ResponseEntity<?> restaurarRansomware(@PathVariable String reservaId, Authentication authentication,
            @RequestHeader(value = "User-Agent", required = false) String dispositivo,
            HttpServletRequest request) {
        try {
            Reserva r = incidenteService.restaurarDesdeRespaldo(
                    reservaId, authentication.getName(), request.getRemoteAddr(), dispositivo);
            return ResponseEntity.ok(Map.of("mensaje", "Reserva restaurada desde respaldo limpio.", "reserva", ReservaResponse.desde(r)));
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "No se pudo restaurar la reserva."));
        }
    }

}
