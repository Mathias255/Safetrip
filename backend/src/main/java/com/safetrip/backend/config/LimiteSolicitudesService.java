package com.safetrip.backend.config;

public interface LimiteSolicitudesService {
    boolean permitir(String operacion, String claveCliente, int maximo, long ventanaMs, long ahoraMs);
}
