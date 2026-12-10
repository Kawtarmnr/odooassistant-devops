package ma.emsi.odooassistant.service.impl;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import ma.emsi.odooassistant.dto.admin.AdminUserDTO;
import ma.emsi.odooassistant.dto.admin.UserOdooLinkUpdateDTO;
import ma.emsi.odooassistant.dto.admin.UserRoleUpdateDTO;
import ma.emsi.odooassistant.entity.Role;
import ma.emsi.odooassistant.entity.UserEntity;
import ma.emsi.odooassistant.mapper.UserMapper;
import ma.emsi.odooassistant.repository.UserRepository;
import ma.emsi.odooassistant.service.AdminUserService;

@Service
public class AdminUserServiceImpl implements AdminUserService {

    private final UserRepository repository;
    private final UserMapper mapper;

    public AdminUserServiceImpl(UserRepository repository, UserMapper mapper) {
        this.repository = repository;
        this.mapper = mapper;
    }

    @Override
    @Transactional(readOnly = true)
    public List<AdminUserDTO> list() {
        return mapper.toAdminDtoList(repository.findAllByOrderByIdAsc());
    }

    @Override
    @Transactional
    public AdminUserDTO updateRole(Long id, UserRoleUpdateDTO request, String currentEmail) {
        UserEntity entity = find(id);
        if (entity.getRole() == Role.ADMIN && request.role() != Role.ADMIN
                && entity.getEmail().equals(currentEmail)
                && repository.countByRole(Role.ADMIN) <= 1) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Impossible de retirer le dernier administrateur.");
        }
        entity.setRole(request.role());
        return mapper.toAdminDto(repository.save(entity));
    }

    @Override
    @Transactional
    public AdminUserDTO updateOdooUser(Long id, UserOdooLinkUpdateDTO request) {
        UserEntity entity = find(id);
        entity.setOdooUserId(request.odooUserId());
        return mapper.toAdminDto(repository.save(entity));
    }

    private UserEntity find(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Utilisateur introuvable."));
    }
}
