package com.safetrip.backend;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.assertFalse;

@SpringBootTest(properties = {
		"safetrip.integridad.secreto=test-integridad-key",
		"safetrip.otp.pepper=test-otp-pepper",
		"safetrip.cors.origenes=http://localhost:4200",
		"safetrip.admin.email=admin-test@example.invalid",
		"safetrip.admin.password=FakeAdminTest2026!"
})
@AutoConfigureMockMvc
class BackendApplicationTests {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private com.safetrip.backend.repository.UsuarioRepository usuarios;
	@Autowired
	private com.safetrip.backend.service.SesionSeguraService sesiones;
	@Autowired
	private com.safetrip.backend.repository.ReservaRepository reservas;

	@Test
	void contextLoads() {
	}

	@Test
	void respuestasDeAuthIncluyenCabecerasDeSeguridad() throws Exception {
		mockMvc.perform(post("/api/auth/login")
						.contentType(MediaType.APPLICATION_JSON)
						.content("{}"))
				.andExpect(status().isUnauthorized())
				.andExpect(header().string("Content-Security-Policy",
						"default-src 'none'; frame-ancestors 'none';"))
				.andExpect(header().string("X-Content-Type-Options", "nosniff"))
				.andExpect(header().string("Referrer-Policy", "strict-origin-when-cross-origin"));
	}

	@Test
	void corsUsaLosOrigenesConfigurados() throws Exception {
		mockMvc.perform(options("/api/auth/login")
						.header("Origin", "http://localhost:4200")
						.header("Access-Control-Request-Method", "POST")
						.header("Access-Control-Request-Headers", "Authorization,Content-Type"))
				.andExpect(status().isOk())
				.andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:4200"))
				.andExpect(header().string("Access-Control-Allow-Headers", containsString("Authorization")));
	}

	@Test
	void rutasAdminRequierenAutenticacion() throws Exception {
		mockMvc.perform(get("/api/admin/resumen"))
				.andExpect(status().isUnauthorized());
	}

	@Test
	void usuarioNormalRecibe403EnElPanelAdmin() throws Exception {
		var usuario = new com.safetrip.backend.model.Usuario();
		usuario.setNombre("Usuario de prueba");
		usuario.setEmail("user-admin-403@example.invalid");
		usuario.setPasswordHash("hash-falso");
		usuario.setRol("USER");
		usuario.setEstadoCuenta("ACTIVA");
		usuario = usuarios.save(usuario);
		var sesion = sesiones.crear(usuario.getId(), "Prueba", "127.0.0.1");
		try {
			mockMvc.perform(get("/api/admin/resumen").header("Authorization", "Bearer " + sesion.token()))
					.andExpect(status().isForbidden());
		} finally {
			sesiones.cerrar(sesion.token());
			usuarios.deleteById(usuario.getId());
		}
	}

	@Test
	void dtoDeReservaNoExponeHashesNiSnapshot() throws Exception {
		com.safetrip.backend.model.Reserva reserva = new com.safetrip.backend.model.Reserva();
		reserva.setId("reserva-1");
		reserva.setHashIntegridad("hash-interno");
		reserva.setHashRespaldo("hash-respaldo");
		reserva.setSnapshotRespaldo(java.util.Map.of("dato", "interno"));
		String json = new tools.jackson.databind.ObjectMapper().writeValueAsString(
				com.safetrip.backend.dto.ReservaResponse.desde(reserva));
		assertFalse(json.contains("hashIntegridad"));
		assertFalse(json.contains("hashRespaldo"));
		assertFalse(json.contains("snapshotRespaldo"));
	}

	@Test
	void getReservasUsuarioNoExponeHashNiSnapshot() throws Exception {
		var usuario = new com.safetrip.backend.model.Usuario();
		usuario.setNombre("Usuario DTO");
		usuario.setEmail("user-reserva-dto@example.invalid");
		usuario.setPasswordHash("hash-falso");
		usuario.setRol("USER");
		usuario.setEstadoCuenta("ACTIVA");
		usuario = usuarios.save(usuario);
		var sesion = sesiones.crear(usuario.getId(), "Prueba", "127.0.0.1");
		var reserva = new com.safetrip.backend.model.Reserva();
		reserva.setCodigoReserva("ST-DTO-" + java.util.UUID.randomUUID());
		reserva.setUsuarioId(usuario.getId());
		reserva.setDestino("Destino de prueba");
		reserva.setEstado("PENDIENTE_PAGO");
		reserva.setMonto(java.math.BigDecimal.TEN);
		reserva.setHashIntegridad("interno");
		reserva.setHashRespaldo("respaldo-interno");
		reserva.setSnapshotRespaldo(java.util.Map.of("secreto", "interno"));
		reserva = reservas.save(reserva);
		try {
			mockMvc.perform(get("/api/reservas/usuario/" + usuario.getId())
					.header("Authorization", "Bearer " + sesion.token()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[0].hashIntegridad").doesNotExist())
				.andExpect(jsonPath("$[0].hashRespaldo").doesNotExist())
				.andExpect(jsonPath("$[0].snapshotRespaldo").doesNotExist());
		} finally {
			sesiones.cerrar(sesion.token());
			reservas.deleteById(reserva.getId());
			usuarios.deleteById(usuario.getId());
		}
	}

	@Test
	void erroresInternosNoDevuelvenDetallesDeExcepciones() {
		var respuesta = new com.safetrip.backend.controller.ApiExceptionHandler()
				.errorInterno(new IllegalStateException("detalle secreto"));
		org.junit.jupiter.api.Assertions.assertEquals(500, respuesta.getStatusCode().value());
		org.junit.jupiter.api.Assertions.assertEquals("No se pudo completar la solicitud.",
				respuesta.getBody().get("error"));
		org.junit.jupiter.api.Assertions.assertFalse(respuesta.getBody().toString().contains("detalle secreto"));
	}
}
