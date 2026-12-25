# PromptShield Agentified

PromptShield's existing security playground is unchanged in theme and remains usable
without the assistant. The assistant can read sanitized assessment summaries and run the
existing deterministic checks against the prompt and scenarios already selected. Prompt
text and tool definitions are not included in assistant state. This is a local simulation,
not a live-agent test or security certification.

## Run and test

Serve this folder with the official `serve_site.mjs` from the Open Agentic Web
`agentify-website` skill. Use that server's static-hosting headers for runtime workers and
discovery files. Configure the assistant's model in its settings; do not put provider
keys in source files or publish them.

For Cloudflare Pages, use this folder as the project root, leave the build command blank,
and set the output directory to `.`. Keep `_headers`: it enables cross-origin discovery
and applies the required restrictive CSP to the coded-tool sandbox worker.

Run the focused page-action tests from this folder:

```powershell
npm test
```

Rebuild or check `promptshield.network.json` from `promptshield.hocon` with the official
`build_network.mjs` script. Do not hand-edit generated network or discovery files.
