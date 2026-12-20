> *In the name of Allah, the Most Gracious, the Most Merciful.*

During my early days of learning web security, hunting on unpaid, self hosted VDPs just to build practical experience, I found my first reflected XSS in a way so simple that I couldn’t believe it at first.

## Initial Exploration

At the time, I stumbled across a college website’s VDP. The design looked pretty dated, so I decided to try my luck. It was a typical college site with student and teacher login portals, a few blog posts, and a homepage. Nothing too complex. Honestly, I didn’t know much about choosing good, long term programmes back then. I started the usual way: browsing the site like a normal user and noting every feature.

## Spotting the Reflection

When I reached the student login portal, I entered a basic SQL payload. It didn’t work, and I got a generic `"Invalid username"` message. That’s when I glanced at the URL and spotted a new parameter:

```text
?error=Invalid+username
```

For the first time, my hacker instincts kicked in. Something about that felt off. To verify, I replaced the value with random text, and sure enough, it reflected right onto the page. Next, I tried an `<h1>` tag, and it worked.

## Bypassing the Filter

Curiosity took over. I pasted a basic `<script>alert()</script>` XSS payload, but it was blocked with a `403 Forbidden` response. I tried a few variations, but they were still blocked.

So I stepped back and started testing HTML tags one by one to see what slipped past the filter. That’s when I discovered `<img>` was allowed. I built `<img src=x onerror=alert()>`, only to hit another `403`. Encoding didn’t help either.

Instead of guessing randomly, I broke the payload down word by word to find exactly what triggered the block. Turns out, `alert()` was blacklisted. I tested `confirm()` and it worked, then switched to:

```html
<img src=x onerror=confirm()>
```

And finally, the XSS popup fired.

![XSS PoC Screenshot](https://raw.githubusercontent.com/RaqinAlAsraar/portfoliov3/refs/heads/main/images/college-xss.jpg)

## Root Cause & Remediation

At its core, the site was trusting an error message directly from a URL parameter and relying on a weak keyword blacklist. Instead, error messages should be handled strictly on the backend, and any user controlled text rendered in HTML should be properly output encoded. I reported the issue, and the team thanked me once it was patched.

## Key Takeaway

My biggest takeaway from this wasn’t just getting my first popup. **It was learning to read how an application behaves instead of blindly pasting payloads.** Once I mapped out what the filter allowed and blocked, building a working bypass was straightforward. The better you understand the code, the better your chances of breaking it.

---

*By Rαqιη Αλ Αѕʀααʀ*
