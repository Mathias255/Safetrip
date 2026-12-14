package com.safetrip.backend.service;

import com.safetrip.backend.dto.ReservaRequest;
import com.safetrip.backend.model.Reserva;
import com.safetrip.backend.model.Usuario;
import com.safetrip.backend.model.CodigoMfa;
import com.safetrip.backend.model.Destino;
import com.safetrip.backend.repository.CodigoMfaRepository;
import com.safetrip.backend.repository.ReservaRepository;
import com.safetrip.backend.repository.UsuarioRepository;
import com.safetrip.backend.security.HmacSha256;
import org.springframework.stereotype.Service;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.beans.factory.annotation.Autowired;

import java.time.Instant;
import java.time.ZoneOffset;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.Base64;
import java.nio.charset.StandardCharsets;

@Service
public class ReservaIncidenteService {

    private static final List<String> PROVEEDORES_TRANSPORTE_DEMO = List.of(
            "LATAM Ecuador", "Avianca Ecuador", "Aeroregional",
            "Cooperativa Loja", "Flota Imbabura", "Flota Pelileo",
            "Reina del Camino", "Panamericana", "Transportes Ecuador",
            "Cooperativa Baños", "Transportes Occidentales", "Trans Esmeraldas",
            "Libertad Peninsular");

    private final ReservaRepository reservaRepository;
    private final UsuarioRepository usuarioRepository;
    private final CodigoMfaRepository codigoMfaRepository;
    private final AuthService authService;
    private final boolean exponerOtp;
    private final OfertaService ofertaService;
    private final DestinoService destinoService;
    private final String integridadSecreto;

    @Autowired
    public ReservaIncidenteService(ReservaRepository reservaRepository,
                                   UsuarioRepository usuarioRepository,
                                   CodigoMfaRepository codigoMfaRepository,
                                   AuthService authService,
                                   @Value("${safetrip.demo.exponer-otp:false}") boolean exponerOtp,
                                   OfertaService ofertaService,
                                   DestinoService destinoService,
                                   @Value("${safetrip.integridad.secreto}") String integridadSecreto) {
        this.reservaRepository = reservaRepository;
        this.usuarioRepository = usuarioRepository;
        this.codigoMfaRepository = codigoMfaRepository;
        this.authService = authService;
        this.exponerOtp = exponerOtp;
        this.ofertaService = ofertaService;
        this.destinoService = destinoService;
        HmacSha256.validarSecreto(integridadSecreto, "safetrip.integridad.secreto");
        this.integridadSecreto = integridadSecreto;
    }

    public ReservaIncidenteService(ReservaRepository reservaRepository,
                                   UsuarioRepository usuarioRepository,
                                   CodigoMfaRepository codigoMfaRepository,
                                   AuthService authService,
                                   boolean exponerOtp,
                                   OfertaService ofertaService,
                                   String integridadSecreto) {
        this(reservaRepository, usuarioRepository, codigoMfaRepository, authService, exponerOtp,
                ofertaService, null, integridadSecreto);
    }

    public List<Reserva> listarPorUsuario(String usuarioId) {
        return reservaRepository.findByUsuarioId(usuarioId);
    }

