# Security headers

Set for every route in `apps/web/next.config.ts` (`headers()`).

| Header | Value | Notes |
| --- | --- | --- |
| `X-Content-Type-Options` | `nosniff` | |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | |
| `Permissions-Policy` | camera, microphone, geolocation, payment, usb and interest-cohort off | Autoplay and fullscreen stay available for the hero videos and the video modal. |
| `Content-Security-Policy` | `frame-ancestors`, `base-uri`, `object-src`, `form-action` | Enforced. |
| `Content-Security-Policy-Report-Only` | Full policy | Not enforced yet, see below. |
| `Strict-Transport-Security` | Set by Vercel | Do not add it in the app. |

`X-Powered-By` is switched off with `poweredByHeader: false`.

## Framing

There is no `X-Frame-Options` header on purpose: the Sanity Presentation tool loads the site in an
iframe. `frame-ancestors` allows the site itself, `https://zeraus.sanity.studio`,
`https://*.sanity.studio` and `https://www.sanity.io`. Outside production it also allows the local
Studio at `http://localhost:3333`.

## Report only policy

The full policy lists every origin the site loads from today:

- Cloudflare Turnstile (`challenges.cloudflare.com`): script, frame and connect for the contact form.
- Google Fonts (`fonts.googleapis.com`, `fonts.gstatic.com`): imported by the theme stylesheet.
- Sanity (`cdn.sanity.io`, `*.api.sanity.io`, `*.apicdn.sanity.io`): images, video files and live content.
- YouTube (`www.youtube-nocookie.com`, `www.youtube.com`): rich text embeds and the video modal.

There is no reporting endpoint. Violations only show in the browser console, so check the console
on each page type (home, a page with a form, a case study, a service) before enforcing.

Known gaps to close before moving it to `Content-Security-Policy`:

- `script-src` and `style-src` need `'unsafe-inline'` for the theme boot script, JSON-LD and inline
  styles. Enforcing without it needs nonces.
- The rich text "URL embed" block accepts any `https` URL, so an embed from a new provider needs
  its origin added to `frame-src`. Non `https` URLs are not rendered.
- A video modal URL from a provider other than YouTube needs its origins added to `script-src` and
  `frame-src`.
- Development needs `'unsafe-eval'` in `script-src`, which the report only policy flags locally.
