# Password recovery email setup

The website requests recovery emails through Supabase Auth and verifies the code with `verifyOtp` using type `recovery`. The local Supabase configuration points to `supabase/templates/recovery.html`, which renders the six-digit code with `{{ .Token }}`.

For a hosted Supabase project, update the recovery email template in **Authentication → Email Templates → Reset Password**. The template must display `{{ .Token }}` instead of relying on `{{ .ConfirmationURL }}`. Supabase's hosted email template settings are managed in the Supabase dashboard and are not changed by pushing this repository.

After updating the hosted template, request a reset from `/forgot-password`, enter the six-digit code from the email, and choose a new password. Supabase's email delivery settings and rate limits still apply.
