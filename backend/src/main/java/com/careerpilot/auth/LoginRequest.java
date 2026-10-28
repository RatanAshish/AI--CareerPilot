
package com.careerpilot.auth;

public record LoginRequest(
    String email,
    String password
) {
}
