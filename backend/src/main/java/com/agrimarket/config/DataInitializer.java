package com.agrimarket.config;

import com.agrimarket.entity.Order;
import com.agrimarket.entity.OrderItem;
import com.agrimarket.entity.OrderStatusHistory;
import com.agrimarket.entity.Product;
import com.agrimarket.entity.User;
import com.agrimarket.enums.AccountStatus;
import com.agrimarket.enums.OrderStatus;
import com.agrimarket.enums.PaymentStatus;
import com.agrimarket.enums.ProductCategory;
import com.agrimarket.enums.ProductStatus;
import com.agrimarket.enums.ProductUnit;
import com.agrimarket.enums.Role;
import com.agrimarket.repository.OrderRepository;
import com.agrimarket.repository.OrderStatusHistoryRepository;
import com.agrimarket.repository.ProductRepository;
import com.agrimarket.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.env.Environment;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Seeds the default admin account in production, and full demo accounts,
 * products, and orders once on an empty dev database.
 */
@Component
public class DataInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);
    private static final BigDecimal FREE_DELIVERY = new BigDecimal("500.00");
    private static final BigDecimal DELIVERY_FEE = new BigDecimal("49.00");

    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;
    private final OrderStatusHistoryRepository historyRepository;
    private final PasswordEncoder passwordEncoder;
    private final Environment environment;

    public DataInitializer(UserRepository userRepository,
                           ProductRepository productRepository,
                           OrderRepository orderRepository,
                           OrderStatusHistoryRepository historyRepository,
                           PasswordEncoder passwordEncoder,
                           Environment environment) {
        this.userRepository = userRepository;
        this.productRepository = productRepository;
        this.orderRepository = orderRepository;
        this.historyRepository = historyRepository;
        this.passwordEncoder = passwordEncoder;
        this.environment = environment;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        boolean isProd = Arrays.asList(environment.getActiveProfiles()).contains("prod");

        if (isProd) {
            ensureAdminExists();
            return;
        }

        if (userRepository.count() == 0) {
            seedUsers();
        } else {
            log.info("Users already present - skipping demo user seed.");
        }

        if (productRepository.count() == 0) {
            seedProducts();
        } else {
            log.info("Products already present - skipping demo product seed.");
        }

        if (orderRepository.count() == 0) {
            seedOrders();
        } else {
            log.info("Orders already present - skipping demo order seed.");
        }

        log.info("""

                ============================================================
                 AgriMarket demo data ready
                ------------------------------------------------------------
                 ADMIN   admin@agrimarket.local   / Admin@123
                 FARMER  ravi@farm.local          / Farmer@123
                 FARMER  meena@farm.local         / Farmer@123
                 FARMER  gurpreet@farm.local      / Farmer@123
                 BUYER   buyer@demo.local         / Buyer@123
                 BUYER   priya@demo.local         / Buyer@123
                ============================================================
                """);
    }

    private void ensureAdminExists() {
        if (userRepository.findByEmailIgnoreCase("admin@agrimarket.local").isEmpty()) {
            userRepository.save(user("Platform Admin", "admin@agrimarket.local", "Admin@123",
                    Role.ADMIN, "9000000000", null, null, "Pune", "Maharashtra"));
            log.info("Seeded production admin account: admin@agrimarket.local");
        } else {
            log.info("Production admin account already exists.");
        }
    }

    private void seedUsers() {
        userRepository.save(user("Platform Admin", "admin@agrimarket.local", "Admin@123",
                Role.ADMIN, "9000000000", null, null, "Pune", "Maharashtra"));

        userRepository.save(user("Ravi Patil", "ravi@farm.local", "Farmer@123",
                Role.FARMER, "9811111111", "Ravi Farms", "Nashik Road, Nashik", "Nashik", "Maharashtra"));
        userRepository.save(user("Meena Sawant", "meena@farm.local", "Farmer@123",
                Role.FARMER, "9822222222", "Sawant Orchards", "Ratnagiri Coastal Belt", "Ratnagiri", "Maharashtra"));
        userRepository.save(user("Gurpreet Singh", "gurpreet@farm.local", "Farmer@123",
                Role.FARMER, "9833333333", "Singh Grain Farm", "Ludhiana Rural", "Ludhiana", "Punjab"));

        userRepository.save(user("Demo Buyer", "buyer@demo.local", "Buyer@123",
                Role.BUYER, "9844444444", null, null, "Pune", "Maharashtra"));
        userRepository.save(user("Priya Deshmukh", "priya@demo.local", "Buyer@123",
                Role.BUYER, "9855555555", null, null, "Mumbai", "Maharashtra"));
        log.info("Seeded 6 demo accounts.");
    }

    private void seedProducts() {
        User ravi = farmer("ravi@farm.local");
        User meena = farmer("meena@farm.local");
        User gurpreet = farmer("gurpreet@farm.local");
        if (ravi == null || meena == null || gurpreet == null) {
            log.warn("Demo farmers missing - skipping product seed.");
            return;
        }

        List<Product> products = new ArrayList<>();
        products.add(product(ravi, "Organic Tomatoes", "Farm-fresh tomatoes, no pesticides.",
                ProductCategory.VEGETABLES, "32.50", ProductUnit.KG, 120, "Nashik, Maharashtra", "Organic+Tomatoes"));
        products.add(product(ravi, "Fresh Spinach", "Tender palak picked this morning.",
                ProductCategory.VEGETABLES, "18.00", ProductUnit.BUNCH, 60, "Nashik, Maharashtra", "Fresh+Spinach"));
        products.add(product(ravi, "Red Onions", "Firm, well-cured Nashik onions.",
                ProductCategory.VEGETABLES, "28.00", ProductUnit.KG, 200, "Nashik, Maharashtra", "Red+Onions"));
        products.add(product(ravi, "Green Chillies", "Bright and spicy, hand-picked.",
                ProductCategory.VEGETABLES, "45.00", ProductUnit.KG, 40, "Nashik, Maharashtra", "Green+Chillies"));
        products.add(product(ravi, "Farm Potatoes", "Freshly harvested potatoes.",
                ProductCategory.VEGETABLES, "24.00", ProductUnit.KG, 0, "Nashik, Maharashtra", "Farm+Potatoes"));
        products.add(product(ravi, "Coriander Bunch", "Aromatic coriander for everyday cooking.",
                ProductCategory.VEGETABLES, "12.00", ProductUnit.BUNCH, 75, "Nashik, Maharashtra", "Coriander"));
        products.add(product(ravi, "Organic Vermicompost", "Nutrient-rich organic soil amendment.",
                ProductCategory.OTHER, "250.00", ProductUnit.KG, 100, "Nashik, Maharashtra", "Vermicompost"));

        products.add(product(meena, "Alphonso Mangoes", "Ratnagiri Alphonso, naturally ripened.",
                ProductCategory.FRUITS, "850.00", ProductUnit.DOZEN, 30, "Ratnagiri, Maharashtra", "Alphonso+Mangoes"));
        products.add(product(meena, "Ratnagiri Kokum", "Sun-dried kokum for solkadhi.",
                ProductCategory.FRUITS, "120.00", ProductUnit.KG, 25, "Ratnagiri, Maharashtra", "Kokum"));
        products.add(product(meena, "Sweet Bananas", "Small, fragrant and sweet.",
                ProductCategory.FRUITS, "45.00", ProductUnit.DOZEN, 90, "Ratnagiri, Maharashtra", "Sweet+Bananas"));
        products.add(product(meena, "Fresh Coconuts", "Tender coconuts, straight from the grove.",
                ProductCategory.FRUITS, "35.00", ProductUnit.PIECE, 150, "Ratnagiri, Maharashtra", "Fresh+Coconuts"));

        products.add(product(gurpreet, "Basmati Rice", "Aged long-grain basmati.",
                ProductCategory.GRAINS, "95.00", ProductUnit.KG, 500, "Ludhiana, Punjab", "Basmati+Rice"));
        products.add(product(gurpreet, "Whole Wheat", "Stone-ground sharbati wheat.",
                ProductCategory.GRAINS, "38.00", ProductUnit.KG, 800, "Ludhiana, Punjab", "Whole+Wheat"));
        products.add(product(gurpreet, "Yellow Mustard Seeds", "High-oil mustard seed.",
                ProductCategory.SEEDS, "110.00", ProductUnit.KG, 200, "Ludhiana, Punjab", "Mustard+Seeds"));
        products.add(product(gurpreet, "Toor Dal", "Unpolished split pigeon peas.",
                ProductCategory.PULSES, "145.00", ProductUnit.KG, 120, "Ludhiana, Punjab", "Toor+Dal"));
        products.add(product(gurpreet, "Pure Desi Ghee", "Slow-churned ghee from grass-fed cows.",
                ProductCategory.DAIRY, "650.00", ProductUnit.LITRE, 15, "Ludhiana, Punjab", "Desi+Ghee"));

        productRepository.saveAll(products);
        log.info("Seeded {} demo products.", products.size());
    }

    private void seedOrders() {
        Map<String, Product> byTitle = new LinkedHashMap<>();
        productRepository.findAll().forEach(product -> byTitle.put(product.getTitle(), product));

        User buyer = buyer("buyer@demo.local");
        User priya = buyer("priya@demo.local");
        User ravi = farmer("ravi@farm.local");
        User meena = farmer("meena@farm.local");

        Product tomatoes = byTitle.get("Organic Tomatoes");
        Product spinach = byTitle.get("Fresh Spinach");
        Product mangoes = byTitle.get("Alphonso Mangoes");
        Product bananas = byTitle.get("Sweet Bananas");

        if (buyer == null || priya == null || ravi == null || meena == null
                || tomatoes == null || spinach == null || mangoes == null || bananas == null) {
            log.warn("Demo users/products missing - skipping order seed.");
            return;
        }

        Instant twoDaysAgo = Instant.now().minus(2, ChronoUnit.DAYS);

        Order pending = order("AGM-20261201-A1B2", "11111111-1111-1111-1111-111111111111",
                buyer, ravi, OrderStatus.PENDING, twoDaysAgo,
                "12, MG Road, Pune 411001", "9844444444", "Call before arriving");
        addItem(pending, tomatoes, 3);
        addItem(pending, spinach, 2);
        finalizeTotals(pending);
        orderRepository.save(pending);
        record(pending, null, OrderStatus.PENDING, buyer, "Order placed");

        Order delivered = order("AGM-20261202-C3D4", "22222222-2222-2222-2222-222222222222",
                priya, meena, OrderStatus.DELIVERED, twoDaysAgo.plus(1, ChronoUnit.HOURS),
                "44, Marine Drive, Mumbai 400002", "9855555555", null);
        addItem(delivered, mangoes, 1);
        addItem(delivered, bananas, 2);
        finalizeTotals(delivered);
        delivered.setPaymentStatus(PaymentStatus.PAID);
        delivered.setDeliveredAt(twoDaysAgo.plus(4, ChronoUnit.HOURS));
        orderRepository.save(delivered);
        record(delivered, null, OrderStatus.PENDING, priya, "Order placed");
        record(delivered, OrderStatus.PENDING, OrderStatus.CONFIRMED, meena, "Confirmed by farmer");
        record(delivered, OrderStatus.CONFIRMED, OrderStatus.OUT_FOR_DELIVERY, meena, "Out with the delivery partner");
        record(delivered, OrderStatus.OUT_FOR_DELIVERY, OrderStatus.DELIVERED, meena, "Delivered and paid in cash");

        log.info("Seeded 2 demo orders.");
    }

    private void addItem(Order order, Product product, int quantity) {
        OrderItem item = new OrderItem();
        item.setProduct(product);
        item.setProductTitle(product.getTitle());
        item.setUnitPrice(product.getPricePerUnit());
        item.setUnit(product.getUnit());
        item.setQuantity(quantity);
        item.setLineTotal(product.getPricePerUnit()
                .multiply(BigDecimal.valueOf(quantity))
                .setScale(2, RoundingMode.HALF_UP));
        order.addItem(item);
    }

    private void finalizeTotals(Order order) {
        BigDecimal subtotal = order.getItems().stream()
                .map(OrderItem::getLineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);
        BigDecimal fee = subtotal.compareTo(FREE_DELIVERY) >= 0 ? new BigDecimal("0.00") : DELIVERY_FEE;
        order.setSubtotal(subtotal);
        order.setDeliveryFee(fee);
        order.setTotalAmount(subtotal.add(fee));
    }

    private Order order(String number, String groupId, User buyer, User farmer, OrderStatus status,
                        Instant placedAt, String address, String phone, String notes) {
        Order order = new Order();
        order.setOrderNumber(number);
        order.setCheckoutGroupId(groupId);
        order.setBuyer(buyer);
        order.setFarmer(farmer);
        order.setStatus(status);
        order.setPaymentMethod("COD");
        order.setPlacedAt(placedAt);
        order.setDeliveryAddress(address);
        order.setDeliveryPhone(phone);
        order.setDeliveryNotes(notes);
        return order;
    }

    private void record(Order order, OrderStatus from, OrderStatus to, User actor, String note) {
        OrderStatusHistory entry = new OrderStatusHistory();
        entry.setOrder(order);
        entry.setFromStatus(from);
        entry.setToStatus(to);
        entry.setChangedBy(actor);
        entry.setNote(note);
        historyRepository.save(entry);
    }

    private User user(String name, String email, String rawPassword, Role role, String phone,
                      String farmName, String farmAddress, String city, String state) {
        User user = new User();
        user.setName(name);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setRole(role);
        user.setStatus(AccountStatus.ACTIVE);
        user.setPhone(phone);
        user.setFarmName(farmName);
        user.setFarmAddress(farmAddress);
        user.setCity(city);
        user.setState(state);
        return user;
    }

    private Product product(User farmer, String title, String description, ProductCategory category,
                            String price, ProductUnit unit, int stock, String location, String imageText) {
        Product product = new Product();
        product.setFarmer(farmer);
        product.setTitle(title);
        product.setDescription(description);
        product.setCategory(category);
        product.setPricePerUnit(new BigDecimal(price));
        product.setUnit(unit);
        product.setStockQuantity(stock);
        product.setHarvestLocation(location);
        product.setImageUrl("https://placehold.co/600x400?text=" + imageText);
        product.setStatus(stock == 0 ? ProductStatus.OUT_OF_STOCK : ProductStatus.ACTIVE);
        return product;
    }

    private User farmer(String email) {
        return userRepository.findByEmailIgnoreCase(email)
                .filter(user -> user.getRole() == Role.FARMER)
                .orElse(null);
    }

    private User buyer(String email) {
        return userRepository.findByEmailIgnoreCase(email)
                .filter(user -> user.getRole() == Role.BUYER)
                .orElse(null);
    }
}