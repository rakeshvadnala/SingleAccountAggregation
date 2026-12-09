# Single Account Aggregation

A SailPoint IdentityIQ plugin that adds a **Refresh** button to each row of an identity's **Application Accounts** tab. It aggregates that one account from the target system, without running a rule from the debug page.

## Screenshots

Refresh button on each row of **Application Accounts**:

![Application Accounts tab with a Refresh button per account](docs/images/application-accounts.png)

While the account is being aggregated:

![Refresh in progress](docs/images/refresh-in-progress.png)

After success, *Last Refresh* updates in the row:

![Refresh succeeded](docs/images/refresh-success.png)

## Features

- Per-account button with progress, success and error messages; *Last Refresh* and *Status* update in the row.
- The browser sends only the account (Link) ID. The server reads the application and native identity itself.
- Runs the application's customization rule, then aggregates with `promoteAttributes`, `correlateEntitlements` and `noOptimizeReaggregation`.
- Access is controlled by the `SingleAccountAggregation` right.

## Requirements

IdentityIQ 9.0, Apache Tomcat 11, Java 17 or 21. Building needs Apache Ant 1.10+ and a JDK.

## Install

1. Build the zip (below) or take `releases/SingleAccountAggregation.1.0.0.zip`.
2. In IdentityIQ: **gear icon → Plugins → New**, upload the zip.
3. Assign the **Single Account Aggregation** capability to users who need the button.
4. Open an identity → **Application Accounts**.

To upgrade, increase `version` in `manifest.xml` and `build.properties`, rebuild and upload.

## Build (Ant project)

```
ant clean package
```

Output: `build/SingleAccountAggregation/dist/SingleAccountAggregation.<version>.zip`.
Set `iiq.home` and `tomcat.lib` in `build.properties` or `user.build.properties` (gitignored).

Page script check (needs Node.js): `node test/inject.test.js`

## Project layout

```
SingleAccountAggregation/
├─ build.xml, build.properties
├─ manifest.xml                 REST resource, rights, identity page snippet
├─ import/install/              right and capability imported on install
├─ src/com/sailpoint/plugin/singleagg/rest/SingleAccountAggregationResource.java
├─ ui/js/snippets/inject.js     adds the Refresh column
├─ ui/css/saa.css
├─ test/inject.test.js
├─ docs/                        guide
└─ releases/                    built plugin zip(s)
```

## REST API

`POST /identityiq/plugin/rest/SingleAccountAggregation/links/{linkId}` (CSRF header `X-XSRF-TOKEN`).
Returns `{"success":true,"lastRefresh":"…","status":"Active"}` or `{"success":false,"message":"…"}`.

## Known limits

- Verified working in a running IdentityIQ instance (1.0.0).
- The server does not check identity scope: anyone with the right can refresh any account whose ID they have.
- The updated status label is English only.
- The application's connector must support fetching a single account.

## Version history

| Version | Changes |
|---|---|
| 1.0.0 | Initial build |
