package com.safetrip.backend.service;

import com.safetrip.backend.model.Destino;
import com.safetrip.backend.repository.DestinoRepository;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.math.BigDecimal;
import java.util.Base64;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class DestinoService {
    private static final int MAX_IMAGEN_BYTES = 1_572_864;
    private static final Pattern DATA_IMAGE = Pattern.compile("^data:image/(png|jpeg);base64,([A-Za-z0-9+/]+={0,2})$");
    private final DestinoRepository repository;

    public DestinoService(DestinoRepository repository) {
        this.repository = repository;
    }

    public List<Destino> listarPublicos() {
        return repository.findAllByActivoTrueOrderByNombreAsc();
    }

    public List<Destino> listarAdmin() {
        return repository.findAllByOrderByNombreAsc();
    }

    public Destino buscarReservable(String id) {
        Destino destino = repository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("El destino ya no está disponible."));
        if (!destino.isActivo() || destino.getPrecio() == null
                || destino.getPrecio().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("El destino no está disponible para reservar.");
        }
        return destino;
    }

    public Destino crear(Destino entrada) {
        validar(entrada);
        Instant ahora = Instant.now();
        entrada.setActivo(true);
        entrada.setCreadoEn(ahora);
        entrada.setActualizadoEn(ahora);
        normalizarImagen(entrada);
        return repository.save(entrada);
    }

    public Destino actualizar(String id, Destino entrada) {
        Destino existente = repository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Destino no encontrado."));
        validar(entrada);
        existente.setNombre(entrada.getNombre().trim());
        existente.setPais(entrada.getPais().trim());
        existente.setDescripcion(entrada.getDescripcion().trim());
        existente.setPrecio(entrada.getPrecio());
        existente.setActivo(entrada.isActivo());
        if (entrada.getImagenData() != null && !entrada.getImagenData().isBlank()) {
            existente.setImagenData(entrada.getImagenData());
            normalizarImagen(existente);
        }
        existente.setActualizadoEn(Instant.now());
        return repository.save(existente);
    }

    public void eliminar(String id) {
        if (!repository.existsById(id)) throw new IllegalArgumentException("Destino no encontrado.");
        repository.deleteById(id);
    }

    private void validar(Destino destino) {
        if (destino == null || destino.getNombre() == null || destino.getNombre().isBlank()
                || destino.getNombre().trim().length() > 100) {
            throw new IllegalArgumentException("El nombre es obligatorio y debe tener hasta 100 caracteres.");
        }
        if (destino.getPais() == null || destino.getPais().isBlank() || destino.getPais().trim().length() > 80) {
            throw new IllegalArgumentException("El país es obligatorio y debe tener hasta 80 caracteres.");
        }
        if (destino.getDescripcion() == null || destino.getDescripcion().isBlank()
                || destino.getDescripcion().trim().length() > 1000) {
            throw new IllegalArgumentException("La descripción es obligatoria y debe tener hasta 1000 caracteres.");
        }
        if (destino.getPrecio() == null || destino.getPrecio().compareTo(BigDecimal.ZERO) <= 0
                || destino.getPrecio().scale() > 2) {
            throw new IllegalArgumentException("Ingresa un precio mayor que cero, con hasta dos decimales.");
        }
        if (destino.getImagenData() != null && !destino.getImagenData().isBlank()) {
            Matcher matcher = DATA_IMAGE.matcher(destino.getImagenData());
            if (!matcher.matches()) throw new IllegalArgumentException("La foto debe ser PNG o JPEG.");
            try {
                byte[] bytes = Base64.getDecoder().decode(matcher.group(2));
                if (bytes.length == 0 || bytes.length > MAX_IMAGEN_BYTES) {
                    throw new IllegalArgumentException("La foto debe pesar como máximo 1.5 MB.");
                }
                boolean png = bytes.length >= 8 && (bytes[0] & 0xff) == 0x89 && bytes[1] == 0x50
                        && bytes[2] == 0x4e && bytes[3] == 0x47 && bytes[4] == 0x0d
                        && bytes[5] == 0x0a && bytes[6] == 0x1a && bytes[7] == 0x0a;
                boolean jpeg = bytes.length >= 3 && (bytes[0] & 0xff) == 0xff
                        && (bytes[1] & 0xff) == 0xd8 && (bytes[2] & 0xff) == 0xff;
                if (!(png && "png".equals(matcher.group(1)) || jpeg && "jpeg".equals(matcher.group(1)))) {
                    throw new IllegalArgumentException("El contenido del archivo no coincide con una imagen PNG o JPEG.");
                }
            } catch (IllegalArgumentException error) {
                throw error;
            }
        }
    }

    private void normalizarImagen(Destino destino) {
        if (destino.getImagenData() == null || destino.getImagenData().isBlank()) {
            destino.setImagenData(null);
            destino.setImagenContentType(null);
            return;
        }
        Matcher matcher = DATA_IMAGE.matcher(destino.getImagenData());
        if (matcher.matches()) destino.setImagenContentType("image/" + matcher.group(1));
    }
}
