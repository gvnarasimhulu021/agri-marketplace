package com.agrimarket.service;

import com.agrimarket.dto.auth.MessageResponse;
import com.agrimarket.entity.Product;
import com.agrimarket.entity.User;
import com.agrimarket.enums.AccountStatus;
import com.agrimarket.enums.ProductStatus;
import com.agrimarket.enums.Role;
import com.agrimarket.exception.ForbiddenOperationException;
import com.agrimarket.exception.UnauthorizedException;
import com.agrimarket.repository.CartItemRepository;
import com.agrimarket.repository.EmailOtpRepository;
import com.agrimarket.repository.OrderStatusHistoryRepository;
import com.agrimarket.repository.ProductRepository;
import com.agrimarket.repository.UserRepository;
import com.agrimarket.security.UserPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;
import java.util.UUID;

/**
 * Self-service account deletion for BUYER and FARMER accounts.
 *
 * <p>Order, payment and settlement history is preserved for admin reporting,
 * so the user row is anonymized and blocked instead of physically removed.
 * Its original email is released so it can be registered again, all OTPs and
 * cart items are cleared, and a farmer's listings are soft-deleted.</p>
 */
@Service
public class AccountService {

    private final UserRepository userRepository;
    private final EmailOtpRepository otpRepository;
    private final CartItemRepository cartItemRepository;
    private final ProductRepository productRepository;
    private final OrderStatusHistoryRepository orderStatusHistoryRepository;
    private final PasswordEncoder passwordEncoder;

    public AccountService(UserRepository userRepository,
                          EmailOtpRepository otpRepository,
                          CartItemRepository cartItemRepository,
                          ProductRepository productRepository,
                          OrderStatusHistoryRepository orderStatusHistoryRepository,
                          PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.otpRepository = otpRepository;
        this.cartItemRepository = cartItemRepository;
        this.productRepository = productRepository;
        this.orderStatusHistoryRepository = orderStatusHistoryRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public MessageResponse deleteOwnAccount(UserPrincipal principal) {
        User user = userRepository.findById(principal.id())
                .orElseThrow(() -> new UnauthorizedException("UNAUTHENTICATED",
                        "Session is no longer valid."));

        if (user.getRole() == Role.ADMIN) {
            throw new ForbiddenOperationException("ADMIN_DELETE_FORBIDDEN",
                    "Administrator accounts cannot be deleted.");
        }

        Long userId = user.getId();
        String originalEmail = user.getEmail().trim().toLowerCase(Locale.ROOT);

        // 1. Remove any pending sign-up or password-reset OTPs for the original email.
        otpRepository.deleteByEmail(originalEmail);
        // 2. Clear the buyer's cart and any cart entries pointing at this farmer's produce.
        cartItemRepository.deleteAllByBuyerId(userId);
        if (user.getRole() == Role.FARMER) {
            List<Product> products = productRepository.findAllByFarmerId(userId);
            for (Product product : products) {
                cartItemRepository.deleteAllByProductId(product.getId());
                product.setDeleted(true);
                product.setStatus(ProductStatus.BLOCKED);
                product.setStockQuantity(0);
                productRepository.save(product);
            }
        }
        // 3. Detach audit-trail actor references while keeping the order history intact.
        orderStatusHistoryRepository.clearChangedBy(userId);

        // 4. Anonymize and block the user row: all order/payment/settlement FKs stay valid,
        //    the old token stops working immediately, and the email is free to re-register.
        String anonymousEmail = "deleted-" + userId + "-" + UUID.randomUUID().toString().substring(0, 8)
                + "@deleted.agrimarket.local";
        user.setEmail(anonymousEmail);
        user.setName("Deleted User");
        user.setStatus(AccountStatus.BLOCKED);
        user.setPasswordHash(passwordEncoder.encode(UUID.randomUUID().toString()));
        user.setPhone(null);
        user.setFarmName(null);
        user.setFarmAddress(null);
        user.setCity(null);
        user.setState(null);
        user.setPayoutAccountName(null);
        user.setPayoutUpiId(null);
        user.setPayoutBankName(null);
        user.setPayoutAccountNumber(null);
        user.setPayoutIfscCode(null);
        userRepository.save(user);

        return new MessageResponse("Your account has been deleted successfully.");
    }
}
