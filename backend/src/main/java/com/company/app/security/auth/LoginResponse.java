package com.company.app.security.auth;

import com.company.app.security.CurrentUser;

public record LoginResponse(
        String token,
        String refreshToken,
        String tokenType,
        CurrentUser user
) {
}
