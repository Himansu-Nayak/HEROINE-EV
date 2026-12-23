package com.heroine.ev;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.heroine.ev.common.security.TokenHashUtil;
import com.heroine.ev.erp.DemoWorkspaceService;
import com.heroine.ev.identity.*;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Set;
import java.util.UUID;

import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class UserManagementAndDemoIsolationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private AuthSessionRepository sessionRepository;
    @Autowired private UserInvitationRepository invitationRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    private Cookie createSessionCookie(User user) {
        String raw = TokenHashUtil.generateSecureToken();
        AuthSession session = new AuthSession();
        session.setUser(user);
        session.setTokenHash(TokenHashUtil.sha256Hex(raw));
        session.setExpiresAt(Instant.now().plus(1, ChronoUnit.HOURS));
        sessionRepository.save(session);
        return new Cookie("HEROINE_SESSION", raw);
    }

    private User createTestUser(String email, String roleCode, boolean demo) {
        return userRepository.findWithRolesByNormalizedEmail(email.toLowerCase()).orElseGet(() -> {
            Role role = roleRepository.findByCode(roleCode).orElseThrow();
            User u = new User();
            u.setFirstName("Test");
            u.setLastName(roleCode);
            u.setEmail(email);
            u.setNormalizedEmail(email.toLowerCase());
            u.setPasswordHash(passwordEncoder.encode("StrongPass!2026"));
            u.setStatus("ACTIVE");
            u.setEmailVerified(true);
            u.setDemo(demo);
            u.setRoles(Set.of(role));
            return userRepository.save(u);
        });
    }

    @Test
    void bootstrapOwnerIsOneTimeOnlyAndOwnerCanManageUsers() throws Exception {
        // Ensure clean state for bootstrap test if no non-demo OWNER exists yet
        if (userRepository.countNonDemoByRoleCode("OWNER") == 0) {
            String bootstrapPayload = """
                {
                  "firstName": "Founder",
                  "lastName": "Owner",
                  "email": "founder.owner@heroineev.com",
                  "phone": "+919000000099",
                  "password": "OwnerStrong!Password2026"
                }
                """;
            mockMvc.perform(post("/api/v1/auth/bootstrap-owner")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(bootstrapPayload))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.roles[0]").value("OWNER"));

            // Second bootstrap must fail with 409 Conflict
            mockMvc.perform(post("/api/v1/auth/bootstrap-owner")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(bootstrapPayload))
                    .andExpect(status().isConflict());
        }

        User owner = createTestUser("owner.rbac@heroineev.com", "OWNER", false);
        Cookie ownerCookie = createSessionCookie(owner);

        // OWNER can list users and roles
        mockMvc.perform(get("/api/v1/admin/users").cookie(ownerCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        mockMvc.perform(get("/api/v1/admin/roles").cookie(ownerCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }

    @Test
    void ordinaryAdminCannotGrantOwnerAndLastOwnerIsProtected() throws Exception {
        User owner = createTestUser("owner.last@heroineev.com", "OWNER", false);
        User admin = createTestUser("admin.ordinary@heroineev.com", "ADMIN", false);
        Cookie adminCookie = createSessionCookie(admin);
        Cookie ownerCookie = createSessionCookie(owner);

        // Ordinary ADMIN cannot invite an OWNER
        String inviteOwner = """
            {
              "firstName": "Bad",
              "lastName": "Actor",
              "email": "bad.owner@heroineev.com",
              "roleCodes": ["OWNER"]
            }
            """;
        mockMvc.perform(post("/api/v1/admin/users/invitations")
                        .cookie(adminCookie)
                        .header("X-Requested-With", "XMLHttpRequest")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(inviteOwner))
                .andExpect(status().isForbidden());

        // Ordinary ADMIN can invite operational STAFF
        String inviteStaff = """
            {
              "firstName": "Odisha",
              "lastName": "Staff",
              "email": "odisha.staff@heroineev.com",
              "roleCodes": ["STAFF"]
            }
            """;
        MvcResult res = mockMvc.perform(post("/api/v1/admin/users/invitations")
                        .cookie(adminCookie)
                        .header("X-Requested-With", "XMLHttpRequest")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(inviteStaff))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.status").value("INVITED"))
                .andReturn();

        String createdId = objectMapper.readTree(res.getResponse().getContentAsString())
                .path("data").path("id").asText();

        // Issue a known test token for accept-invitation verification
        User invited = userRepository.findById(UUID.fromString(createdId)).orElseThrow();
        String rawToken = TokenHashUtil.generateSecureToken();
        UserInvitation inv = new UserInvitation();
        inv.setUser(invited);
        inv.setTokenHash(TokenHashUtil.sha256Hex(rawToken));
        inv.setExpiresAt(Instant.now().plus(1, ChronoUnit.HOURS));
        invitationRepository.save(inv);

        // Accept invitation activates account
        mockMvc.perform(post("/api/v1/auth/accept-invitation")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"" + rawToken + "\",\"password\":\"StaffPass!2026\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("ACTIVE"))
                .andExpect(jsonPath("$.data.emailVerified").value(true));

        // Replay of single-use invitation token fails
        mockMvc.perform(post("/api/v1/auth/accept-invitation")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"" + rawToken + "\",\"password\":\"StaffPass!2026\"}"))
                .andExpect(status().isBadRequest());

        // OWNER cannot disable own account
        mockMvc.perform(patch("/api/v1/admin/users/" + owner.getId() + "/status")
                        .cookie(ownerCookie)
                        .header("X-Requested-With", "XMLHttpRequest")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"DISABLED\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void demoUsersAreStrictlyIsolatedFromRealProductionData() throws Exception {
        User demoFinance = createTestUser("demo.finance.test@heroineev.com", "FINANCE_ACCOUNTANT", true);
        User demoAdmin = createTestUser("demo.admin.test@heroineev.com", "ADMIN", true);

        Cookie finCookie = createSessionCookie(demoFinance);
        Cookie admCookie = createSessionCookie(demoAdmin);

        // Demo finance receives clearly labeled synthetic demo data
        mockMvc.perform(get("/api/v1/erp/accounting/accounts").cookie(finCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value(DemoWorkspaceService.DEMO_BANNER))
                .andExpect(jsonPath("$.data[0].name", containsString("DEMO")));

        // Demo admin cannot invite real users
        mockMvc.perform(post("/api/v1/admin/users/invitations")
                        .cookie(admCookie)
                        .header("X-Requested-With", "XMLHttpRequest")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"firstName\":\"X\",\"lastName\":\"Y\",\"email\":\"x@y.com\",\"roleCodes\":[\"STAFF\"]}"))
                .andExpect(status().isForbidden());

        // Demo admin sees synthetic dashboard summary
        mockMvc.perform(get("/api/v1/admin/dashboard/summary").cookie(admCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value(DemoWorkspaceService.DEMO_BANNER));
    }
}
