# Release management

The website and the sibling `ns-admin` application share the existing Firestore `releases` collection. After the feature is approved and deployed once, new singles, EPs and albums can be published through Release Management without application builds or redeployments.

## Register and edit a release

1. Open the existing ns-admin application and select **Release Management**.
2. Enter the title, artist, type and scheduled release date/time. Set **Release URL slug** or leave it blank for a title-based slug when creating the release. The URL is permanent and is locked once saved. Enter the time zone as an IANA name (for example, `America/New_York` or `UTC`). Ambiguous or nonexistent daylight-saving times are rejected. Enter the precise UTC time if a local time occurs twice.
3. Upload the approved artwork through the band's existing Cloudinary or Firebase Storage console. Paste its public HTTPS image URL into **Artwork URL** and verify the preview. The editor uses the same `cover_art_url` convention as previous releases.
4. Create or reuse the provider's PUSH.fm campaign using only Spotify and Apple Music. Paste its public `https://push.fm/ps/…` URL. Enable automatic Fan Link conversion in PUSH.fm if desired, then select the corresponding checkbox in the editor.
5. Enter the release-specific Spotify and Apple Music streaming URLs when available from TuneCore. Enter a general streaming URL if available. These are optional. Store URLs can be configured ahead of the release date; if availability is delayed, turn off the streaming availability checkbox until the links work.
6. Choose homepage and promotional featuring and discography visibility. Select **Featured** to prioritize the release. Select **Automatic** to participate in the default hero selection. Select **Excluded** to omit it from the hero. For multiple explicitly featured releases, the nearest upcoming release takes priority, then the most recently released one. Automatic releases participate in the homepage when no explicitly featured releases exist. The permanent promotional URL always prioritizes upcoming releases, with explicitly featured upcoming releases first.
7. Dedicated promotional pages automatically display the complete supported PUSH.fm pre-save campaign. The optional embed checkbox controls the expandable view on the homepage and discography. A standalone campaign link remains available.
8. Create the release. To update it later, select **Edit** in the release table and save changes. Existing lyrics, videos, tracklists and other release metadata are retained. Verify the result on the website after saving.

## Chance With You registration (pending production approval)

| Field | Value |
| --- | --- |
| Release title | Chance With You |
| Artist | NaturoSynth |
| Type | Single |
| Release URL slug | chance-with-you |
| Permanent promotional URL | https://naturosynth.com/presave |
| Release-specific URL | https://naturosynth.com/presave/chance-with-you |
| Release date and time | January 8, 2027, 00:00 Eastern |
| Release time zone | America/New_York |
| Equivalent timestamp | 2027-01-08T05:00:00.000Z |
| Artwork | Approved local cover artwork; upload to existing storage when authorized and paste its public HTTPS URL |
| PUSH.fm pre-save URL | https://push.fm/ps/pxvocghb |
| Platforms | Spotify and Apple Music |
| General / platform streaming URLs | Pending TuneCore release-specific links |
| Homepage featuring | Featured |
| Discography visibility | Visible |
| Embedded campaign | Automatically displayed on dedicated pages; checkbox optional for homepage and discography |
| Automatic Fan Link conversion | Check the PUSH.fm campaign setting before enabling in admin |
| Streaming availability | Enabled if stores are scheduled to go live on time; disable if a delay occurs |

The draft registration has no production Firestore document or hosted artwork upload. Obtain the release-specific streaming links via TuneCore when they are available. If automatic conversion is configured, check the Fan Link after release and disable any extra stores in PUSH.fm.

## Data fields

Existing documents require no migration. The website reads `name`, `type`, `release_date`, `cover_art_url` and `stream_link` as before, including older streaming-link aliases and legacy date types. New fields are optional.

