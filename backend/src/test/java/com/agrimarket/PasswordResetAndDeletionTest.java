package com.agrimarket;

import com.agrimarket.service.BrevoEmailClient;
import com.agrimarket.service.OtpService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.web.client.HttpClientErrorException;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyMap;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PasswordResetAndDeletionTest {

    private static final Pattern OTP_IN_HTML = Pattern.compile("letter-spacing:8px;color:#065f46;\">(\\d{6})</span>");
    private static final String BREVO_URL = "https://api.brevo.com/v3/smtp/email";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private OtpService otpService;

    @MockitoBean
    private BrevoEmailClient brevoEmailClient;

    @BeforeEach
    void setUp() {
        reset(brevoEmailClient);
        ReflectionTestUtils.setField(otpService, "brevoApiKey", "xkeysib-test-key");
        ReflectionTestUtils.setField(otpService, "mailFrom", "sender@agrimarket.test");
    }

    @Test
    void forgotPasswordSendsBrevoOtpAndResetsPassword() throws Exception {
        String email = registerBuyer("Reset Buyer", "Reset@123");
        AtomicReference<String> sentOtp = new AtomicReference<>();
        AtomicReference<Map<String, Object>> sentPayload = new AtomicReference<>();
        stubBrevo(sentOtp, sentPayload);

        mockMvc.perform(post("/api/auth/forgot-password/request-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email.toUpperCase()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.expiresInSeconds").value(600))
                .andExpect(jsonPath("$.otp").doesNotExist());

        assertThat(sentOtp.get()).matches("\\d{6}");
        assertThat(sentPayload.get().get("subject")).isEqualTo("Reset your AgriMarket password");
        assertThat((String) sentPayload.get().get("htmlContent"))
                .contains("AgriMarket password")
                .contains(sentOtp.get());

        String wrongOtp = "000000".equals(sentOtp.get()) ? "111111" : "000000";
        mockMvc.perform(post("/api/auth/forgot-password/reset")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email, "otp", wrongOtp, "newPassword", "FreshPass@456"))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_OTP"));

        mockMvc.perform(post("/api/auth/forgot-password/reset")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email, "otp", sentOtp.get(), "newPassword", "FreshPass@456"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").isNotEmpty());

        // Used OTP cannot be replayed.
        mockMvc.perform(post("/api/auth/forgot-password/reset")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email, "otp", sentOtp.get(), "newPassword", "AnotherPass@789"))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("OTP_NOT_FOUND"));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", "Reset@123"))))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", "FreshPass@456"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty());
    }

    @Test
    void unknownEmailFailsFastWith404() throws Exception {
        mockMvc.perform(post("/api/auth/forgot-password/request-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", uniqueEmail("missing")))))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("USER_NOT_FOUND"));

        verifyNoInteractions(brevoEmailClient);
    }

    @Test
    void brevoErrorBodyIsReturnedForPasswordReset() throws Exception {
        String email = registerBuyer("Brevo Buyer", "Brevo@123");
        String brevoBody = "{\"code\":\"unauthorized\",\"message\":\"Invalid API key\"}";
        when(brevoEmailClient.post(eq(BREVO_URL), any(HttpHeaders.class), anyMap()))
                .thenThrow(new HttpClientErrorException(HttpStatus.UNAUTHORIZED, "Unauthorized",
                        brevoBody.getBytes(), null));

        mockMvc.perform(post("/api/auth/forgot-password/request-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email))))
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.code").value("EMAIL_DELIVERY_FAILED"))
                .andExpect(jsonPath("$.providerStatus").value(401))
                .andExpect(jsonPath("$.providerBody").value(brevoBody));
    }

    @Test
    void buyerCanDeleteAccountWithCartAndOtpThenReRegisterEmail() throws Exception {
        String email = registerBuyer("Delete Buyer", "Delete@123");
        String token = login(email, "Delete@123");

        // Put a cart item and a pending sign-up/reset OTP on this email to exercise cleanup.
        JsonNode products = objectMapper.readTree(mockMvc.perform(get("/api/products?size=1"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        long productId = products.path("content").get(0).path("id").asLong();
        mockMvc.perform(post("/api/cart/items")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("productId", productId, "quantity", 1))))
                .andExpect(status().isOk());

        stubBrevo(new AtomicReference<>(), new AtomicReference<>());
        mockMvc.perform(post("/api/auth/forgot-password/request-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email))))
                .andExpect(status().isOk());

        mockMvc.perform(delete("/api/users/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").isNotEmpty());

        // Old token is blocked immediately.
        mockMvc.perform(get("/api/auth/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCOUNT_BLOCKED"));

        // Email is released and can be registered again.
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerBody("New Buyer", email, "Reuse@123", "BUYER")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.email").value(email));
    }

    @Test
    void farmerCanDeleteAccountAndProductsAreSoftDeleted() throws Exception {
        String email = uniqueEmail("delfarmer");
        MvcResult registered = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerBody("Delete Farmer", email, "Farmer@123", "FARMER")))
                .andExpect(status().isCreated())
                .andReturn();
        String token = objectMapper.readTree(registered.getResponse().getContentAsString())
                .path("token").asText();

        MvcResult created = mockMvc.perform(post("/api/farmer/products")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "title", "Fresh Tomatoes",
                                "category", "VEGETABLES",
                                "pricePerUnit", "40.00",
                                "unit", "KG",
                                "stockQuantity", 10,
                                "harvestLocation", "Nashik"))))
                .andExpect(status().isCreated())
                .andReturn();
        long productId = objectMapper.readTree(created.getResponse().getContentAsString()).path("id").asLong();

        mockMvc.perform(delete("/api/users/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/products/" + productId))
                .andExpect(status().isNotFound());

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerBody("Reborn Farmer", email, "Farmer@456", "FARMER")))
                .andExpect(status().isCreated());
    }

    @Test
    void adminCannotSelfDelete() throws Exception {
        String email = uniqueEmail("deladmin");
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerBody("Admin", email, "Admin@123", "ADMIN")))
                .andExpect(status().isBadRequest());

        // Authenticate as the seeded admin and confirm the endpoint rejects admins.
        String token = login("admin@agrimarket.local", "Admin@123");
        mockMvc.perform(delete("/api/users/me")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + token))
                .andExpect(status().isForbidden());
    }

    private String registerBuyer(String name, String password) throws Exception {
        String email = uniqueEmail("reset");
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerBody(name, email, password, "BUYER")))
                .andExpect(status().isCreated());
        return email;
    }

    private String login(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", password))))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).path("token").asText();
    }

    private void stubBrevo(AtomicReference<String> sentOtp,
                           AtomicReference<Map<String, Object>> sentPayload) {
        when(brevoEmailClient.post(eq(BREVO_URL), any(HttpHeaders.class), anyMap()))
                .thenAnswer(invocation -> {
                    Map<String, Object> payload = invocation.getArgument(2);
                    sentPayload.set(payload);
                    Matcher matcher = OTP_IN_HTML.matcher((String) payload.get("htmlContent"));
                    assertThat(matcher.find()).isTrue();
                    sentOtp.set(matcher.group(1));
                    return ResponseEntity.status(HttpStatus.OK).body("{}");
                });
    }

    private String registerBody(String name, String email, String password, String role) throws Exception {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("name", name);
        body.put("email", email);
        body.put("password", password);
        body.put("phone", "9876543210");
        body.put("role", role);
        body.put("city", "Pune");
        body.put("state", "Maharashtra");
        return objectMapper.writeValueAsString(body);
    }

    private static String uniqueEmail(String prefix) {
        return prefix + "-" + UUID.randomUUID() + "@test.local";
    }
}
