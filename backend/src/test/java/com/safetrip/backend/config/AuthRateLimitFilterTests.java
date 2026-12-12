package com.safetrip.backend.config;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AuthRateLimitFilterTests {

    @Test
    void limitaVeinteSolicitudesPorIpYReiniciaLaVentanaTrasUnMinuto() {
        LimiteSolicitudesMemoria limite = new LimiteSolicitudesMemoria();

        for (int i = 0; i < 5; i++) {
            assertTrue(limite.permitir("registro", "192.0.2.1", 5, 60_000, 1_000));
        }
        assertFalse(limite.permitir("registro", "192.0.2.1", 5, 60_000, 1_000));
        assertTrue(limite.permitir("login", "192.0.2.1", 10, 60_000, 1_000));
        assertTrue(limite.permitir("registro", "192.0.2.2", 5, 60_000, 1_000));
        assertTrue(limite.permitir("registro", "192.0.2.1", 5, 60_000, 61_000));
    }
}
