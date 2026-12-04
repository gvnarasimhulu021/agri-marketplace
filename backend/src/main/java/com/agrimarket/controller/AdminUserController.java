package com.agrimarket.controller;

import com.agrimarket.dto.admin.AdminUpdateUserRequest;
import com.agrimarket.dto.admin.AdminUserResponse;
import com.agrimarket.dto.admin.UserStatusRequest;
import com.agrimarket.dto.common.PageResponse;
import com.agrimarket.enums.AccountStatus;
import com.agrimarket.enums.Role;
import com.agrimarket.security.SecurityUtils;
import com.agrimarket.service.AdminService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/users")
@Tag(name = "Admin users")
@Validated
public class AdminUserController {

    private final AdminService adminService;

    public AdminUserController(AdminService adminService) {
        this.adminService = adminService;
    }

    @Operation(summary = "List users with role/status filters")
    @GetMapping
    public PageResponse<AdminUserResponse> list(
            @RequestParam(required = false) Role role,
            @RequestParam(required = false) AccountStatus status,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "12") @Min(1) @Max(60) int size) {
        return adminService.searchUsers(role, status, q, page, size);
    }

    @Operation(summary = "User detail with product/order counts")
    @GetMapping("/{id}")
    public AdminUserResponse get(@PathVariable Long id) {
        return adminService.getUser(id);
    }

    @Operation(summary = "Approve a pending farmer or block/unblock an account")
    @PatchMapping("/{id}/status")
    public AdminUserResponse updateStatus(@PathVariable Long id,
                                          @Valid @RequestBody UserStatusRequest request) {
        return adminService.updateUserStatus(SecurityUtils.currentUserId(), id, request);
    }

    @Operation(summary = "Edit profile fields")
    @PatchMapping("/{id}")
    public AdminUserResponse update(@PathVariable Long id,
                                    @Valid @RequestBody AdminUpdateUserRequest request) {
        return adminService.updateUser(id, request);
    }

    @Operation(summary = "Block an account (never hard-deleted)")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        adminService.blockUser(SecurityUtils.currentUserId(), id);
        return ResponseEntity.noContent().build();
    }
}