    public Map<String, Object> crearReserva(String usuarioId, ReservaRequest request,
            String ipOrigen, String dispositivo) {
        if (usuarioId == null || !usuarioRepository.existsById(usuarioId)) {
            throw new IllegalArgumentException("Usuario no encontrado.");
        }
        if (request.getFechaRegreso().isBefore(request.getFechaSalida())) {
            throw new IllegalArgumentException("La fecha de regreso debe ser posterior a la salida.");
        }

        String destinoNombre;
        String tipoServicio;
        String proveedor;
        LocalDate fechaSalida;
        LocalDate fechaRegreso;
        java.math.BigDecimal monto;
        if (request.getDestinoId() != null && !request.getDestinoId().isBlank()) {
            if (destinoService == null) throw new IllegalStateException("La reserva de destinos no está disponible.");
            Destino destino = destinoService.buscarReservable(request.getDestinoId());
            destinoNombre = destino.getNombre() + ", " + destino.getPais();
            tipoServicio = "DESTINO";
            proveedor = request.getProveedor();
            if (proveedor == null || !PROVEEDORES_TRANSPORTE_DEMO.contains(proveedor)) {
                throw new IllegalArgumentException("Selecciona un proveedor de transporte de demostración.");
            }
            fechaSalida = request.getFechaSalida();
            fechaRegreso = request.getFechaRegreso();
            monto = destino.getPrecio();
        } else {
            if (request.getOfertaId() == null || request.getOfertaId().isBlank()) {
                throw new IllegalArgumentException("Selecciona una oferta o un destino para reservar.");
            }
            OfertaService.Oferta oferta = ofertaService.buscar(request.getOfertaId());
            if (!oferta.destino().equals(request.getDestino())
                    || !oferta.tipoServicio().equals(request.getTipoServicio())
                    || !oferta.proveedor().equals(request.getProveedor())
                    || !oferta.salida().equals(request.getFechaSalida())
                    || !oferta.regreso().equals(request.getFechaRegreso())) {
                throw new IllegalArgumentException("Los datos no corresponden a la oferta seleccionada.");
            }
            destinoNombre = oferta.destino();
            tipoServicio = oferta.tipoServicio();
            proveedor = oferta.proveedor();
            fechaSalida = oferta.salida();
            fechaRegreso = oferta.regreso();
            monto = oferta.precio();
        }
        if (fechaRegreso.isBefore(fechaSalida)) {
            throw new IllegalArgumentException("La fecha de regreso debe ser posterior a la salida.");
        }

        Reserva reserva = new Reserva();
        reserva.setId(null);
        reserva.setUsuarioId(usuarioId);
        reserva.setDestino(destinoNombre);
        reserva.setTipoServicio(tipoServicio);
        reserva.setProveedor(proveedor);
        reserva.setFechaSalida(fechaSalida.atStartOfDay(ZoneOffset.UTC).toInstant());
        reserva.setFechaRegreso(fechaRegreso.atStartOfDay(ZoneOffset.UTC).toInstant());
        reserva.setPasajeros(new ArrayList<>(request.getPasajeros()));
        reserva.setMonto(monto);
        reserva.setEstado("PENDIENTE_PAGO");
        reserva.setActualizadoEn(Instant.now());
        reserva.setRespaldoCreadoEn(Instant.now());
        Map<String, Object> backup = new HashMap<>();
        backup.put("destino", reserva.getDestino());
        backup.put("tipoServicio", reserva.getTipoServicio());
        backup.put("proveedor", reserva.getProveedor());
        backup.put("fechaSalida", reserva.getFechaSalida().toString());
        backup.put("fechaRegreso", reserva.getFechaRegreso().toString());
        backup.put("pasajeros", new ArrayList<>(reserva.getPasajeros()));
        backup.put("monto", reserva.getMonto());
        backup.put("estado", reserva.getEstado());
        backup.put("pagoConfirmado", false);
        reserva.setSnapshotRespaldo(backup);
        Reserva guardada = null;
        for (int intento = 0; intento < 3; intento++) {
            reserva.setCodigoReserva("ST-" + UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase());
            reserva.setHashRespaldo(calcularHashRespaldo(reserva));
            reserva.setHashIntegridad(calcularHashIntegridad(reserva));
            try {
                guardada = reservaRepository.save(reserva);
                break;
            } catch (DuplicateKeyException e) {
                if (intento == 2) throw new IllegalStateException("No se pudo generar un código de reserva único.");
            }
        }
        if (guardada == null) throw new IllegalStateException("No se pudo guardar la reserva.");
        guardada.setHashRespaldo(calcularHashRespaldo(guardada));
        guardada.setHashIntegridad(calcularHashIntegridad(guardada));
        guardada = reservaRepository.save(guardada);
        String codigoOtp = authService.generarYGuardarOtp(guardada.getUsuarioId(), "PAGO", guardada.getId());
        authService.registrarLog("RESERVA_PENDIENTE_PAGO", "BAJA", reserva.getUsuarioId(), ipOrigen, dispositivo,
                "Reserva " + reserva.getCodigoReserva() + " pendiente de aprobación MFA del pago");
        Map<String, Object> respuesta = new HashMap<>();
        respuesta.put("reserva", guardada);
        respuesta.put("requiereMfaPago", true);
        if (exponerOtp) respuesta.put("codigoOtpSimulado", codigoOtp);
        return respuesta;
    }

