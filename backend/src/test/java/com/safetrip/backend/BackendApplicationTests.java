package com.safetrip.backend;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = {
		"safetrip.integridad.secreto=test-integridad-key",
		"safetrip.otp.pepper=test-otp-pepper"
})
class BackendApplicationTests {

	@Test
	void contextLoads() {
	}

}
