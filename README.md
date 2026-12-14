# Secret Santa

A static Secret Santa organizer for GitHub Pages. It draws a single random cycle: every player gives to exactly one other player and receives from exactly one other player. Matches are kept in the current browser tab and sent individually; they are not displayed on the page. The organizer can still inspect browser data and outgoing requests, so this does not provide secrecy from the organizer.\
Deployed link: https://pranshu-rastogi.github.io/secret-santa/

# For Developers and future enhancers 
## Run locally

1. Open a terminal in this folder and run `python3 -m http.server 8000`.
2. Visit `http://localhost:8000` in a modern browser.
3. Enter the player count, budget, date, and each player's name and email. Review the details and select **Draw names & send**.

Keep the page open until sending finishes. Reloading loses the draw and its delivery status.

## Publish on GitHub Pages

Upload the site files to a GitHub repository, then enable Pages under **Settings → Pages**, choosing the branch and root folder. Visit the resulting HTTPS URL and test delivery. Relative paths allow the site to work under a repository subpath.

Never publish passwords or private keys, even if encrypted alongside their decryption key. Remove any such information from the public copy and repository history before publishing.

## Set up email

GitHub Pages is static and cannot send email itself. This app calls [EmailJS](https://www.emailjs.com/docs/rest-api/send/) directly from the browser. You need your own EmailJS account and an email service that supports sending from an address you control. Connect a supported sender and use an address authorized by that service. You cannot set a From address simply by typing it into the template.

1. Connect an email service in the [EmailJS dashboard](https://dashboard.emailjs.com/). Configure its sender according to the provider's requirements.
2. Create an email template. Set **To Email** to `{{to_email}}` and, if available, **To Name** to `{{to_name}}`. Set the From address/name in the service or template as supported by your provider. Do not use the recipient address as the sender. A suggested subject is `Your Secret Santa match is here!` and body:

   ```text
   Hi {{to_name}},

   You're the Secret Santa for {{recipient_name}}!
   Gift budget: {{budget}}
   Exchange date: {{event_date}}

   Keep it a secret and happy gifting!
   ```

3. The EmailJS **Service ID**, **Template ID**, and **Public Key** are already configured in `app.js` and are not shown in the user interface. Update `emailConfig` there if you change accounts or templates. Never put an EmailJS private key, email password, or other secret in the website.
4. Click **Draw names & send** once. Keep the page open while it sends. EmailJS accepts requests at a limited rate; the app spaces them out. An accepted request does not guarantee inbox delivery. If requests fail, check your EmailJS settings and history before retrying. A network failure can leave delivery uncertain, and retrying could send a duplicate. Reloading or closing the page loses the draw and its send status; a new draw may conflict with emails already sent.

EmailJS public keys are visible in browser requests. Configure its account security, allowed origins and usage limits as appropriate. The template receives the player's name and email, match name, budget, and date; use a service and account you trust. Verify the exact template and sender with a small test before a real event.


EmailJS public keys are visible in browser requests. Configure its account security, allowed origins and usage limits as appropriate. The template receives the player's name and email, match name, budget, and date; use a service and account you trust. Verify the exact template and sender with a small test before a real event.

