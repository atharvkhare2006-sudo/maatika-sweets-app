package com.maatika.app.service;

import com.maatika.app.dto.Dtos.OfferRequest;
import com.maatika.app.dto.Dtos.ProductRequest;
import com.maatika.app.entity.Offer;
import com.maatika.app.entity.Product;
import com.maatika.app.exception.ApiException;
import com.maatika.app.repository.OfferRepository;
import com.maatika.app.repository.ProductRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class CatalogService {

    private final ProductRepository productRepository;
    private final OfferRepository offerRepository;

    public CatalogService(ProductRepository productRepository, OfferRepository offerRepository) {
        this.productRepository = productRepository;
        this.offerRepository = offerRepository;
    }

    public List<Product> getPublicProducts(Product.Category category) {
        if (category != null) {
            return productRepository.findByCategoryAndAvailableTrueOrderByPopularDescIdAsc(category);
        }
        return productRepository.findByAvailableTrueOrderByPopularDescIdAsc();
    }

    public List<Product> getAllProductsAdmin() {
        return productRepository.findAllByOrderByPopularDescIdAsc();
    }

    public Product createProduct(ProductRequest req) {
        if (productRepository.findBySlug(req.slug().trim()).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "Product slug already exists");
        }
        Product product = new Product();
        applyProduct(product, req);
        return productRepository.save(product);
    }

    public Product updateProduct(Long id, ProductRequest req) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Product not found"));
        applyProduct(product, req);
        return productRepository.save(product);
    }

    public void deleteProduct(Long id) {
        if (!productRepository.existsById(id)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Product not found");
        }
        productRepository.deleteById(id);
    }

    public List<Offer> getPublicOffers() {
        return offerRepository.findByActiveTrueOrderByIdAsc();
    }

    public List<Offer> getAllOffersAdmin() {
        return offerRepository.findAll();
    }

    public Offer createOffer(OfferRequest req) {
        Offer offer = new Offer();
        applyOffer(offer, req);
        return offerRepository.save(offer);
    }

    public Offer updateOffer(Long id, OfferRequest req) {
        Offer offer = offerRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Offer not found"));
        applyOffer(offer, req);
        return offerRepository.save(offer);
    }

    private void applyProduct(Product p, ProductRequest req) {
        p.setSlug(req.slug().trim().toLowerCase());
        p.setName(req.name().trim());
        p.setCategory(req.category());
        p.setFestivalTag(req.festivalTag().trim());
        p.setDescription(req.description().trim());
        p.setWeightLabel(req.weightLabel().trim());
        p.setPrice(req.price());
        p.setDeliveryMode(req.deliveryMode());
        p.setPrepTimeLabel(req.prepTimeLabel().trim());
        p.setBatchCode(req.batchCode().trim().toUpperCase());
        p.setFssaiBadge(
                req.fssaiBadge() == null || req.fssaiBadge().isBlank()
                        ? "FSSAI Certified Kitchen"
                        : req.fssaiBadge().trim()
        );
        p.setImageUrl(req.imageUrl().trim());
        p.setPopular(req.popular());
        p.setAvailable(req.available());
        p.setStockPacks(req.stockPacks());
    }

    private void applyOffer(Offer offer, OfferRequest req) {
        offer.setCode(req.code().trim().toUpperCase());
        offer.setTitle(req.title().trim());
        offer.setSubtitle(req.subtitle().trim());
        offer.setBadgeText(req.badgeText().trim());
        offer.setDiscountPercent(req.discountPercent());
        offer.setMinOrderAmount(req.minOrderAmount());
        offer.setOfferType(req.offerType());
        offer.setActive(req.active());
    }
}
