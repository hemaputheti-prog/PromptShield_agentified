# PromptShield Agentified

PromptShield is a browser-based prompt-safety playground. Select the checks and scenarios
you want to evaluate, run the deterministic assessment, and review the results and
recommendations. The optional assistant can explain the saved assessment.

## What it does

- Runs the selected, rule-based checks against the prompt and scenarios in the page.
- Summarizes results and recommendations for review.
- Loads `.txt` and `.json` files into the system-prompt field as raw text.
- Keeps the original security playground usable without the assistant.
- Gives the assistant sanitized assessment results rather than the prompt text or tool
  definitions.

This is a local simulation, not a test of a live AI agent and not a security certification.
Passing checks do not guarantee that a prompt or system is secure.

## Use it on your device

After the site is deployed, open its HTTPS address in a current desktop or mobile browser.
There is nothing to install. To use the assistant, choose a model provider and configure
your key in the assistant's AI model settings. Provider usage may incur charges. Never put
API keys in this repository.

## Run locally

You need Node.js with npm. In PowerShell, open this folder and run:

```powershell
npx wrangler pages dev .
```

On its first run, `npx` may ask to download Wrangler. Open the local URL printed in the
terminal (usually `http://localhost:8788`). Keep the terminal running while you use the
site. The local URL is for this computer; use the deployed HTTPS address on phones or
other devices.

## Test

From this folder, run:

```powershell
npm test
```

## Deploy with Cloudflare Pages

Connect this repository to Cloudflare Pages with the repository root as the project root.
Choose no framework preset, leave the build command blank, and set the build output
directory to `.`. Keep the `_headers` file: it enables cross-origin discovery and applies
the restrictive Content Security Policy required by the coded-tool sandbox worker.

This is a static browser app. It does not provide a public MCP server; that requires a
separate application host.