    public Reserva confirmarPago(String reservaId, String usuarioId, String codigoIngresado,
                                 String ipOrigen, String dispositivo) {
        Reserva reserva = reservaRepository.findById(reservaId)
                .orElseThrow(() -> new IllegalArgumentException("Reserva no encontrada."));
        verificarPropietario(reserva, usuarioId);
        if (!"PENDIENTE_PAGO".equals(reserva.getEstado())) {
            throw new IllegalStateException("La reserva no tiene un pago pendiente de aprobación.");
        }

        CodigoMfa codigoMfa = codigoMfaRepository
                .findTopByUsuarioIdAndPropositoAndRecursoIdAndUsadoFalseOrderByCreadoEnDesc(
                        reserva.getUsuarioId(), "PAGO", reservaId)
                .orElseThrow(() -> new IllegalStateException("No hay un OTP de pago pendiente."));
        if (codigoMfa.getExpiraEn().isBefore(Instant.now())) {
            codigoMfa.setUsado(true);
            codigoMfaRepository.save(codigoMfa);
            throw new IllegalStateException("El código OTP ha expirado.");
        }
        if (!authService.verificarOtp(codigoIngresado, codigoMfa.getCodigoHash())) {
            int intentos = authService.incrementarIntentosOtp(codigoMfa).getIntentosFallidos();
            throw new IllegalArgumentException(intentos >= 3
                    ? "OTP invalidado tras 3 intentos. Crea una nueva reserva para solicitar otro."
                    : "Código OTP incorrecto. Intentos: " + intentos + "/3");
        }

        if (!authService.consumirOtp(codigoMfa)) throw new IllegalStateException("El código OTP ya fue utilizado.");
        reserva.setEstado("CONFIRMADA");
        actualizarEstadoRespaldo(reserva, "CONFIRMADA", true);
        reserva.setActualizadoEn(Instant.now());
        reserva.setHashIntegridad(calcularHashIntegridad(reserva));
        reserva.setHashRespaldo(calcularHashRespaldo(reserva));
        Reserva confirmada = reservaRepository.save(reserva);
        authService.registrarLog("PAGO_APROBADO_MFA", "BAJA", reserva.getUsuarioId(), ipOrigen, dispositivo,
                "Pago aprobado con MFA para la reserva " + reserva.getCodigoReserva());
        return confirmada;
    }

    public Reserva buscarPorUsuario(String reservaId, String usuarioId) {
        Reserva reserva = reservaRepository.findById(reservaId)
                .orElseThrow(() -> new IllegalArgumentException("Reserva no encontrada."));
        verificarPropietario(reserva, usuarioId);
        return reserva;
    }

    public Reserva cancelarReserva(String reservaId, String usuarioId, String ipOrigen, String dispositivo) {
        Reserva reserva = buscarPorUsuario(reservaId, usuarioId);
        if ("CANCELADA".equals(reserva.getEstado())) {
            throw new IllegalStateException("La reserva ya está cancelada.");
        }
        reserva.setEstado("CANCELADA");
        actualizarEstadoRespaldo(reserva, "CANCELADA",
                reserva.getSnapshotRespaldo() != null
                        && Boolean.TRUE.equals(reserva.getSnapshotRespaldo().get("pagoConfirmado")));
        reserva.setActualizadoEn(Instant.now());
        reserva.setHashIntegridad(calcularHashIntegridad(reserva));
        reserva.setHashRespaldo(calcularHashRespaldo(reserva));
        codigoMfaRepository
                .findTopByUsuarioIdAndPropositoAndRecursoIdAndUsadoFalseOrderByCreadoEnDesc(usuarioId, "PAGO", reservaId)
                .ifPresent(codigo -> {
                    codigo.setUsado(true);
                    codigoMfaRepository.save(codigo);
                });
        Reserva cancelada = reservaRepository.save(reserva);
        authService.registrarLog("RESERVA_CANCELADA", "BAJA", usuarioId, ipOrigen, dispositivo,
                "Reserva " + reserva.getCodigoReserva() + " cancelada en demostración; no hay reembolso real.");
        return cancelada;
    }

