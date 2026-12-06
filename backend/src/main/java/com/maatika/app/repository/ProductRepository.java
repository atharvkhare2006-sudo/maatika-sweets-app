package com.maatika.app.repository;

import com.maatika.app.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long> {
    List<Product> findAllByOrderByPopularDescIdAsc();
    List<Product> findByAvailableTrueOrderByPopularDescIdAsc();
    List<Product> findByCategoryAndAvailableTrueOrderByPopularDescIdAsc(Product.Category category);
    Optional<Product> findBySlug(String slug);
    boolean existsByBatchCodeIgnoreCase(String batchCode);

    @Query("SELECT CASE WHEN COUNT(oi) > 0 THEN true ELSE false END FROM OrderItem oi WHERE oi.product.id = :productId")
    boolean isReferencedInOrders(@Param("productId") Long productId);
}
