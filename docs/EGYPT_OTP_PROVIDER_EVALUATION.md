# SALAHCO — Egypt OTP Provider Evaluation

Status: preparation only. No provider is contracted, no credentials are stored, no SMS balance has been purchased, and production authentication settings have not been changed.

## Business requirements
- Egypt-first phone OTP for customer sign-in and registration.
- Prefer EGP billing with InstaPay or mobile wallet.
- No monthly subscription or forced prepaid commitment during development.
- Keep all provider credentials server-side; never expose them in `index.html` or browser JavaScript.
- Preserve existing Supabase users, profiles, services, requests, invoices, and RLS policies.

## Shortlist (27 Dec 2026 public information)

### Candidate A — SMB Agency / SMB SMS
- Publicly advertises OTP, REST API, Egypt network coverage, sender-name registration, delivery reports, and payment by bank transfer, InstaPay, or mobile wallet.
- Public price page: 5,000 SMS for EGP 1,350 (EGP 0.27/SMS); smaller custom quantities start at 1,000 SMS. No monthly or setup fee is advertised.
- Sender ID approval requires business documentation (commercial register and tax card may be requested); approval is subject to mobile network acceptance.
- Terms say the account is prepaid and that charges apply when messages are sent to the network; undelivered messages may still be charged depending on cause.
- Important blocker: obtain the current API reference, authentication method, sandbox/test mode, OTP template rules, delivery-status semantics, rate limits, sender-ID approval requirements, and smallest possible test top-up directly from the provider before implementation or purchase.

### Candidate B — Cash Misr / ConnectPay
- Publicly advertises OTP, API integration, branded sender ID, and Egypt-only sending.
- Public pricing: EGP 0.25/message below 1,000 purchased monthly; EGP 0.22 at 1,000–4,999; EGP 0.20 at 5,000–9,999; EGP 0.18 at 10,000+.
- Published prices exclude VAT. Credit is stated not to expire.
- Sender ID approval requires commercial/tax documentation or proof of brand ownership plus a signed authorization letter. The site states approval timelines vary by operator.
- Important blocker: obtain API documentation, account minimum/top-up, payment methods, sandbox, VAT-inclusive total, and OTP route/throughput details.

### Candidate C — Akedly
- Authentication-focused API with multi-channel routing and developer/test mode.
- Public pricing is dynamic and depends on channel/provider/volume. Standard billing is generally per message; pay-per-success is limited to qualifying enterprise accounts.
- Its public documentation states its shared WhatsApp sender excludes Egyptian destinations; Egypt traffic may therefore fall through to Telegram/SMS unless the customer connects its own WhatsApp Business Account.
- Not selected as primary at this stage because EGP final pricing and an Egypt-specific low-volume route need confirmation.

## Proposed technical architecture
1. Keep Supabase Auth as the identity/session authority.
2. If using a local SMS API not natively supported by Supabase, integrate through Supabase Auth's Send SMS Hook (or a secure Edge Function adapter if required by the provider's API).
3. Store provider API keys only in Supabase secrets/server environment. Never commit secrets.
4. Preserve the current client-side phone/OTP flow; change only the server-side delivery adapter after provider docs are validated.
5. Add strict per-phone and per-IP rate limits, CAPTCHA/abuse protection, OTP expiry, resend cooldown, and delivery/error logging without logging OTP values or secrets.
6. Use Supabase test phone numbers/fixed codes only for development. They do not prove live SMS delivery.
7. Test on a controlled Egyptian number and verify delivery across networks before enabling public signup.

## Go / no-go checklist
- [ ] Provider confirms OTP/transactional messages are permitted on the selected route.
- [ ] Current API documentation and a working sandbox/test credential are supplied.
- [ ] EGP price including VAT and exact minimum purchase are confirmed in writing.
- [ ] InstaPay/mobile wallet payment path is confirmed.
- [ ] Sender ID SALAHCO requirements and approval timeline are confirmed.
- [ ] Provider supplies delivery/error response semantics and rate limits.
- [ ] Secure server-side integration is reviewed.
- [ ] Test OTP is delivered to controlled numbers on relevant Egyptian networks.
- [ ] Production switch is approved only after the above checks.

## Official references
- SMB SMS: https://sms.smb-agency.co/
- SMB SMS terms: https://sms.smb-agency.co/Terms.aspx
- Cash Misr SMS Gateway: https://e-misr.com/sms-gateway.php?lang=en
- Akedly pricing: https://akedly.io/pricing
- Akedly developer docs: https://docs.akedly.io/
- Supabase Send SMS Hook: https://supabase.com/docs/guides/auth/auth-hooks/send-sms-hook
- Supabase phone login: https://supabase.com/docs/guides/auth/phone-login

Last reviewed: 27 December 2026.
