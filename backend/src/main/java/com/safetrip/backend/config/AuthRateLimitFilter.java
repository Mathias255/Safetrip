package com.safetrip.backend.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Map;

@Component
public class AuthRateLimitFilter extends OncePerRequestFilter {

    private static final long VENTANA_MS = 60_000;
    private static final Map<String, Integer> LIMITES = Map.of("login", 10, "verificar-mfa", 8,
            "recuperar-clave", 5, "registro", 5);
    private final LimiteSolicitudesService limiteService;

    public AuthRateLimitFilter(LimiteSolicitudesService limiteService) { this.limiteService = limiteService; }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return request.getMethod().equals("OPTIONS") || !request.getServletPath().startsWith("/api/auth/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String operacion = operacion(request.getServletPath());
        int maximo = LIMITES.getOrDefault(operacion, 10);
        if (!limiteService.permitir(operacion, request.getRemoteAddr(), maximo, VENTANA_MS, System.currentTimeMillis())) {
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setHeader("Retry-After", "60");
            response.setContentType("application/json;charset=UTF-8");
            response.setCharacterEncoding("UTF-8");
            response.getWriter().write("{\"error\":\"Demasiadas solicitudes. Intenta de nuevo más tarde.\"}");
            return;
        }
        chain.doFilter(request, response);
    }

    private String operacion(String path) {
        if (path.endsWith("/registro")) return "registro";
        if (path.endsWith("/verificar-mfa")) return "verificar-mfa";
        if (path.endsWith("/recuperar-clave") || path.endsWith("/restablecer-clave")) return "recuperar-clave";
        return "login";
    }
}
