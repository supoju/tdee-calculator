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
- 2026-12-04 · TDEEGo 全站免费：不保留收费、付费套餐、账户扣费或任何付费墙，定位就是免费 TDEE 与热量计算工具站。 — why: 老板 2026-12-04 明确决定：「这个网站就是免费版本」，并强烈反对反复保留收费；合规也禁止账户或扣费，规划停在收费/免费二选一上。 (from dijiang:turn_18629711ddad421284e6)
- 2026-12-03 · Maker chose build: When done, on / and /contact/: (1) Field edges: one shared field-border token covers text inputs, number inputs, selects and textareas at ≥3:1 against the #f6f1 — why: All 7 blocking findings plus the tester's two defects are implementation gaps in the built pages; no plan, copy or pricing decision is wrong. (a) The form-control edge is a cream hairline at 1.18:1 against #f6f1e7 (WCAG 1.4.11 needs 3:1) — (from run_fc2f4d27-313-infra-qa)
- 2026-12-03 · /contact/ 第一屏必须是渲染出的 h1（content/contact.json 的 "Contact Us" + heroText）加写信表单，说明段落排在表单之后。 — why: 该页的 job 是「写信给站长」；实测 h1 只留在 JSON 载荷里、表单排在三段说明之后，QA 判定此页不过关。 (from run_fc2f4d27-313-infra-qa)
- 2026-12-03 · 结果区的五档活动对照表和印出来的代入算式都从未舍入的 BMR 计算：「你的档位」行必须与维持热量完全一致（2,451 不是 2,452），印出的算式要本身成立。 — why: 本站立身之本是「可核对的算式」（beat-T4 / beat-T5）；tester 实测表格用舍入后的 1,783 乘出 2,452 与标题 2,451 打架，印出的「1,783 × 1.375 = 2,451」本身是错的。 (from run_fc2f4d27-313-infra-qa)
- 2026-12-03 · Maker chose build: Fix all 8 blocking findings and the 4 missing/partial promise gaps in one build pass. When done: (1) The calculator form and result well on / carry data-capabil — why: All 8 blocking findings and 4 promise gaps trace to one cause: the build did not implement what the tool-specs, approved drafts and copy-freeze specify. The data-capability attributes are the platform's standard way to find and drive tools (from run_c2ebabb9-e5c)
- 2026-12-03 · Maker chose build: Fix the prerender failure for /pricing/: register a native route component for `/pricing/` in the `nativeRoutes` object in `components/PageRenderer.tsx` so the — why: The build check fails at prerender because components/PageRenderer.tsx:270 throws `native_route_missing:/pricing/` — the `nativeRoutes` lookup at line 268 (`nativeRoutes[normalizeRoutePath(route.path)] ?? nativeRoutes[route.path]`) returns (from run_3637c9fa-091)

## Open issues
- 2026-12-03 · repository_not_bound blocked every build until this site's repo was created and bound: supoju/tdee-calculator (2026-12-03). If working copies are refused again, check the binding first (github_api shows site.repository)  — why: Turn 2: the site had no repository at all (site.repository was null), and the platform refused working copies 3 times in a row. The repo now exists and report_repository returned bound:true, but the refusal persisted within the run, so the platform's reset/ re (from run_3637c9fa-091)

## Lessons
- 2026-12-03 · 表单输入框和下拉框的边框对 #f6f1e7 米色底必须 ≥3:1（约 #8a7a5f 或更深），全站共用一个 field-border token，绝不许米底浅米线。 — why: 实测边框 1.18:1，WCAG 1.4.11 要求 3:1，弱视用户看不出输入框边界；QA 判定 4 条阻塞。 (from run_fc2f4d27-313-infra-qa)
- 2026-12-03 · 工具的运行按钮必须带 data-jtbd-action；只有 data-capability 只能让测试找到工具面板（surface=present），按钮照样 5000ms 超时。Calculate 和两个 Send message 都要标。 — why: run_fc2f4d27-313-infra-qa：计算器和联系表单功能都通，但运行按钮没有 data-jtbd-action，real-use 两条浏览器全跑不完（action=missing 2/2）。 (from run_fc2f4d27-313-infra-qa)
- 2026-12-03 · 文档正文写的字级档、按钮高度必须和 visual_recipe.css 逐档一致（本例 h2=26px 对应 typeScale 1.5），正文引用验收样例只能用 tool_specs 里真实存在的 id（sample-a-imperial 等），不能自造 basic / goal-switch。 — why: 复审发现 prose 写「六档 52/28/19/17/14」而 CSS 的 h2 是 26px，且引了两个不存在的样例 id；工程师会照 prose 做错字号，QA 也找不到被引的验收样例。 (from run_2a89541d-602-design)
- 2026-12-03 · 按钮 hover/active 换白字落在 #8E6708 / #75540A；次按钮 hover 变墨底白字，绝不褪成地色。 — why: 实测主按钮按下态墨字对 #75540A 只有 2.5:1，次按钮 hover 褪到 #F6F1E7 读起来像禁用。 (from run_2a89541d-602-design)
- 2026-12-03 · 首页计算台卡必须左右分栏（操作数在左、结果井在右），体脂等高级项默认收起，手机顺序为标题→工具→导语与照片。 — why: draft-render #1 实测：纵向堆叠让 Calculate 底边落在 957px、结果井在 900px 折线之下，手机上按钮在 1,971px，工具闭环不在一屏。 (from run_2a89541d-602-design)
