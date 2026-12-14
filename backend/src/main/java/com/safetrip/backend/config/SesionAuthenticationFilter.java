package com.safetrip.backend.config;

import com.safetrip.backend.model.SesionSegura;
import com.safetrip.backend.model.Usuario;
import com.safetrip.backend.repository.UsuarioRepository;
import com.safetrip.backend.service.SesionSeguraService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Optional;

@Component
public class SesionAuthenticationFilter extends OncePerRequestFilter {

    private final SesionSeguraService sessionService;
    private final UsuarioRepository usuarioRepository;

    public SesionAuthenticationFilter(SesionSeguraService sessionService, UsuarioRepository usuarioRepository) {
        this.sessionService = sessionService;
        this.usuarioRepository = usuarioRepository;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return request.getMethod().equals("OPTIONS")
                || request.getRequestURI().startsWith("/api/auth/")
                || ("GET".equals(request.getMethod())
                    && (request.getRequestURI().equals("/api/ofertas")
                        || request.getRequestURI().equals("/api/destinos")));
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String authorization = request.getHeader(HttpHeaders.AUTHORIZATION);
        String token = authorization != null && authorization.startsWith("Bearer ")
                ? authorization.substring(7) : null;
        Optional<SesionSegura> sesion = sessionService.autenticar(token);
        if (sesion.isEmpty()) {
            rechazarNoAutorizado(response);
            return;
        }

        SesionSegura actual = sesion.get();
        Optional<Usuario> usuarioOpt = usuarioRepository.findById(actual.getUsuarioId());
        if (usuarioOpt.isEmpty()) {
            rechazarNoAutorizado(response);
            return;
        }

        Usuario usuario = usuarioOpt.get();
        if ("BLOQUEADA_PHISHING".equals(usuario.getEstadoCuenta())
                || "BLOQUEADA_ADMIN".equals(usuario.getEstadoCuenta())) {
            rechazarNoAutorizado(response);
            return;
        }

        String authority = "ADMIN".equalsIgnoreCase(usuario.getRol()) ? "ROLE_ADMIN" : "ROLE_USER";
        var authentication = new UsernamePasswordAuthenticationToken(
                actual.getUsuarioId(), null, AuthorityUtils.createAuthorityList(authority));
        SecurityContextHolder.getContext().setAuthentication(authentication);
        chain.doFilter(request, response);
    }

    private void rechazarNoAutorizado(HttpServletResponse response) throws IOException {
        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setContentType("application/json;charset=UTF-8");
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write("{\"error\":\"Sesión inválida o vencida. Inicia sesión nuevamente.\"}");
    }
}
