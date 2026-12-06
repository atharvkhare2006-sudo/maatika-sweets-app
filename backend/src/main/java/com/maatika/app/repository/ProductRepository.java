package com.maatika.app.repository;

import com.maatika.app.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long> {
    List<Product> findAllByOrderByPopularDescIdAsc();
    List<Product> findByAvailableTrueOrderByPopularDescIdAsc();
    List<Product> findByCategoryAndAvailableTrueOrderByPopularDescIdAsc(Product.Category category);
    Optional<Product> findBySlug(String slug);
}
