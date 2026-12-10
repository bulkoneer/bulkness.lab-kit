# Codex profile

The core repository is harness-independent. Codex reads `AGENTS.md` from the repository and ancestor directories. The project skill location `.agents/skills/` is recognized by current Codex documentation and is also supported by Pi, so the template uses that portable layout.

Start a Codex session at the laboratory repository root and ask it to follow `.lab-kit/docs/first-deployment.md`. Review the deployment plan before it installs dependencies or accesses services. Keep organization controls in the actual Codex execution environment; `policy.yaml` is guidance and is not an enforcement boundary.

Do not install a personal MCP server, account, model, or global skill as a prerequisite. If Codex lacks an optional capability, mark that research capability unverified or unavailable and continue the independent core workflow.

References: [Codex prompting guide](https://developers.openai.com/cookbook/examples/gpt-5/codex_prompting_guide) and [OpenAI CLI skill installation guide](https://developers.openai.com/api/reference/cli).
