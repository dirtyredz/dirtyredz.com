---
id: dk-de0f4ebb
type: task
created: 2026-12-29
status: done
since: 2026-12-29
area:
priority: P3
rank: w
parent:
fixes: []
blocked_by: []
relates: [dk-6e8aadd1]
---
# Bump actions/checkout and actions/setup-node off deprecated Node 20

CI warns that actions/checkout@v4 and actions/setup-node@v4 target deprecated Node 20. Move both (check and deploy jobs) to their current majors; keep the deploy job pinned by SHA. Asked by Skippy 2026-12-29.
