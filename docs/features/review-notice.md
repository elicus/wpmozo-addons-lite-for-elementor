# Review request and email opt-in notice

Technical memory for this feature. Read it before changing the notice, its options, hooks, screens, the subscription request or the dismissal rules, and update it in the same change.

| | |
|---|---|
| Introduced in | 1.9.1 (not yet released) |
| Implementation | **Implemented** on `dev-admin-review` (commits `dcd5570`, `d83e727`) |
| Logged-in browser and runtime tests | **Partly done**: test groups A and B passed on 2026-12-01 on the local site (WordPress 7.1.5). Other WordPress versions, Lite only, the live API and the remaining checks are **Pending** (section G) |
| Release | **Blocked** (release checklist in section G) |
| Last updated | 2026-12-01 |

Labels used below: **Requirement** = confirmed by the product owner. **Decision** = implementation choice, with its reason. **Pending** = not confirmed or not tested yet. Nothing is marked tested unless the test was actually run; results are in the test log (section G).

---

## A. Overview and requirements

### Why it exists
Lite is a free WordPress.org plugin. The notice asks administrators for a WordPress.org review and offers optional email updates (setup tips and release news), without incentives and without sending anything unless the user asks.

### Requirements (confirmed)
- One dismissible admin notice with two parts: a review request and an email opt-in.
- Shown 7 days after the plugin's actual activation. The activation time is stored in an option. If it is missing, the first eligible admin visit starts the 7 days.
- Shown only on the screens listed below, only to users with `manage_options`.
- Standard WordPress admin notice markup and styles; no banner, no images, no incentive, no pre-ticked checkbox, no automatic subscription.
- Exact texts (below).
- Leave a review opens the WordPress.org review form in a new tab and does not change the dismissal state.
- Maybe later hides the notice for 30 days and works once; after the notice returns, Maybe later dismisses it permanently.
- I already did and Don't ask again dismiss permanently.
- The standard close button (X) behaves exactly like Maybe later, including the 30-day snooze and the permanent second dismissal.
- Email field prefilled with the WordPress `admin_email` option and editable. Nothing is sent until Send me tips is clicked.
- The request is a JSON POST to the agreed endpoint with exactly four fields (section D). Success only on HTTP 200 with JSON `ok === true`.
- On success the email part is replaced with "Done. Check your inbox." On later page loads only the review part is shown.
- A successful subscription never dismisses the review request. A permanent review dismissal hides the whole notice, email part included.
- A failed request never marks the user as subscribed; the user can retry.
- Nonce and `manage_options` checks on every request; email validated; everything escaped; email not stored or logged.
- State is shared per site (all administrators). Pro users also see the notice.
- Options are kept after uninstall, following the plugin's existing convention.

### Exact texts

| Where | Text |
|---|---|
| Review sentence | Enjoying WPMozo Addons Lite for Elementor? A review on WordPress.org helps us a lot. |
| Buttons | Leave a review / Maybe later / I already did / Don't ask again |
| Email question | Want setup tips and release news for WPMozo Addons Lite for Elementor by email? |
| Email button | Send me tips |
| Small print | One or two emails a month. Unsubscribe any time. |
| Success | Done. Check your inbox. |
| Invalid email (approved) | Please enter a valid email address. |
| Request failure (approved) | Something went wrong. Please try again. |
| Loading | Core spinner only, no text |

All texts use the text domain `wpmozo-addons-lite-for-elementor`. The close button label comes from WordPress core ("Dismiss this notice." on classic screens, "Close" in the block editor).

### Screens

Shown (exact `$screen->id` match, `manage_options` users only):

| Screen | URL | Screen ID |
|---|---|---|
| Plugins | `plugins.php` | `plugins` |
| Lite settings | `admin.php?page=wpmozo-addons-for-elementor` | `toplevel_page_wpmozo-addons-for-elementor` |
| Team Members list | `edit.php?post_type=wpmozoae-team-member` | `edit-wpmozoae-team-member` |
| Team Member add / edit | `post-new.php?post_type=wpmozoae-team-member`, `post.php?post=ID&action=edit` | `wpmozoae-team-member` |
| Testimonials list | `edit.php?post_type=wpmozoae-testimonial` | `edit-wpmozoae-testimonial` |
| Testimonial add / edit | same pattern | `wpmozoae-testimonial` |

Add/edit screens show a classic notice with the Classic Editor and an editor notice with the block editor (section F).

