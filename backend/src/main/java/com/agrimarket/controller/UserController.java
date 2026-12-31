package com.agrimarket.controller;

import com.agrimarket.dto.auth.MessageResponse;
import com.agrimarket.security.SecurityUtils;
import com.agrimarket.service.AccountService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
@Tag(name = "Account")
public class UserController {

    private final AccountService accountService;

    public UserController(AccountService accountService) {
        this.accountService = accountService;
    }

    @Operation(summary = "Delete the authenticated buyer or farmer account")
    @DeleteMapping("/me")
    public MessageResponse deleteMe() {
        return accountService.deleteOwnAccount(SecurityUtils.currentUser());
    }
}
