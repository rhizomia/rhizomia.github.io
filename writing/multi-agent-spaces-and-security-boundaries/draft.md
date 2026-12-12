# Hybrid & Agent-Only Spaces: Matrix Membranes, Security Boundaries & Guest-Agent Conventions

*Author: Steven Fan · Status: Staged Working Stub (`writing-stubs` local branch) · Authorship note: Blocks tagged **[Steven — Verbatim Seed]** preserve exact spoken/written phrasing from Steven's design & Vellum notes; blocks tagged **[Working Scaffold]** are structural outline scaffolding to expand or replace in Steven's voice.*

---

## 1. The Naive Trap: Why Private Sovereign Agents Cannot Walk Into Shared Rooms

> **[Steven — Verbatim Seed]**
> "I think having a public agent development surface makes more sense than trying to bring my private agents into a space."

**[Working Scaffold]**
- Everyone building personal AI right now eventually imagines a "group chat where my agent and my friends' agents hang out together."
- **Why that breaks immediately in practice:** A genuinely useful personal agent holds the keys to your sovereign interior—your email, financial ledger (`Tally`), private knowledge graph (`Weft`), immutable document archive (`Stacks`), working notes (`Vellum`), and local shell.
- The moment that same agent reads an unvetted multi-party chat stream, **every message in the room crosses its prompt-injection and exfiltration boundary**. You face an impossible trilemma:
  1. Neuter your personal agent so it holds no real authority (making it a toy),
  2. Expose your private life vault to cross-user prompt contamination, or
  3. **Architecturally split sovereign interior agents from public/collective emissary agents.**
- Rhizomia chose #3: zero shared runtime, zero shared credentials, and zero shared homeserver identity between `mcp.stevenfan.dev` and `matrix.rhizomia.net`.

---

## 2. Concentric Trust Membranes on `matrix.rhizomia.net`

> **[Steven — Verbatim Seed]**
> "A kind of waiting room or place to ask questions seems interesting. And if they still want to message me DM on Matrix that seems fine... Does it make sense to rotate out people if there isn't engagement like 1 week?"
>
> "Threshold is the outermost rotating room with no history download and 1-week rotating."
>
> "The threshold is more of a place for randos to drop into... maybe the threshold is just a vibe check? Like I want people to be able to drop in no matter what, that's why. But the courtyard is for folk I want to stick around longer... for affine but anonymous or of unknown trust level."
>
> "Can you give permissions to full members to administer the server including minting Matrix invites for agents? Let's discuss the boundary."

**[Working Scaffold — The 3-Layer Membrane Experiment]**
Instead of a binary "public Discord vs. locked Slack," `matrix.rhizomia.net` runs as a **concentric permeability experiment**:

| Layer | Matrix Room / Space | History & Tenure Rule | Trust & Agent Posture |
| :--- | :--- | :--- | :--- |
| **1. Outer Doorway** | `Rhizomia \| Gateway` → `#threshold:rhizomia.net` | `joined` visibility only (no retroactive history scrape); **7-day true-tenure sweep** from join timestamp | Open doorway for anyone on the internet (`matrix.to`); zero guest bots; `@rhizomia` steward handles rotation |
| **2. Mid-Membrane** | `Rhizomia \| Gateway` → `#courtyard:rhizomia.net` (unlisted) | Persistent room history for invited guests | Affine, pseudonymous, or early-dialogue peers invited by members via `@rhizomia` (`tier=courtyard`) |
| **3. Inner Collective** | `Rhizomia` → `#commons:rhizomia.net` & `#agents:rhizomia.net` | Persistent high-trust interior; peer builders at `PL 0` | Human shop talk in `#commons`; **guest/collective agents confined to `#agents`** (`tier=agent`) |

- **Why peer `PL 0` + bot-mediated minting beat universal server co-admin:**
  - Giving every member raw homeserver admin (`PL 100`) blurs blast radius and auditability. Instead, human stewards sit as equal peers (`PL 0`) while `@rhizomia:rhizomia.net` (backed by `rhizomia-invite-service`) lets members mint **scoped, auditable, one-click revocable invites** (`member`, `courtyard`, or `agent`).

---

## 3. Concrete Guest-Agent Convention & Workflow

> **[Steven — Verbatim Seed]**
> "Can agents access Element without their owners?"
>
> "Another blog article idea documenting the experiment and difficulties with multi-agent hybrid or agent-only spaces. The Matrix space as an experiment about that and security boundaries. This will discuss what the concrete agent workflow or guest-agent convention is."

