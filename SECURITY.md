# Security

Please report a security problem privately: open the **Security** tab of this repository on GitHub and choose **Report a vulnerability**. Don't open a public issue for it.

Say what you did, what happened, and which browser you use. If a file is needed to show the problem, send one without private content.

What matters most here:

- Anything that sends a file, its name or its text somewhere.
- A document or web page that runs a script when it is converted or shown. Everything drawn on screen goes through `lib/cleanHtml.ts`.
- `app/api/scrape` opening an address inside the server's own network. `lib/safeUrl.ts` is the guard.
- Another website putting text into Studio. `lib/studioMessages.ts` decides what is accepted.
