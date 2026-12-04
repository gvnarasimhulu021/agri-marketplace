package com.agrimarket.service;

import com.agrimarket.dto.cart.AddCartItemRequest;
import com.agrimarket.dto.cart.CartResponse;
import com.agrimarket.dto.cart.UpdateCartItemRequest;
import com.agrimarket.entity.CartItem;
import com.agrimarket.entity.Product;
import com.agrimarket.enums.ProductStatus;
import com.agrimarket.exception.BadRequestException;
import com.agrimarket.exception.ConflictException;
import com.agrimarket.exception.ResourceNotFoundException;
import com.agrimarket.mapper.CartMapper;
import com.agrimarket.repository.CartItemRepository;
import com.agrimarket.repository.ProductRepository;
import com.agrimarket.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CartService {

    private final CartItemRepository cartItemRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;

    public CartService(CartItemRepository cartItemRepository,
                       ProductRepository productRepository,
                       UserRepository userRepository) {
        this.cartItemRepository = cartItemRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public CartResponse getCart(Long buyerId) {
        return CartMapper.toResponse(cartItemRepository.findAllDetailedByBuyerId(buyerId));
    }

    /**
     * Upsert semantics: adding the same product increments the quantity instead
     * of creating a duplicate row. Quantities are capped at the available stock.
     */
    @Transactional
    public CartResponse addItem(Long buyerId, AddCartItemRequest request) {
        Product product = productRepository.findPublicById(request.productId())
                .orElseThrow(() -> new ResourceNotFoundException("PRODUCT_NOT_FOUND",
                        "Product not found or no longer available."));

        int stock = product.getStockQuantity();
        if (stock <= 0) {
            throw new BadRequestException("PRODUCT_UNAVAILABLE", "This product is out of stock.");
        }

        CartItem item = cartItemRepository.findByBuyerIdAndProductId(buyerId, product.getId())
                .orElseGet(() -> {
                    CartItem created = new CartItem();
                    created.setBuyer(userRepository.getReferenceById(buyerId));
                    created.setProduct(product);
                    created.setQuantity(0);
                    return created;
                });

        int desired = item.getQuantity() + request.quantity();
        item.setQuantity(Math.min(desired, stock));
        cartItemRepository.save(item);
        return getCart(buyerId);
    }

    @Transactional
    public CartResponse updateItem(Long buyerId, Long itemId, UpdateCartItemRequest request) {
        CartItem item = requireItem(buyerId, itemId);
        Product product = item.getProduct();

        if (product.getStatus() != ProductStatus.ACTIVE || product.isDeleted()) {
            throw new ConflictException("PRODUCT_UNAVAILABLE",
                    "This product is no longer available. Please remove it from your cart.");
        }
        if (request.quantity() > product.getStockQuantity()) {
            throw new BadRequestException("INSUFFICIENT_STOCK",
                    "Only " + product.getStockQuantity() + " available.");
        }

        item.setQuantity(request.quantity());
        cartItemRepository.save(item);
        return getCart(buyerId);
    }

    @Transactional
    public CartResponse removeItem(Long buyerId, Long itemId) {
        CartItem item = requireItem(buyerId, itemId);
        cartItemRepository.delete(item);
        return getCart(buyerId);
    }

    @Transactional
    public void clear(Long buyerId) {
        cartItemRepository.deleteAllByBuyerId(buyerId);
    }

    private CartItem requireItem(Long buyerId, Long itemId) {
        return cartItemRepository.findByIdAndBuyerId(itemId, buyerId)
                .orElseThrow(() -> new ResourceNotFoundException("CART_ITEM_NOT_FOUND",
                        "Cart item not found."));
    }
}
