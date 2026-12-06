package com.agrimarket;

import com.agrimarket.dto.order.CheckoutRequest;
import com.agrimarket.dto.order.CheckoutResponse;
import com.agrimarket.entity.User;
import com.agrimarket.enums.AccountStatus;
import com.agrimarket.enums.OrderStatus;
import com.agrimarket.enums.PaymentStatus;
import com.agrimarket.enums.PayoutStatus;
import com.agrimarket.enums.Role;
import com.agrimarket.repository.UserRepository;
import com.agrimarket.service.OrderService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class MarketplaceFlowTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private OrderService orderService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    // ------------------------------------------------------------------ tests

    @Test
    void catalogSearchOwnershipAndFacets() throws Exception {
        String marker = uniqueMarker();
        Auth farmerA = register("FARMER");
        Auth farmerB = register("FARMER");
        Auth buyer = register("BUYER");

        String location = "Testville " + marker;
        long vegId = createProduct(farmerA, "Tomatoes " + marker, "VEGETABLES", "32.50", "KG", 25, location);
        long fruitId = createProduct(farmerA, "Mangoes " + marker, "FRUITS", "850.00", "DOZEN", 10, location);
        createProduct(farmerB, "Tomatoes other " + marker, "VEGETABLES", "30.00", "KG", 5, "Elsewhere " + marker);

        mockMvc.perform(get("/api/products").param("q", marker))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(3)));

        mockMvc.perform(get("/api/products")
                        .param("q", marker)
                        .param("category", "VEGETABLES")
                        .param("location", "Testville"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(1)))
                .andExpect(jsonPath("$.content[0].id").value(vegId))
                .andExpect(jsonPath("$.content[0].categoryLabel").value("Vegetables"));

        mockMvc.perform(get("/api/products").param("q", marker).param("sort", "price_asc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].pricePerUnit").value(30.00));

        mockMvc.perform(get("/api/products/" + vegId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Tomatoes " + marker))
                .andExpect(jsonPath("$.farmerName").value(farmerA.userName));

        mockMvc.perform(get("/api/products/categories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].value", hasItem("VEGETABLES")));

        mockMvc.perform(get("/api/products/locations"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].value", hasItem(location)));

        // Cross-owner access hides existence.
        mockMvc.perform(get("/api/farmer/products/" + vegId).header(AUTH, bearer(farmerB)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("PRODUCT_NOT_FOUND"));

        mockMvc.perform(put("/api/farmer/products/" + vegId)
                        .header(AUTH, bearer(farmerB))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(productBody("Hijack", "VEGETABLES", "10.00", "KG", 1, location, null)))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/farmer/products/" + fruitId).header(AUTH, bearer(buyer)))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/farmer/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(productBody("Anonymous", "OTHER", "10.00", "KG", 1, location, null)))
                .andExpect(status().isUnauthorized());

        // Image upload: valid PNG signature and a rejected text file.
        MockMultipartFile png = new MockMultipartFile("file", "photo.png", "image/png", pngBytes());
        mockMvc.perform(multipart("/api/farmer/products/" + vegId + "/image")
                        .file(png)
                        .header(AUTH, bearer(farmerA)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.imageUrl").value(org.hamcrest.Matchers.startsWith("/uploads/")));

        MockMultipartFile text = new MockMultipartFile("file", "notes.txt", "text/plain", "hello".getBytes());
        mockMvc.perform(multipart("/api/farmer/products/" + vegId + "/image")
                        .file(text)
                        .header(AUTH, bearer(farmerA)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_FILE_TYPE"));

        mockMvc.perform(get("/api/products/" + vegId + "/reviews"))
                .andExpect(status().isNotImplemented())
                .andExpect(jsonPath("$.code").value("NOT_IMPLEMENTED"));
    }

    @Test
    void publicAndAdminProductSearchesReturnEmptyPagesForUnmatchedFilters() throws Exception {
        Auth admin = createAdmin();
        String missingProduct = "NO-SUCH-PRODUCT-" + uniqueMarker();

        mockMvc.perform(get("/api/products").param("category", "VEGETABLES"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray());

        mockMvc.perform(get("/api/products")
                        .param("category", "VEGETABLES")
                        .param("q", missingProduct))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(0)))
                .andExpect(jsonPath("$.totalElements").value(0))
                .andExpect(jsonPath("$.totalPages").value(0));

        mockMvc.perform(get("/api/admin/products").header(AUTH, bearer(admin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray());

        mockMvc.perform(get("/api/admin/products")
                        .header(AUTH, bearer(admin))
                        .param("q", missingProduct))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(0)))
                .andExpect(jsonPath("$.totalElements").value(0))
                .andExpect(jsonPath("$.totalPages").value(0));
    }

    @Test
    void checkoutSplitsByFarmerDecrementsStockAndWalksStatus() throws Exception {
        Auth farmerA = register("FARMER");
        Auth farmerB = register("FARMER");
        Auth buyer = register("BUYER");

        long productA = createProduct(farmerA, "Split A " + uniqueMarker(), "GRAINS", "100.00", "KG", 10, "Pune");
        long productB = createProduct(farmerB, "Split B " + uniqueMarker(), "PULSES", "200.00", "KG", 5, "Nashik");

        addToCart(buyer, productA, 4).andExpect(status().isOk()).andExpect(jsonPath("$.itemCount").value(4));
        addToCart(buyer, productA, 2).andExpect(status().isOk()).andExpect(jsonPath("$.itemCount").value(6));
        addToCart(buyer, productB, 2).andExpect(status().isOk())
                .andExpect(jsonPath("$.itemCount").value(8))
                .andExpect(jsonPath("$.distinctItems").value(2))
                .andExpect(jsonPath("$.subtotal").value(1000.00));

        JsonNode checkout = checkout(buyer, "12, MG Road, Pune 411001", "9876543210");
        JsonNode orders = checkout.path("orders");
        org.junit.jupiter.api.Assertions.assertEquals(2, orders.size());
        org.junit.jupiter.api.Assertions.assertFalse(checkout.path("checkoutGroupId").asText().isBlank());

        JsonNode orderA = orderForFarmer(orders, farmerA.userId);
        JsonNode orderB = orderForFarmer(orders, farmerB.userId);
        org.junit.jupiter.api.Assertions.assertEquals(0, new BigDecimal("600.00").compareTo(orderA.path("subtotal").decimalValue()));
        org.junit.jupiter.api.Assertions.assertEquals(0, new BigDecimal("0.00").compareTo(orderA.path("deliveryFee").decimalValue()));
        org.junit.jupiter.api.Assertions.assertEquals(0, new BigDecimal("600.00").compareTo(orderA.path("totalAmount").decimalValue()));
        org.junit.jupiter.api.Assertions.assertEquals(0, new BigDecimal("0.00").compareTo(orderB.path("deliveryFee").decimalValue()));
        org.junit.jupiter.api.Assertions.assertEquals(0, new BigDecimal("400.00").compareTo(orderB.path("totalAmount").decimalValue()));

        long orderAId = orderA.path("id").asLong();
        long orderBId = orderB.path("id").asLong();

        mockMvc.perform(get("/api/cart").header(AUTH, bearer(buyer)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.itemCount").value(0))
                .andExpect(jsonPath("$.items", hasSize(0)));

        mockMvc.perform(get("/api/products/" + productA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stockQuantity").value(4));
        mockMvc.perform(get("/api/products/" + productB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stockQuantity").value(3));

        mockMvc.perform(get("/api/orders").header(AUTH, bearer(buyer)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2));

        mockMvc.perform(get("/api/orders/" + orderAId).header(AUTH, bearer(buyer)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.history", hasSize(1)))
                .andExpect(jsonPath("$.history[0].toStatus").value("PENDING"));

        mockMvc.perform(get("/api/farmer/orders").header(AUTH, bearer(farmerA)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));

        mockMvc.perform(get("/api/farmer/orders/" + orderAId).header(AUTH, bearer(farmerB)))
                .andExpect(status().isNotFound());

        patchOrderStatus(farmerA, orderAId, "CONFIRMED").andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONFIRMED"));
        patchOrderStatus(farmerA, orderAId, "OUT_FOR_DELIVERY").andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("OUT_FOR_DELIVERY"));
        patchOrderStatus(farmerA, orderAId, "DELIVERED").andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DELIVERED"))
                .andExpect(jsonPath("$.paymentMethod").value("COD"))
                .andExpect(jsonPath("$.paymentStatus").value("PAID"))
                .andExpect(jsonPath("$.history", hasSize(4)));

        patchOrderStatus(farmerA, orderAId, "CANCELLED").andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("INVALID_STATUS_TRANSITION"));

        mockMvc.perform(get("/api/farmer/dashboard").header(AUTH, bearer(farmerA)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.deliveredOrders").value(1))
                .andExpect(jsonPath("$.revenueDelivered").value(600.00));

        mockMvc.perform(get("/api/orders/" + orderBId).header(AUTH, bearer(buyer)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PENDING"));
    }

    @Test
    void onlineCheckoutSplitsOrdersWithSharedGroupAndPaymentDefaults() throws Exception {
        Auth farmerA = register("FARMER");
        Auth farmerB = register("FARMER");
        Auth buyer = register("BUYER");
        long productA = createProduct(farmerA, "Online A " + uniqueMarker(), "GRAINS", "36.00", "KG", 10, "Pune");
        long productB = createProduct(farmerB, "Online B " + uniqueMarker(), "PULSES", "36.00", "KG", 10, "Nashik");
        addToCart(buyer, productA, 1).andExpect(status().isOk());
        addToCart(buyer, productB, 1).andExpect(status().isOk());

        CheckoutResponse checkout = orderService.createOnlineCheckout(
                buyer.userId, new CheckoutRequest("12, MG Road, Pune 411001", "9876543210", null));

        org.junit.jupiter.api.Assertions.assertEquals(2, checkout.orders().size());
        org.junit.jupiter.api.Assertions.assertEquals(new BigDecimal("72.00"),
                checkout.orders().stream()
                        .map(order -> order.totalAmount())
                        .reduce(BigDecimal.ZERO, BigDecimal::add));
        for (var order : checkout.orders()) {
            org.junit.jupiter.api.Assertions.assertEquals(checkout.checkoutGroupId(), order.checkoutGroupId());
            org.junit.jupiter.api.Assertions.assertFalse(order.orderNumber().isBlank());
            org.junit.jupiter.api.Assertions.assertEquals(OrderStatus.PENDING, order.status());
            org.junit.jupiter.api.Assertions.assertEquals("RAZORPAY", order.paymentMethod());
            org.junit.jupiter.api.Assertions.assertEquals(PaymentStatus.PENDING, order.paymentStatus());
            org.junit.jupiter.api.Assertions.assertEquals(PayoutStatus.NOT_APPLICABLE, order.payoutStatus());
            org.junit.jupiter.api.Assertions.assertEquals(new BigDecimal("36.00"), order.subtotal());
            org.junit.jupiter.api.Assertions.assertEquals(new BigDecimal("0.00"), order.deliveryFee());
            org.junit.jupiter.api.Assertions.assertNotNull(order.placedAt());
            org.junit.jupiter.api.Assertions.assertFalse(order.deliveryAddress().isBlank());
            org.junit.jupiter.api.Assertions.assertFalse(order.deliveryPhone().isBlank());
        }
    }

    @Test
    void farmerCanRemindAdminOnlyForPendingOnlinePayouts() throws Exception {
        Auth farmer = register("FARMER");
        Auth otherFarmer = register("FARMER");
        Auth buyer = register("BUYER");
        long productId = createProduct(
                farmer, "Payout reminder " + uniqueMarker(), "VEGETABLES", "36.00", "KG", 10, "Pune");
        addToCart(buyer, productId, 1).andExpect(status().isOk());

        CheckoutResponse checkout = orderService.createOnlineCheckout(
                buyer.userId, new CheckoutRequest("12, MG Road, Pune 411001", "9876543210", null));
        long onlineOrderId = checkout.orders().get(0).id();
        String razorpayOrderId = "order_" + UUID.randomUUID().toString().replace("-", "");
        orderService.attachRazorpayOrderId(buyer.userId, checkout.checkoutGroupId(), razorpayOrderId);
        orderService.completeOnlinePayment(
                buyer.userId, checkout.checkoutGroupId(), razorpayOrderId, "pay_test", "signature_test");

        mockMvc.perform(post("/api/farmer/orders/" + onlineOrderId + "/payout-reminder")
                        .header(AUTH, bearer(farmer)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentMethod").value("RAZORPAY"))
                .andExpect(jsonPath("$.paymentStatus").value("PAID"))
                .andExpect(jsonPath("$.payoutStatus").value("PENDING_SETTLEMENT"))
                .andExpect(jsonPath("$.payoutReminderAt").isNotEmpty());

        mockMvc.perform(post("/api/farmer/orders/" + onlineOrderId + "/payout-reminder")
                        .header(AUTH, bearer(otherFarmer)))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/farmer/dashboard").header(AUTH, bearer(farmer)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unsettledOnlinePaymentCount").value(1))
                .andExpect(jsonPath("$.unsettledOnlinePaymentAmount").value(36.00));

        Auth admin = createAdmin();
        mockMvc.perform(get("/api/admin/settlements").header(AUTH, bearer(admin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pendingFarmerPayouts").value(36.00))
                .andExpect(jsonPath("$.orders[0].payoutReminderAt").isNotEmpty());

        mockMvc.perform(put("/api/farmer/payout-details")
                        .header(AUTH, bearer(farmer))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "payoutAccountName", "Test Farmer",
                                "payoutUpiId", "testfarmer@upi"))))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/admin/settlements/" + onlineOrderId).header(AUTH, bearer(admin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.payableAmount").value(36.00))
                .andExpect(jsonPath("$.payoutUpiId").value("testfarmer@upi"));

        mockMvc.perform(post("/api/admin/settlements/" + onlineOrderId + "/settle")
                        .header(AUTH, bearer(admin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"payoutReference\":\"UTR-TEST-001\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.payoutStatus").value("SETTLED"))
                .andExpect(jsonPath("$.payoutReference").value("UTR-TEST-001"));

        mockMvc.perform(get("/api/farmer/dashboard").header(AUTH, bearer(farmer)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unsettledOnlinePaymentCount").value(0))
                .andExpect(jsonPath("$.unsettledOnlinePaymentAmount").value(0));

        addToCart(buyer, productId, 1).andExpect(status().isOk());
        long codOrderId = checkout(buyer, "12, MG Road, Pune 411001", "9876543210")
                .path("orders").get(0).path("id").asLong();
        mockMvc.perform(post("/api/farmer/orders/" + codOrderId + "/payout-reminder")
                        .header(AUTH, bearer(farmer)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("PAYOUT_REMINDER_NOT_AVAILABLE"));
        mockMvc.perform(post("/api/admin/settlements/" + codOrderId + "/settle")
                        .header(AUTH, bearer(admin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"payoutReference\":\"NOT-AN-ONLINE-PAYOUT\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("SETTLEMENT_NOT_PENDING"));
    }

    @Test
    void illegalTransitionIsRejectedAndCancelRestocks() throws Exception {
        Auth farmer = register("FARMER");
        Auth buyer = register("BUYER");
        Auth otherBuyer = register("BUYER");

        String title = "Cancel Crop " + uniqueMarker();
        long productId = createProduct(farmer, title, "VEGETABLES", "60.00", "KG", 10, "Satara");
        addToCart(buyer, productId, 3).andExpect(status().isOk());

        JsonNode order = checkout(buyer, "8, Station Road, Satara 415001", "9876543211").path("orders").get(0);
        long orderId = order.path("id").asLong();

        patchOrderStatus(farmer, orderId, "DELIVERED").andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("INVALID_STATUS_TRANSITION"));

        mockMvc.perform(patch("/api/orders/" + orderId + "/cancel")
                        .header(AUTH, bearer(otherBuyer))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"not mine\"}"))
                .andExpect(status().isNotFound());

        mockMvc.perform(patch("/api/orders/" + orderId + "/cancel")
                        .header(AUTH, bearer(buyer))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"changed my mind\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"))
                .andExpect(jsonPath("$.history[1].fromStatus").value("PENDING"))
                .andExpect(jsonPath("$.history[1].toStatus").value("CANCELLED"));

        mockMvc.perform(get("/api/products/" + productId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stockQuantity").value(10));

        mockMvc.perform(patch("/api/orders/" + orderId + "/cancel")
                        .header(AUTH, bearer(buyer))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void adminDashboardModerationAndImmediateBlock() throws Exception {
        Auth admin = createAdmin();
        Auth farmer = register("FARMER");
        Auth buyer = register("BUYER");

        long productId = createProduct(farmer, "Moderated " + uniqueMarker(), "FRUITS", "75.00", "KG", 10, "Thane");

        mockMvc.perform(get("/api/admin/dashboard").header(AUTH, bearer(admin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalProducts", greaterThanOrEqualTo(1)))
                .andExpect(jsonPath("$.ordersByStatus.PENDING").isNumber())
                .andExpect(jsonPath("$.recentOrders").isArray())
                .andExpect(jsonPath("$.recentUsers").isArray());

        mockMvc.perform(get("/api/admin/users")
                        .header(AUTH, bearer(admin))
                        .param("role", "FARMER")
                        .param("q", farmer.email))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));

        mockMvc.perform(patch("/api/admin/users/" + admin.userId + "/status")
                        .header(AUTH, bearer(admin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"BLOCKED\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("SELF_ACTION_FORBIDDEN"));

        mockMvc.perform(patch("/api/admin/products/" + productId + "/status")
                        .header(AUTH, bearer(admin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"BLOCKED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("BLOCKED"));

        mockMvc.perform(get("/api/products/" + productId)).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/admin/products")
                        .header(AUTH, bearer(admin))
                        .param("status", "BLOCKED")
                        .param("farmerId", String.valueOf(farmer.userId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].id").value(productId));

        mockMvc.perform(patch("/api/admin/products/" + productId + "/status")
                        .header(AUTH, bearer(admin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"ACTIVE\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"));
        mockMvc.perform(get("/api/products/" + productId)).andExpect(status().isOk());

        mockMvc.perform(patch("/api/admin/users/" + buyer.userId + "/status")
                        .header(AUTH, bearer(admin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"BLOCKED\",\"reason\":\"test\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("BLOCKED"));

        mockMvc.perform(get("/api/cart").header(AUTH, bearer(buyer)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCOUNT_BLOCKED"));

        mockMvc.perform(patch("/api/admin/users/" + buyer.userId + "/status")
                        .header(AUTH, bearer(admin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"ACTIVE\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"));

        mockMvc.perform(get("/api/cart").header(AUTH, bearer(buyer))).andExpect(status().isOk());

        mockMvc.perform(get("/api/admin/orders").header(AUTH, bearer(admin)))
                .andExpect(status().isOk());
    }

    @Test
    void adminUsersIncludePendingFarmersWithOptionalFiltersOmitted() throws Exception {
        Auth admin = createAdmin();
        String email = "pending-" + uniqueMarker() + "@test.local";
        User pendingFarmer = new User();
        pendingFarmer.setName("Pending Farmer " + uniqueMarker());
        pendingFarmer.setEmail(email);
        pendingFarmer.setPasswordHash(passwordEncoder.encode("Farmer@123"));
        pendingFarmer.setRole(Role.FARMER);
        pendingFarmer.setStatus(AccountStatus.PENDING);
        User savedPendingFarmer = userRepository.save(pendingFarmer);

        mockMvc.perform(get("/api/admin/users").header(AUTH, bearer(admin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].email").value(email))
                .andExpect(jsonPath("$.content[0].status").value("PENDING"));

        mockMvc.perform(get("/api/admin/users")
                        .header(AUTH, bearer(admin))
                        .param("role", "FARMER")
                        .param("status", "PENDING")
                        .param("q", email))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].email").value(email))
                .andExpect(jsonPath("$.content[0].status").value("PENDING"));

        mockMvc.perform(patch("/api/admin/users/" + savedPendingFarmer.getId() + "/status")
                        .header(AUTH, bearer(admin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"ACTIVE\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"));
    }

    @Test
    void adminOrdersSupportEmptyResultsFiltersAndPagination() throws Exception {
        Auth admin = createAdmin();
        Auth farmer = register("FARMER");
        Auth buyer = register("BUYER");
        Auth otherBuyer = register("BUYER");

        long productId = createProduct(farmer, "Admin Monitor " + uniqueMarker(), "VEGETABLES", "40.00", "KG", 20, "Pune");
        addToCart(buyer, productId, 2).andExpect(status().isOk());
        JsonNode checkout = checkout(buyer, "12, MG Road, Pune 411001", "9876543210");
        String orderNumber = checkout.path("orders").get(0).path("orderNumber").asText();
        org.junit.jupiter.api.Assertions.assertFalse(orderNumber.isBlank());

        // No filters: must return a valid page (never 500), even when other tests created orders.
        mockMvc.perform(get("/api/admin/orders").header(AUTH, bearer(admin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray())
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(12))
                .andExpect(jsonPath("$.totalElements").isNumber())
                .andExpect(jsonPath("$.totalPages").isNumber())
                .andExpect(jsonPath("$.last").isBoolean());

        // Explicit empty filters must be treated as "no filter" (not as a typed null parameter).
        mockMvc.perform(get("/api/admin/orders")
                        .header(AUTH, bearer(admin))
                        .param("q", "")
                        .param("status", ""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray());

        // A search that matches nothing must return a clean empty page.
        mockMvc.perform(get("/api/admin/orders")
                        .header(AUTH, bearer(admin))
                        .param("q", "NO-SUCH-ORDER-" + uniqueMarker()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray())
                .andExpect(jsonPath("$.content.length()").value(0))
                .andExpect(jsonPath("$.totalElements").value(0))
                .andExpect(jsonPath("$.totalPages").value(0))
                .andExpect(jsonPath("$.last").value(true));

        // Real filters must narrow results.
        mockMvc.perform(get("/api/admin/orders")
                        .header(AUTH, bearer(admin))
                        .param("q", orderNumber)
                        .param("status", "PENDING")
                        .param("buyerId", String.valueOf(buyer.userId))
                        .param("farmerId", String.valueOf(farmer.userId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].orderNumber").value(orderNumber))
                .andExpect(jsonPath("$.content[0].buyerId").value(buyer.userId))
                .andExpect(jsonPath("$.content[0].buyerName").value(buyer.userName()))
                .andExpect(jsonPath("$.content[0].farmerId").value(farmer.userId))
                .andExpect(jsonPath("$.content[0].items.length()").value(1));

        // Filter combinations that match no rows must still be a clean empty page.
        mockMvc.perform(get("/api/admin/orders")
                        .header(AUTH, bearer(admin))
                        .param("buyerId", String.valueOf(otherBuyer.userId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0))
                .andExpect(jsonPath("$.content.length()").value(0));

        // Pagination/sort parameters must be accepted and reflected in the response.
        mockMvc.perform(get("/api/admin/orders")
                        .header(AUTH, bearer(admin))
                        .param("page", "0")
                        .param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(1))
                .andExpect(jsonPath("$.content.length()").value(1));
    }

    @Test
    void cartCapsAndCheckoutValidation() throws Exception {
        Auth farmer = register("FARMER");
        Auth buyer = register("BUYER");
        Auth emptyBuyer = register("BUYER");

        long productId = createProduct(farmer, "Capped " + uniqueMarker(), "DAIRY", "55.00", "LITRE", 3, "Kolhapur");

        addToCart(buyer, productId, 999)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.itemCount").value(3));

        MvcResult cart = mockMvc.perform(get("/api/cart").header(AUTH, bearer(buyer)))
                .andExpect(status().isOk())
                .andReturn();
        long itemId = objectMapper.readTree(cart.getResponse().getContentAsString())
                .path("items").get(0).path("id").asLong();

        mockMvc.perform(patch("/api/cart/items/" + itemId)
                        .header(AUTH, bearer(buyer))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"quantity\":10}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INSUFFICIENT_STOCK"));

        mockMvc.perform(post("/api/orders/checkout")
                        .header(AUTH, bearer(buyer))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"deliveryAddress\":\"12, MG Road, Pune 411001\",\"deliveryPhone\":\"123\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors.deliveryPhone").exists());

        mockMvc.perform(post("/api/orders/checkout")
                        .header(AUTH, bearer(emptyBuyer))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"deliveryAddress\":\"12, MG Road, Pune 411001\",\"deliveryPhone\":\"9876543210\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("CART_EMPTY"));

        mockMvc.perform(post("/api/farmer/products")
                        .header(AUTH, bearer(farmer))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(productBody("Bad Price " + uniqueMarker(), "OTHER", "-5.00", "KG", 1, "Pune", null)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.pricePerUnit").exists());

        mockMvc.perform(post("/api/farmer/products")
                        .header(AUTH, bearer(farmer))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(productBody("Bad Image " + uniqueMarker(), "OTHER", "5.00", "KG", 1, "Pune",
                                "javascript:alert(1)")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.imageUrl").exists());
    }

    // ---------------------------------------------------------------- helpers

    private static final String AUTH = HttpHeaders.AUTHORIZATION;

    private record Auth(String token, long userId, String email, String userName) {
    }

    private Auth register(String role) throws Exception {
        String email = role.toLowerCase() + "-" + UUID.randomUUID() + "@test.local";
        String password = role.equals("FARMER") ? "Farmer@123" : "Buyer@123";
        String name = role.equals("FARMER") ? "Test Farmer" : "Test Buyer";

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("name", name);
        body.put("email", email);
        body.put("password", password);
        body.put("phone", "9876543210");
        body.put("role", role);

        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode node = objectMapper.readTree(result.getResponse().getContentAsString());
        return new Auth(node.path("token").asText(), node.path("user").path("id").asLong(), email, name);
    }

    private Auth createAdmin() throws Exception {
        String email = "admin-" + UUID.randomUUID() + "@test.local";
        User admin = new User();
        admin.setName("Test Admin");
        admin.setEmail(email);
        admin.setPasswordHash(passwordEncoder.encode("Admin@123"));
        admin.setRole(Role.ADMIN);
        admin.setStatus(AccountStatus.ACTIVE);
        User saved = userRepository.save(admin);

        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", "Admin@123"))))
                .andExpect(status().isOk())
                .andReturn();
        String token = objectMapper.readTree(result.getResponse().getContentAsString()).path("token").asText();
        return new Auth(token, saved.getId(), email, "Test Admin");
    }

    private long createProduct(Auth farmer, String title, String category, String price, String unit,
                               int stock, String location) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/farmer/products")
                        .header(AUTH, bearer(farmer))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(productBody(title, category, price, unit, stock, location, null)))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString()).path("id").asLong();
    }

    private String productBody(String title, String category, String price, String unit,
                               int stock, String location, String imageUrl) throws Exception {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("title", title);
        body.put("description", "Test product");
        body.put("category", category);
        body.put("pricePerUnit", new BigDecimal(price));
        body.put("unit", unit);
        body.put("stockQuantity", stock);
        body.put("harvestLocation", location);
        if (imageUrl != null) {
            body.put("imageUrl", imageUrl);
        }
        return objectMapper.writeValueAsString(body);
    }

    private org.springframework.test.web.servlet.ResultActions addToCart(Auth buyer, long productId, int quantity)
            throws Exception {
        return mockMvc.perform(post("/api/cart/items")
                .header(AUTH, bearer(buyer))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                        "productId", productId,
                        "quantity", quantity))));
    }

    private JsonNode checkout(Auth buyer, String address, String phone) throws Exception {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("deliveryAddress", address);
        body.put("deliveryPhone", phone);
        MvcResult result = mockMvc.perform(post("/api/orders/checkout")
                        .header(AUTH, bearer(buyer))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }

    private org.springframework.test.web.servlet.ResultActions patchOrderStatus(Auth farmer, long orderId, String status)
            throws Exception {
        return mockMvc.perform(patch("/api/farmer/orders/" + orderId + "/status")
                .header(AUTH, bearer(farmer))
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("status", status))));
    }

    private static JsonNode orderForFarmer(JsonNode orders, long farmerId) {
        for (JsonNode order : orders) {
            if (order.path("farmerId").asLong() == farmerId) {
                return order;
            }
        }
        throw new AssertionError("No order for farmer " + farmerId);
    }

    private static String bearer(Auth auth) {
        return "Bearer " + auth.token;
    }

    private static String uniqueMarker() {
        return UUID.randomUUID().toString().substring(0, 8);
    }

    private static byte[] pngBytes() {
        return new byte[]{(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0};
    }
}
