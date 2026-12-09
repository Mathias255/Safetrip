package com.safetrip.backend.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.Map;

@Component
public class AuthRateLimitFilter extends OncePerRequestFilter {

    private static final int MAX_SOLICITUDES = 20;
    private static final long VENTANA_MS = 60_000;
    private static final int MAX_IPS = 10_000;
    private final Map<String, Ventana> ventanas = new LinkedHashMap<>(16, 0.75f, true);

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return request.getMethod().equals("OPTIONS") || !request.getServletPath().startsWith("/api/auth/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        if (!permitir(request.getRemoteAddr(), System.currentTimeMillis())) {
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setHeader("Retry-After", "60");
            response.setContentType("application/json");
            response.getWriter().write("{\"error\":\"Demasiadas solicitudes. Intenta de nuevo más tarde.\"}");
            return;
        }
        chain.doFilter(request, response);
    }

    synchronized boolean permitir(String ip, long ahora) {
        String clave = ip == null || ip.isBlank() ? "desconocida" : ip;
        Ventana ventana = ventanas.get(clave);
        if (ventana == null) {
            while (ventanas.size() >= MAX_IPS) {
                Iterator<String> ips = ventanas.keySet().iterator();
                ips.next();
                ips.remove();
            }
            ventanas.put(clave, new Ventana(ahora, 1));
            return true;
        }
        if (ahora - ventana.inicio >= VENTANA_MS) {
            ventana.inicio = ahora;
            ventana.solicitudes = 1;
            return true;
        }
        if (ventana.solicitudes >= MAX_SOLICITUDES) return false;
        ventana.solicitudes++;
        return true;
    }

    private static final class Ventana {
        private long inicio;
        private int solicitudes;

        private Ventana(long inicio, int solicitudes) {
            this.inicio = inicio;
            this.solicitudes = solicitudes;
        }
    }
}
