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
- 2026-12-03 · Maker chose build: Fix all 8 blocking findings and the 4 missing/partial promise gaps in one build pass. When done: (1) The calculator form and result well on / carry data-capabil — why: All 8 blocking findings and 4 promise gaps trace to one cause: the build did not implement what the tool-specs, approved drafts and copy-freeze specify. The data-capability attributes are the platform's standard way to find and drive tools (from run_c2ebabb9-e5c)
- 2026-12-03 · Maker chose build: Fix the prerender failure for /pricing/: register a native route component for `/pricing/` in the `nativeRoutes` object in `components/PageRenderer.tsx` so the — why: The build check fails at prerender because components/PageRenderer.tsx:270 throws `native_route_missing:/pricing/` — the `nativeRoutes` lookup at line 268 (`nativeRoutes[normalizeRoutePath(route.path)] ?? nativeRoutes[route.path]`) returns (from run_3637c9fa-091)
- 2026-12-03 · TDEE 样例（30 男、5'10"、180 磅、×1.375）出维持 2,451 / BMR 1,783；目标预设 −500/0/+500 = 1,951/2,451/2,951。 — why: 冻结方案 T2 与冻结文案 "a surplus of about the same size" 都是 +500；旧记忆的「增 300 为 2,751」在竞品拆解里没有出处（三家增肌档是 +250/+500/+1000），按冻结方案执行。 (from run_2a89541d-602-design)

## Open issues
- 2026-12-03 · repository_not_bound blocked every build until this site's repo was created and bound: supoju/tdee-calculator (2026-12-03). If working copies are refused again, check the binding first (github_api shows site.repository)  — why: Turn 2: the site had no repository at all (site.repository was null), and the platform refused working copies 3 times in a row. The repo now exists and report_repository returned bound:true, but the refusal persisted within the run, so the platform's reset/ re (from run_3637c9fa-091)

## Lessons
- 2026-12-03 · 文档正文写的字级档、按钮高度必须和 visual_recipe.css 逐档一致（本例 h2=26px 对应 typeScale 1.5），正文引用验收样例只能用 tool_specs 里真实存在的 id（sample-a-imperial 等），不能自造 basic / goal-switch。 — why: 复审发现 prose 写「六档 52/28/19/17/14」而 CSS 的 h2 是 26px，且引了两个不存在的样例 id；工程师会照 prose 做错字号，QA 也找不到被引的验收样例。 (from run_2a89541d-602-design)
- 2026-12-03 · 按钮 hover/active 换白字落在 #8E6708 / #75540A；次按钮 hover 变墨底白字，绝不褪成地色。 — why: 实测主按钮按下态墨字对 #75540A 只有 2.5:1，次按钮 hover 褪到 #F6F1E7 读起来像禁用。 (from run_2a89541d-602-design)
- 2026-12-03 · 首页计算台卡必须左右分栏（操作数在左、结果井在右），体脂等高级项默认收起，手机顺序为标题→工具→导语与照片。 — why: draft-render #1 实测：纵向堆叠让 Calculate 底边落在 957px、结果井在 900px 折线之下，手机上按钮在 1,971px，工具闭环不在一屏。 (from run_2a89541d-602-design)
- 2026-12-01 · TDEE Calculator 的验收数是 30 岁男、5 英尺 10 英寸、180 磅、轻度 ×1.375：维持 2,451，基础代谢 1,783，减 500 为 1,951，增 300 为 2,751。不要改成竞品的 2,549 示例。 — why: 三家网页工具对这组输入给出同一个数，对不上会被当成工具坏了。 (from run_7d93c021-49b-design)
