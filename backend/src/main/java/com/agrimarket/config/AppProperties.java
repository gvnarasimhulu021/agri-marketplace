package com.agrimarket.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/**
 * Typed binding for the {@code app.*} settings in application.properties.
 */
@ConfigurationProperties(prefix = "app")
public class AppProperties {

    private final Jwt jwt = new Jwt();
    private final Cors cors = new Cors();
    private final Marketplace marketplace = new Marketplace();
    private final Upload upload = new Upload();

    public Jwt getJwt() {
        return jwt;
    }

    public Cors getCors() {
        return cors;
    }

    public Marketplace getMarketplace() {
        return marketplace;
    }

    public Upload getUpload() {
        return upload;
    }

    public static class Jwt {

        private String secret;
        private long expirationMinutes = 1440;

        public String getSecret() {
            return secret;
        }

        public void setSecret(String secret) {
            this.secret = secret;
        }

        public long getExpirationMinutes() {
            return expirationMinutes;
        }

        public void setExpirationMinutes(long expirationMinutes) {
            this.expirationMinutes = expirationMinutes;
        }
    }

    public static class Cors {

        private List<String> allowedOrigins = new ArrayList<>(List.of("http://localhost:5173"));

        public List<String> getAllowedOrigins() {
            return allowedOrigins;
        }

        public void setAllowedOrigins(List<String> allowedOrigins) {
            this.allowedOrigins = allowedOrigins;
        }
    }

    public static class Marketplace {

        private BigDecimal deliveryFee = new BigDecimal("49.00");
        private BigDecimal freeDeliveryThreshold = new BigDecimal("500.00");
        private boolean farmerRequiresApproval = false;

        public BigDecimal getDeliveryFee() {
            return deliveryFee;
        }

        public void setDeliveryFee(BigDecimal deliveryFee) {
            this.deliveryFee = deliveryFee;
        }

        public BigDecimal getFreeDeliveryThreshold() {
            return freeDeliveryThreshold;
        }

        public void setFreeDeliveryThreshold(BigDecimal freeDeliveryThreshold) {
            this.freeDeliveryThreshold = freeDeliveryThreshold;
        }

        public boolean isFarmerRequiresApproval() {
            return farmerRequiresApproval;
        }

        public void setFarmerRequiresApproval(boolean farmerRequiresApproval) {
            this.farmerRequiresApproval = farmerRequiresApproval;
        }
    }

    public static class Upload {

        private String dir = "./uploads";

        public String getDir() {
            return dir;
        }

        public void setDir(String dir) {
            this.dir = dir;
        }
    }

}
