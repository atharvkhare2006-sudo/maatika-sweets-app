package com.maatika.app.repository;

import com.maatika.app.entity.SavedItem;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface SavedItemRepository extends JpaRepository<SavedItem, Long> {
    List<SavedItem> findByUserIdOrderByCreatedAtDesc(Long userId);
    Optional<SavedItem> findByUserIdAndProductId(Long userId, Long productId);
    void deleteByUserIdAndProductId(Long userId, Long productId);
    void deleteByProductId(Long productId);
}
