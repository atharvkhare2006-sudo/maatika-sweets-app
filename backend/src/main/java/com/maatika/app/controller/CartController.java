package com.maatika.app.controller;

import com.maatika.app.dto.Dtos.*;
import com.maatika.app.entity.Product;
import com.maatika.app.entity.User;
import com.maatika.app.service.AuthService;
import com.maatika.app.service.CartService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class CartController {

    private final CartService cartService;
    private final AuthService authService;

    public CartController(CartService cartService, AuthService authService) {
        this.cartService = cartService;
        this.authService = authService;
    }

    @GetMapping("/cart")
    public CartSummaryDto getCart(Authentication auth) {
        User user = authService.getByEmail(auth.getName());
        return cartService.getCart(user);
    }

    @PostMapping("/cart")
    public CartSummaryDto addToCart(Authentication auth, @Valid @RequestBody CartItemRequest req) {
        User user = authService.getByEmail(auth.getName());
        return cartService.addItem(user, req.productId(), req.quantity());
    }

    @PutMapping("/cart/{productId}")
    public CartSummaryDto updateQuantity(
            Authentication auth,
            @PathVariable Long productId,
            @Valid @RequestBody CartUpdateRequest req
    ) {
        User user = authService.getByEmail(auth.getName());
        return cartService.updateQuantity(user, productId, req.quantity());
    }

    @DeleteMapping("/cart")
    public void clearCart(Authentication auth) {
        User user = authService.getByEmail(auth.getName());
        cartService.clearCart(user);
    }

    @GetMapping("/saved")
    public List<Product> getSaved(Authentication auth) {
        User user = authService.getByEmail(auth.getName());
        return cartService.getSavedProducts(user);
    }

    @PostMapping("/saved/{productId}")
    public Map<String, Object> toggleSaved(Authentication auth, @PathVariable Long productId) {
        User user = authService.getByEmail(auth.getName());
        boolean saved = cartService.toggleSaved(user, productId);
        return Map.of("productId", productId, "saved", saved);
    }
}
