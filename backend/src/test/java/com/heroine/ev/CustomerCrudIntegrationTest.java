package com.heroine.ev;

import com.heroine.ev.customer.Customer;
import com.heroine.ev.customer.CustomerRepository;
import com.heroine.ev.identity.User;
import com.heroine.ev.identity.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest
@ActiveProfiles("test")
class CustomerCrudIntegrationTest {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CustomerRepository customerRepository;

    @Test
    void crudLifecycleCreatesReadsUpdatesAndDeletesOnlyTestRecord() {
        String testEmail = "crud-test@heroine-ev.local";

        // CREATE
        User user = new User();
        user.setEmail(testEmail);
        user.setStatus("ACTIVE");
        user = userRepository.saveAndFlush(user);

        Customer customer = new Customer();
        customer.setUser(user);
        customer.setFullName("QA Test Rider");
        customer.setPreferredCity("Bengaluru");
        customer = customerRepository.saveAndFlush(customer);

        // READ
        Customer found = customerRepository.findByUserId(user.getId()).orElseThrow();
        assertEquals("QA Test Rider", found.getFullName());
        assertEquals("Bengaluru", found.getPreferredCity());

        // UPDATE
        found.setPreferredCity("Mumbai");
        customerRepository.saveAndFlush(found);

        // READ UPDATED
        Customer updated = customerRepository.findByUserId(user.getId()).orElseThrow();
        assertEquals("Mumbai", updated.getPreferredCity());

        // DELETE TEST RECORD ONLY
        customerRepository.delete(updated);
        userRepository.delete(user);
        customerRepository.flush();
        userRepository.flush();

        assertTrue(customerRepository.findByUserId(user.getId()).isEmpty());
        assertFalse(userRepository.findByEmailIgnoreCase(testEmail).isPresent());
    }
}
