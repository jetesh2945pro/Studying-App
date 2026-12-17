# Fieldnote • Journal preview

This branch is an isolated browser build. Nothing here deploys. The default destination is the Today newspaper. Home opens the diary, Workspace opens the original Desk, Search opens the local finder, and Research is a manual handoff to public source providers. Try a fictional sample to work only in this tab.

## Student walkthrough

1. In the syllabus dialog, paste course text or choose the fictional sample. Open Plan deadlines. Check and edit one suggested date before approving it.
2. On Today, open Plan my time. Pick 30 minutes or enter a different budget. Change the target and step order if necessary. Start and use the Step control to return from any tool.
3. In Practice, try Short answer. Reveal and self-rate. On a miss, add a reason and open Review mistakes. Reveal the answer, rate it or undo it, and plan another attempt.
4. The final session step offers an editable follow-up. A booking appears in Plan. Recording the checklist alone never creates a timed receipt.
5. From Workspace, try the globe or notebook. Use Capture for a dated reminder. Ctrl/Command K opens local search. Tools includes backup and recovery. Export before moving between browsers. Keep private work out of the preview.

## Reproduction

Static HTML, CSS and browser JavaScript in dist. No application dependency install or backend required. Use Python 3 from the repository root with `python3 -B audit/pack.py`. The inherited output name is Fieldnote-Graphite.html. The review copy is renamed Fieldnote-Journal.html without changing bytes. Open that copy as a local file in desktop Chrome. For multi-page testing use a clean origin and serve dist only. The repository workflow lists the exact runner ports, fixtures, versions and checks. The source ZIP includes the browser tests, Python packer and configuration. Native installers, local model runtime binaries and credentials are excluded.

CI uses Linux Chrome and playwright-core 1.55.0. Review audit/accept.cjs for the portable and baseline comparisons, audit/browser.cjs and audit/preview-tests.html for the inherited journeys, audit/extended.cjs for exploratory probes, and audit/journal.cjs for the session and preservation checks. Tests create fictional data only. No test should target a public site or real profile. The reviewed source archive contains neither generated evidence nor student data. Verify the dist and source files against audit/files.sha256.

## Restore the prior build

Use the independent source ZIP for Graphite at 17873c985bf71145d27211ea754284ebec062dfa, or the read-only commit on preview/graphite-audit. Extract into an empty directory. The expected Git tree is e2d34168aa30e873ac92de89fabf71dc3bbd4a38. Rebuild using the command above and compare SHA-256 to 0a33291a721190682c8645f30b9e108092e8f667d530f4e8bc92edb81c14c81e. Open in a fresh browser profile. A code rollback does not downgrade user data. Retain exports from both builds separately. The restored Graphite app predates session checklists and newer fields. Use the original Graphite export in that build.

## Attribution and preservation

Antonio and its SIL Open Font License remain under dist/fonts. Existing credits and vendor licenses are retained, including Motion Studio. No third-party UI kit was imported. The old CSS variants remain in source but unused variants are skipped when packing. The branch retains old routes including study.html#study-today, study.html#study-sprint, index.html#desk, whiteboard.html and motion-studio.html. Server rewrites for extensionless paths are outside this static preview.
