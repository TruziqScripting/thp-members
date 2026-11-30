# Auth-instellingen (Supabase dashboard, eenmalig door Omar)

Project `thp-command-center` → Authentication.

1. **URL Configuration**
   - Site URL: `https://truziqscripting.github.io/thp-members/`
   - Redirect URLs: `https://truziqscripting.github.io/thp-members/**`
2. **Emails → Templates**: zet de code in **Magic Link** én **Confirm signup** (nieuwe leden krijgen eerst Confirm signup):
   ```html
   <h2>Je THP-code</h2>
   <p style="font-size:28px;letter-spacing:6px"><b>{{ .Token }}</b></p>
   <p><a href="{{ .SiteURL }}?token_hash={{ .TokenHash }}&type=email">Of log in met deze link</a></p>
   ```
   De code werkt ook in de geïnstalleerde iPhone-app; de link werkt op elk apparaat.
3. **SMTP (verplicht voor echte leden)**: de ingebouwde Supabase-mail stuurt alleen naar leden van het Supabase-team
   (andere adressen: "Email address not authorized") en maximaal ~2 mails per uur. Stel Custom SMTP in
   (bijv. Resend, gratis tier) onder Authentication → Emails → SMTP Settings, en zet daarna de rate limit op het gewenste aantal.
