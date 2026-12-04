package com.agrimarket.security;

import com.agrimarket.entity.User;
import com.agrimarket.enums.AccountStatus;
import com.agrimarket.enums.Role;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;

/**
 * Authenticated principal. Only non-sensitive fields are kept here;
 * the password hash is needed by DaoAuthenticationProvider during login.
 */
public record UserPrincipal(Long id, String email, String password, Role role, AccountStatus status)
        implements UserDetails {

    public static UserPrincipal from(User user) {
        return new UserPrincipal(
                user.getId(),
                user.getEmail(),
                user.getPasswordHash(),
                user.getRole(),
                user.getStatus());
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + role.name()));
    }

    @Override
    public String getPassword() {
        return password;
    }

    @Override
    public String getUsername() {
        return email;
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return true;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    /**
     * Always true on purpose: account status is enforced explicitly in
     * AuthService (distinct 403 codes) and in JwtAuthenticationFilter
     * (per-request re-check so blocking takes effect immediately).
     */
    @Override
    public boolean isEnabled() {
        return true;
    }
}
