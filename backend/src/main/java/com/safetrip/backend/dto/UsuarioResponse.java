package com.safetrip.backend.dto;

import com.safetrip.backend.model.Usuario;

public record UsuarioResponse(String id, String nombre, String email, String rol, String estadoCuenta) {
    public static UsuarioResponse desde(Usuario u) {
        return new UsuarioResponse(u.getId(), u.getNombre(), u.getEmail(), u.getRol(), u.getEstadoCuenta());
    }
}
