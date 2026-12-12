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
import static org.junit.jupiter.api.Assertions.assertFalse;

@SpringBootTest(properties = {
		"safetrip.integridad.secreto=test-integridad-key",
		"safetrip.otp.pepper=test-otp-pepper",
		"safetrip.cors.origenes=http://localhost:4200"
})
@AutoConfigureMockMvc
class BackendApplicationTests {

	@Autowired
	private MockMvc mockMvc;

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
						.header("Access-Control-Request-Method", "POST"))
				.andExpect(status().isOk())
				.andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:4200"));
	}

	@Test
	void rutasAdminRequierenAutenticacion() throws Exception {
		mockMvc.perform(get("/api/admin/resumen"))
				.andExpect(status().isUnauthorized());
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
}
