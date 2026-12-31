package com.agrimarket.repository;

import com.agrimarket.entity.EmailOtp;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

public interface EmailOtpRepository extends JpaRepository<EmailOtp, Long> {

    Optional<EmailOtp> findByEmailAndPurpose(String email, String purpose);

    /** Executes the DELETE immediately so a replacement insert in the same transaction cannot collide. */
    @Modifying
    @Query("delete from EmailOtp e where e.email = :email and e.purpose = :purpose")
    @Transactional
    void deleteByEmailAndPurpose(@Param("email") String email, @Param("purpose") String purpose);

    /** Removes all sign-up and password reset OTPs for an email (used on account deletion). */
    @Modifying
    @Query("delete from EmailOtp e where e.email = :email")
    @Transactional
    void deleteByEmail(@Param("email") String email);
}
