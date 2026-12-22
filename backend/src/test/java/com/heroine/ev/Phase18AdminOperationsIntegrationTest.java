package com.heroine.ev;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.heroine.ev.common.security.SessionAuthFilter;
import com.heroine.ev.crm.CrmDtos;
import com.heroine.ev.dealer.DealerDtos;
import com.heroine.ev.identity.AuthDtos;
import com.heroine.ev.identity.Role;
import com.heroine.ev.identity.RoleRepository;
import com.heroine.ev.identity.User;
import com.heroine.ev.identity.UserRepository;
import com.heroine.ev.notification.NotificationEventRepository;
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

import java.util.UUID;

import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasSize;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "spring.task.scheduling.enabled=false")
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Phase18AdminOperationsIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private UserRepository userRepository;
    @Autowired private RoleRepository roleRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private NotificationEventRepository notificationRepository;

    private User ensureUser(String email, String firstName, String roleCode) {
        return userRepository.findByNormalizedEmail(email.toLowerCase()).orElseGet(() -> {
            Role role = roleRepository.findByCode(roleCode).orElseThrow();
            User u = new User();
            u.setFirstName(firstName);
            u.setLastName("Ops");
            u.setEmail(email);
            u.setNormalizedEmail(email.toLowerCase());
            u.setPasswordHash(passwordEncoder.encode("Ops#Secure2026"));
            u.setStatus("ACTIVE");
            u.setEmailVerified(true);
            u.getRoles().add(role);
            return userRepository.saveAndFlush(u);
        });
    }

    private Cookie login(String email, String remoteAddr) throws Exception {
        Cookie c = mockMvc.perform(post("/api/v1/auth/login")
                        .with(req -> { req.setRemoteAddr(remoteAddr); return req; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AuthDtos.LoginRequest(email, "Ops#Secure2026"))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getCookie(SessionAuthFilter.SESSION_COOKIE);
        assertNotNull(c);
        return c;
    }

    @Test
    void rbacAndFullAdminCrmLifecycleWorkEndToEnd() throws Exception {
        ensureUser("cust.p18@heroine-ev.local", "Cust", "CUSTOMER");
        User dealerOp = ensureUser("dealer.p18@heroine-ev.local", "DealerOp", "DEALER_ADMIN");
        ensureUser("admin.p18@heroine-ev.local", "SysAdmin", "ADMIN");

        Cookie custCookie = login("cust.p18@heroine-ev.local", "10.0.18.1");
        Cookie dealerCookie = login("dealer.p18@heroine-ev.local", "10.0.18.2");
        Cookie adminCookie = login("admin.p18@heroine-ev.local", "10.0.18.3");

        // 1. Unauthenticated -> 401; Customer -> 403
        mockMvc.perform(get("/api/v1/admin/dashboard/summary")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/admin/dashboard/summary").cookie(custCookie)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/admin/leads/paged").cookie(custCookie)).andExpect(status().isForbidden());

        // 2. Create inquiry lead
        var inquiry = new CrmDtos.CreateInquiryRequest(
                "Fleet Inquiry", "Vikram Desai", "vikram.p18@heroine-ev.local",
                "9876543219", "Mumbai", "Interested in 3 Pulse S units for studio fleet."
        );
        MvcResult inqRes = mockMvc.perform(post("/api/v1/inquiries")
                        .with(req -> { req.setRemoteAddr("10.0.18.4"); return req; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(inquiry)))
                .andExpect(status().isCreated())
                .andReturn();
        String leadId = objectMapper.readTree(inqRes.getResponse().getContentAsString())
                .path("data").path("leadId").asText();

        // 3. Central ADMIN can search/paginate unassigned inquiry leads, assign to dealerOp, add note, update status to FOLLOW_UP
        mockMvc.perform(get("/api/v1/admin/leads/paged?q=vikram&page=0&size=10").cookie(adminCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items", hasSize(greaterThanOrEqualTo(1))));

        mockMvc.perform(patch("/api/v1/admin/leads/" + leadId + "/assign")
                        .cookie(adminCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CrmDtos.AssignLeadRequest(dealerOp.getId()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.assignedToUserId").value(dealerOp.getId().toString()));

        mockMvc.perform(post("/api/v1/admin/leads/" + leadId + "/notes")
                        .cookie(adminCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CrmDtos.CreateLeadNoteRequest("CALL", "Spoke with Vikram; requested Bandra studio visit."))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.noteType").value("CALL"));

        mockMvc.perform(patch("/api/v1/admin/leads/" + leadId + "/status")
                        .cookie(adminCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new CrmDtos.UpdateLeadStatusRequest("FOLLOW_UP"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("FOLLOW_UP"));

        // 4. DEALER_ADMIN is denied ADMIN-only endpoints (403)
        mockMvc.perform(get("/api/v1/admin/audit-logs/paged").cookie(dealerCookie)).andExpect(status().isForbidden());
        mockMvc.perform(post("/api/v1/admin/reservations/expire-overdue")
                        .cookie(dealerCookie)
                        .header("X-Requested-With", "HEROINE-EV"))
                .andExpect(status().isForbidden());

        // 5. ADMIN rejects non-Odisha dealer creation and can create/update/deactivate verified Odisha dealer
        var nonOdishaDealer = new DealerDtos.CreateDealerRequest(
                "pune-koregaon", "HEROINE Studio Pune (Demo)", "Pune",
                "Lane 7, Koregaon Park, Pune 411001", "020-4110-0401", "10:00 AM - 8:00 PM", false
        );
        mockMvc.perform(post("/api/v1/admin/dealers")
                        .cookie(adminCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(nonOdishaDealer)))
                .andExpect(status().isBadRequest());

        var newDealer = new DealerDtos.CreateDealerRequest(
                "cuttack-linkroad", "HEROINE Studio Cuttack", "Cuttack",
                "Link Road, Cuttack, Odisha 753012", "0671-231-0401", "10:00 AM - 8:00 PM", false
        );
        MvcResult dRes = mockMvc.perform(post("/api/v1/admin/dealers")
                        .cookie(adminCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(newDealer)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.slug").value("cuttack-linkroad"))
                .andReturn();
        String dealerId = objectMapper.readTree(dRes.getResponse().getContentAsString())
                .path("data").path("id").asText();

        mockMvc.perform(put("/api/v1/admin/dealers/" + dealerId)
                        .cookie(adminCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new DealerDtos.UpdateDealerRequest(
                                "HEROINE Studio Cuttack Flagship", "Cuttack",
                                "Link Road, Cuttack, Odisha 753012", "0671-231-0401",
                                "10:00 AM - 8:30 PM", true, true))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.flagship").value(true));

        mockMvc.perform(patch("/api/v1/admin/dealers/" + dealerId + "/status")
                        .cookie(adminCookie)
                        .header("X-Requested-With", "HEROINE-EV")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new DealerDtos.UpdateDealerStatusRequest(false))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.active").value(false));

        UUID notifId = notificationRepository.findTop50ByOrderByCreatedAtDesc().get(0).getId();
        mockMvc.perform(post("/api/v1/admin/notifications/" + notifId + "/retry")
                        .cookie(adminCookie)
                        .header("X-Requested-With", "HEROINE-EV"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.attemptCount").value(0))
                .andExpect(jsonPath("$.data.status").value("PENDING"));

        mockMvc.perform(get("/api/v1/admin/dashboard/summary").cookie(adminCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalLeads", greaterThanOrEqualTo(1)));

        mockMvc.perform(get("/api/v1/admin/audit-logs/paged?page=0&size=10").cookie(adminCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items", hasSize(greaterThanOrEqualTo(1))));
    }
}
