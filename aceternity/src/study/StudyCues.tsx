import { useRef, useState } from "react";
import { MotionConfig, useReducedMotion } from "motion/react";
import { CardBody, CardContainer, CardItem } from "./3d-card";
import { EncryptedText } from "./encrypted-text";
import { FileUpload } from "./file-upload";
import { GooeyInput } from "./gooey-input";
import { Keyboard } from "./keyboard";
import { MobileNav, MobileNavHeader, MobileNavMenu, MobileNavToggle, NavBody, Navbar, NavItems } from "./resizable-navbar";
import { TextFlippingBoard } from "./text-flipping-board";
import { Tooltip } from "./tooltip-card";

const tools = [
  { name: "Today", link: "/study.html#study-today", keywords: "tasks check in goals calendar" },
  { name: "Practice", link: "/study.html#study-sprint", keywords: "quiz flashcards active recall" },
  { name: "Notebook", link: "/#notebook", keywords: "diary writing notes" },
  { name: "Whiteboard", link: "/whiteboard.html", keywords: "sketch drawing brainstorm" },
];
const cues = ["Pick one small task.", "Recall before rereading.", "Do a five-minute start.", "Explain it without notes."];

function StudyCuesContent() {
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("");
  const [cue, setCue] = useState(0);
  const [hint, setHint] = useState(false);
  const [reveal, setReveal] = useState(false);
  const [review, setReview] = useState<{ name: string; excerpt: string } | null>(null);
  const [error, setError] = useState("");
  const readId = useRef(0);
  const visibleTools = tools.filter((tool) => (tool.name + " " + tool.keywords).toLowerCase().includes(filter.trim().toLowerCase()));

  async function openNotes(files: File[]) {
    const file = files[0];
    if (!file) return;
    const id = ++readId.current;
    setReview(null);
    setError("");
    try {
      const excerpt = (await file.slice(0, 6000).text()).slice(0, 1600);
      if (id === readId.current) setReview({ name: file.name, excerpt });
    } catch {
      if (id === readId.current) setError("Could not read that file.");
    }
  }

  return (
    <section className="fn-cues" aria-labelledby="fn-cues-title">
      <h2 id="fn-cues-title">Study tools</h2>
      <nav aria-label="Study tools">
        <Navbar>
          <NavBody><NavItems items={tools} className="!static"/></NavBody>
          <MobileNav>
            <MobileNavHeader><strong>Study links</strong><MobileNavToggle isOpen={open} onClick={() => setOpen(!open)}/></MobileNavHeader>
            <MobileNavMenu isOpen={open} onClose={() => setOpen(false)}>
              {tools.map(t => <a key={t.link} href={t.link} onClick={() => setOpen(false)}>{t.name}</a>)}
            </MobileNavMenu>
          </MobileNav>
        </Navbar>
      </nav>

      <div className="fn-cues-grid">
        <article>
          <h3>Find a study tool</h3>
          <div className="fn-cues-search">
            {reduced ? <input type="search" value={filter} onChange={e=>setFilter(e.target.value)} aria-label="Search study tools" placeholder="Search tools" /> :
              <GooeyInput placeholder="Search tools" value={filter} onValueChange={setFilter} expandedWidth={160} expandedOffset={45} />}
          </div>
          <ul className="fn-cues-results">
            {visibleTools.length > 0 ? visibleTools.map(t => <li key={t.link}><a href={t.link}>{t.name}</a></li>) : <li>No matching tools.</li>}
          </ul>
        </article>

        <article>
          <h3>Study cue</h3>
          <p className={reduced ? "" : "sr-only"} role="status">{cues[cue]}</p>
          {!reduced && <div aria-hidden="true"><TextFlippingBoard text={cues[cue]} /></div>}
          <button className="fn-cues-btn" type="button" onClick={() => setCue((cue + 1) % cues.length)}>Next cue</button>
        </article>

        <article>
          <h3>Test your memory</h3>
          <p>What’s active recall?</p>
          <div className="fn-cues-actions">
            <Tooltip content="Think of testing your memory before you open your notes.">
              <button className="fn-cues-btn" type="button" aria-expanded={hint} aria-controls="fn-cues-hint" onClick={() => setHint(!hint)}>Hint</button>
            </Tooltip>
            <button className="fn-cues-btn" type="button" aria-expanded={reveal} aria-controls="fn-cues-answer" onClick={() => setReveal(!reveal)}>{reveal ? "Hide answer" : "Reveal answer"}</button>
          </div>
          <p id="fn-cues-hint" hidden={!hint}>Try to answer before looking at your notes.</p>
          <p id="fn-cues-answer" hidden={!reveal}>
            {reveal && (reduced ? "Retrieving an idea from memory." : <EncryptedText text="Retrieving an idea from memory." revealDelayMs={28} />)}
          </p>
        </article>

        <article>
          <h3>Quick notes preview</h3>
          <FileUpload onChange={openNotes} onReject={() => { ++readId.current; setReview(null); setError("Pick one TXT, Markdown, or CSV file under 2 MB."); }} />
          <p role="status">{error || (review ? "Opened " + review.name : "")}</p>
          {review && <pre className="fn-cues-excerpt">{review.excerpt || "This file is empty."}</pre>}
          <a href="/study.html#study-sprint">Open Study Sprint for quizzes and cards</a>
        </article>

        <article>
          <h3>Visual workspace</h3>
          <CardContainer containerClassName="!py-2">
            <CardBody className="!h-auto !w-full rounded-xl border border-white/15 bg-neutral-900 p-4">
              <CardItem translateZ={reduced ? 0 : 20} className="mb-2 text-lg font-semibold">Whiteboard</CardItem>
              <p>Draw a concept map or lay out your cards.</p>
              <a className="fn-cues-btn" href="/whiteboard.html">Open Whiteboard</a>
            </CardBody>
          </CardContainer>
        </article>

        <article>
          <h3>Try the visual keyboard</h3>
          <p>Focus it or click a key to see which key lights up. Silent by default.</p>
          <details>
            <summary>Open keyboard</summary>
            <div className="fn-cues-keyboard"><Keyboard showPreview /></div>
          </details>
        </article>
      </div>
    </section>
  );
}

export function StudyCues() {
  return <MotionConfig reducedMotion="user"><StudyCuesContent /></MotionConfig>;
}
