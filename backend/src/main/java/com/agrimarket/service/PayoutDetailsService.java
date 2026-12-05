package com.agrimarket.service;

import com.agrimarket.dto.farmer.PayoutDetailsRequest;
import com.agrimarket.dto.farmer.PayoutDetailsResponse;
import com.agrimarket.entity.User;
import com.agrimarket.exception.BadRequestException;
import com.agrimarket.exception.ResourceNotFoundException;
import com.agrimarket.enums.Role;
import com.agrimarket.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
public class PayoutDetailsService {

    private static final String UPI_PATTERN = "^[A-Za-z0-9._-]{2,256}@[A-Za-z0-9.-]{2,64}$";
    private static final String IFSC_PATTERN = "^[A-Z]{4}0[A-Z0-9]{6}$";
    private static final String ACCOUNT_PATTERN = "^\\d{6,24}$";

    private final UserRepository userRepository;

    public PayoutDetailsService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public PayoutDetailsResponse get(Long farmerId) {
        return toResponse(findFarmer(farmerId));
    }

    @Transactional
    public PayoutDetailsResponse update(Long farmerId, PayoutDetailsRequest request) {
        User farmer = findFarmer(farmerId);
        String accountName = trimToNull(request.payoutAccountName());
        String upiId = trimToNull(request.payoutUpiId());
        String bankName = trimToNull(request.payoutBankName());
        String accountNumber = trimToNull(request.payoutAccountNumber());
        String ifscCode = trimToNull(request.payoutIfscCode());
        boolean hasBankDetail = bankName != null || accountNumber != null || ifscCode != null;

        if (upiId == null && !hasBankDetail) {
            throw new BadRequestException("PAYOUT_METHOD_REQUIRED",
                    "Provide a valid UPI ID or complete bank account details.");
        }
        if (upiId != null && !upiId.matches(UPI_PATTERN)) {
            throw new BadRequestException("INVALID_UPI_ID", "Enter a valid UPI ID.");
        }
        if (hasBankDetail && (accountName == null || bankName == null || accountNumber == null || ifscCode == null)) {
            throw new BadRequestException("INCOMPLETE_BANK_DETAILS",
                    "Bank name, account holder, account number and IFSC code are required together.");
        }
        if (accountNumber != null && !accountNumber.matches(ACCOUNT_PATTERN)) {
            throw new BadRequestException("INVALID_ACCOUNT_NUMBER", "Enter a valid bank account number.");
        }
        if (ifscCode != null) {
            ifscCode = ifscCode.toUpperCase(Locale.ROOT);
            if (!ifscCode.matches(IFSC_PATTERN)) {
                throw new BadRequestException("INVALID_IFSC", "Enter a valid IFSC code.");
            }
        }

        farmer.setPayoutAccountName(accountName);
        farmer.setPayoutUpiId(upiId);
        farmer.setPayoutBankName(bankName);
        farmer.setPayoutAccountNumber(accountNumber);
        farmer.setPayoutIfscCode(ifscCode);
        return toResponse(farmerRepository.save(farmer));
    }

    private User findFarmer(Long farmerId) {
        return userRepository.findById(farmerId)
                .filter(user -> user.getRole() == Role.FARMER)
                .orElseThrow(() -> new ResourceNotFoundException("FARMER_NOT_FOUND", "Farmer not found."));
    }

    private static PayoutDetailsResponse toResponse(User farmer) {
        return new PayoutDetailsResponse(
                farmer.getPayoutAccountName(),
                farmer.getPayoutUpiId(),
                farmer.getPayoutBankName(),
                farmer.getPayoutAccountNumber(),
                farmer.getPayoutIfscCode());
    }

    private static String trimToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
