# dsh-approval-guidance

A [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (DSH) plugin
that adds an optional guidance box below tool approval prompts. While deciding
whether to allow a privileged action, you can leave a note for the agent: it is
sent as your next user message and applies from the next step.

![Approval prompt with the optional guidance box below it; the tool details are redacted](docs/preview.png)

- **Approval cards only**: it appears below the existing approval card, which
  keeps its normal **Allow once** and **Reject** controls.
- **Guidance, not a verdict**: the note cannot change the pending tool call.
  Reject with a note to ask the agent for a different approach.
- **Scoped to the current session**: the note is ordinary session history and
  affects later steps in this session; it does not change global permissions.
- **Both decisions**: Allow once and Reject send the note the same way. If the
  note cannot be sent, the decision is not submitted; retry or clear the note.
- **Safe retries**: repeated attempts with the same note reuse one Host request
  id, so a lost acknowledgement does not duplicate the message.
- **Chinese and English UI copy.**
- **No network calls of its own**: the note is written to the local DSH session.

## Requirements

- DeepSeek Harness **0.3.0-rc.1** or newer. The plugin uses the Web approval
  card and composer chain surfaces; breaking changes there can require updates.
- Desktop or Web build.

## Install

### From this repository (local folder)

1. Clone the repository somewhere permanent:

   ```sh
   git clone https://github.com/MeiMuyi/dsh-approval-guidance.git
   ```

2. In DSH open the **Plugins** page in the sidebar, then **Add plugin**, and
   select the cloned folder (the one containing `package.json`).
3. Confirm the new row in Plugins, then restart DSH (or reload the Web app).
   The guidance box appears below the next approval card.

### Update

Pull the repository and restart DSH. No build step or dependencies are needed.

## Plugin market index

This repository publishes a DSH **plugin market index** so the plugin can be
installed from **Plugins → Discover**:

```
https://raw.githubusercontent.com/MeiMuyi/dsh-approval-guidance/main/market-index.json
```

In DSH open **Plugins → Discover → Index sources → Add index source**, paste the
URL, then install **Approval guidance** from that index. Friends can add the
same URL.

> If your DSH has no **Discover** tab, enable the optional `plugin-market` bundle
> in your profile first; the market is index-driven and off by default in some
> compositions.

The index pins an exact Git commit. After changing the plugin, update
`versions[0].source.commit` (and `publishTimestamp`) in `market-index.json` and
push again, or add a new version entry.

## Usage

1. When a **Waiting for approval** card appears, type into the guidance box
   below it (optional).
2. Choose **Allow once** or **Reject** on the card.
3. The note is sent first to the current session. The plugin then submits the
   approval decision. The agent reads the note at its next step, after the
   pending tool call returns.
4. Leave the box empty to keep the original approval behaviour.

Examples:

- Allow once + `Only update the summary sheet next time`: the current tool call
  runs; the agent learns the constraint for its next step.
- Reject + `Use the CSV file instead of the workbook`: the current tool call is
  blocked; the agent can re-plan and ask for approval again.
- Reject without a note: behaves like the original Reject button.

Drafts stay in the page per approval request and are restored if you switch
sessions and come back. They are not saved to disk.

## How it works

- The Client half registers a higher-priority `conversation.composer` chain entry
  for pending approvals. It renders the built-in `conversation.approval.card`
  factory and adds the guidance box below it.
- Choosing Allow or Reject sends the trimmed note as a `steer` user message
  through `ctx.sessions.binding(sessionId).session.prompt(..., 'steer')` and waits
  for the Host to accept it before settling the approval.
- A note is a next-step input, not a queued next-turn message. While the approval
  is pending the agent is already in a step; the note is consumed by the step
  after the current tool call resolves. If this was otherwise the last step, the
  steering input keeps the turn open for one more step.
- The note is saved as an ordinary user message in the session log. It is visible
  to the model, survives reload/resume, and is copied into forks.
- If sending the note fails, the approval remains pending and the card is
  unlocked. The error is shown under the box; retry with the same text, or clear
  it and decide without a note.

## Notes and limitations

- The note cannot change the pending tool call's arguments, command, or execution
  mode. The approval seam only returns an allow/reject outcome. To influence the
  current action, choose **Reject** and explain the desired change.
- Scope is the current session. Other sessions, other agents, already-running
  subagents, and already-running background jobs or terminals do not receive the
  note directly; the agent can act on it in later steps.
- The note is a one-time steering message, not a persistent system rule. Like any
  ordinary user message it remains in history subject to context compaction.
- Only the Web approval card is enhanced. Other approval channels, such as ACP
  automation, are unchanged.
- The plugin adds no network calls beyond the local DSH Host connection. The DSH
  Host may of course send the session to its configured model provider as usual.
- This repository contains the plugin source only; it does not install or run
  anything outside the DSH profile.

## Compatibility

Built and tested against DSH `0.3.0-rc.1`. The plugin depends on the
`conversation.composer` chain, the `conversation.approval.card` factory, and the
Client `sessions` / `locale` / `slots` services; breaking changes there can
require updates.

## License

[MIT](./LICENSE)
