package com.maatika.app.service;

import com.maatika.app.dto.Dtos.CopySuggestRequest;
import com.maatika.app.dto.Dtos.CopySuggestResponse;
import com.maatika.app.dto.Dtos.OfferRequest;
import com.maatika.app.dto.Dtos.ProductRequest;
import com.maatika.app.entity.Offer;
import com.maatika.app.entity.Order;
import com.maatika.app.entity.OrderItem;
import com.maatika.app.entity.Product;
import com.maatika.app.entity.User;
import com.maatika.app.exception.ApiException;
import com.maatika.app.repository.CartItemRepository;
import com.maatika.app.repository.OfferRepository;
import com.maatika.app.repository.OrderRepository;
import com.maatika.app.repository.ProductRepository;
import com.maatika.app.repository.SavedItemRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class CatalogService {

    private static final DateTimeFormatter BATCH_DATE_FMT = DateTimeFormatter.ofPattern("MMdd");

    private final ProductRepository productRepository;
    private final OfferRepository offerRepository;
    private final CartItemRepository cartItemRepository;
    private final SavedItemRepository savedItemRepository;
    private final OrderRepository orderRepository;

    public CatalogService(
            ProductRepository productRepository,
            OfferRepository offerRepository,
            CartItemRepository cartItemRepository,
            SavedItemRepository savedItemRepository,
            OrderRepository orderRepository
    ) {
        this.productRepository = productRepository;
        this.offerRepository = offerRepository;
        this.cartItemRepository = cartItemRepository;
        this.savedItemRepository = savedItemRepository;
        this.orderRepository = orderRepository;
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

    @Transactional
    public Product createProduct(ProductRequest req) {
        String baseSlug = (req.slug() != null && !req.slug().isBlank())
                ? req.slug().trim().toLowerCase()
                : req.name().trim().toLowerCase().replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "");
        if (baseSlug.isBlank()) baseSlug = "item-" + System.currentTimeMillis();
        String finalSlug = baseSlug;
        int suffix = 2;
        while (productRepository.findBySlug(finalSlug).isPresent()) {
            finalSlug = baseSlug + "-" + suffix++;
        }

        Product product = new Product();
        applyProduct(product, req, finalSlug, true);
        return productRepository.save(product);
    }

    @Transactional
    public Product updateProduct(Long id, ProductRequest req) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Product not found"));
        String slug = (req.slug() != null && !req.slug().isBlank())
                ? req.slug().trim().toLowerCase()
                : product.getSlug();
        applyProduct(product, req, slug, false);
        return productRepository.save(product);
    }

    @Transactional
    public void deleteProduct(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Product not found"));
        cartItemRepository.deleteByProductId(id);
        savedItemRepository.deleteByProductId(id);
        if (productRepository.isReferencedInOrders(id)) {
            product.setAvailable(false);
            product.setStockPacks(0);
            productRepository.save(product);
            return;
        }
        productRepository.delete(product);
    }

    public List<Offer> getPublicOffers() {
        return offerRepository.findByActiveTrueOrderByIdAsc();
    }

    public List<Offer> getAllOffersAdmin() {
        return offerRepository.findAll();
    }

    @Transactional
    public Offer createOffer(OfferRequest req) {
        String code = req.code().trim().toUpperCase();
        Offer offer = offerRepository.findByCodeIgnoreCaseAndActiveTrue(code).orElse(new Offer());
        applyOffer(offer, req);
        return offerRepository.save(offer);
    }

    @Transactional
    public Offer updateOffer(Long id, OfferRequest req) {
        Offer offer = offerRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Offer not found"));
        applyOffer(offer, req);
        return offerRepository.save(offer);
    }

    @Transactional
    public void deleteOffer(Long id) {
        if (!offerRepository.existsById(id)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Offer not found");
        }
        offerRepository.deleteById(id);
    }

    @Transactional(readOnly = true)
    public List<Product> getRecommendations(User user) {
        List<Product> all = productRepository.findByAvailableTrueOrderByPopularDescIdAsc();
        if (user == null) {
            return all.stream().limit(4).toList();
        }
        Map<Product.Category, Integer> catScore = new EnumMap<>(Product.Category.class);
        Set<Long> orderedIds = new HashSet<>();

        for (Order order : orderRepository.findByUserIdOrderByCreatedAtDesc(user.getId())) {
            for (OrderItem item : order.getItems()) {
                orderedIds.add(item.getProduct().getId());
                catScore.merge(item.getProduct().getCategory(), item.getQuantity() * 2, Integer::sum);
            }
        }
        savedItemRepository.findByUserIdOrderByCreatedAtDesc(user.getId())
                .forEach(s -> catScore.merge(s.getProduct().getCategory(), 3, Integer::sum));

        return all.stream()
                .sorted(Comparator
                        .comparingInt((Product p) -> catScore.getOrDefault(p.getCategory(), 0))
                        .thenComparingInt(p -> p.isPopular() ? 2 : 0)
                        .thenComparingInt(p -> orderedIds.contains(p.getId()) ? 0 : 1)
                        .reversed())
                .limit(4)
                .toList();
    }

    public CopySuggestResponse suggestCopy(CopySuggestRequest req) {
        String festival = (req.festivalTag() == null || req.festivalTag().isBlank())
                ? "All-Year Traditional"
                : req.festivalTag().trim();
        String weight = (req.weightLabel() == null || req.weightLabel().isBlank())
                ? "250g pack"
                : req.weightLabel().trim();
        String desc = switch (req.category()) {
            case SWEETS -> "Handcrafted " + req.name().trim() + " made fresh in small Indore batches with pure ghee, authentic Maharashtrian recipe, and hygienic FSSAI-dated sealing (" + weight + ", " + festival + ").";
            case SNACKS -> "Crisp, small-batch " + req.name().trim() + " roasted with traditional Marathi spice blends and packed airtight for lasting crunch (" + weight + ", " + festival + ").";
            case GIFT_BOXES -> "Curated " + req.name().trim() + " featuring sealed, batch-dated Maharashtrian classics ready for family gifting and corporate celebrations (" + weight + ", " + festival + ").";
        };
        return new CopySuggestResponse(desc);
    }

    private String generateUniqueBatchCode(String productName) {
        String clean = productName.replaceAll("[^A-Za-z]", "").toUpperCase();
        String prefix = clean.length() >= 2 ? clean.substring(0, 2) : "MK";
        String datePart = LocalDate.now().format(BATCH_DATE_FMT);
        Random random = new Random();
        for (int attempt = 0; attempt < 20; attempt++) {
            String candidate = "MK-" + prefix + "-" + datePart + "-" + (100 + random.nextInt(900));
            if (!productRepository.existsByBatchCodeIgnoreCase(candidate)) {
                return candidate;
            }
        }
        return "MK-" + prefix + "-" + System.currentTimeMillis() % 10000;
    }

    private void applyProduct(Product p, ProductRequest req, String slug, boolean isCreate) {
        p.setSlug(slug);
        p.setName(req.name().trim());
        p.setCategory(req.category());
        p.setFestivalTag(req.festivalTag().trim());
        p.setDescription(req.description().trim());
        p.setWeightLabel(req.weightLabel().trim());
        p.setPrice(req.price());
        p.setDeliveryMode(req.deliveryMode());
        p.setPrepTimeLabel(req.prepTimeLabel().trim());

        String requestedBatch = req.batchCode() != null ? req.batchCode().trim().toUpperCase() : "";
        if (requestedBatch.isBlank() || (isCreate && productRepository.existsByBatchCodeIgnoreCase(requestedBatch))) {
            p.setBatchCode(generateUniqueBatchCode(req.name()));
        } else {
            p.setBatchCode(requestedBatch);
        }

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
