package ma.emsi.odooassistant.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import ma.emsi.odooassistant.model.AppUser;
import ma.emsi.odooassistant.repository.AppUserRepository;
import ma.emsi.odooassistant.security.JwtService;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    public record RegisterRequest(@NotBlank String nom, @Email @NotBlank String email, @NotBlank String motDePasse) {}
    public record LoginRequest(@Email @NotBlank String email, @NotBlank String motDePasse) {}
    public record TokenResponse(String token) {}

    private final AppUserRepository repo;
    private final PasswordEncoder encoder;
    private final AuthenticationManager authManager;
    private final JwtService jwt;

    public AuthController(AppUserRepository repo, PasswordEncoder encoder,
                          AuthenticationManager authManager, JwtService jwt) {
        this.repo = repo;
        this.encoder = encoder;
        this.authManager = authManager;
        this.jwt = jwt;
    }

    // CU1 : créer un compte
    @PostMapping("/register")
    public ResponseEntity<String> register(@Valid @RequestBody RegisterRequest r) {
        if (repo.existsByEmail(r.email())) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body("Email déjà utilisé");
        }
        AppUser u = new AppUser();
        u.setNom(r.nom());
        u.setEmail(r.email());
        u.setMotDePasseHash(encoder.encode(r.motDePasse()));
        repo.save(u);
        return ResponseEntity.status(HttpStatus.CREATED).body("Compte créé");
    }

    // CU2 : s'authentifier
    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest r) {
        try {
            authManager.authenticate(new UsernamePasswordAuthenticationToken(r.email(), r.motDePasse()));
        } catch (AuthenticationException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body("Identifiants incorrects");
        }
        return ResponseEntity.ok(new TokenResponse(jwt.generateToken(r.email())));
    }
}