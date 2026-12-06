package com.maatika.app.service;

import com.maatika.app.dto.Dtos.CartItemDto;
import com.maatika.app.dto.Dtos.CartSummaryDto;
import com.maatika.app.entity.CartItem;
import com.maatika.app.entity.Product;
import com.maatika.app.entity.SavedItem;
import com.maatika.app.entity.User;
import com.maatika.app.exception.ApiException;
import com.maatika.app.repository.CartItemRepository;
import com.maatika.app.repository.ProductRepository;
import com.maatika.app.repository.SavedItemRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class CartService {

    private final CartItemRepository cartItemRepository;
    private final SavedItemRepository savedItemRepository;
    private final ProductRepository productRepository;

    public CartService(
            CartItemRepository cartItemRepository,
            SavedItemRepository savedItemRepository,
            ProductRepository productRepository
    ) {
        this.cartItemRepository = cartItemRepository;
        this.savedItemRepository = savedItemRepository;
        this.productRepository = productRepository;
    }

    public CartSummaryDto getCart(User user) {
        List<CartItem> entries = cartItemRepository.findByUserIdOrderByIdAsc(user.getId());
        List<CartItemDto> items = entries.stream()
                .map(entry -> new CartItemDto(
                        entry.getId(),
                        entry.getProduct(),
                        entry.getQuantity(),
                        entry.getProduct().getPrice().multiply(BigDecimal.valueOf(entry.getQuantity()))
                ))
                .toList();

        BigDecimal subtotal = items.stream()
                .map(CartItemDto::lineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        int totalUnits = items.stream().mapToInt(CartItemDto::quantity).sum();
        return new CartSummaryDto(items, subtotal, totalUnits);
    }

    @Transactional
    public CartSummaryDto addItem(User user, Long productId, int quantity) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Product not found"));
        if (!product.isAvailable() || product.getStockPacks() <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, product.getName() + " is currently out of stock");
        }

        CartItem item = cartItemRepository.findByUserIdAndProductId(user.getId(), productId)
                .orElseGet(() -> {
                    CartItem fresh = new CartItem();
                    fresh.setUser(user);
                    fresh.setProduct(product);
                    fresh.setQuantity(0);
                    return fresh;
                });

        int updatedQty = item.getQuantity() + quantity;
        if (updatedQty > product.getStockPacks()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Only " + product.getStockPacks() + " packs left in batch");
        }
        item.setQuantity(updatedQty);
        cartItemRepository.save(item);
        return getCart(user);
    }

    @Transactional
    public CartSummaryDto updateQuantity(User user, Long productId, int quantity) {
        CartItem item = cartItemRepository.findByUserIdAndProductId(user.getId(), productId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Item not found in cart"));

        if (quantity <= 0) {
            cartItemRepository.delete(item);
        } else {
            if (quantity > item.getProduct().getStockPacks()) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Only " + item.getProduct().getStockPacks() + " packs available");
            }
            item.setQuantity(quantity);
            cartItemRepository.save(item);
        }
        return getCart(user);
    }

    @Transactional
    public void clearCart(User user) {
        cartItemRepository.deleteByUserId(user.getId());
    }

    public List<Product> getSavedProducts(User user) {
        return savedItemRepository.findByUserIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(SavedItem::getProduct)
                .toList();
    }

    @Transactional
    public boolean toggleSaved(User user, Long productId) {
        var existing = savedItemRepository.findByUserIdAndProductId(user.getId(), productId);
        if (existing.isPresent()) {
            savedItemRepository.delete(existing.get());
            return false;
        }
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Product not found"));
        SavedItem item = new SavedItem();
        item.setUser(user);
        item.setProduct(product);
        savedItemRepository.save(item);
        return true;
    }
}
