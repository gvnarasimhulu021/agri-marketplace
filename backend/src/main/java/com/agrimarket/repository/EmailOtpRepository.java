package com.agrimarket.repository;

import com.agrimarket.entity.EmailOtp;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

public interface EmailOtpRepository extends JpaRepository<EmailOtp, Long> {

    Optional<EmailOtp> findByEmail(String email);

    /** Executes the DELETE immediately so a replacement insert in the same transaction cannot collide. */
    @Modifying
    @Query("delete from EmailOtp e where e.email = :email")
    @Transactional
    void deleteByEmail(@Param("email") String email);
}
