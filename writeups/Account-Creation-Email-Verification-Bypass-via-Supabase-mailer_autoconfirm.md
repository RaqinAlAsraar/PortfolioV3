# Account Creation Email Verification Bypass via Supabase `mailer_autoconfirm`

*During testing a B2B website, I found a configuration that wasn’t supposed to be true. One small oversight led to an authentication bypass.*

> *In the name of Allah, the Most Gracious, the Most Merciful.*

First, I would like to declare that because of the security policy of the program, I will keep the website name redacted. During testing a B2B startup platform, which was about creating an online shop and managing it, I came to know that it was using **Supabase** for storing users’ account data.

## Discovering the Misconfiguration

One endpoint caught my eye in Burp history, which was `/auth/v1/settings`. Visiting it printed many configurations in JSON, and one of them was:

```
"mailer_autoconfirm": true
```

All I did was copy the JSON and feed it into AI to know if anything was worth my attention. That is when I learned that when `mailer_autoconfirm` is `true`, Supabase's standard signup endpoint (`POST /auth/v1/signup`) does not send a confirmation email and does not wait for one. It creates the user, sets `email_confirmed_at` immediately, and returns a full session (`access_token`, `refresh_token`) right away.

Normally, with `mailer_autoconfirm` set to `false`, signing up would leave the user unconfirmed until they clicked a link or entered a code, and you wouldn't get a usable confirmed session from that call.

## Understanding the Intended Signup Flow

When I visited this Supabase standard signup endpoint, it was functioning and active. First, let's look at how the account creation flow worked on the frontend. The normal signup flow looks like this:

```
User fills signup form on app.redacted.com
        │
        ▼
POST /functions/v1/signup-with-branded-verification   (redacted’s own function)
        │
        ▼
POST /functions/v1/send-signup-otp                    (emails a 4 digit code)
        │
        ▼
User enters code → POST /functions/v1/verify-signup-otp
        │
        ▼
Account is verified → user logs in
```

After login, the app runs a check called `requireVerifiedEmail()`. It looks at the logged in user's `email_confirmed_at` field, which is a timestamp stored in Supabase's user record. If the field has a value, the app treats the email as verified. That is what unlocks the product and shows `"Email verified"` in the Setup Guide.

Redacted built its own OTP flow, but it never closed off the underlying Supabase endpoint. Supabase's `/auth/v1/signup` is still reachable from the internet by anyone with the public `anon` key, and it's supposed to be reachable, because that's how Supabase signup works.

So there were two doors into account creation:

- **Front door:** the branded form → Redacted's function → OTP → verified.

- **Side door:** call Supabase's `/auth/v1/signup` directly → autoconfirm → verified.

## Proof of Concept (Verification)

Look at any request going to `*.supabase.co`, and copy the `Apikey` header value.

Instead of using the website's signup form, call Supabase's own signup endpoint directly:

```
POST /auth/v1/signup HTTP/2
Host: redacted.supabase.co
Apikey: <anon key here>
Content-Type: application/json

{"email":"userdontexist@email.invalid","password":"Passwd1234"}
```

*(Bonus: the server wasn't even checking if the email was valid, spam, or deliverable. As long as the email structure looked fine, the account was created.)*

What came back was `HTTP 200` with:

- `access_token` and `refresh_token` (a working session)

- `"email_confirmed_at": "YYYY-MM-DDT16:14:23Z"` (already confirmed)

After that, go to `https://app.redacted.com/auth` and log in with that email and password:

- No OTP prompt.

- No `"verify your email"` screen.

- You land directly on `/get-started`.

- **Settings → Profile** shows the unowned address with the **Owner** role.

- The **Setup Guide** shows `"Email verified."`

I reported the vuln and later the security team awarded me $$$ bounty.

## Impact

This single misconfiguration opened an unintentional backdoor for attackers to sign up without any verification using anyone's email, even invalid ones. There was no rate limit either, which could have led to resource exhaustion if someone wrote a script to keep creating fake accounts.

## The Takeaway

**Always be curious about whatever you see.** You don’t need to learn everything before you begin hunting; most of the things you learn happen once you start. Also, as a developer, you should make sure that nothing is left misconfigured.


*By Rαqιη Αλ Αѕʀααʀ*

