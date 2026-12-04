package com.agrimarket.controller;

import com.agrimarket.dto.cart.AddCartItemRequest;
import com.agrimarket.dto.cart.CartResponse;
import com.agrimarket.dto.cart.UpdateCartItemRequest;
import com.agrimarket.security.SecurityUtils;
import com.agrimarket.service.CartService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/cart")
@Tag(name = "Buyer cart")
public class CartController {

    private final CartService cartService;

    public CartController(CartService cartService) {
        this.cartService = cartService;
    }

    @Operation(summary = "Get the buyer's cart")
    @GetMapping
    public CartResponse get() {
        return cartService.getCart(SecurityUtils.currentUserId());
    }

    @Operation(summary = "Add a product (upsert, capped at stock)")
    @PostMapping("/items")
    public CartResponse addItem(@Valid @RequestBody AddCartItemRequest request) {
        return cartService.addItem(SecurityUtils.currentUserId(), request);
    }

    @Operation(summary = "Change a cart line quantity")
    @PatchMapping("/items/{itemId}")
    public CartResponse updateItem(@PathVariable Long itemId,
                                   @Valid @RequestBody UpdateCartItemRequest request) {
        return cartService.updateItem(SecurityUtils.currentUserId(), itemId, request);
    }

    @Operation(summary = "Remove a cart line")
    @DeleteMapping("/items/{itemId}")
    public CartResponse removeItem(@PathVariable Long itemId) {
        return cartService.removeItem(SecurityUtils.currentUserId(), itemId);
    }

    @Operation(summary = "Empty the cart")
    @DeleteMapping
    public ResponseEntity<Void> clear() {
        cartService.clear(SecurityUtils.currentUserId());
        return ResponseEntity.noContent().build();
    }
}
