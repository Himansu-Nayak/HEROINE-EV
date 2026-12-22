package com.heroine.ev.common.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.servers.Server;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI heroineEvOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("HEROINE-EV Platform API")
                        .version("v1")
                        .description("Modular monolith backend foundation for HEROINE-EV — Elegance in Motion.")
                        .contact(new Contact().name("HEROINE-EV Engineering")))
                .servers(List.of(
                        new Server().url("http://localhost:8080").description("Local Development")
                ));
    }
}
