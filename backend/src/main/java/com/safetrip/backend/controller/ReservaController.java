package com.safetrip.backend.controller;

import com.safetrip.backend.dto.ReservaRequest;
import com.safetrip.backend.dto.ReservaResponse;
import com.safetrip.backend.model.Reserva;
import jakarta.validation.Valid;
import jakarta.servlet.http.HttpServletRequest;
import com.safetrip.backend.service.ReservaIncidenteService;
import org.springframework.security.core.Authentication;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/reservas")
public class ReservaController {

    private final ReservaIncidenteService reservaService;

    public ReservaController(ReservaIncidenteService reservaService) {
        this.reservaService = reservaService;
    }

    @GetMapping("/usuario/{usuarioId}")
    public ResponseEntity<?> listarPorUsuario(@PathVariable String usuarioId, Authentication authentication) {
        if (!authentication.getName().equals(usuarioId)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Acceso denegado."));
        }
        return ResponseEntity.ok(reservaService.listarPorUsuario(authentication.getName()).stream().map(ReservaResponse::desde).toList());
    }

    @GetMapping("/{reservaId}")
    public ResponseEntity<?> detalle(@PathVariable String reservaId, Authentication authentication) {
        try {
            return ResponseEntity.ok(ReservaResponse.desde(reservaService.buscarPorUsuario(reservaId, authentication.getName())));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "No se pudo acceder a la reserva."));
        }
    }

    @PostMapping
    public ResponseEntity<?> crear(@Valid @RequestBody ReservaRequest reserva, Authentication authentication,
            @RequestHeader(value = "User-Agent", required = false) String dispositivo,
            HttpServletRequest request) {
        try {
            Map<String, Object> creada = reservaService.crearReserva(
                    authentication.getName(), reserva, request.getRemoteAddr(), dispositivo);
            creada.put("reserva", ReservaResponse.desde((Reserva) creada.get("reserva")));
            return ResponseEntity.status(HttpStatus.CREATED).body(creada);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", "No se pudo crear la reserva."));
        }
    }

    @PostMapping("/{reservaId}/pago/confirmar")
    public ResponseEntity<?> confirmarPago(@PathVariable String reservaId,
            @RequestBody Map<String, String> body,
            @RequestHeader(value = "User-Agent", required = false) String dispositivo,
            HttpServletRequest request,
            Authentication authentication) {
        try {
            Reserva reserva = reservaService.confirmarPago(
                    reservaId, authentication.getName(), body.get("codigo"), request.getRemoteAddr(), dispositivo);
            return ResponseEntity.ok(ReservaResponse.desde(reserva));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "No se pudo confirmar el pago."));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", "No se pudo confirmar el pago."));
        }
    }

    @DeleteMapping("/{reservaId}")
    public ResponseEntity<?> cancelar(@PathVariable String reservaId, Authentication authentication,
            @RequestHeader(value = "User-Agent", required = false) String dispositivo,
            HttpServletRequest request) {
        try {
            return ResponseEntity.ok(ReservaResponse.desde(reservaService.cancelarReserva(
                    reservaId, authentication.getName(), request.getRemoteAddr(), dispositivo)));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "No se pudo cancelar la reserva."));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("error", "No se pudo cancelar la reserva."));
        }
    }

    @GetMapping("/{reservaId}/integridad")
    public ResponseEntity<?> verificarIntegridad(@PathVariable String reservaId, Authentication authentication) {
        try {
            boolean integra = reservaService.verificarIntegridad(reservaId, authentication.getName());
            return ResponseEntity.ok(Map.of(
                    "reservaId", reservaId,
                    "integra", integra,
                    "estado", integra ? "INTEGRA_SHA256" : "ALTERADA_O_COMPROMETIDA"
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "No se pudo verificar la integridad."));
        }
    }
}
