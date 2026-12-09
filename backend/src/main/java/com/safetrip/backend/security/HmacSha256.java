package com.safetrip.backend.security;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.HexFormat;

public final class HmacSha256 {

    private HmacSha256() {}

    public static void validarSecreto(String secreto, String propiedad) {
        if (secreto == null || secreto.isBlank()) {
            throw new IllegalArgumentException("Configura el secreto requerido: " + propiedad);
        }
    }

    public static String calcular(String secreto, String valor) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secreto.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(valor.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException("No se pudo calcular HMAC-SHA256.", e);
        }
    }
}
