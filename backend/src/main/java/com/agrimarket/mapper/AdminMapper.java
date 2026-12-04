package com.agrimarket.mapper;

import com.agrimarket.dto.admin.AdminUserResponse;
import com.agrimarket.entity.User;

public final class AdminMapper {

    private AdminMapper() {
    }

    public static AdminUserResponse toResponse(User user, Long productCount, Long orderCount) {
        return new AdminUserResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getPhone(),
                user.getRole(),
                user.getStatus(),
                user.getFarmName(),
                user.getFarmAddress(),
                user.getCity(),
                user.getState(),
                user.getCreatedAt(),
                productCount,
                orderCount);
    }
}
