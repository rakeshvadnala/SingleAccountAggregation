# Single Account Aggregation – Guide

Version 1.0.0 · IdentityIQ 9.0 · Tomcat 11

## Using it

Open an identity → **Application Accounts** → **Refresh** on the account's row. This is a real aggregation and updates identity data.

| Message | Meaning |
|---|---|
| Refreshed | The account was read from the target system and aggregated |
| Account not found on target | The connector returned no account; nothing was changed or deleted |
| Account no longer exists. Reload the page. | The account was removed from the identity |
| Request failed (HTTP 403) | The user lacks the `SingleAccountAggregation` right |
| Aggregation failed: … | See the application server log for the full error |
