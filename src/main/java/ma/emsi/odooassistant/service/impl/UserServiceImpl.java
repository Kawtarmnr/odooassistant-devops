package ma.emsi.odooassistant.service.impl;

import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import ma.emsi.odooassistant.dto.LoginRequestDTO;
import ma.emsi.odooassistant.dto.PasswordChangeDTO;
import ma.emsi.odooassistant.dto.ProfileDTO;
import ma.emsi.odooassistant.dto.ProfileUpdateDTO;
import ma.emsi.odooassistant.dto.RegisterRequestDTO;
import ma.emsi.odooassistant.dto.ResetPasswordDTO;
import ma.emsi.odooassistant.dto.TokenResponseDTO;
import ma.emsi.odooassistant.dto.UserDTO;
import ma.emsi.odooassistant.entity.UserEntity;
import ma.emsi.odooassistant.mapper.UserMapper;
import ma.emsi.odooassistant.repository.UserRepository;
import ma.emsi.odooassistant.security.JwtService;
import ma.emsi.odooassistant.service.UserService;

@Service
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public UserServiceImpl(UserRepository userRepository,
                           UserMapper userMapper,
                           PasswordEncoder passwordEncoder,
                           AuthenticationManager authenticationManager,
                           JwtService jwtService) {
        this.userRepository = userRepository;
        this.userMapper = userMapper;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
    }

    @Override
    @Transactional
    public UserDTO register(RegisterRequestDTO request) {
        if (userRepository.existsByEmail(request.email())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email déjà utilisé");
        }
        UserEntity entity = userMapper.toEntity(request);
        entity.setMotDePasseHash(passwordEncoder.encode(request.motDePasse()));
        return userMapper.toDto(userRepository.save(entity));
    }

    @Override
    public TokenResponseDTO login(LoginRequestDTO request) {
        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.email(), request.motDePasse()));
        } catch (AuthenticationException e) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Identifiants incorrects");
        }
        return new TokenResponseDTO(jwtService.generateToken(request.email()));
    }

    @Override
    @Transactional(readOnly = true)
    public ProfileDTO getProfile(String email) {
        UserEntity entity = findUserByEmail(email);
        return new ProfileDTO(entity.getNom(), entity.getEmail());
    }

    @Override
    @Transactional
    public ProfileDTO updateProfile(String email, ProfileUpdateDTO request) {
        UserEntity entity = findUserByEmail(email);
        userMapper.updateEntity(request, entity);
        UserEntity saved = userRepository.save(entity);
        return new ProfileDTO(saved.getNom(), saved.getEmail());
    }

    @Override
    @Transactional
    public void changePassword(String email, PasswordChangeDTO request) {
        UserEntity entity = findUserByEmail(email);
        if (!passwordEncoder.matches(request.ancienMotDePasse(), entity.getMotDePasseHash())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ancien mot de passe incorrect");
        }
        entity.setMotDePasseHash(passwordEncoder.encode(request.nouveauMotDePasse()));
        userRepository.save(entity);
    }

    @Override
    @Transactional
    public void resetPassword(ResetPasswordDTO request) {
        // Version simple pour un projet de formation : le mot de passe est réinitialisé
        // directement. En production, il faudrait générer un token à usage unique
        // envoyé par email et le vérifier avant d'autoriser le changement.
        if (request.nouveauMotDePasse() == null || request.nouveauMotDePasse().length() < 8) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Le mot de passe doit contenir au moins 8 caractères");
        }
        UserEntity entity = findUserByEmail(request.email());
        entity.setMotDePasseHash(passwordEncoder.encode(request.nouveauMotDePasse()));
        userRepository.save(entity);
    }

    private UserEntity findUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Utilisateur introuvable"));
    }
}
