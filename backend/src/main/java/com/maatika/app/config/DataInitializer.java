package com.maatika.app.config;

import com.maatika.app.entity.Offer;
import com.maatika.app.entity.Product;
import com.maatika.app.entity.User;
import com.maatika.app.repository.OfferRepository;
import com.maatika.app.repository.ProductRepository;
import com.maatika.app.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final OfferRepository offerRepository;
    private final PasswordEncoder passwordEncoder;
    private final boolean seedEnabled;
    private final String adminPassword;
    private final String customerPassword;

    public DataInitializer(
            UserRepository userRepository,
            ProductRepository productRepository,
            OfferRepository offerRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.seed.enabled:true}") boolean seedEnabled,
            @Value("${app.seed.admin-password:MaatiAdmin@2026}") String adminPassword,
            @Value("${app.seed.customer-password:MaatiUser@2026}") String customerPassword
    ) {
        this.userRepository = userRepository;
        this.productRepository = productRepository;
        this.offerRepository = offerRepository;
        this.passwordEncoder = passwordEncoder;
        this.seedEnabled = seedEnabled;
        this.adminPassword = adminPassword;
        this.customerPassword = customerPassword;
    }

    @Override
    public void run(String... args) {
        if (!seedEnabled) {
            return;
        }
        seedUsers();
        seedProducts();
        seedOffers();
    }

    private void seedUsers() {
        if (!userRepository.existsByEmailIgnoreCase("admin@maatika.in")) {
            User admin = new User();
            admin.setFullName("Atharv Khare (Founder)");
            admin.setEmail("admin@maatika.in");
            admin.setPhone("9238393961");
            admin.setPasswordHash(passwordEncoder.encode(adminPassword));
            admin.setRole(User.Role.ADMIN);
            admin.setDefaultAddress("Maati Ka Kitchen, Vijay Nagar, Indore");
            userRepository.save(admin);
        }

        if (!userRepository.existsByEmailIgnoreCase("guest@maatika.in")) {
            User customer = new User();
            customer.setFullName("Aarav Joshi");
            customer.setEmail("guest@maatika.in");
            customer.setPhone("9826012345");
            customer.setPasswordHash(passwordEncoder.encode(customerPassword));
            customer.setRole(User.Role.CUSTOMER);
            customer.setDefaultAddress("12 Vijay Nagar, Scheme 54, Indore");
            userRepository.save(customer);
        }
    }

    private void seedProducts() {
        productRepository.findBySlug("anarse").ifPresent(anarse -> {
            if ("/images/anarse.svg".equals(anarse.getImageUrl())) {
                anarse.setImageUrl("/images/anarse.jpg");
                productRepository.save(anarse);
            }
        });
        productRepository.findAll().forEach(existing -> {
            if (existing.getFssaiBadge() != null && existing.getFssaiBadge().toUpperCase().contains("FSSAI")) {
                existing.setFssaiBadge("Sealed Kitchen Pack");
                productRepository.save(existing);
            }
        });
        if (productRepository.count() > 0) {
            return;
        }
        productRepository.saveAll(List.of(
                makeProduct("puran-poli", "Puran Poli", Product.Category.SWEETS, "Gudi Padwa & Holi",
                        "Soft whole-wheat flatbread stuffed with sweet chana dal, jaggery, cardamom, and pure ghee.",
                        "4 pcs (320g)", "250.00", Product.DeliveryMode.LOCAL_FRESH, "Same-day Indore",
                        "MK-PP-106", "Fresh Batch-Dated", "/images/puran-poli.jpg", true, 35),
                makeProduct("modak", "Ukadiche Modak", Product.Category.SWEETS, "Ganesh Chaturthi",
                        "Steamed rice-flour dumplings filled with fresh grated coconut, jaggery, and nutmeg.",
                        "6 pcs (300g)", "260.00", Product.DeliveryMode.LOCAL_FRESH, "Fresh Morning Batch",
                        "MK-MD-104", "Fresh Batch-Dated", "/images/modak.jpg", true, 40),
                makeProduct("anarse", "Sesame Anarse", Product.Category.SWEETS, "Diwali Faral",
                        "Traditional fermented rice-jaggery discs coated in toasted white sesame and poppy seeds.",
                        "250g Sealed", "250.00", Product.DeliveryMode.COURIER_READY, "14-day Shelf Life",
                        "MK-AN-208", "Sealed Kitchen Pack", "/images/anarse.jpg", false, 45),
                makeProduct("chakli", "Bhajani Chakli", Product.Category.SNACKS, "Diwali Faral",
                        "Crisp roasted multi-grain bhajani spirals spiced with cumin, ajwain, and sesame.",
                        "250g Sealed", "240.00", Product.DeliveryMode.COURIER_READY, "21-day Shelf Life",
                        "MK-CK-211", "Sealed Kitchen Pack", "/images/chakli.jpg", true, 60),
                makeProduct("shankarpali", "Crispy Shankarpali", Product.Category.SNACKS, "Diwali Faral",
                        "Flaky golden diamond bites cooked in pure ghee with subtle cardamom sweetness.",
                        "250g Sealed", "220.00", Product.DeliveryMode.COURIER_READY, "21-day Shelf Life",
                        "MK-SK-215", "Sealed Kitchen Pack", "/images/shankarpali.jpg", true, 55),
                makeProduct("bhakarwadi", "Pune Bhakarwadi", Product.Category.SNACKS, "Tea-Time Classic",
                        "Crunchy spiced pinwheels filled with coconut, tamarind-jaggery masala, and fennel.",
                        "250g Sealed", "250.00", Product.DeliveryMode.COURIER_READY, "25-day Shelf Life",
                        "MK-BK-219", "Sealed Kitchen Pack", "/images/bhakarwadi.jpg", false, 50),
                makeProduct("diwali-faral-box", "Diwali Faral Box", Product.Category.GIFT_BOXES, "Festive Gift Box",
                        "Signature sealed gift box pairing Chakli, Shankarpali, and Anarse for family gifting.",
                        "750g Combo", "690.00", Product.DeliveryMode.COURIER_READY, "Gift-Ready Seal",
                        "MK-DF-301", "Curated Gift Pack", "/images/faral-box.jpg", true, 30),
                makeProduct("maharashtra-gift-box", "Maharashtra Gift Box", Product.Category.GIFT_BOXES, "Office & Family Box",
                        "Curated assortment of authentic Maharashtrian sweets and faral for offices and festivals.",
                        "1 kg Premium", "890.00", Product.DeliveryMode.LOCAL_FRESH, "Bulk & Local Ready",
                        "MK-MG-304", "Curated Gift Pack", "/images/gift-box.jpg", true, 25)
        ));
    }

    private void seedOffers() {
        if (offerRepository.count() > 0) {
            return;
        }
        offerRepository.saveAll(List.of(
                makeOffer("THIRD10", "10% OFF on 3rd Order",
                        "Automatic loyalty reward applied when you place your 3rd Maati Ka order.",
                        "LOYALTY 10%", 10, "0.00", Offer.OfferType.THIRD_ORDER_LOYALTY),
                makeOffer("FARAL15", "Festive Gift Box Saving",
                        "Save 15% on curated Diwali Faral & Maharashtra Gift Boxes above Rs. 650.",
                        "FESTIVE 15%", 15, "650.00", Offer.OfferType.PROMO_CODE),
                makeOffer("OFFICE12", "Bulk Office Festival Orders",
                        "Special 12% corporate & society festive pricing on orders of Rs. 1500+.",
                        "BULK 12%", 12, "1500.00", Offer.OfferType.BULK_OFFICE)
        ));
    }

    private Product makeProduct(
            String slug, String name, Product.Category category, String festivalTag,
            String description, String weightLabel, String price,
            Product.DeliveryMode mode, String prepTime, String batchCode,
            String fssaiBadge, String imageUrl, boolean popular, int stock
    ) {
        Product p = new Product();
        p.setSlug(slug);
        p.setName(name);
        p.setCategory(category);
        p.setFestivalTag(festivalTag);
        p.setDescription(description);
        p.setWeightLabel(weightLabel);
        p.setPrice(new BigDecimal(price));
        p.setDeliveryMode(mode);
        p.setPrepTimeLabel(prepTime);
        p.setBatchCode(batchCode);
        p.setFssaiBadge(fssaiBadge);
        p.setImageUrl(imageUrl);
        p.setPopular(popular);
        p.setAvailable(true);
        p.setStockPacks(stock);
        return p;
    }

    private Offer makeOffer(
            String code, String title, String subtitle, String badge,
            int discountPercent, String minOrderAmount, Offer.OfferType type
    ) {
        Offer o = new Offer();
        o.setCode(code);
        o.setTitle(title);
        o.setSubtitle(subtitle);
        o.setBadgeText(badge);
        o.setDiscountPercent(discountPercent);
        o.setMinOrderAmount(new BigDecimal(minOrderAmount));
        o.setOfferType(type);
        o.setActive(true);
        return o;
    }
}
