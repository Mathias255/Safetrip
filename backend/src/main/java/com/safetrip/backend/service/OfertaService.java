package com.safetrip.backend.service;

import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;
import java.math.BigDecimal;

@Service
public class OfertaService {

    public record Oferta(
            String id,
            String tipoServicio,
            String destino,
            String proveedor,
            LocalDate salida,
            LocalDate regreso,
            BigDecimal precio,
            String descripcion) {}

    private final List<Oferta> ofertas = List.of(
            new Oferta("vuelo-cusco", "VUELO", "Cusco, Perú", "Andes Air",
                    LocalDate.parse("2027-01-18"), LocalDate.parse("2027-01-22"), new BigDecimal("430.00"),
                    "Vuelo ida y vuelta · equipaje de mano"),
            new Oferta("hotel-cusco", "HOTEL", "Cusco, Perú", "Casa Andina Demo",
                    LocalDate.parse("2027-01-18"), LocalDate.parse("2027-01-22"), new BigDecimal("520.00"),
                    "4 noches · desayuno incluido"),
            new Oferta("vuelo-lima", "VUELO", "Lima, Perú", "Pacífico Airways",
                    LocalDate.parse("2027-02-08"), LocalDate.parse("2027-02-12"), new BigDecimal("360.00"),
                    "Vuelo ida y vuelta · tarifa demo"),
            new Oferta("hotel-lima", "HOTEL", "Lima, Perú", "Costa Verde Demo",
                    LocalDate.parse("2027-02-08"), LocalDate.parse("2027-02-12"), new BigDecimal("460.00"),
                    "4 noches · cancelación demo"),
            new Oferta("vuelo-madrid", "VUELO", "Madrid, España", "Iberia Demo",
                    LocalDate.parse("2027-03-10"), LocalDate.parse("2027-03-18"), new BigDecimal("890.00"),
                    "Vuelo ida y vuelta · clase económica"),
            new Oferta("hotel-madrid", "HOTEL", "Madrid, España", "Centro Madrid Demo",
                    LocalDate.parse("2027-03-10"), LocalDate.parse("2027-03-18"), new BigDecimal("760.00"),
                    "8 noches · tarifa de demostración")
    );

    public List<Oferta> listar() {
        return ofertas;
    }

    public Oferta buscar(String ofertaId) {
        return ofertas.stream()
                .filter(oferta -> oferta.id().equals(ofertaId))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("La oferta seleccionada no está disponible."));
    }
}
