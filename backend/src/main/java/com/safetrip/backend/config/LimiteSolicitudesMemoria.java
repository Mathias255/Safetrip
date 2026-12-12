package com.safetrip.backend.config;

import org.springframework.stereotype.Component;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.Map;

@Component
public class LimiteSolicitudesMemoria implements LimiteSolicitudesService {
    private static final int MAX_CLAVES = 20_000;
    private final Map<String, Ventana> ventanas = new LinkedHashMap<>(16, .75f, true);

    @Override
    public synchronized boolean permitir(String operacion, String claveCliente, int maximo, long ventanaMs, long ahoraMs) {
        String clave = operacion + ":" + claveCliente;
        Ventana ventana = ventanas.get(clave);
        if (ventana == null) {
            while (ventanas.size() >= MAX_CLAVES) {
                Iterator<String> it = ventanas.keySet().iterator(); it.next(); it.remove();
            }
            ventanas.put(clave, new Ventana(ahoraMs));
            return true;
        }
        if (ahoraMs - ventana.inicio >= ventanaMs) {
            ventana.inicio = ahoraMs;
            ventana.solicitudes = 1;
            return true;
        }
        if (ventana.solicitudes >= maximo) return false;
        ventana.solicitudes++;
        return true;
    }

    private static final class Ventana {
        long inicio; int solicitudes = 1;
        Ventana(long inicio) { this.inicio = inicio; }
    }
}
