package ma.emsi.odooassistant.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

import ma.emsi.odooassistant.dto.ProfileUpdateDTO;
import ma.emsi.odooassistant.dto.RegisterRequestDTO;
import ma.emsi.odooassistant.dto.UserDTO;
import ma.emsi.odooassistant.entity.UserEntity;

@Mapper(componentModel = "spring")
public interface UserMapper {

    UserDTO toDto(UserEntity entity);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "motDePasseHash", ignore = true)
    @Mapping(target = "role", ignore = true)
    @Mapping(target = "odooUserId", ignore = true)
    UserEntity toEntity(UserDTO dto);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "motDePasseHash", ignore = true)
    @Mapping(target = "role", ignore = true)
    @Mapping(target = "odooUserId", ignore = true)
    UserEntity toEntity(RegisterRequestDTO request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "email", ignore = true)
    @Mapping(target = "motDePasseHash", ignore = true)
    @Mapping(target = "role", ignore = true)
    @Mapping(target = "odooUserId", ignore = true)
    void updateEntity(ProfileUpdateDTO request, @MappingTarget UserEntity entity);
}
