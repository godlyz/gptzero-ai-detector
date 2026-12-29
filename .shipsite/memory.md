# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
_(none yet)_

## Open issues
- 2026-12-29 · 本站首屏渲染未实测：站长 Cloudflare 浏览器时间用尽，首页草稿只过了 self_check_draft。搭建时请在 1440 与 390 宽度核对工具卡四态（空、就绪、下载中、结果）。 — why: 设计阶段的 render_draft 因 owner_browser_unavailable 无法运行，版式没有经浏览器验证。 (from run_93b93803-bcd-design)

## Lessons
- 2026-12-29 · The detector model (Lynote fakespot roberta browser) answers with labels "AI"/"Human", not LABEL_0/1; call it with {top_k:2} and read the entry labelled AI. — why: The first engine read LABEL_0, matched nothing, and scored every sentence as AI; the site's own "human" sample also tripped the model on two sentences, so the sample was rewritten to one the model actually reads as human. (from run_098740dc-088)
