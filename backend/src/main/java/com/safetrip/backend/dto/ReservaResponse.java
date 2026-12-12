package com.safetrip.backend.dto;

import com.safetrip.backend.model.Reserva;
import java.time.Instant;
import java.util.List;
import java.math.BigDecimal;

public record ReservaResponse(String id, String codigoReserva, String usuarioId, String destino,
        String tipoServicio, String proveedor, Instant fechaSalida, Instant fechaRegreso,
        List<String> pasajeros, BigDecimal monto, String estado, Instant actualizadoEn) {
    public ReservaResponse { pasajeros = pasajeros == null ? null : List.copyOf(pasajeros); }
    public static ReservaResponse desde(Reserva r) {
        return new ReservaResponse(r.getId(), r.getCodigoReserva(), r.getUsuarioId(), r.getDestino(),
                r.getTipoServicio(), r.getProveedor(), r.getFechaSalida(), r.getFechaRegreso(),
                r.getPasajeros(), r.getMonto(), r.getEstado(), r.getActualizadoEn());
    }
}
