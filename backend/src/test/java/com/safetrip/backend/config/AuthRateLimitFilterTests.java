package com.safetrip.backend.config;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AuthRateLimitFilterTests {

    @Test
    void limitaVeinteSolicitudesPorIpYReiniciaLaVentanaTrasUnMinuto() {
        AuthRateLimitFilter filter = new AuthRateLimitFilter();

        for (int i = 0; i < 20; i++) {
            assertTrue(filter.permitir("192.0.2.1", 1_000));
        }
        assertFalse(filter.permitir("192.0.2.1", 1_000));
        assertTrue(filter.permitir("192.0.2.2", 1_000));
        assertTrue(filter.permitir("192.0.2.1", 61_000));
    }
}
