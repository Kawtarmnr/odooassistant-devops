package ma.emsi.odooassistant.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ResetPasswordDTO(
        @Email @NotBlank String email,
        @NotBlank @Size(min = 8) String nouveauMotDePasse) {
}
