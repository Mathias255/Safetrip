package com.safetrip.backend.controller;

import com.safetrip.backend.model.LogSeguridad;
import com.safetrip.backend.model.Reserva;
import com.safetrip.backend.model.Usuario;
import com.safetrip.backend.dto.ReservaResponse;
import com.safetrip.backend.dto.LogSeguridadResponse;
import com.safetrip.backend.repository.LogSeguridadRepository;
import com.safetrip.backend.repository.ReservaRepository;
import com.safetrip.backend.repository.SesionSeguraRepository;
import com.safetrip.backend.repository.UsuarioRepository;
import com.safetrip.backend.service.SesionSeguraService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final UsuarioRepository usuarioRepository;
    private final ReservaRepository reservaRepository;
    private final LogSeguridadRepository logRepository;
    private final SesionSeguraRepository sesionRepository;
    private final SesionSeguraService sessionService;

    public AdminController(
            UsuarioRepository usuarioRepository,
            ReservaRepository reservaRepository,
            LogSeguridadRepository logRepository,
            SesionSeguraRepository sesionRepository,
            SesionSeguraService sessionService) {
        this.usuarioRepository = usuarioRepository;
        this.reservaRepository = reservaRepository;
        this.logRepository = logRepository;
        this.sesionRepository = sesionRepository;
        this.sessionService = sessionService;
    }

    @GetMapping("/resumen")
    public Map<String, Object> resumen() {
        List<Usuario> usuarios = usuarioRepository.findAll();
        List<Reserva> reservas = reservaRepository.findAll();
        List<LogSeguridad> logs = logRepository.findAllByOrderByFechaEventoDesc();
        long criticas = logs.stream().filter(l -> "CRITICA".equalsIgnoreCase(l.getSeveridad())).count();
        long altas = logs.stream().filter(l -> "ALTA".equalsIgnoreCase(l.getSeveridad())).count();
        long sesionesActivas = sesionRepository.findAll().stream()
                .filter(s -> !s.isRevocada() && s.getExpiraEn() != null && s.getExpiraEn().isAfter(Instant.now()))
                .count();

        Map<String, Object> out = new HashMap<>();
        out.put("totalUsuarios", usuarios.size());
        out.put("totalReservas", reservas.size());
        out.put("alertasCriticas", criticas);
        out.put("alertasAltas", altas);
        out.put("sesionesActivas", sesionesActivas);
        return out;
    }

    @GetMapping("/usuarios")
    public List<Map<String, Object>> listarUsuarios() {
        return usuarioRepository.findAll().stream().map(u -> {
            Map<String, Object> item = new HashMap<>();
            item.put("id", u.getId());
            item.put("nombre", u.getNombre());
            item.put("email", u.getEmail());
            item.put("rol", u.getRol());
            item.put("estadoCuenta", u.getEstadoCuenta());
            item.put("intentosFallidos", u.getIntentosFallidos());
            item.put("creadoEn", u.getCreadoEn());
            return item;
        }).toList();
    }

    @PostMapping("/usuarios/{usuarioId}/estado")
    public ResponseEntity<?> actualizarEstadoUsuario(
            @PathVariable String usuarioId,
            @RequestBody Map<String, String> body,
            Authentication authentication) {
        if (authentication.getName().equals(usuarioId)) {
            return ResponseEntity.badRequest().body(Map.of("error", "No puedes modificar el estado de tu propia cuenta admin."));
        }
        Usuario usuario = usuarioRepository.findById(usuarioId).orElse(null);
        if (usuario == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("error", "Usuario no encontrado."));
        }
        if ("ADMIN".equalsIgnoreCase(usuario.getRol())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "No puedes bloquear otro administrador."));
        }

        String nuevoEstado = body.get("estado");
        if (!"ACTIVA".equals(nuevoEstado) && !"BLOQUEADA_ADMIN".equals(nuevoEstado)) {
            return ResponseEntity.badRequest().body(Map.of("error", "Estado de cuenta no válido."));
        }
        usuario.setEstadoCuenta(nuevoEstado);
        usuario.setIntentosFallidos(0);
        usuario.setBloqueadaHasta(null);
        usuarioRepository.save(usuario);
        if ("BLOQUEADA_ADMIN".equals(nuevoEstado)) {
            sessionService.cerrarTodas(usuarioId);
        }
        return ResponseEntity.ok(Map.of(
                "mensaje", "ACTIVA".equals(nuevoEstado) ? "Usuario activado." : "Usuario bloqueado por administración.",
                "estadoCuenta", nuevoEstado
        ));
    }

    @GetMapping("/reservas")
    public List<ReservaResponse> listarTodasReservas() {
        return reservaRepository.findAll().stream().map(ReservaResponse::desde).toList();
    }

    @GetMapping("/logs")
    public Page<LogSeguridadResponse> listarTodosLogs(
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "50") int size) {
        if (page < 0 || size < 1 || size > 50) throw new IllegalArgumentException("Parámetros de paginación no válidos.");
        return logRepository.findAll(PageRequest.of(page, size)).map(LogSeguridadResponse::desde);
    }
}
