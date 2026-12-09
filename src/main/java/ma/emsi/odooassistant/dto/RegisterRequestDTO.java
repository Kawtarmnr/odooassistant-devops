package ma.emsi.odooassistant.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record RegisterRequestDTO(
        @NotBlank String nom,
        @Email @NotBlank String email,
        @NotBlank String motDePasse) {
}
