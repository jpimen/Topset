# Password recovery

Topset uses Supabase Auth's password recovery email link. The link redirects to `/reset-password`, where the user sets a new password. The page updates the password through Supabase Auth and signs the recovery session out afterward.

## Hosted email delivery

The hosted project currently has no custom SMTP provider configured. Supabase's built-in sender only sends to organization member email addresses and is limited to two emails per hour. Other users will see an `email_address_not_authorized` error; repeated requests can hit `over_email_send_rate_limit`.

To send recovery emails to all Topset users, configure a custom SMTP provider in Supabase **Authentication → Emails → SMTP Settings**. For Resend, verify a domain you control, create an API key, then use `smtp.resend.com`, port `465`, username `resend`, and that API key as the password. Set the sender address to an address on the verified domain. Keep the API key in Supabase's SMTP settings; never add it to the frontend or commit it to this repository.

After SMTP is enabled, verify that `/reset-password` remains in the project's **Authentication → URL Configuration → Redirect URLs** list.

The deployed Supabase project must allow the app's `/reset-password` URL under **Authentication → URL Configuration → Redirect URLs**. The production URL and current preview URL are configured in the hosted project. Local Supabase also allows `http://localhost:5173/reset-password` in `supabase/config.toml`.
