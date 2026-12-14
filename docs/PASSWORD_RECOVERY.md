# Password recovery

Topset uses Supabase Auth's default password recovery email link, so no custom SMTP service or email template is required. The link redirects to `/reset-password`, where the user sets a new password. The page updates the password through Supabase Auth and signs the recovery session out afterward.

The deployed Supabase project must allow the app's `/reset-password` URL under **Authentication → URL Configuration → Redirect URLs**. The production URL and current preview URL are configured in the hosted project. Local Supabase also allows `http://localhost:5173/reset-password` in `supabase/config.toml`.
