package com.maatika.app.controller;

import com.maatika.app.entity.Offer;
import com.maatika.app.entity.Product;
import com.maatika.app.service.CatalogService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class CatalogController {

    private final CatalogService catalogService;

    public CatalogController(CatalogService catalogService) {
        this.catalogService = catalogService;
    }

    @GetMapping("/products")
    public List<Product> products(@RequestParam(required = false) Product.Category category) {
        return catalogService.getPublicProducts(category);
    }

    @GetMapping("/offers")
    public List<Offer> offers() {
        return catalogService.getPublicOffers();
    }
}