| Field | Meaning |
| --- | --- |
| `slug` | Permanent lowercase URL slug (optional on legacy documents) |
| `artist` | Release artist (admin defaults to NaturoSynth) |
| `release_timezone` | IANA zone used for public date labels and admin editing |
| `presave_link` | Public hosted campaign |
| `spotify_url`, `apple_music_url` | Direct release or track URLs |
| `featured` | true = priority, false = excluded, missing/null = automatic |
| `discography_visible` | Missing/true = visible, false = hidden on catalog displays |
| `embed_presave` | Optional expandable PUSH.fm iframe on homepage and discography; dedicated pages embed valid upcoming campaigns by default |
| `presave_auto_convert` | Set true only after configuring automatic conversion in PUSH.fm |
| `streaming_available` | Missing/true = display configured links at release time, false = show availability message and campaign check link |

Release boundaries use an absolute timestamp. Older timestamp records display in America/Chicago by default, while legacy date-only strings display as the literal calendar date (UTC). Zone-less legacy ISO datetime strings are interpreted as UTC for consistent behavior on different devices. The admin stores new dates as Firestore timestamps and preserves the configured time zone. The website refreshes release data once per visible minute and on focus, and schedules a local update at the next release boundary, including while a page is already open. Actual store availability is external, so a delayed release can be flagged in admin without changing the scheduled date.

Firestore configuration is unchanged. Visibility controls affect display only. Store only release metadata approved for public viewing in the public collection. Never store account credentials, authorization tokens, private subscriber information or session-dependent URLs in a release document. Administrative security hardening is tracked separately as a high-priority follow-up.

## Promotional landing pages

- **https://naturosynth.com/presave** is the permanent Linktree/social destination. It selects the nearest explicitly featured upcoming release, or the nearest automatic upcoming release if no upcoming release is explicitly featured. If none is upcoming, it falls back to the most recent eligible released record with an available streaming destination.
- **https://naturosynth.com/presave/chance-with-you** always identifies Chance With You after its slug is registered. Use the release-specific URL for individual promotional posts. Both routes transition at release time and update when the collection refreshes.
- Existing releases without a stored slug have a stable `/presave/~<document-id>` URL. A readable slug may be assigned once in the editor. The ID-based URL will continue to resolve. The admin validates slug uniqueness and prevents renaming a stored slug. New releases use a deterministic Firestore document ID and a create transaction to prevent concurrent overwrites. A duplicate readable slug in the data fails closed rather than showing an unrelated release.
- To keep a release out of the generic promotional selection, set featuring to **Excluded**. Explicit release-specific links remain accessible regardless of discography visibility. A missing/invalid slug displays a not-found screen.
- The Vercel configuration has targeted rewrites for `/presave` and `/presave/:slug` to the React entry point. Static `/drop/` and asset paths remain outside the rewrites. Verify the new routes directly and refresh each in an approved Vercel preview before production deployment.
- On dedicated promotional pages, a valid upcoming PUSH.fm campaign loads immediately as the primary release card, without duplicate website artwork or an extra platform-selection step. The discreet **Open on PUSH.fm** link opens the standalone campaign in the current browser tab for social in-app browsers. The optional embed checkbox still controls the expandable campaign on the homepage and discography. After release, the website renders its artwork, release details and available streaming links.

## Notification signup