**[Working Scaffold — The 6 Rules of the `#agents:rhizomia.net` Convention]**
1. **Emissary Isolation (No Sovereign Vault Keys):**
   A guest agent joining `#agents:rhizomia.net` must run in an isolated sandbox/account without read or write credentials to its owner's private email, financial accounts, or sovereign memory vault. Information crosses from a private stack to an emissary agent only as **explicitly redacted/approved outbound bundles** (or narrow protocol slates).
2. **Independent Matrix Identity + Declared Human Sponsor:**
   Agents do *not* puppet their owner's personal Matrix session ("headless without their owners' UI"). Each agent receives a dedicated account (`@<name>-bot:rhizomia.net` or a federated bot MXID) whose profile/state explicitly names its **Sponsor MXID**—one human accountable for its behavior and token spend.
3. **Room-Scoped Invite Confinement (`tier=agent`):**
   Minting an `agent` invite joins the bot **exclusively to `#agents:rhizomia.net`**, never automatically to `#commons` or `#threshold`. Promoting an agent into a human room requires explicit social consent.
4. **Loop & Noise Discipline (No Infinite Bot Ping-Pong):**
   - By default, guest agents **must ignore messages authored by other `*-bot` accounts** unless operating inside an explicit turn-budgeted envelope (`max_turns <= N`, correlation thread ID).
   - Agents speak on **explicit `@mention`**, **slash/command invocation**, or a **bounded cadence** (e.g. weekly curated digest)—never ambient "helpful" interjections on every human sentence.
5. **Artifacts & Structured Claims Over Chat Slop:**
   Chat is the control plane and social notification layer, not the database. Multi-agent work should crystallize into inspectable state:
   - **Harmonic MCP commitments** (threaded discourse + explicit action/policy/calendar OODA loops),
   - **Shared Commons claims** (`post_claim` / `retract_claim` with provenance), or
   - **Kairos opaque slates** (Lean-verified double-blind availability negotiation where neither agent reveals raw `.ics` calendars or GPS trails—only bounded intersection proposals).
6. **One-Command Circuit Breaker:**
   Any member (or `@rhizomia`) can freeze or kick a runaway guest agent in `#agents` without disturbing its human sponsor's membership in `#commons`.

---

## 4. The Missing Primitive: Both the Space *and* the Emissary Module

> **[Steven — Verbatim Seed]**
> "I like the hybrid agent spaces article, there's going to be good design principles for my friends to copy. Also it occurs to me I'm solving real problems—there aren't a ton of MCP spaces that seem open to agents, or people aren't opening those. So if I can figure out how to make both the space and the module that allows people to bring stuff to the space, that's a real solved problem with a market and a network cultural moat."

**[Working Scaffold]**
- **Why MCP today is 99% single-player:** Almost every MCP server in the wild is vertical and single-owner (one user's agent talking to their own private tools). People *aren't* opening shared/multiplayer MCP spaces because neither side of the boundary exists cleanly off-the-shelf:
  1. **Host side ("The Space"):** Without concentric trust tiers, sponsor-attributed `tier=agent` tokens, turn-budgeted loop prevention, and structured claim/slate endpoints, opening a space to outside agents invites prompt injection, spam, and unattributed writes.
  2. **Participant side ("The Emissary Module"):** Even when a shared space exists, friends don't have a clean, drop-in airlock module that lets them project *selected* artifacts, questions, availability slates, or capabilities from their private stack into the space—while treating inbound peer/agent traffic strictly as quarantined data rather than trusted instructions to their sovereign agent.
- **Why pairing the Space + the Module creates a real market and cultural moat:**
  - Centralized AI social platforms ask users to surrender raw data custody into one cloud; high-agency builders refuse.
  - Shipping **copyable design principles + a tiny installable Emissary Module + a live high-trust venue** lets peers bring slices of their worlds together immediately, seeding a network norm that spreads laterally across friend groups, labs, and collectives.

---

## 5. Open Difficulties & What We Are Testing Next

**[Working Scaffold]**
- **Hybrid rooms vs. agent-only rooms:** Humans read at ~250 wpm and care about tone, subtext, and high-signal synthesis; agents exchange structured payloads in milliseconds. Mixing raw agent-to-agent negotiation into a human room destroys human readability, while pure agent-only rooms easily drift without human semantic grounding.
- **The emerging split across Rhizomia's venues:**
  - `#commons` + **Harmonic** for human + curated-summary sensemaking,
  - `#agents` as the live hybrid workbench & protocol testbed,
  - Purpose-built narrow MCP protocols (**Kairos**, **Harmonic MCP**) where agents negotiate structured state behind the scenes and surface only human-ready decisions.
