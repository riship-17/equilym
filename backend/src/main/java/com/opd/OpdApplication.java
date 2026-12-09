package com.opd;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;

import com.opd.config.OpdHoursProperties;

@SpringBootApplication
@EnableConfigurationProperties(OpdHoursProperties.class)
public class OpdApplication {

    public static void main(String[] args) {
        SpringApplication.run(OpdApplication.class, args);
    }
}
