package com.heroine.ev.customer;

import com.heroine.ev.common.audit.AuditService;
import com.heroine.ev.common.exception.ResourceNotFoundException;
import com.heroine.ev.common.exception.UnauthorizedException;
import com.heroine.ev.common.security.HeroinePrincipal;
import com.heroine.ev.common.security.PasswordPolicyValidator;
import com.heroine.ev.identity.AuthSessionRepository;
import com.heroine.ev.identity.User;
import com.heroine.ev.identity.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

@Service
public class AccountService {

    private final UserRepository userRepository;
    private final CustomerRepository customerRepository;
    private final AuthSessionRepository sessionRepository;
    private final PasswordEncoder passwordEncoder;
    private final PasswordPolicyValidator passwordPolicyValidator;
    private final AuditService auditService;

    public AccountService(
            UserRepository userRepository,
            CustomerRepository customerRepository,
            AuthSessionRepository sessionRepository,
            PasswordEncoder passwordEncoder,
            PasswordPolicyValidator passwordPolicyValidator,
            AuditService auditService
    ) {
        this.userRepository = userRepository;
        this.customerRepository = customerRepository;
        this.sessionRepository = sessionRepository;
        this.passwordEncoder = passwordEncoder;
        this.passwordPolicyValidator = passwordPolicyValidator;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public AccountDtos.ProfileView getProfile(HeroinePrincipal principal) {
        User user = userRepository.findById(principal.userId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        Customer customer = customerRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Customer profile not found"));

        return toProfileView(user, customer);
    }

    @Transactional
    public AccountDtos.ProfileView updateProfile(
            HeroinePrincipal principal,
            AccountDtos.UpdateProfileRequest req
    ) {
        User user = userRepository.findById(principal.userId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        Customer customer = customerRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Customer profile not found"));

        user.setFirstName(req.firstName().trim());
        user.setLastName(req.lastName().trim());
        if (req.phone() != null) {
            user.setPhone(req.phone().isBlank() ? null : req.phone().trim());
        }
        customer.setFullName((user.getFirstName() + " " + user.getLastName()).trim());
        if (req.preferredCity() != null) {
            customer.setPreferredCity(req.preferredCity().isBlank() ? null : req.preferredCity().trim());
        }

        userRepository.save(user);
        customerRepository.save(customer);
        auditService.log(user.getId(), "PROFILE_UPDATED", "CUSTOMER", customer.getId().toString(),
                "Customer profile updated");

        return toProfileView(user, customer);
    }

    @Transactional
    public void changePassword(HeroinePrincipal principal, AccountDtos.ChangePasswordRequest req) {
        User user = userRepository.findById(principal.userId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (user.getPasswordHash() == null || !passwordEncoder.matches(req.currentPassword(), user.getPasswordHash())) {
            throw new UnauthorizedException("Current password is incorrect");
        }

        passwordPolicyValidator.validate(req.newPassword());
        Instant now = Instant.now();
        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        user.setPasswordChangedAt(now);
        userRepository.save(user);

        sessionRepository.revokeAllForUser(user.getId(), now);
        auditService.log(user.getId(), "PASSWORD_CHANGED", "USER", user.getId().toString(),
                "Password changed and all sessions revoked");
    }

    private AccountDtos.ProfileView toProfileView(User user, Customer customer) {
        return new AccountDtos.ProfileView(
                user.getId(),
                customer.getId(),
                user.getFirstName(),
                user.getLastName(),
                customer.getFullName(),
                user.getEmail(),
                user.getPhone(),
                customer.getPreferredCity(),
                user.getStatus(),
                user.isEmailVerified()
        );
    }
}
