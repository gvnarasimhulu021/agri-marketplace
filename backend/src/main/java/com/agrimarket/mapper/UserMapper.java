package com.agrimarket.mapper;

import com.agrimarket.dto.auth.UserSummary;
import com.agrimarket.entity.User;

public final class UserMapper {

    private UserMapper() {
    }

    public static UserSummary toSummary(User user) {
        return new UserSummary(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getPhone(),
                user.getRole(),
                user.getStatus(),
                user.getFarmName(),
                user.getCity(),
                user.getState());
    }
}
