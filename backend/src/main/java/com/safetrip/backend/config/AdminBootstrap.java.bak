package com.safetrip.backend.config;

import com.safetrip.backend.model.Usuario;
import com.safetrip.backend.repository.UsuarioRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.Instant;

@Component
public class AdminBootstrap {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final String adminEmail;
    private final String adminPassword;

    public AdminBootstrap(
            UsuarioRepository usuarioRepository,
            PasswordEncoder passwordEncoder,
            @Value("${safetrip.admin.email:alexisadmin5678@gmail.com}") String adminEmail,
            @Value("${safetrip.admin.password:alexis78990}") String adminPassword) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.adminEmail = adminEmail.trim().toLowerCase();
        this.adminPassword = adminPassword;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void onApplicationReady() {
        asegurarAdmin();
    }

    public void asegurarAdmin() {
        try {
            Usuario admin = usuarioRepository.findByEmail(adminEmail).orElse(null);
            if (admin == null) {
                admin = new Usuario();
                admin.setNombre("Alexis Administrador");
                admin.setEmail(adminEmail);
                admin.setPasswordHash(passwordEncoder.encode(adminPassword));
                admin.setRol("ADMIN");
                admin.setMfaHabilitado(false);
                admin.setMetodoMfa("ADMIN_PANEL");
                admin.setIntentosFallidos(0);
                admin.setEstadoCuenta("ACTIVA");
                admin.setUltimoCambioClave(Instant.now());
                admin.setCreadoEn(Instant.now());
                usuarioRepository.save(admin);
                return;
            }
            boolean changed = false;
            if (!"ADMIN".equalsIgnoreCase(admin.getRol())) {
                admin.setRol("ADMIN");
                changed = true;
            }
            if (admin.getPasswordHash() == null || !passwordEncoder.matches(adminPassword, admin.getPasswordHash())) {
                admin.setPasswordHash(passwordEncoder.encode(adminPassword));
                changed = true;
            }
            if (changed) {
                usuarioRepository.save(admin);
            }
        } catch (Exception ex) {
            log.warn("No se pudo inicializar el usuario administrador en MongoDB: {}", ex.getMessage());
        }
    }
}
