package com.maatika.app.controller;

import com.maatika.app.entity.Offer;
import com.maatika.app.entity.Product;
import com.maatika.app.entity.User;
import com.maatika.app.service.AuthService;
import com.maatika.app.service.CatalogService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class CatalogController {

    private final CatalogService catalogService;
    private final AuthService authService;

    public CatalogController(CatalogService catalogService, AuthService authService) {
        this.catalogService = catalogService;
        this.authService = authService;
    }

    @GetMapping("/products")
    public List<Product> products(@RequestParam(required = false) Product.Category category) {
        return catalogService.getPublicProducts(category);
    }

    @GetMapping("/products/recommendations")
    public List<Product> recommendations(Authentication auth) {
        User user = auth != null ? authService.getByEmail(auth.getName()) : null;
        return catalogService.getRecommendations(user);
    }

    @GetMapping("/offers")
    public List<Offer> offers() {
        return catalogService.getPublicOffers();
    }
}
