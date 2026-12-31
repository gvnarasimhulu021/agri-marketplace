package com.agrimarket;

import com.agrimarket.service.BrevoEmailClient;
import com.agrimarket.service.OtpService;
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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class OtpFlowTest {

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
    void requestOtpThenVerifyCreatesUserAndLoginStillWorks() throws Exception {
        String email = uniqueEmail("otp");
        AtomicReference<String> sentOtp = new AtomicReference<>();
        AtomicReference<HttpHeaders> sentHeaders = new AtomicReference<>();
        AtomicReference<Map<String, Object>> sentPayload = new AtomicReference<>();
        stubBrevoSuccess(sentOtp, sentHeaders, sentPayload);

        mockMvc.perform(post("/api/auth/request-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerBody("OTP Buyer", email, "Buyer@123", "BUYER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email.toLowerCase()))
                .andExpect(jsonPath("$.expiresInSeconds").value(600))
                .andExpect(jsonPath("$.resendAfterSeconds").value(45))
                .andExpect(jsonPath("$.otp").doesNotExist());

        assertThat(sentOtp.get()).matches("\\d{6}");
        assertThat(sentHeaders.get().getFirst("api-key")).isEqualTo("xkeysib-test-key");
        assertThat(objectMapper.writeValueAsString(sentPayload.get()))
                .contains("sender@agrimarket.test")
                .contains(email.toLowerCase());

        String wrongOtp = "000000".equals(sentOtp.get()) ? "111111" : "000000";
        mockMvc.perform(post("/api/auth/verify-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "otp", wrongOtp))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_OTP"));

        MvcResult verified = mockMvc.perform(post("/api/auth/verify-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "otp", sentOtp.get()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.email").value(email.toLowerCase()))
                .andExpect(jsonPath("$.user.role").value("BUYER"))
                .andExpect(jsonPath("$.user.status").value("ACTIVE"))
                .andReturn();

        assertThat(objectMapper.readTree(verified.getResponse().getContentAsString())
                .path("user").path("passwordHash").isMissingNode()).isTrue();

        // The verified OTP cannot be replayed.
        mockMvc.perform(post("/api/auth/verify-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "otp", sentOtp.get()))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("OTP_ALREADY_USED"));

        // Login remains Email + Password only.
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", "Buyer@123"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty());
    }

    @Test
    void duplicateEmailFailsFastWithoutSendingEmail() throws Exception {
        String email = uniqueEmail("dup");
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerBody("Existing Buyer", email, "Buyer@123", "BUYER")))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/auth/request-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerBody("New Buyer", email, "Buyer@123", "BUYER")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("EMAIL_IN_USE"));

        verifyNoInteractions(brevoEmailClient);
    }

    @Test
    void missingBrevoApiKeyReturnsDescriptiveError() throws Exception {
        ReflectionTestUtils.setField(otpService, "brevoApiKey", "");

        mockMvc.perform(post("/api/auth/request-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerBody("OTP Buyer", uniqueEmail("nokey"), "Buyer@123", "BUYER")))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.code").value("EMAIL_DELIVERY_FAILED"))
                .andExpect(jsonPath("$.detail").value(org.hamcrest.Matchers.containsString("BREVO_API_KEY")));

        verifyNoInteractions(brevoEmailClient);
    }

    @Test
    void brevoNon2xxStatusAndBodyAreReturnedToClient() throws Exception {
        String brevoBody = "{\"code\":\"unauthorized\",\"message\":\"Key not found\"}";
        when(brevoEmailClient.post(eq(BREVO_URL), any(HttpHeaders.class), anyMap()))
                .thenThrow(new HttpClientErrorException(HttpStatus.UNAUTHORIZED, "Unauthorized",
                        brevoBody.getBytes(), null));

        mockMvc.perform(post("/api/auth/request-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerBody("OTP Buyer", uniqueEmail("brevoerr"), "Buyer@123", "BUYER")))
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.code").value("EMAIL_DELIVERY_FAILED"))
                .andExpect(jsonPath("$.providerStatus").value(401))
                .andExpect(jsonPath("$.providerBody").value(brevoBody))
                .andExpect(jsonPath("$.detail").value(org.hamcrest.Matchers.containsString("HTTP 401")))
                .andExpect(jsonPath("$.detail").value(org.hamcrest.Matchers.containsString("Key not found")));
    }

    @Test
    void resendOverwritesPreviousOtpAndFarmerRoleIsPreserved() throws Exception {
        String email = uniqueEmail("farmer");
        AtomicReference<String> firstOtp = new AtomicReference<>();
        AtomicReference<String> secondOtp = new AtomicReference<>();
        when(brevoEmailClient.post(eq(BREVO_URL), any(HttpHeaders.class), anyMap()))
                .thenAnswer(invocation -> {
                    Matcher matcher = OTP_IN_HTML.matcher(htmlOf(invocation.getArgument(2)));
                    assertThat(matcher.find()).isTrue();
                    String otp = matcher.group(1);
                    if (firstOtp.get() == null) firstOtp.set(otp);
                    else secondOtp.set(otp);
                    return ResponseEntity.status(HttpStatus.OK).body("{}");
                });

        String body = registerBody("OTP Farmer", email, "Farmer@123", "FARMER");
        mockMvc.perform(post("/api/auth/request-otp")
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/auth/request-otp")
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk());

        assertThat(firstOtp.get()).matches("\\d{6}");
        assertThat(secondOtp.get()).matches("\\d{6}");

        mockMvc.perform(post("/api/auth/verify-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "otp", firstOtp.get()))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_OTP"));

        mockMvc.perform(post("/api/auth/verify-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "otp", secondOtp.get()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.role").value("FARMER"))
                .andExpect(jsonPath("$.user.status").value("ACTIVE"));
    }

    @Test
    void adminCannotRequestOtp() throws Exception {
        stubBrevoSuccess(new AtomicReference<>(), new AtomicReference<>(), new AtomicReference<>());

        mockMvc.perform(post("/api/auth/request-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerBody("Fake Admin", uniqueEmail("admin"), "Admin@123", "ADMIN")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("ROLE_NOT_ALLOWED"));

        verifyNoInteractions(brevoEmailClient);
    }

    private void stubBrevoSuccess(AtomicReference<String> sentOtp,
                                  AtomicReference<HttpHeaders> sentHeaders,
                                  AtomicReference<Map<String, Object>> sentPayload) {
        when(brevoEmailClient.post(eq(BREVO_URL), any(HttpHeaders.class), anyMap()))
                .thenAnswer(invocation -> {
                    sentHeaders.set(invocation.getArgument(1));
                    Map<String, Object> payload = invocation.getArgument(2);
                    sentPayload.set(payload);
                    Matcher matcher = OTP_IN_HTML.matcher(htmlOf(payload));
                    assertThat(matcher.find()).isTrue();
                    sentOtp.set(matcher.group(1));
                    return ResponseEntity.status(HttpStatus.OK).body("{}");
                });
    }

    private static String htmlOf(Map<String, Object> payload) {
        return (String) payload.get("htmlContent");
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
