package com.heroine.ev.dealer;

import com.heroine.ev.common.exception.BadRequestException;

import java.util.Locale;
import java.util.Set;

/**
 * Authoritative server-side Odisha-only location validation and public-listing policy.
 * Prevents obsolete out-of-state demo records (e.g. Bengaluru, Delhi, Mumbai) and
 * unverified non-Odisha locations from appearing in public APIs or being activated.
 */
public final class OdishaLocationPolicy {

    private static final Set<String> ODISHA_CITIES_AND_DISTRICTS = Set.of(
            "angul", "anugul", "balangir", "bolangir", "balasore", "baleshwar", "baleswar",
            "bargarh", "baripada", "bhadrak", "bhawanipatna", "bhubaneswar", "boudh", "brahmapur",
            "berhampur", "chhatrapur", "cuttack", "deogarh", "debagarh", "dhenkanal",
            "gajapati", "ganjam", "jagatsinghpur", "jajpur", "jeypore", "jharsuguda",
            "kalahandi", "kandhamal", "kendrapara", "kendujhar", "keonjhar", "khordha", "khurda",
            "konark", "koraput", "malkangiri", "mayurbhanj", "nabarangpur", "nayagarh",
            "nuapada", "paradip", "paradeep", "paralakhemundi", "phulbani", "puri",
            "rayagada", "rourkela", "sambalpur", "sonepur", "subarnapur", "sundargarh",
            "talcher"
    );

    private static final Set<String> DISALLOWED_LOCATION_MARKERS = Set.of(
            "(demo location)",
            "bangalore",
            "bengaluru",
            "indiranagar",
            "koramangala",
            "karnataka",
            "delhi",
            "new delhi",
            "connaught place",
            "mumbai",
            "bandra",
            "maharashtra",
            "pune",
            "hyderabad",
            "telangana",
            "chennai",
            "tamil nadu",
            "kolkata",
            "west bengal",
            "gurugram",
            "gurgaon",
            "noida",
            "haryana",
            "uttar pradesh"
    );

    private OdishaLocationPolicy() {
    }

    public static boolean isVerifiedOdishaCity(String city) {
        if (city == null || city.isBlank()) {
            return false;
        }
        String norm = city.trim().toLowerCase(Locale.ROOT);
        if (containsDisallowedMarker(norm)) {
            return false;
        }
        return ODISHA_CITIES_AND_DISTRICTS.contains(norm);
    }

    public static boolean isValidOdishaLocation(String name, String city, String address) {
        if (name == null || name.isBlank() || address == null || address.isBlank()) {
            return false;
        }
        if (!isVerifiedOdishaCity(city)) {
            return false;
        }
        return !containsDisallowedMarker(name) && !containsDisallowedMarker(address);
    }

    public static boolean isVerifiedPublicOdishaDealer(Dealer dealer) {
        return dealer != null
                && dealer.isActive()
                && isValidOdishaLocation(dealer.getName(), dealer.getCity(), dealer.getAddress());
    }

    public static void validateOdishaDealerInput(String name, String city, String address) {
        if (name == null || name.isBlank()) {
            throw new BadRequestException("Dealer name is required");
        }
        if (address == null || address.isBlank()) {
            throw new BadRequestException("Dealer address in Odisha is required");
        }
        if (!isVerifiedOdishaCity(city)) {
            throw new BadRequestException("Active HEROINE-EV locations must be in a verified Odisha city or district");
        }
        if (containsDisallowedMarker(name) || containsDisallowedMarker(address)) {
            throw new BadRequestException("Demo or non-Odisha location details are not permitted for active HEROINE-EV locations");
        }
    }

    private static boolean containsDisallowedMarker(String value) {
        if (value == null || value.isBlank()) {
            return false;
        }
        String norm = value.toLowerCase(Locale.ROOT);
        for (String marker : DISALLOWED_LOCATION_MARKERS) {
            if (norm.contains(marker)) {
                return true;
            }
        }
        return false;
    }
}
