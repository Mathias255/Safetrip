package com.safetrip.backend.controller;

import com.safetrip.backend.service.SesionSeguraService;
import org.springframework.http.HttpHeaders;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/sesiones")
public class SesionController {

    private final SesionSeguraService sessionService;

    public SesionController(SesionSeguraService sessionService) {
        this.sessionService = sessionService;
    }

    @GetMapping
    public List<Map<String, Object>> listar(Authentication authentication) {
        return sessionService.listar(authentication.getName());
    }

    @PostMapping("/actividad")
    public Map<String, String> actividad() {
        return Map.of("estado", "ACTIVA");
    }

    @PostMapping("/cerrar")
    public Map<String, String> cerrar(@RequestHeader(HttpHeaders.AUTHORIZATION) String authorization) {
        sessionService.cerrar(authorization.substring(7));
        return Map.of("mensaje", "Sesión cerrada.");
    }

    @DeleteMapping("/otras")
    public Map<String, String> cerrarOtrasSesiones(Authentication authentication,
            @RequestHeader(HttpHeaders.AUTHORIZATION) String authorization) {
        sessionService.cerrarOtras(authentication.getName(), authorization.substring(7));
        return Map.of("mensaje", "Las demás sesiones activas fueron cerradas.");
    }
}
