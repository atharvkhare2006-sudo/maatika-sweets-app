package com.maatika.app.repository;

import com.maatika.app.entity.Offer;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface OfferRepository extends JpaRepository<Offer, Long> {
    List<Offer> findByActiveTrueOrderByIdAsc();
    Optional<Offer> findByCodeIgnoreCaseAndActiveTrue(String code);
}
