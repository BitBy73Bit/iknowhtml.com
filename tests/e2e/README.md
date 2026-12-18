# End-to-end tests

A small Playwright suite for the site's front end:

| Spec | Checks |
|---|---|
| `pages` | Why, Leaderboard, Submit and the success page load with their heading and the header links; unknown URLs 404 |
| `card` | `/` redirects to a random submission card with its title, image and vote buttons; "Give me another" works |
| `leaderboard` | Submissions are listed and ranked by votes; an entry opens its card |
| `voting` | Upvoting and downvoting change the tally, and the vote is saved |
| `submit` | A submission with a passed captcha is saved disabled and the admin is emailed; without a captcha it's refused |
| `product` | The sticker pack page shows the product and its Stripe payment link |

Every test runs on desktop Chrome and a Pixel 7.

## Running

Against the local DDEV site, with a copy of the production database imported:

```bash
npm run test:e2e:setup   # once: installs Playwright and Chromium
npm run test:e2e
```

Before the first run, put hCaptcha's test keys in `.env`, so the submit test can pass the captcha:

```
HCAPTCHA_SITE_KEY=10000000-ffff-ffff-ffff-000000000001
HCAPTCHA_SECRET_KEY=0x0000000000000000000000000000000000000000
```

Locally, mail goes to Mailpit (`config/app.php`), so the submit test never emails a real inbox. Submissions it creates are titled `E2E TEST …` and deleted at the end. Votes are left in the local database.

`BASE_URL` points the suite elsewhere. It refuses production unless `E2E_ALLOW_PROD=1` is set, and even then only the read-only specs run (`voting` and `submit` are skipped).
