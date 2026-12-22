# PHASE 41 — BACKEND COVERAGE ANALYSIS (JACOCO MEASURED)

**Tool:** `org.jacoco:jacoco-maven-plugin:0.8.12` (`cd backend; mvn clean test package -q`, `32/32` tests pass)

## Overall Before → After (117 Classes)
| Metric | Phase 40 Baseline | Phase 41 Measured | Delta |
|---|---|---|---|
| **Instruction** | `7,265 / 9,544` (`76.12%`) | `7,685 / 9,608` (**`79.99%`**) | **+3.87%** |
| **Branch** | `238 / 551` (`43.19%`) | `270 / 555` (**`48.65%`**) | **+5.46%** (`+32` branches) |
| **Line** | `1,583 / 2,015` (`78.56%`) | `1,611 / 1,956` (**`82.36%`**) | **+3.80%** |
| **Method** | `516 / 657` (`78.54%`) | `529 / 657` (**`80.52%`**) | **+1.98%** |

## Package-Level Measured Coverage
| Package | Line Coverage | Branch Coverage | Branches |
|---|---|---|---|
| `com.heroine.ev.reservation` | `92.1%` | `73.3%` | `22/30` |
| `com.heroine.ev.testride` | `95.1%` | `73.3%` | `22/30` |
| `com.heroine.ev.crm` | `97.1%` | `64.3%` | `27/42` |
| `com.heroine.ev.common.security` | `92.1%` | `65.9%` | `54/82` |
| `com.heroine.ev.customer` | `85.2%` | `50.0%` | `6/12` |
| `com.heroine.ev.identity` | `80.7%` | `53.3%` | `48/90` |
| `com.heroine.ev.dealer` | `89.3%` | `29.2%` | `7/24` |
| `com.heroine.ev.admin` | `78.9%` | `35.0%` | `7/20` |
| `com.heroine.ev.notification` | `73.6%` | `43.8%` | `53/121` |
| `com.heroine.ev.notification.providers` | `25.7%` | `15.4%` | `12/78` |
