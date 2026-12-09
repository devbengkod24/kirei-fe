## Design system

Sebelum membuat atau mengubah UI (halaman, komponen, warna, copy), baca `DESIGN.md`.
Nilai token mengikuti `src/styles/tokens.css`; kalau token berubah, perbarui `DESIGN.md`.

### Mobile first

Setiap UI ditulis mobile-first: kelas tanpa prefix untuk layar 375px, lalu `sm:`/`lg:` menambah tata letak lebar. Jangan merancang untuk desktop lalu "menyusutkan".
- Tidak boleh ada konten yang terpotong atau scroll horizontal di 375px. Yang lebar (tabel, kalender) menggulir di dalam wadahnya sendiri.
- Toolbar yang tidak muat satu baris dipecah: pencarian + Filter di baris pertama, tombol aksi di baris berikutnya (pakai `ListToolbar`). Jangan biarkan input terhimpit sampai placeholder-nya terpotong; perpendek placeholder bila perlu.
- Popover dan dropdown harus muat di layar. `Popover` menempel ke kanan pemicunya (`right-0`), jadi di mobile pemicunya harus berada di tepi kanan barisnya (Filter di ujung baris pencarian).
- Target sentuh minimal 44px (`min-h-11`).
- Setelah mengubah UI yang terlihat di browser, cek di 375px (preset mobile) selain desktop, termasuk saat popover/dialog terbuka.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
