package com.safetrip.backend.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.Instant;

@Document(collection = "usuarios")
public class Usuario {

    @Id
    private String id;
    private String nombre;
    @Indexed(name = "email_1", unique = true)
    private String email;
    private String passwordHash;
    private String rol = "USER";
    private boolean mfaHabilitado;
    private String metodoMfa;
    private int intentosFallidos;
    private String estadoCuenta;
    private Instant bloqueadaHasta;
    private Instant ultimoCambioClave;
    private Instant creadoEn;

    public Usuario() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getNombre() { return nombre; }
    public void setNombre(String nombre) { this.nombre = nombre; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }

    public String getRol() { return (rol == null || rol.isBlank()) ? "USER" : rol; }
    public void setRol(String rol) { this.rol = (rol == null || rol.isBlank()) ? "USER" : rol; }

    public boolean isMfaHabilitado() { return mfaHabilitado; }
    public void setMfaHabilitado(boolean mfaHabilitado) { this.mfaHabilitado = mfaHabilitado; }

    public String getMetodoMfa() { return metodoMfa; }
    public void setMetodoMfa(String metodoMfa) { this.metodoMfa = metodoMfa; }

    public int getIntentosFallidos() { return intentosFallidos; }
    public void setIntentosFallidos(int intentosFallidos) { this.intentosFallidos = intentosFallidos; }

    public String getEstadoCuenta() { return estadoCuenta; }
    public void setEstadoCuenta(String estadoCuenta) { this.estadoCuenta = estadoCuenta; }

    public Instant getBloqueadaHasta() { return bloqueadaHasta; }
    public void setBloqueadaHasta(Instant bloqueadaHasta) { this.bloqueadaHasta = bloqueadaHasta; }

    public Instant getUltimoCambioClave() { return ultimoCambioClave; }
    public void setUltimoCambioClave(Instant ultimoCambioClave) { this.ultimoCambioClave = ultimoCambioClave; }

    public Instant getCreadoEn() { return creadoEn; }
    public void setCreadoEn(Instant creadoEn) { this.creadoEn = creadoEn; }
}
