package com.safetrip.backend.dto;

import com.safetrip.backend.model.Reserva;
import java.time.Instant;
import java.util.List;

public record ReservaResponse(String id, String codigoReserva, String usuarioId, String destino,
        String tipoServicio, String proveedor, Instant fechaSalida, Instant fechaRegreso,
        List<String> pasajeros, double monto, String estado, Instant actualizadoEn) {
    public static ReservaResponse desde(Reserva r) {
        return new ReservaResponse(r.getId(), r.getCodigoReserva(), r.getUsuarioId(), r.getDestino(),
                r.getTipoServicio(), r.getProveedor(), r.getFechaSalida(), r.getFechaRegreso(),
                r.getPasajeros(), r.getMonto(), r.getEstado(), r.getActualizadoEn());
    }
}