    public boolean verificarIntegridad(String reservaId, String usuarioId) {
        Reserva reserva = reservaRepository.findById(reservaId)
                .orElseThrow(() -> new IllegalArgumentException("Reserva no encontrada."));
        verificarPropietario(reserva, usuarioId);
        String hashActual = calcularHashIntegridad(reserva);
        return hashActual.equals(reserva.getHashIntegridad())
                && reserva.getSnapshotRespaldo() != null
                && calcularHashRespaldo(reserva).equals(reserva.getHashRespaldo());
    }

    public Usuario simularPhishing(String usuarioId, String ipOrigen, String dispositivo) {
        Usuario usuario = usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new IllegalArgumentException("Usuario no encontrado."));
        usuario.setEstadoCuenta("BLOQUEADA_PHISHING");
        Usuario actualizado = usuarioRepository.save(usuario);
        authService.invalidarCodigosPendientes(usuarioId);
        authService.revocarSesiones(usuarioId);

        authService.registrarLog("ALERTA_PHISHING", "CRITICA", usuarioId, ipOrigen, dispositivo,
                "Acceso sospechoso detectado tras enlace de phishing. Cuenta bloqueada preventivamente.");
        return actualizado;
    }

    public Reserva simularRansomware(String reservaId, String usuarioId, String ipOrigen, String dispositivo) {
        Reserva reserva = reservaRepository.findById(reservaId)
                .orElseThrow(() -> new IllegalArgumentException("Reserva no encontrada."));
        verificarPropietario(reserva, usuarioId);

        reserva.setDestino("CIFRADO_POR_RANSOMWARE_###");
        reserva.setMonto(new java.math.BigDecimal("99999.00"));
        reserva.setEstado("ALTERADA_INCIDENTE");
        reserva.setActualizadoEn(Instant.now());
        // No se actualiza hashIntegridad a propósito para evidenciar la ruptura de integridad
        Reserva alterada = reservaRepository.save(reserva);

        authService.registrarLog("SIMULACION_RANSOMWARE", "CRITICA", reserva.getUsuarioId(), ipOrigen, dispositivo,
                "Alteración no autorizada detectada en reserva " + reserva.getCodigoReserva() + ". Hash de integridad inválido.");
        return alterada;
    }

    public Reserva restaurarDesdeRespaldo(String reservaId, String usuarioId, String ipOrigen, String dispositivo) {
        Reserva reserva = reservaRepository.findById(reservaId)
                .orElseThrow(() -> new IllegalArgumentException("Reserva no encontrada."));
        verificarPropietario(reserva, usuarioId);

        Map<String, Object> backup = reserva.getSnapshotRespaldo();
        if (backup == null || backup.isEmpty()) {
            throw new IllegalStateException("No existe respaldo limpio para esta reserva.");
        }
        if (reserva.getHashRespaldo() == null || !calcularHashRespaldo(reserva).equals(reserva.getHashRespaldo())) {
            throw new IllegalStateException("El respaldo no superó la verificación de integridad.");
        }

        reserva.setDestino((String) backup.get("destino"));
        reserva.setTipoServicio((String) backup.get("tipoServicio"));
        reserva.setProveedor((String) backup.get("proveedor"));
        if (backup.get("fechaSalida") instanceof String fechaSalida) {
            reserva.setFechaSalida(Instant.parse(fechaSalida));
        }
        if (backup.get("fechaRegreso") instanceof String fechaRegreso) {
            reserva.setFechaRegreso(Instant.parse(fechaRegreso));
        }
        Object pasajeros = backup.get("pasajeros");
        if (pasajeros instanceof List<?> lista) {
            reserva.setPasajeros(lista.stream().map(String::valueOf).toList());
        }
        Object montoSnapshot = backup.get("monto");
        if (!(montoSnapshot instanceof Number)) throw new IllegalStateException("El monto del respaldo no es válido.");
        reserva.setMonto(montoSnapshot instanceof java.math.BigDecimal decimal
                ? decimal : new java.math.BigDecimal(montoSnapshot.toString()));
        String estadoRespaldo = (String) backup.get("estado");
        boolean pagoConfirmado = Boolean.TRUE.equals(backup.get("pagoConfirmado"));
        if ("CANCELADA".equals(estadoRespaldo)) {
            reserva.setEstado("CANCELADA");
        } else if ("CONFIRMADA".equals(estadoRespaldo) && pagoConfirmado) {
            reserva.setEstado("CONFIRMADA");
        } else {
            reserva.setEstado("PENDIENTE_PAGO");
        }
        reserva.setActualizadoEn(Instant.now());
        reserva.setHashIntegridad(calcularHashIntegridad(reserva));
        reserva.setHashRespaldo(calcularHashRespaldo(reserva));
        Reserva restaurada = reservaRepository.save(reserva);

        authService.registrarLog("RESTAURACION_RESPALDO", "ALTA", reserva.getUsuarioId(), ipOrigen, dispositivo,
                "Reserva " + reserva.getCodigoReserva() + " restaurada desde snapshot limpio e integridad restablecida.");
        return restaurada;
    }

    public String calcularHashIntegridad(Reserva r) {
        Map<String, Object> snapshot = r.getSnapshotRespaldo();
        return HmacSha256.calcular(integridadSecreto, canonico(List.of(
                valor(r.getId()), valor(r.getCodigoReserva()), valor(r.getUsuarioId()), valor(r.getDestino()),
                valor(r.getTipoServicio()), valor(r.getProveedor()), valor(r.getFechaSalida()),
                valor(r.getFechaRegreso()), pasajerosCanonicos(r.getPasajeros()), montoCanonico(r.getMonto()), valor(r.getEstado()),
                String.valueOf(snapshot != null && Boolean.TRUE.equals(snapshot.get("pagoConfirmado"))))));
    }

    public String calcularHashRespaldo(Reserva r) {
        Map<String, Object> s = r.getSnapshotRespaldo();
        if (s == null) return HmacSha256.calcular(integridadSecreto, "snapshot-null-v1");
        return HmacSha256.calcular(integridadSecreto, canonico(List.of(
                valor(r.getId()), valor(r.getCodigoReserva()), valor(r.getUsuarioId()), valor(s.get("destino")),
                valor(s.get("tipoServicio")), valor(s.get("proveedor")), valor(s.get("fechaSalida")),
                valor(s.get("fechaRegreso")), pasajerosCanonicos(s.get("pasajeros")), montoCanonico(s.get("monto")),
                valor(s.get("estado")), String.valueOf(Boolean.TRUE.equals(s.get("pagoConfirmado"))))));
    }

    private String canonico(List<String> campos) {
        return "v1." + campos.stream().map(c -> Base64.getUrlEncoder().withoutPadding()
                .encodeToString(c.getBytes(StandardCharsets.UTF_8))).collect(java.util.stream.Collectors.joining("."));
    }

    private String pasajerosCanonicos(Object pasajeros) {
        if (!(pasajeros instanceof List<?> lista)) return valor(pasajeros);
        return lista.size() + ":" + lista.stream().map(this::valor)
                .map(c -> Base64.getUrlEncoder().withoutPadding().encodeToString(c.getBytes(StandardCharsets.UTF_8)))
                .collect(java.util.stream.Collectors.joining("."));
    }

    private String montoCanonico(Object monto) {
        if (monto instanceof java.math.BigDecimal decimal) return decimal.stripTrailingZeros().toPlainString();
        if (monto instanceof org.bson.types.Decimal128 decimal128) return decimal128.bigDecimalValue().stripTrailingZeros().toPlainString();
        return valor(monto);
    }

    private String valor(Object valor) { return valor == null ? "<null>" : String.valueOf(valor); }

    private void verificarPropietario(Reserva reserva, String usuarioId) {
        if (!Objects.equals(reserva.getUsuarioId(), usuarioId)) {
            throw new IllegalArgumentException("No tienes permiso para acceder a esta reserva.");
        }
    }

    private void actualizarEstadoRespaldo(Reserva reserva, String estado, boolean pagoConfirmado) {
        Map<String, Object> backup = reserva.getSnapshotRespaldo();
        if (backup != null) {
            backup.put("estado", estado);
            backup.put("pagoConfirmado", pagoConfirmado);
            reserva.setSnapshotRespaldo(backup);
        }
    }
}
