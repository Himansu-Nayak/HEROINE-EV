package com.heroine.ev;

import com.heroine.ev.common.security.SessionAuthFilter;
import com.heroine.ev.crm.CrmLead;
import com.heroine.ev.crm.CrmLeadRepository;
import com.heroine.ev.dealer.Dealer;
import com.heroine.ev.dealer.DealerRepository;
import com.heroine.ev.dealer.DealerUser;
import com.heroine.ev.dealer.DealerUserRepository;
import com.heroine.ev.identity.AuthDtos;
import com.heroine.ev.identity.Role;
import com.heroine.ev.identity.RoleRepository;
import com.heroine.ev.identity.User;
import com.heroine.ev.identity.UserRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.UUID;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class DealerLeadScopeTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private DealerRepository dealerRepository;
    @Autowired private DealerUserRepository dealerUserRepository;
    @Autowired private CrmLeadRepository leadRepository;

    private Cookie seedAndLogin(String email, String roleCode, String ip) throws Exception {
        User u = userRepository.findByNormalizedEmail(email).orElseGet(() -> {
            Role role = roleRepository.findByCode(roleCode).orElseThrow();
            User nu = new User();
            nu.setFirstName("Lead");
            nu.setLastName("Tester");
            nu.setEmail(email);
            nu.setNormalizedEmail(email);
            nu.setPasswordHash(passwordEncoder.encode("Odisha#Lead2026"));
            nu.setStatus("ACTIVE");
            nu.setEmailVerified(true);
            nu.getRoles().add(role);
            return userRepository.saveAndFlush(nu);
        });
        Cookie cookie = mockMvc.perform(post("/api/v1/auth/login")
                        .with(req -> { req.setRemoteAddr(ip); return req; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AuthDtos.LoginRequest(u.getEmail(), "Odisha#Lead2026"))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getCookie(SessionAuthFilter.SESSION_COOKIE);
        assertNotNull(cookie);
        return cookie;
    }

    private Dealer createDealer(String slug, String name) {
        return dealerRepository.findBySlugAndActiveTrue(slug).orElseGet(() -> {
            Dealer d = new Dealer();
            d.setSlug(slug);
            d.setName(name);
            d.setCity("Bhubaneswar");
            d.setAddress("Plot 1, Patia, Bhubaneswar 751024");
            d.setPhone("9876500001");
            d.setOperatingHours("10:00 AM - 7:00 PM");
            d.setActive(true);
            return dealerRepository.saveAndFlush(d);
        });
    }

    private CrmLead createLead(UUID dealerId, String email) {
        CrmLead lead = new CrmLead();
        lead.setDealerId(dealerId);
        lead.setSource("WEBSITE");
        lead.setTopic("Test Ride Inquiry");
        lead.setFullName("Customer " + email);
        lead.setEmail(email);
        lead.setCity("Bhubaneswar");
        lead.setStatus("NEW");
        return leadRepository.saveAndFlush(lead);
    }

    @Test
    void dealerAdminIsStrictlyScopedToAssignedDealerLeadsWhileCentralAdminSeesAll() throws Exception {
        Dealer dealerA = createDealer("scope-dealer-a", "Scope Dealer A");
        Dealer dealerB = createDealer("scope-dealer-b", "Scope Dealer B");

        Cookie dealerAdminCookie = seedAndLogin("dealer.scope.a@heroine-ev.local", "DEALER_ADMIN", "10.60.0.1");
        User dealerAdminUser = userRepository.findByNormalizedEmail("dealer.scope.a@heroine-ev.local").orElseThrow();
        if (dealerUserRepository.findActiveDealerIdsByUserId(dealerAdminUser.getId()).isEmpty()) {
            DealerUser du = new DealerUser();
            du.setDealerId(dealerA.getId());
            du.setUserId(dealerAdminUser.getId());
            du.setDealerRole("DEALER_ADMIN");
            du.setActive(true);
            dealerUserRepository.saveAndFlush(du);
        }

        Cookie centralAdminCookie = seedAndLogin("central.scope.admin@heroine-ev.local", "ADMIN", "10.60.0.2");

        CrmLead leadA = createLead(dealerA.getId(), "lead.a@example.com");
        CrmLead leadB = createLead(dealerB.getId(), "lead.b@example.com");
        CrmLead leadUnassigned = createLead(null, "lead.unassigned@example.com");

        // Dealer A admin sees leadA, does not see leadB or unassigned
        mockMvc.perform(get("/api/v1/admin/leads").cookie(dealerAdminCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].id", hasItem(leadA.getId().toString())))
                .andExpect(jsonPath("$.data[*].id", not(hasItem(leadB.getId().toString()))))
                .andExpect(jsonPath("$.data[*].id", not(hasItem(leadUnassigned.getId().toString()))));

        // Dealer A admin can read and update leadA
        mockMvc.perform(get("/api/v1/admin/leads/" + leadA.getId()).cookie(dealerAdminCookie))
                .andExpect(status().isOk());

        mockMvc.perform(patch("/api/v1/admin/leads/" + leadA.getId() + "/status")
                        .cookie(dealerAdminCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"CONTACTED\"}"))
                .andExpect(status().isOk());

        // Dealer A admin is forbidden from reading or mutating leadB or unassigned lead
        mockMvc.perform(get("/api/v1/admin/leads/" + leadB.getId()).cookie(dealerAdminCookie))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/admin/leads/" + leadUnassigned.getId()).cookie(dealerAdminCookie))
                .andExpect(status().isForbidden());
        mockMvc.perform(patch("/api/v1/admin/leads/" + leadB.getId() + "/status")
                        .cookie(dealerAdminCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"CONTACTED\"}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/v1/admin/leads/" + leadB.getId() + "/notes")
                        .cookie(dealerAdminCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"noteType\":\"NOTE\",\"content\":\"Unauthorized note\"}"))
                .andExpect(status().isForbidden());

        // Central ADMIN sees all three
        mockMvc.perform(get("/api/v1/admin/leads").cookie(centralAdminCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[*].id", hasItem(leadA.getId().toString())))
                .andExpect(jsonPath("$.data[*].id", hasItem(leadB.getId().toString())))
                .andExpect(jsonPath("$.data[*].id", hasItem(leadUnassigned.getId().toString())));
    }
}
