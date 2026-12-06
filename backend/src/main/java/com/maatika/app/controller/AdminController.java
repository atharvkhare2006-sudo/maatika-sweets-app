package com.maatika.app.controller;

import com.maatika.app.dto.Dtos.*;
import com.maatika.app.entity.Offer;
import com.maatika.app.entity.Product;
import com.maatika.app.service.CatalogService;
import com.maatika.app.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final CatalogService catalogService;
    private final OrderService orderService;

    public AdminController(CatalogService catalogService, OrderService orderService) {
        this.catalogService = catalogService;
        this.orderService = orderService;
    }

    @GetMapping("/products")
    public List<Product> allProducts() {
        return catalogService.getAllProductsAdmin();
    }

    @PostMapping("/products")
    @ResponseStatus(HttpStatus.CREATED)
    public Product createProduct(@Valid @RequestBody ProductRequest request) {
        return catalogService.createProduct(request);
    }

    @PutMapping("/products/{id}")
    public Product updateProduct(@PathVariable Long id, @Valid @RequestBody ProductRequest request) {
        return catalogService.updateProduct(id, request);
    }

    @DeleteMapping("/products/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteProduct(@PathVariable Long id) {
        catalogService.deleteProduct(id);
    }

    @GetMapping("/offers")
    public List<Offer> allOffers() {
        return catalogService.getAllOffersAdmin();
    }

    @PostMapping("/offers")
    @ResponseStatus(HttpStatus.CREATED)
    public Offer createOffer(@Valid @RequestBody OfferRequest request) {
        return catalogService.createOffer(request);
    }

    @PutMapping("/offers/{id}")
    public Offer updateOffer(@PathVariable Long id, @Valid @RequestBody OfferRequest request) {
        return catalogService.updateOffer(id, request);
    }

    @GetMapping("/orders")
    public List<OrderDto> allOrders() {
        return orderService.getAllOrdersAdmin();
    }

    @PatchMapping("/orders/{id}/status")
    public OrderDto updateOrderStatus(
            @PathVariable Long id,
            @Valid @RequestBody OrderStatusUpdateRequest request
    ) {
        return orderService.updateOrderStatusAdmin(id, request);
    }
}
