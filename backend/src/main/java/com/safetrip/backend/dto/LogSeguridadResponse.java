package com.safetrip.backend.dto;

import com.safetrip.backend.model.LogSeguridad;
import java.time.Instant;

public record LogSeguridadResponse(String id, String tipoEvento, String severidad,
        String usuarioId, String ipOrigen, String dispositivo, String detalle, Instant fechaEvento) {
    public static LogSeguridadResponse desde(LogSeguridad l) {
        return new LogSeguridadResponse(l.getId(), l.getTipoEvento(), l.getSeveridad(), l.getUsuarioId(),
                l.getIpOrigen(), l.getDispositivo(), l.getDetalle(), l.getFechaEvento());
    }
}
