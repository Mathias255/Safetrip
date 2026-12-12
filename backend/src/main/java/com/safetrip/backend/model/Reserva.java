package com.safetrip.backend.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.index.Indexed;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.math.BigDecimal;

@Document(collection = "reservas")
public class Reserva {

    @Id
    private String id;
    @Indexed(unique = true)
    private String codigoReserva;
    private String usuarioId;
    private String destino;
    private String tipoServicio;
    private String proveedor;
    private Instant fechaSalida;
    private Instant fechaRegreso;
    private List<String> pasajeros;
    private BigDecimal monto;
    private String estado;
    private String hashIntegridad;
    private String hashRespaldo;
    private Map<String, Object> snapshotRespaldo;
    private Instant respaldoCreadoEn;
    private Instant actualizadoEn;

    public Reserva() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getCodigoReserva() { return codigoReserva; }
    public void setCodigoReserva(String codigoReserva) { this.codigoReserva = codigoReserva; }

    public String getUsuarioId() { return usuarioId; }
    public void setUsuarioId(String usuarioId) { this.usuarioId = usuarioId; }

    public String getDestino() { return destino; }
    public void setDestino(String destino) { this.destino = destino; }

    public String getTipoServicio() { return tipoServicio; }
    public void setTipoServicio(String tipoServicio) { this.tipoServicio = tipoServicio; }

    public String getProveedor() { return proveedor; }
    public void setProveedor(String proveedor) { this.proveedor = proveedor; }

    public Instant getFechaSalida() { return fechaSalida; }
    public void setFechaSalida(Instant fechaSalida) { this.fechaSalida = fechaSalida; }

    public Instant getFechaRegreso() { return fechaRegreso; }
    public void setFechaRegreso(Instant fechaRegreso) { this.fechaRegreso = fechaRegreso; }

    public List<String> getPasajeros() { return pasajeros == null ? null : List.copyOf(pasajeros); }
    public void setPasajeros(List<String> pasajeros) { this.pasajeros = pasajeros == null ? null : List.copyOf(pasajeros); }

    public BigDecimal getMonto() { return monto; }
    public void setMonto(BigDecimal monto) { this.monto = monto; }

    public String getEstado() { return estado; }
    public void setEstado(String estado) { this.estado = estado; }

    public String getHashIntegridad() { return hashIntegridad; }
    public void setHashIntegridad(String hashIntegridad) { this.hashIntegridad = hashIntegridad; }

    public String getHashRespaldo() { return hashRespaldo; }
    public void setHashRespaldo(String hashRespaldo) { this.hashRespaldo = hashRespaldo; }

    public Map<String, Object> getSnapshotRespaldo() { return copiarSnapshot(snapshotRespaldo); }
    public void setSnapshotRespaldo(Map<String, Object> snapshotRespaldo) { this.snapshotRespaldo = copiarSnapshot(snapshotRespaldo); }

    private Map<String, Object> copiarSnapshot(Map<String, Object> snapshot) {
        if (snapshot == null) return null;
        var copia = new java.util.HashMap<String, Object>(snapshot);
        Object pasajerosSnapshot = copia.get("pasajeros");
        if (pasajerosSnapshot instanceof List<?> lista) copia.put("pasajeros", List.copyOf(lista));
        return copia;
    }

    public Instant getRespaldoCreadoEn() { return respaldoCreadoEn; }
    public void setRespaldoCreadoEn(Instant respaldoCreadoEn) { this.respaldoCreadoEn = respaldoCreadoEn; }

    public Instant getActualizadoEn() { return actualizadoEn; }
    public void setActualizadoEn(Instant actualizadoEn) { this.actualizadoEn = actualizadoEn; }
}
