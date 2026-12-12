package com.safetrip.backend.controller;

import com.safetrip.backend.config.AdminBootstrap;
import com.safetrip.backend.model.Usuario;
import com.safetrip.backend.dto.UsuarioResponse;
import com.safetrip.backend.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final AdminBootstrap adminBootstrap;

    public AuthController(AuthService authService, AdminBootstrap adminBootstrap) {
        this.authService = authService;
        this.adminBootstrap = adminBootstrap;
    }

    @PostMapping("/registro")
    public ResponseEntity<?> registrar(@RequestBody Map<String, String> body,
            @RequestHeader(value = "User-Agent", required = false) String dispositivo,
            HttpServletRequest request) {
        try {
            Usuario usuario = authService.registrar(
                    body.get("nombre"),
                    body.get("email"),
                    body.get("password"),
                    request.getRemoteAddr(),
                    dispositivo
            );
            return ResponseEntity.status(HttpStatus.CREATED).body(UsuarioResponse.desde(usuario));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", "No se pudo completar el registro."));
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> body,
                                   @RequestHeader(value = "User-Agent", required = false) String dispositivo,
                                   HttpServletRequest request) {
        try {
            Map<String, Object> resultado = authService.iniciarSesion(
                    body.get("email"),
                    body.get("password"),
                    request.getRemoteAddr(),
                    dispositivo
            );
            return ResponseEntity.ok(resultado);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Credenciales inválidas."));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.LOCKED).body(Map.of("error", "Acceso temporalmente bloqueado."));
        }
    }

    @PostMapping("/admin/login")
    public ResponseEntity<?> loginAdmin(@RequestBody Map<String, String> body,
                                        @RequestHeader(value = "User-Agent", required = false) String dispositivo,
                                        HttpServletRequest request) {
        adminBootstrap.asegurarAdmin();
        try {
            Map<String, Object> resultado = authService.iniciarSesionAdmin(
                    body.get("email"),
                    body.get("password"),
                    request.getRemoteAddr(),
                    dispositivo
            );
            return ResponseEntity.ok(resultado);
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Acceso denegado."));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("error", "Credenciales inválidas."));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.LOCKED).body(Map.of("error", "Acceso temporalmente bloqueado."));
        }
    }

    @PostMapping("/admin/verificar-mfa")
    public ResponseEntity<?> verificarMfaAdmin(@RequestBody Map<String, String> body,
            @RequestHeader(value = "User-Agent", required = false) String dispositivo,
            HttpServletRequest request) {
        try {
            return ResponseEntity.ok(authService.verificarMfaAdmin(body.get("usuarioId"), body.get("codigo"),
                    request.getRemoteAddr(), dispositivo));
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Acceso denegado."));
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("error", "No se pudo verificar el código MFA."));
        }
    }

    @PostMapping("/verificar-mfa")
    public ResponseEntity<?> verificarMfa(@RequestBody Map<String, String> body,
                                        @RequestHeader(value = "User-Agent", required = false) String dispositivo,
                                        HttpServletRequest request) {
        try {
            Map<String, Object> resultado = authService.verificarMfa(
                    body.get("usuarioId"),
                    body.get("codigo"),
                    request.getRemoteAddr(),
                    dispositivo
            );
            return ResponseEntity.ok(resultado);
        } catch (IllegalArgumentException | IllegalStateException e) {
            return ResponseEntity.badRequest().body(Map.of("error", "No se pudo restablecer la contraseña."));
        }
    }

    @PostMapping("/recuperar-clave")
    public ResponseEntity<Map<String, Object>> solicitarRecuperacion(@RequestBody Map<String, String> body) {
        return ResponseEntity.ok(authService.solicitarRecuperacion(body.get("email")));
    }

    @PostMapping("/restablecer-clave")
    public ResponseEntity<?> restablecerClave(@RequestBody Map<String, String> body,
            @RequestHeader(value = "User-Agent", required = false) String dispositivo,
            HttpServletRequest request) {
        try {
            authService.restablecerPassword(body.get("email"), body.get("codigo"), body.get("nuevaPassword"),
                    request.getRemoteAddr(), dispositivo);
            return ResponseEntity.ok(Map.of("mensaje", "Contraseña actualizada. Inicia sesión nuevamente."));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", "No se pudo restablecer la contraseña."));
        }
    }
}
