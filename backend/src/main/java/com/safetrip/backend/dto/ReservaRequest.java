package com.safetrip.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

public class ReservaRequest {

    @NotBlank
    @Size(max = 100)
    private String destino;

    @NotBlank
    private String tipoServicio;

    @NotBlank
    @Size(max = 100)
    private String proveedor;

    @NotNull
    private LocalDate fechaSalida;

    @NotNull
    private LocalDate fechaRegreso;

    @NotEmpty
    @Size(max = 8)
    private List<@NotBlank @Size(max = 100) String> pasajeros;

    private String ofertaId;

    @Size(max = 100)
    private String destinoId;

    public String getDestino() { return destino; }
    public void setDestino(String destino) { this.destino = destino; }

    public String getTipoServicio() { return tipoServicio; }
    public void setTipoServicio(String tipoServicio) { this.tipoServicio = tipoServicio; }

    public String getProveedor() { return proveedor; }
    public void setProveedor(String proveedor) { this.proveedor = proveedor; }

    public LocalDate getFechaSalida() { return fechaSalida; }
    public void setFechaSalida(LocalDate fechaSalida) { this.fechaSalida = fechaSalida; }

    public LocalDate getFechaRegreso() { return fechaRegreso; }
    public void setFechaRegreso(LocalDate fechaRegreso) { this.fechaRegreso = fechaRegreso; }

    public List<String> getPasajeros() { return pasajeros == null ? null : List.copyOf(pasajeros); }
    public void setPasajeros(List<String> pasajeros) { this.pasajeros = pasajeros == null ? null : List.copyOf(pasajeros); }

    public String getOfertaId() { return ofertaId; }
    public void setOfertaId(String ofertaId) { this.ofertaId = ofertaId; }
    public String getDestinoId() { return destinoId; }
    public void setDestinoId(String destinoId) { this.destinoId = destinoId; }
}
