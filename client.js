window.__ModuleLoader__.load({
  id: 'dsh-approval-guidance',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useId, useState } = React

    const NS = 'approval-guidance'
    const drafts = new Map()
    const attempts = new Map()
    const MAX_DRAFTS = 100

    function readDraft(key) {
      return drafts.get(key) ?? ''
    }

    function writeDraft(key, value) {
      if (value === '') {
        drafts.delete(key)
        return
      }
      drafts.delete(key)
      drafts.set(key, value)
      if (drafts.size > MAX_DRAFTS) {
        const oldest = drafts.keys().next().value
        if (oldest !== undefined) drafts.delete(oldest)
      }
    }

    function newRequestId() {
      if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID()
      }
      return `approval-guidance-${Date.now()}-${Math.random().toString(36).slice(2)}`
    }

    function requestIdFor(key, text) {
      const previous = attempts.get(key)
      if (previous !== undefined && previous.text === text) return previous.id
      const id = newRequestId()
      attempts.delete(key)
      attempts.set(key, { text, id })
      if (attempts.size > MAX_DRAFTS) {
        const oldest = attempts.keys().next().value
        if (oldest !== undefined) attempts.delete(oldest)
      }
      return id
    }

    const zh = {
      escalation: '工具 {toolName} 请求越权执行',
      'guidance.label': '给 Agent 的补充说明',
      'guidance.optional': '可选',
      'guidance.placeholder': '例如：重跑时只更新汇总表，不要改动其他工作表',
      'guidance.hint': '填好后点击上方的允许或拒绝按钮。无论哪种决定，说明都会作为你的下一条消息发给 Agent，从下一步生效，仅影响当前会话的后续步骤，不会改变这次等待审批的调用。',
      'guidance.replanHint': '想让它换一种做法？选择“拒绝”并写明你的要求。',
      'allowWithNote': '允许一次并发送说明',
      'guidance.error': '补充说明发送失败：{message}。可重试，或清空说明后继续允许或拒绝。',
      'decision.error': '提交决定失败：{message}',
    }

    const en = {
      escalation: 'Tool {toolName} requests privileged execution',
      'guidance.label': 'Guidance for the agent',
      'guidance.optional': 'Optional',
      'guidance.placeholder': 'e.g. On the next run, only update the summary sheet',
      'guidance.hint': 'After typing, use Allow or Reject above. Either decision sends this as your next message to the agent from the next step onward, affecting only later steps in this session; it does not change the pending call.',
      'guidance.replanHint': 'Want a different approach? Choose Reject and explain.',
      'allowWithNote': 'Allow once + send note',
      'guidance.error': 'Could not send guidance: {message}. Retry, or clear the note to continue without it.',
      'decision.error': 'Could not submit the decision: {message}',
    }

    const CSS = `
.dsh-approval-guidance-row {
  display: flex;
  justify-content: center;
  padding: 0 calc(var(--dsh-composer-side-clearance, 0px) + 16px) 12px;
}
.dsh-approval-guidance-panel {
  --dag-accent: var(--dsw-alias-brand-primary-new-colorprimary-new-color, var(--dsw-alias-brand-primary));
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
  max-width: var(--dsh-chat-content-width, none);
  padding: 10px 12px 12px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-xl, 12px);
  background: var(--dsw-specific-input-major, var(--dsw-alias-bg-layer-1));
  box-shadow: var(--dsw-shadow-lv2, none);
}
.dsh-approval-guidance-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  cursor: text;
}
.dsh-approval-guidance-label-row {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 20px;
}
.dsh-approval-guidance-icon {
  display: inline-flex;
  flex-shrink: 0;
  color: var(--dag-accent);
}
.dsh-approval-guidance-label {
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  font-weight: 500;
  line-height: 18px;
}
.dsh-approval-guidance-badge {
  padding: 0 6px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 999px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 16px;
}
.dsh-approval-guidance-textarea {
  box-sizing: border-box;
  width: 100%;
  min-height: 44px;
  max-height: 140px;
  resize: vertical;
  padding: 8px 10px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 8px;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 13px;
  line-height: 20px;
  transition: border-color 120ms ease;
}
.dsh-approval-guidance-textarea::placeholder {
  color: var(--dsw-alias-label-secondary);
  opacity: 0.75;
}
.dsh-approval-guidance-textarea:focus-visible {
  outline: none;
  border-color: var(--dag-accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--dag-accent) 20%, transparent);
}
.dsh-approval-guidance-textarea:disabled {
  opacity: 0.6;
}
.dsh-approval-guidance-hint {
  display: flex;
  flex-direction: column;
  gap: 2px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
}
.dsh-approval-guidance-replan {
  color: var(--dsw-alias-label-secondary);
}
.dsh-approval-guidance-error {
  color: var(--dsw-alias-state-error-primary);
  font-size: 12px;
  line-height: 18px;
}
`

    function errorMessage(error) {
      if (error instanceof Error) return error.message
      return String(error)
    }

    function ApprovalGuidancePanel(props) {
      return h(GuidanceFlow, {
        key: props.matched.key,
        matched: props.matched,
        t: props.t,
        renderFactorySlot: props.renderFactorySlot,
        resolveReason: props.resolveReason,
        sendGuidance: props.sendGuidance,
      })
    }

    function GuidanceFlow(props) {
      const approval = props.matched
      const t = props.t
      const hintId = useId()
      const [text, setText] = useState(() => readDraft(approval.key))
      const [error, setError] = useState(null)
      const [busy, setBusy] = useState(false)

      const decide = useCallback(async (outcome) => {
        if (busy || !approval.answerable) return
        const guidance = text.trim()
        setError(null)
        setBusy(true)
        if (guidance !== '') {
          const requestId = requestIdFor(approval.key, guidance)
          try {
            await props.sendGuidance(guidance, requestId)
          } catch (cause) {
            setBusy(false)
            setError(t('guidance.error', { message: errorMessage(cause) }))
            throw cause
          }
        }
        try {
          await approval.answer(outcome)
        } catch (cause) {
          setBusy(false)
          setError(t('decision.error', { message: errorMessage(cause) }))
          throw cause
        }
        drafts.delete(approval.key)
        attempts.delete(approval.key)
      }, [approval, busy, props, t, text])

      const onAllow = useCallback(() => decide('allowed-once'), [decide])
      const onReject = useCallback(() => decide('rejected'), [decide])

      const reason = approval.displayReason === undefined
        ? approval.reason
        : props.resolveReason(approval.displayReason)
      const title = reason === undefined
        ? t('escalation', { toolName: approval.toolName })
        : reason

      const card = props.renderFactorySlot('conversation.approval.card', {
        requestKey: approval.key,
        title,
        ...(approval.callId === undefined ? {} : { callId: approval.callId }),
        ...(text.trim() === '' ? {} : { allowLabel: t('allowWithNote') }),
        canAnswer: () => approval.answerable,
        onAllow,
        onReject,
      })

      return h(React.Fragment, null,
        h('style', null, CSS),
        card,
        h('div', { className: 'dsh-approval-guidance-row' },
          h('div', { className: 'dsh-approval-guidance-panel' },
            h('label', { className: 'dsh-approval-guidance-field' },
              h('span', { className: 'dsh-approval-guidance-label-row' },
                h('span', { className: 'dsh-approval-guidance-icon', 'aria-hidden': true },
                  h('svg', { viewBox: '0 0 16 16', width: 14, height: 14 },
                    h('path', {
                      d: 'M11.6 2.1a1.6 1.6 0 0 1 2.3 2.3L6.2 12.1l-3.1.8.8-3.1 7.7-7.7Z',
                      fill: 'none',
                      stroke: 'currentColor',
                      strokeWidth: 1.4,
                      strokeLinejoin: 'round',
                    }),
                    h('path', {
                      d: 'm10.2 3.5 2.3 2.3',
                      fill: 'none',
                      stroke: 'currentColor',
                      strokeWidth: 1.4,
                      strokeLinecap: 'round',
                    }),
                  ),
                ),
                h('span', { className: 'dsh-approval-guidance-label' }, t('guidance.label')),
                h('span', { className: 'dsh-approval-guidance-badge' }, t('guidance.optional')),
              ),
              h('textarea', {
                className: 'dsh-approval-guidance-textarea',
                value: text,
                rows: 2,
                placeholder: t('guidance.placeholder'),
                disabled: busy || !approval.answerable,
                'aria-describedby': hintId,
                'aria-invalid': error === null ? undefined : true,
                onChange: (event) => {
                  const value = event.target.value
                  setText(value)
                  writeDraft(approval.key, value)
                },
              }),
            ),
            h('div', { id: hintId, className: 'dsh-approval-guidance-hint' },
              h('div', null, t('guidance.hint')),
              h('div', { className: 'dsh-approval-guidance-replan' }, t('guidance.replanHint')),
            ),
            error === null
              ? null
              : h('div', { className: 'dsh-approval-guidance-error', role: 'alert' }, error),
          ),
        ),
      )
    }

    return {
      inject: ['slots', 'sessions', 'locale'],
      apply(ctx) {
        ctx.effect(
          () => ctx.locale.register(NS, { zh, en }),
          'approval-guidance: dictionaries',
        )

        async function sendGuidance(sessionId, text, requestId) {
          const binding = ctx.sessions.binding(sessionId)
          if (binding === undefined) throw new Error('session is not retained')
          const result = await binding.session.prompt(
            [{ type: 'text', text }],
            'steer',
            undefined,
            requestId,
          )
          if (!result.ok) throw new Error(result.error.message || result.error.code)
        }

        ctx.slots.inject('conversation.composer', () => ctx.slots.register({
          name: 'conversation.composer',
          priority: 0,
          locale: NS,
          select: ({ pendingInteraction }) => (
            pendingInteraction !== undefined && pendingInteraction.kind === 'approval'
              ? pendingInteraction
              : null
          ),
          inject: sessionId => ({
            resolveReason: reason => ctx.locale.resolveText(reason),
            sendGuidance: (text, requestId) => sendGuidance(sessionId, text, requestId),
          }),
        }, ApprovalGuidancePanel))
      },
    }
  },
})