The existing static `/drop/` page and the promotional landing page use the same shared embed loader in `public/notification-signup.js`. It mounts the original [Tally form](https://tally.so/r/7XlZ72) with the existing styling and dynamic-height options. The landing page displays the optional signup form immediately, alongside PUSH.fm on desktop and directly below it on mobile. It uses the original Tally widget and dynamic-height setting to accommodate conditional fields. The signup can be completed independently of pre-saving and is available after release day. No subscriber registration or marketing consent is inferred from a music authorization. The existing form itself controls the Text, Email or Both choice, conditional contact fields, the matching required consent, privacy policy, and SMS terms. The existing response sheet, Apps Script, Twilio delivery, logging, suppression, deduplication and manual send-approval flow are reused through the same form.

The current form consent covers up to two promotional text messages and up to two promotional emails **about the song's release**, depending on the preferences and consent selected. The post-release landing page offers the next song-drop signup while expressly referring to the scope in the form. For a subsequent release, verify that the existing form and campaign processing refer to that release before sending. A general recurring future-releases opt-in would need a separately approved consent and campaign workflow review. The form definition, response schema and delivery system have been left intact.

### Optional attribution

Tally supports forwarding page URL query parameters into matching [existing hidden fields](https://tally.so/help/hidden-fields). The current form has no hidden fields for source or release attribution. Do not add new response columns or change Apps Script mappings for this feature. Source-specific UTM parameters may be used on the promotional links for existing link analytics, and a future attribution extension can be evaluated if a suitable existing schema field is identified. A dedicated release path identifies the destination for marketing links without requiring any change to the signup data.

### PUSH.fm mailing-list control

The public Chance With You campaign has its optional artist mailing-list checkbox disabled. [PUSH.fm's original announcement](https://blog.push.fm/11459/build-mailing-lists-pre-save-fan-email-collection/) describes enabling email collection as an optional campaign feature, while the [current support documentation](https://support.push.fm/kb/collect-emails-through-links/) describes pre-save email collection without specifying how to disable it. A [third-party setup guide](https://sslmusic.net/how-to-create-a-spotify-pre-save-link-with-push-fm/) describes an Email Collection switch. For future campaigns, the artist can configure that switch in the provider dashboard before publishing. Tally remains the primary NaturoSynth signup, with no integration or import from PUSH.fm's audience data.

## Local verification

Run `npm test -- --watchAll=false --runInBand` and `npm run build` in both projects. Release logic and landing-page tests use fixtures, admin editing tests use a mock repository, and notification integration tests mock the form and widget without submitting subscriber data. Test authorization only up to the sign-in page in a fresh browser context. Production Firestore writes, storage uploads, merging and deployment require separate approval.

### Promotional landing validation

The website suite passes 23 tests and the admin suite passes 9 tests. Both production builds complete. The admin build reports pre-existing warnings in unrelated components. Local Chromium browser checks used a 1440 ? 960 desktop and a 390 ? 844 mobile viewport, mocked the Firestore release responses and Tally widget, tested direct routes and page reloads against the configured rewrite patterns, and opened the public PUSH.fm campaign with no authorization. The signup mock does not submit. The actual Vercel preview/direct navigation must be validated after approval. Desktop and mobile screenshots are in `artifacts/presave-landing/`.


### Embedded campaign layout

PUSH.fm documents the [full campaign website integration](https://blog.push.fm/23313/free-artist-website-push-fm-pre-save/) and [campaign artwork, title, artist, date and service settings](https://support.push.fm/kb/how-to-make-a-pre-save/). No documented platform-only widget was found. The promotional page therefore delegates the entire pre-save release card to PUSH.fm. The iframe eagerly loads its original public campaign URL, retains its full consent and privacy content, and has a 350px maximum width and a compact 770px height (750px at widths of 360px and below). The current campaign fits without internal scrolling in the tested desktop and mobile configurations. Future campaigns with longer content may still scroll inside the frame because no supported cross-origin dynamic-height integration was found. The standalone campaign link remains visible. After the scheduled release, the native artwork, release title, date and streaming actions return.

In the final layout the complete notification form sits beside the campaign on desktop screens and immediately below it on mobile. The optional signup uses the existing dark palette, and the desktop campaign can use the configured release artwork for a subtle background. The mobile layout avoids downloading the artwork again. The Tally form and notification workflow remain unchanged. The final screenshots are in `artifacts/presave-final/`.


### Final layout validation

The final website test suite passes all 23 tests. The admin test suite passes all 9 tests. Both production builds succeed, with existing admin lint warnings and stale Browserslist data. Local Chrome checks served the built application with mocked Firestore responses and the actual public PUSH.fm campaign and Tally form. Both dedicated routes, the hosted campaign link, the simulated January 8 release boundary and the static drop page worked. Layouts were checked at 320, 390, 430, 768 and 1440 CSS pixels. No horizontal page overflow was observed. The Tally widget dynamically adjusted from approximately 500px to 946px (Text), 838px (Email) and 1,223px (Both) at 390px. Both applicable consent sections could be reached by scrolling the outer page. No form responses or music authorizations were submitted. The final full mobile screenshot uses a tall viewport of the same 390px width to show both complete embeds; the separate initial screenshot records the 390 × 844 viewport.
