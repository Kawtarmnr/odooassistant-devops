package ma.emsi.odooassistant.service;

import java.util.List;

import ma.emsi.odooassistant.dto.admin.AdminUserDTO;
import ma.emsi.odooassistant.dto.admin.UserOdooLinkUpdateDTO;
import ma.emsi.odooassistant.dto.admin.UserRoleUpdateDTO;

public interface AdminUserService {

    List<AdminUserDTO> list();

    AdminUserDTO updateRole(Long id, UserRoleUpdateDTO request, String currentEmail);

    AdminUserDTO updateOdooUser(Long id, UserOdooLinkUpdateDTO request);
}
