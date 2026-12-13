package com.safetrip.backend.controller;

import com.safetrip.backend.model.Destino;
import com.safetrip.backend.service.DestinoService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin/destinos")
public class AdminDestinoController {
    private final DestinoService destinoService;

    public AdminDestinoController(DestinoService destinoService) {
        this.destinoService = destinoService;
    }

    @GetMapping
    public List<Destino> listar() { return destinoService.listarAdmin(); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Destino crear(@RequestBody Destino destino) { return destinoService.crear(destino); }

    @PutMapping("/{id}")
    public Destino actualizar(@PathVariable String id, @RequestBody Destino destino) {
        return destinoService.actualizar(id, destino);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@PathVariable String id) { destinoService.eliminar(id); }
}