Not shown: the Team Member and Testimonial category screens (`edit-wpmozo-ae-team-member-category`, `edit-wpmozo-ae-testimonial-category`, list and term edit), network admin, the Elementor editor, every other WordPress, Elementor, WooCommerce or third-party screen, post type screens while the post type is not registered (its widgets are disabled in Lite's settings), and any user without `manage_options`.

---

## B. Technical architecture

### Files

| File | Role |
|---|---|
| `admin/class-wpmozo-addons-lite-for-elementor-review-notice.php` | All PHP for the feature: class `WPMOZO_Addons_Lite_For_Elementor_Review_Notice` |
| `admin/assets/js/review-notice.js` | Clicks, close button, subscribe form, block editor notice. Readable file only; no `.min.js` copy (Decision) |
| `includes/class-wpmozo-addons-lite-for-elementor.php` | Loads the class (`load_dependencies()`) and registers its hooks through the Loader inside `is_admin()` (`define_admin_hooks()`) |
| `includes/class-wpmozo-addons-lite-for-elementor-activator.php` | Stores the activation time on activation |
| `readme.txt` | External services section |

There is no CSS file: only core admin classes are used.

### PHP class

| Method | Responsibility |
|---|---|
| `screen_ids()` | The six allowed screen IDs |
| `maybe_store_activation_time()` | Write-once activation time; returns the stored time (or 0) |
| `get_state()` / `normalize_state()` | Read and clean the state option |
| `apply_choice()` | The dismissal rules (section C) |
| `get_display_context()` | Decides per request: `''` (hidden), `'classic'` or `'block-editor'`. Cached once the screen exists |
| `enqueue_assets()` | Loads `review-notice.js` and its config only when the notice is shown |
| `render_notice()` | Prints the classic notice, or the editor template on block editor screens |
| `get_notice_body_html()` | Builds the shared, escaped body (both containers use it) |
| `ajax_dismiss()` / `ajax_subscribe()` | The two AJAX handlers |
| `build_payload()` / `is_successful_response()` | The API contract (section D) |

### JavaScript (`review-notice.js`)
- Sends dismissals (`later`, `done`, `never`) and hides the notice. One dismissal request per page view.
- Classic screens: listens to core's close button inside this notice and sends `later`.
- Subscribe form: client check, spinner, error and success messages, focus handling.
- Block editor screens: reads the server-built body from the template element and shows it with `wp.data.dispatch( 'core/notices' ).createNotice()`.
- Close button in the editor: `onDismiss` on WordPress 5.9+, a trusted-click listener on WordPress 5.3-5.8 (section F).
- ES5 only, with APIs that work in jQuery 1.12 and 3.x (section F).

### Hooks and AJAX

| Hook / action | Callback | Notes |
|---|---|---|
| `admin_enqueue_scripts` | `enqueue_assets` | Admin only |
| `admin_notices` | `render_notice` | Admin only; does not fire in network admin |
| `wp_ajax_wpmozo_ae_lite_review_notice_dismiss` | `ajax_dismiss` | POST `choice` = `later`, `done` or `never`; no logged-out handler |
| `wp_ajax_wpmozo_ae_lite_review_notice_subscribe` | `ajax_subscribe` | POST `email`; no logged-out handler |
| Activation hook (existing) | `Activator::activate()` calls `maybe_store_activation_time()` | |

Nonce action: `wpmozo_ae_lite_review_notice`, sent as `_ajax_nonce`. Script handle: `wpmozo-ae-lite-review-notice`. Localized object: `wpmozoAeLiteReviewNotice`. Notice element ID and editor notice ID: `wpmozo-ae-lite-review-notice`. Editor template ID: `wpmozo-ae-lite-review-notice-template`.

### Screen detection
Exact match of `get_current_screen()->id` against `screen_ids()`. Then `$screen->is_block_editor()` picks the container. Decision: an exact list, not the loose `strpos( $screen->id, 'wpmozo-addons' )` used by `admin_footer_text()`, because that would miss the post type screens and could match other plugins; and not a `post_type` check, because core also sets `post_type` on the category screens.

### Options and stored state

| Option | Content | Autoload |
|---|---|---|
| `wpmozo_addons_lite_for_elementor_activated_at` | Unix time of the first activation, as a whole-number string. Written once | Off (`off` on WordPress 6.6+, `no` before) |
| `wpmozo_addons_lite_for_elementor_review_notice` | `array( 'snoozed_until' => int, 'dismissed' => '' or 'done' or 'never' or 'later', 'subscribed_at' => int )` | Off |

The email address is never stored. The feature does not use the shared Lite/Pro option `wpmozo-addons-for-elementor-option` (Decision: Pro rewrites it on every request, and `save_options()` lets any logged-in user with the settings nonce overwrite its keys).

Damaged values fail closed: a timestamp that is not a positive whole number means the notice is not shown (the value is never overwritten); a state that is not an array, or an unknown `dismissed` value, counts as permanently dismissed.

### Activation timestamp (write-once)
`maybe_store_activation_time()`:
1. If `get_option()` returns a value, return it. Nothing is written.
2. Otherwise run one statement:
   `INSERT INTO {$wpdb->options} (option_name, option_value, autoload) VALUES (%s, %s, %s) ON DUPLICATE KEY UPDATE option_name = option_name`
3. Clear the option's cache entries (the `notoptions` marker and the option cache), as `add_option()` does after its insert.
4. Re-read with `get_option()` and return the stored value.

Why: `wp_options.option_name` has a unique index. On a duplicate, the update only sets the name to itself, so the first stored value always wins; there is no separate check to race against. `add_option()` is not used because it upserts (`ON DUPLICATE KEY UPDATE option_value = VALUES(option_value)`) and can overwrite an existing value after a race or with a stale object cache. A database error means "not written" (the next eligible visit retries), never "overwritten". The option hooks `add_option`, `add_option_{$option}` and `added_option` do not fire for this private option.

It runs on activation (Activator) and on the first eligible visit (fallback). The activation hook does not run for: silent activation (core's reactivation after an update), a plugin copied in while already active (migration, clone, staging push), or direct edits of the active plugins list. Those cases use the fallback.

### Integration with the existing Lite architecture
- Wired through the existing Loader and activator; no other Lite file changed.
- Not touched: the admin class, `admin.js`, `admin.min.js`, `admin.min.css`, settings partials, widgets, the shared option, `save_options()`, and anything in Pro.
- The settings page has no `.wrap` heading, so WordPress leaves the notice above the settings panel; on the Plugins and list screens core places it under the page title.

### Decision log

| Decision | Reason | Rejected alternatives |
|---|---|---|
| Dedicated class and script | Small, isolated, easy to review or remove | Growing the 1,183-line admin class; extending `admin.js` (loads everywhere, hand-made `.min` copy) |
| `admin_notices` + exact screen list | Standard placement and close button | `all_admin_notices`; printing inside the settings page only |
| Own options | Independent of Pro and of `save_options()` | Keys in the shared option; user meta (per-site state was required) |
| Write-once insert | Only way to guarantee no overwrite (see above) | `add_option()`, `update_option()`, check-then-insert, locks |
| admin-ajax | Matches existing code; not affected by REST-blocking plugins | REST route |
| Server-side `wp_safe_remote_post()` | One request, capability checked before anything leaves the server, state saved only after a verified success, no CORS | Browser `fetch` to wpmozo.com |
| No CSS | "Standard admin styles only" | Extending `admin.min.css` (no source file); inline styles |
| Readable JS only | No build tool; avoids drift between source and hand-made copies | Hand-made `review-notice.min.js` |
| Block editor: `core/notices` + `__unstableHTML` with the same body | Core hides admin notices in the block editor and the editor frame covers the page; this keeps one body, one script and native placement | CSS override (would cover editor UI and depend on editor internals); stable notice actions only (no email field); meta box; sidebar panel or modal |
| Body passed through a `<script type="text/html">` element | `wp_localize_script()` decodes HTML entities, which would undo escaping; this element is inert in all browsers including IE11 and is core's own template pattern | Passing the HTML through `wp_localize_script()`; `<template>` (not inert in IE11) |
| WordPress 5.3-5.8 close button: trusted-click listener | Those versions never call `onDismiss`; a store-subscription fallback could misread other code removing the notice | `wp.data.subscribe` fallback |

---

## C. State management

### Display rule
The notice is shown when all of these hold: `manage_options`; allowed screen; activation time is a positive number; `now >= activated_at + 7 days`; `dismissed === ''`; `now >= snoozed_until`. The email part is shown only when `subscribed_at === 0`.

### The "later" rule (Maybe later and the close button)
```
if dismissed != ''          -> no change
elseif snoozed_until == 0   -> snoozed_until = now + 30 days     (first use)
elseif now < snoozed_until  -> no change                          (page opened before the snooze)
else                        -> dismissed = 'later'                (second use, after it came back)
```
I already did sets `dismissed = 'done'`; Don't ask again sets `dismissed = 'never'`. Leave a review changes nothing.

### Scenarios

| # | Scenario | Result |
|---|---|---|
| S1 | Subscribes, review not dismissed | `subscribed_at` saved; "Done. Check your inbox." shown in place of the form; review buttons stay. Later loads: review part only. Review not dismissed |
| S2 | I already did / Don't ask again, with or without subscribing | `dismissed` = `done` / `never`; whole notice gone for good, email part included |
| S3 | Maybe later (first) | Hidden for 30 days |
| S4 | Back after 30 days, Maybe later again | `dismissed = 'later'`; gone for good |
| S5 | Close button | Same as S3 on the first display, S4 after it came back |
| S6 | API fails, user retries | Nothing saved on failure; error text; retry allowed any number of times |
| S7 | Subscribed, then Maybe later or close | Snoozed; after 30 days the review part only; next later or close dismisses for good |
| S8 | Older tab sends later or close during the snooze | No change |
| S9 | Any dismissal after a permanent dismissal | No change |
| S10 | Send me tips when already subscribed (another tab) | Success, no second API call |

The state option is read, changed and saved per request. After the API call, `ajax_subscribe()` clears the option cache and re-reads the state before saving, so a dismissal saved meanwhile in another tab is kept.

---

## D. External API contract

| | |
|---|---|
| Endpoint | `https://wpmozo.com/wp-json/wpmozo/v1/subscribe` |
| Method | POST, via `wp_safe_remote_post()` |
| Headers set by the plugin | `Content-Type: application/json` only (no authentication, no other headers) |
| Body | `wp_json_encode()` of exactly the four fields below |
| Timeout | 15 seconds |
| Redirects | Not followed (`redirection => 0`) |
| Success | HTTP 200, body decodes to a JSON object, and `ok === true` |

| Field | Value sent |
|---|---|
| `email` | The address in the form, after `sanitize_email()` and `is_email()` |
| `plugin` | `wpmozo-addons-lite-for-elementor` |
| `plugin_version` | `WPMOZO_ADDONS_LITE_FOR_ELEMENTOR_VERSION` (currently `1.9.1`) |
| `site` | `home_url()` |

WordPress itself adds its default request headers, including `User-Agent: WordPress/<version>; <site URL>`. The request comes from the server's IP address.

When: only inside `ajax_subscribe()`, after the nonce, `manage_options` and email checks, once per click. Never on page load. If `wp_json_encode()` fails, nothing is sent.

| Outcome | Server reply | Saved | UI |
|---|---|---|---|
| 200 + `{"ok":true}` | success | `subscribed_at` | "Done. Check your inbox." |
| 200 + `{"ok":false}`, `{"ok":"true"}`, other JSON, invalid JSON, empty body | error 502 `request_failed` | nothing | "Something went wrong. Please try again." |
| Any status other than 200 (including 201, 3xx, 4xx, 5xx) | error 502 | nothing | same |
| Timeout, DNS, TLS, blocked outbound HTTP (`WP_Error`) | error 502 | nothing | same |
| Invalid email (checked before any request) | error 400 `invalid_email` | nothing | "Please enter a valid email address." |
| Already subscribed | success, no request | nothing | success text |
| Bad nonce / no `manage_options` | 403, no request | nothing | error text |

Duplicate submissions: the browser blocks a second submit while one is running (the button is disabled, the field is read-only); the server skips the request when already subscribed. Not covered: two tabs submitting at exactly the same moment can send two identical requests (accepted).

### Pending from the backend team
- Final confirmation of the endpoint URL and that it is live (testing against the real endpoint is blocked until then).
- Purpose of the `plugin`, `plugin_version` and `site` fields.
- Service provider name (legal entity operating wpmozo.com).
- Terms of use URL and privacy policy URL.
- Whether the data is passed to an email service provider (to be named in the disclosure).
- Data retention, how unsubscribing works, and whether a confirmation email is sent ("Check your inbox" suggests one).
- Response for invalid input (the plugin treats anything but 200 + `ok === true` as failure, so this does not change the code).

---

## E. Security and privacy

| Check | Where |
|---|---|
| `manage_options` | `get_display_context()` (rendering and script loading) and both AJAX handlers |
| Nonce | `check_ajax_referer( 'wpmozo_ae_lite_review_notice' )` in both handlers. Created only when the notice is shown. The settings nonce printed on every admin screen (`wpmozo_ae_lite_admin_ajax_object`) is not reused |
| Logged-out access | No `wp_ajax_nopriv_` handlers |
| Input | `wp_unslash()`; `choice` from a fixed list; `sanitize_email()` + `is_email()` |
| Output | `esc_html__()`, `esc_attr()`, `esc_url()` in PHP; `.text()` in JS (server data is never inserted as HTML) |
| Editor template | Printed inside `<script type="text/html">`. Every dynamic value is escaped, so the body cannot contain `</script`; `render_notice()` also refuses to print if it ever does |
| External request | Only after an explicit click and all checks; hard-coded HTTPS URL; `wp_safe_remote_post()` rejects unsafe URLs; SSL verification on (default) |
| Data stored | Only timestamps and the dismissal value. The email is not stored or logged; the remote response is not shown or logged |
| Disclosure | `readme.txt`, section "External services" (unconfirmed items are marked `[PENDING CONFIRMATION]`) |

Limit outside the plugin's control: debugging plugins that hook `http_api_debug` can see outgoing request bodies.

---

## F. Compatibility and maintenance

### Classic and block editor
- Classic screens (Plugins, settings, list screens, add/edit with the Classic Editor): standard `div.notice.notice-info.is-dismissible`; core adds the close button.
- Block editor add/edit screens: core hides admin notices there (`body.js.block-editor-page #wpbody-content > div:not(.block-editor):not(#screen-meta){display:none}`) and the editor frame is fixed over the page. The same body is shown through `core/notices` with `__unstableHTML: true`, `isDismissible: true`, `speak: false` and the ID above. The editor adds its own frame and "Close" button. The body contains no `notice` or `is-dismissible` class and no close button, so there is never a second close button or nested notice.
- `__unstableHTML` is not a stable API. It exists from WordPress 5.3 to at least 7.1.5 (source-checked). If WordPress removes it, the notice would show its HTML as text: re-test on every "Tested up to" bump.

### WordPress versions (declared minimum 5.3)

| WordPress | `createNotice` `id` + `__unstableHTML` | Editor shows HTML | Close button calls `onDismiss` | Close handling used | Source-checked | Runtime-tested |
|---|---|---|---|---|---|---|
| 5.3-5.6 | yes | yes | no | trusted-click listener | yes (2026-11-30) | Pending |
| 5.7-5.8 | yes | yes | no (stored but never called) | trusted-click listener | yes | Pending |
| 5.9-7.1.5 | yes | yes | yes | `onDismiss` | yes | 7.1.5: Passed (2026-12-01). 5.9: Pending |

The listener (WordPress < 5.9 only, decided in PHP from `get_bloginfo( 'version' )`) runs in the capture phase on `document`, reacts only to a click whose `isTrusted` is not `false`, on `.components-notice__dismiss`, inside a `.components-notice` that contains this notice's body; it removes itself after one use. Those class names and that structure were verified in Gutenberg v6.5.0-v10.7.0 (WordPress 5.3-5.8). Removing the notice through the store never calls `onDismiss`, and only one mechanism is active per site, so a close is never counted twice. Programmatic clicks are ignored (the notice returns on the next load).

Other compatibility points:
- PHP: written for PHP 5.6 syntax (header minimum); lint-tested on 8.0.30 and 8.4.5.
- JS: ES5 only (no arrow functions, `const`/`let`, template strings, `fetch`, Promises or native `closest()`); jQuery APIs valid in 1.12 (WordPress 5.3-5.5) and 3.x. WordPress 5.3-5.7 still supported Internet Explorer 11; IE11 itself has not been tested.
- `wp_determine_option_autoload_value()` (WordPress 6.6+) is used only when it exists.

### Lite only and Lite + Pro
Implemented entirely in Lite; Pro needs no change and was not inspected. On the Lite settings page Pro adds a License tab through `wpmozo_ae_settings_tabs` and `wpmozo_ae_settings_tab_content`. If Pro's tab content contained `.wrap h1/h2` or `.wp-header-end`, core would move every notice into that tab; Pro could also hide notices.

Browser check with Pro 1.9.0 active (2026-12-01, test B6): Passed. The page has no `.wrap` heading or `.wp-header-end`, so core does not move the notice; it stays above the settings panel, outside both tab sections, and stays visible after switching to the License tab. Pro's tab switching works and the script logs no console errors. Lite only (Pro inactive) is still Pending; it is planned on a separate test site because Pro's deactivation routine was not inspected. Possible Lite-only fix if notices ever get moved: add core's `inline` class to the notice on the settings page.

### Script loading
`review-notice.js` loads only when `get_display_context()` is not empty: in the footer, versioned with the plugin version, depending on `jquery`, plus `wp-data`, `wp-notices` and `wp-dom-ready` on block editor screens.

### Activation, deactivation, uninstall, reinstall, multisite
- Activation stores the time once. Updates, deactivation, reactivation and repeated activation never change it.
- Lite has no deactivation hook and no uninstall routine; following that convention, both options stay after uninstall. The review state, the subscription state and the activation time persist, and a reinstall keeps the original timer and choices. If the review was never dismissed, a reinstall long after the first install can show the notice on the first eligible visit.
- Multisite: options are per site. Network activation stores the time for the main site only; other sites use the first-eligible-visit fallback. Network admin never shows the notice. `home_url()` sends each site's own URL.
- On sites where Lite was already active before 1.9.1 (including the local test site), the activation hook does not run for 1.9.1, so the timer starts on the first eligible visit and the notice appears 7 days later.

### Known limitations
- `__unstableHTML` dependency (above).
- Two tabs submitting at the same instant can send two API requests.
- The state option is read-modify-write; two different dismissals sent at the same instant from two tabs: the last one saved wins.
- A stale persistent object cache can hide the notice for one request (it fails closed and fixes itself on the next request).
- A damaged activation time hides the notice permanently on that site (it is never overwritten).
- The review link cannot announce "opens in a new tab" to screen readers (no extra text is allowed).
- The block editor notice is not announced automatically (`speak: false`), like classic notices.
- After the notice is dismissed (any button, the close button, or the keyboard), focus returns to the page body. WordPress core's own dismissible notices behave the same way (observed 2026-12-01).

### Before changing this feature
- Renaming a screen, post type or the settings menu slug: update `screen_ids()` and the screen table in section A.
- Raising "Tested up to": re-test the block editor notice (`__unstableHTML`, `onDismiss`) and the classic notice.
- Every release: bump the plugin header and `WPMOZO_ADDONS_LITE_FOR_ELEMENTOR_VERSION` together (the API sends the constant).
- Changing the API request: keep it to the agreed contract (section D) and update `readme.txt` "External services".
- Changing texts: they are agreed exact texts; get approval and update section A.
- Never write the activation time with `add_option()` or `update_option()`.

### Packaging
The WordPress.org release (SVN `trunk/` and tags) contains only: `admin/`, `assets/`, `includes/`, `public/`, `widgets/`, `changelog.txt`, `index.php`, `license.txt`, `readme.txt`, `wpmozo-addons-lite-for-elementor.php` (checked against SVN `trunk/` and `tags/1.9.0/` on 2026-11-30). The repository has no build or packaging tooling; releases are a copy that leaves out hidden files. Do not copy `docs/` or `CLAUDE.md`. In the local working copy, also leave out the empty, untracked `widgets/progress-bar/` and `widgets/sticky-video/` folders: copied, they would appear as widget toggles.

---

## G. Testing and release history

### Test log (actual results)

| Date | Test | Environment | Result |
|---|---|---|---|
| 2026-12-01 | PHP lint of all changed PHP files | PHP 8.0.30 and 8.4.5 | Passed |
| 2026-12-01 | PHPCS, `WordPress` standard, new class | phpcs + WPCS (global install) | Passed: 0 errors, 0 warnings (the direct query carries a documented `phpcs:ignore`) |
| 2026-12-01 | JS syntax (`node --check`) and a scan for ES2015+ syntax | Node 22.17.0 | Passed (a text scan, not a full ES5 parser) |
| 2026-12-01 | Unit-level PHP harness: WordPress functions stubbed in memory, no database or network. Covers: write-once timestamp (missing, existing, stale cache, simulated race, invalid value, autoload fallback), state normalisation, S2-S10 rules, the 6 allowed screens and 10 excluded ones, capability, 7-day and snooze timing, fallback, exact texts, escaping (hostile `admin_email`), unique IDs, editor template, script loading and the legacy flag for WordPress 5.3/5.8.3/5.9/6.6/7.1.5, both AJAX handlers (nonce, capability, invalid input), the exact request (URL, headers, timeout, redirects, four fields), 9 failure responses, retry, already subscribed, parallel dismissal kept, email not stored | PHP 8.0.30 and 8.4.5 | Passed: 105 of 105 on both. The harness is not in the repository |
| 2026-12-01 | Atomic insert on a session-only temporary copy of `wp_options` (no rows, invisible to WordPress) | MySQL 8.0.35 (local site) | Passed: unique index on `option_name` present; first insert 1 row, duplicate 0 rows, value and autoload unchanged; an `add_option()`-style upsert overwrote the value (confirms the risk). Nothing persisted |
| 2026-12-01 | Logged-out smoke test of the live local site: after adding the feature code (homepage, both AJAX actions, `wp-admin`) and after the version bump (homepage) | elicus-elementor: WordPress 7.1.5, PHP 8.0.30, Elementor 3.33.4, Pro 1.9.0 active | Passed: homepage 200; both AJAX actions answer `0` / HTTP 400 when logged out; `wp-admin` redirects (302); no new PHP errors in `debug.log` |
| 2026-12-01 | Group A safe checks: version consistency (header, constant, Stable tag, both changelogs); the 11 texts and the text domain in the code; release dry run (export of the committed files, minus hidden files, `docs/` and `CLAUDE.md`); harness, PHPCS and JS re-run; logged-out checks; branch diff against `main` | Repository, scratch folder, local site | Passed: the build's root matches WordPress.org `trunk/`; no hidden files, empty folders, `docs/` or `CLAUDE.md` in it; 152 PHP files lint clean on PHP 8.0; harness 105/105 on 8.0 and 8.4; the diff is the 9 feature files |
| 2026-12-01 | B0 first eligible visit (real use, before testing started) | elicus-elementor | Passed: the first-visit fallback had stored `1796117538` (2026-12-01 09:32:18 UTC) with autoload `off`; a later Plugins visit did not change it; no notice and no script before day 7 (also checked with the time set 6 days back) |
| 2026-12-01 | B1 screens (activation time set 8 days back with SQL) | elicus-elementor: WordPress 7.1.5, PHP 8.0.30, Elementor 4.4.2 (updated on the site at 09:33 UTC, before testing), Pro 1.9.0 active; built-in browser pane, signed in as administrator | Passed: shown on Plugins, Lite settings and both list screens with standard markup, one close button, the exact texts, the email prefilled with the Settings → General admin email, unique IDs and a safe review link; placed after `.wp-header-end` on Plugins and the list screens and above the panel on the settings page. Not shown, and the script not loaded, on Dashboard, Posts, Pages, Media, Users, Settings → General, WooCommerce settings, Elementor settings, My Templates, both category lists and a category edit screen |
| 2026-12-01 | B2 dismissal | same | Passed: Leave a review tried to open the review form in a new tab and changed nothing; Maybe later saved a 30-day snooze with one request; the close button in an older tab during the snooze changed nothing; after the snooze ended the notice returned, and Maybe later or the close button then saved `later`; I already did saved `done`; Don't ask again saved `never`; an action from an older tab after a permanent dismissal changed nothing; a double-click sent one request |
| 2026-12-01 | B3 subscription, with a temporary must-use plugin simulating the endpoint (all other addresses blocked) | same | Passed: invalid email rejected in the browser and by the server (400, no outbound request); bad nonce 403; unknown choice 400. Eight failure responses (`{"ok":false}`, `{"ok":"true"}`, invalid JSON, empty body, 201, 301, 500, network error) each showed the error text, with spinner and `aria-busy` while waiting, controls re-enabled afterwards and nothing saved. Every request: POST, timeout 15, no redirects, only `Content-Type: application/json`, exactly the four fields (`plugin` = `wpmozo-addons-lite-for-elementor`, `plugin_version` = `1.9.1`, `site` = `http://elicus-elementor`). Success after those failures (retry) showed "Done. Check your inbox.", moved focus to the message, kept the review part and saved `subscribed_at`; the email was not stored; later loads showed the review part only. Already subscribed (older tab): success without a request. Double-click: one request. A dismissal saved in another tab during a slow (6 s) request was kept. 24 admin page loads: 0 requests. No browser request to wpmozo.com |
| 2026-12-01 | B4 block editor: Team Member add and edit, Testimonial add and edit | same | Passed: one editor notice (`components-notice is-info`), one Close button, no nested notice, rendered once, unique IDs, `__unstableHTML` and `onDismiss` set. Close sent one `later` request (30-day snooze); our buttons sent one request each and no second one. Enter submits; error, loading (spinner, `aria-busy`) and success work inside the editor. Typing `/heading …` in the field did not open the inserter or slash menu, change blocks or mark the post as changed |
| 2026-12-01 | B5 Classic Editor on the add and edit screens (temporary must-use filter) | same | Passed: classic notice after `.wp-header-end` on all four screens, one close button, no editor template; the close button sent one `later` request |
| 2026-12-01 | B6 Lite + Pro settings page | same | Passed (details in section F) |
| 2026-12-01 | B7 keyboard and accessibility (keys sent through the browser pane) | same | Passed: Tab order review link → three buttons → email → Send me tips → close button, on Plugins and in the block editor; Shift+Tab reverses; the WordPress focus ring is visible; Space and Enter activate the buttons and the close button; Enter submits; `aria-invalid` is set for an invalid email; focus returns to the field after an error and moves to the message after success; the ARIA references (name = question, description = small print and status; status `role="status"`, polite) point to the right elements. Observed: focus returns to the page body after a dismissal, as with core notices |
| 2026-12-01 | Restore after group B | same | Done and verified against the pre-test snapshot: activation time back to `1796117538`, no state option, 4 auto-drafts and their metadata deleted, edit lock and editor preferences restored, temporary must-use files and folder removed; active plugins, users, the shared Lite/Pro option and the admin email unchanged; no new PHP errors from Lite |

### Pending tests and what they need

| Test | Status |
|---|---|
| Screens, dismissal, subscription (simulated), block editor, Classic Editor, Lite + Pro, keyboard on WordPress 7.1.5 | Passed 2026-12-01 (test log above) |
| Editor-role check in the browser (needs a temporary Editor account created by the product owner). Covered meanwhile by the unit tests and the bad-nonce checks | Pending (optional) |
| Screen-reader announcements (for example VoiceOver): the browser automation cannot measure computed names or live announcements | Pending |
| WordPress 5.3, 5.8, 5.9 runtime (needs another environment and a compatible Elementor version) | Pending |
| Lite only, fresh activation, deactivate and reactivate, delete and reinstall, Elementor inactive (temporary test site) | Pending |
| Real concurrent first writes (scratch database, two sessions) | Pending |
| Live endpoint | Blocked until the endpoint is live |
| Multisite (no multisite environment available) | Pending |
| Plugin Check plugin run (needs approval to install on a test site) | Pending |
| Internet Explorer 11 (optional) | Pending |

Accessibility checks:
- Tab order: review link, three buttons, email field, Send me tips, then the close button. **Passed** (classic and block editor).
- Enter and Space activate controls; Enter in the email field submits; focus outlines visible. **Passed**.
- `aria-invalid` for an invalid email; focus returns to the field after an error and moves to the message after success. **Passed**.
- Typing in the email field inside the block editor does not trigger editor shortcuts. **Passed**.
- ARIA wiring: name from the question, description from the small print and status, polite status region. **Passed** (references checked).
- What a screen reader actually announces. **Pending** (manual check).
- Focus after the notice is removed goes to the page body, as with core notices. **Observed**; changing it is not part of the requirements.

### Release checklist (1.9.1)
- [ ] Backend details in section D confirmed, and the `[PENDING CONFIRMATION]` lines in `readme.txt` replaced.
- [ ] Real endpoint live and tested.
- [ ] Pending tests above run and recorded in the test log.
- [ ] WordPress 5.3, 5.8, 5.9 and current "Tested up to" checked for the block editor notice (7.1.5 passed on 2026-12-01).
- [x] Lite + Pro browser check on the local site (2026-12-01).
- [ ] Changelog date in `readme.txt` and `changelog.txt` matches the actual release date.
- [ ] Version header, constant and Stable tag all 1.9.1.
- [ ] Release copy excludes `docs/`, `CLAUDE.md`, hidden files and the empty `widgets/progress-bar/` and `widgets/sticky-video/` folders; SVN `trunk/` root matches the list in section F.

### History

| Version | Date | Change |
|---|---|---|
| 1.9.1 | 2026-12-01 (unreleased) | Feature introduced |
