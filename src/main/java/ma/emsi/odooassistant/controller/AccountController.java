package ma.emsi.odooassistant.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import ma.emsi.odooassistant.model.AppUser;
import ma.emsi.odooassistant.repository.AppUserRepository;

@RestController
@RequestMapping("/api/account")
public class AccountController {

    public record ProfileRequest(@NotBlank String nom) {}
    public record PasswordRequest(@NotBlank String ancienMotDePasse,
                                  @NotBlank @Size(min = 8) String nouveauMotDePasse) {}
    public record ProfileResponse(String nom, String email) {}

    private final AppUserRepository repo;
    private final PasswordEncoder encoder;

    public AccountController(AppUserRepository repo, PasswordEncoder encoder) {
        this.repo = repo;
        this.encoder = encoder;
    }

    // Consulter son profil
    @GetMapping
    public ResponseEntity<ProfileResponse> profile(Authentication auth) {
        AppUser u = repo.findByEmail(auth.getName()).orElseThrow();
        return ResponseEntity.ok(new ProfileResponse(u.getNom(), u.getEmail()));
    }

    // Modifier le nom
    @PutMapping("/profile")
    public ResponseEntity<String> updateProfile(Authentication auth, @Valid @RequestBody ProfileRequest r) {
        AppUser u = repo.findByEmail(auth.getName()).orElseThrow();
        u.setNom(r.nom());
        repo.save(u);
        return ResponseEntity.ok("Profil mis à jour");
    }

    // Modifier le mot de passe
    @PutMapping("/password")
    public ResponseEntity<String> updatePassword(Authentication auth, @Valid @RequestBody PasswordRequest r) {
        AppUser u = repo.findByEmail(auth.getName()).orElseThrow();
        if (!encoder.matches(r.ancienMotDePasse(), u.getMotDePasseHash())) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body("Ancien mot de passe incorrect");
        }
        u.setMotDePasseHash(encoder.encode(r.nouveauMotDePasse()));
        repo.save(u);
        return ResponseEntity.ok("Mot de passe mis à jour");
    }
}