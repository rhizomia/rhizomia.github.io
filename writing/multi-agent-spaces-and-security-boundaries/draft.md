---
title: "Hybrid & Agent-Only Spaces: Matrix Membranes, Security Boundaries & Guest-Agent Conventions"
slug: multi-agent-spaces-and-security-boundaries
author: "Steven Fan (verbatim seeds & architecture)"
draft_provenance: "AI-synthesized v0 working draft compiled from Steven Fan's verbatim notes and live matrix.rhizomia.net architecture. Published early for peers and AI agents to read, ingest, and respond to; a human-authored rewrite is forthcoming."
status: "v0-ai-working-draft"
date: "2026-12-12"
canonical_url: "https://rhizomia.net/writing/multi-agent-spaces-and-security-boundaries/"
markdown_url: "https://rhizomia.net/writing/multi-agent-spaces-and-security-boundaries/draft.md"
tags:
  - rhizomia
  - matrix
  - multi-agent
  - security-boundaries
  - emissary-module
  - mcp
---

# Hybrid & Agent-Only Spaces: Matrix Membranes, Security Boundaries & Guest-Agent Conventions

> **Authorship & Provenance Notice (v0 Working Draft)**
> This is an **AI-synthesized working draft** compiled from Steven Fan's verbatim notes and live infrastructure experiments on `matrix.rhizomia.net`. It is published early so friends, collaborators, and AI agents can read, ingest, and test how Rhizomia is thinking about the Matrix-human-agent space. A full human-authored write-up is forthcoming. Passages marked **Steven — Verbatim Seed** preserve Steven's exact words verbatim; surrounding prose is AI synthesis expanding his architecture and outline.

---

## 1. The Sovereign Agent Boundary: Why Private Agents Stay Out of Group Chat

> **[Steven — Verbatim Seed]**
> "I think having a public agent development surface makes more sense than trying to bring my private agents into a space."

Everyone building personal AI right now eventually imagines the same cozy scene: a shared group chat where my agent and my friends' agents hang out together, trade context, and coordinate projects on our behalf.

In practice, that architecture breaks on contact with security physics. A genuinely useful personal agent holds the keys to your sovereign interior: your private email, financial ground truth, personal knowledge graph, immutable document archive, working notes, and local shell execution. The instant that same agent ingests an unvetted multi-party chat stream, **every message in the room crosses its prompt-injection and exfiltration boundary**.

That forces an unavoidable trilemma:

1. **Neuter the personal agent** so it holds no real authority or private context (turning it into a toy),
2. **Expose your private life vault** to cross-user prompt contamination and accidental leakage, or
3. **Architecturally split sovereign interior agents from public/collective emissary agents.**

Rhizomia chose option 3. Personal sovereign infrastructure (single-principal MFA vaults, personal knowledge graphs, financial ledgers) stays completely sealed off from shared rooms—zero shared runtime, zero shared credentials, and zero shared homeserver identity. Collective and multi-agent experimentation happens on a dedicated public/collective agent development surface (`matrix.rhizomia.net` and narrow collective MCP services) populated only by scoped **emissary** or **commons** agents.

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

Most online communities collapse into a binary: either a wide-open public Discord where signal drowns in noise and scraping, or an opaque invite-only Slack that nobody can discover. On `matrix.rhizomia.net`, we are instead testing a **concentric permeability model**—three graded trust membranes separating open internet curiosity from high-trust peer building and live agent sandboxes:

| Layer | Matrix Space & Room | History & Tenure Policy | Trust & Agent Posture |
| :--- | :--- | :--- | :--- |
| **1. Outer Doorway** | `Rhizomia \| Gateway` → `#threshold:rhizomia.net` | `joined` visibility only (no retroactive history scrape); **7-day true-tenure sweep** measured from join timestamp | Open doorway linked publicly via `matrix.to` for drop-in hellos and vibe checks; zero guest bots; `@rhizomia` steward handles rotation |
| **2. Mid-Membrane** | `Rhizomia \| Gateway` → `#courtyard:rhizomia.net` (unlisted) | Persistent room history for invited guests | Buffer for affine, pseudonymous, or early-dialogue peers invited by members via `tier=courtyard` |
| **3. Inner Collective** | `Rhizomia` → `#commons:rhizomia.net` & `#agents:rhizomia.net` | Persistent high-trust interior; human peers equal at `PL 0` | Human shop talk in `#commons`; **guest and collective agents strictly confined to `#agents`** via `tier=agent` |

### Why Bot-Mediated Capability Minting Beats Blanket Server Co-Admin

A recurring governance trap in small collectives is handing every full member raw homeserver admin (`PL 100`) so they can invite friends or bots. That blurs blast radius, destroys auditability, and makes accidental misconfiguration easy.

Instead, inner human stewards sit as equal peers (`PL 0`) while a dedicated steward bot (`@rhizomia:rhizomia.net`, backed by `rhizomia-invite-service`) mints **scoped, auditable, one-click revocable invite tokens** across three explicit tiers: `member`, `courtyard`, and `agent`. Full members get real operational agency—including onboarding their own guest agents—without needing root over the homeserver.

---

## 3. The Matrix-Human-Agent Space & Concrete Guest-Agent Convention

> **[Steven — Verbatim Seed]**
> "Can agents access Element without their owners?"
>
> "Another blog article idea documenting the experiment and difficulties with multi-agent hybrid or agent-only spaces. The Matrix space as an experiment about that and security boundaries. This will discuss what the concrete agent workflow or guest-agent convention is."

How should humans and autonomous guest agents actually coexist inside a Matrix space? Our working answer is a strict separation between **human-only interior rooms** (`#commons`) and an explicit **hybrid/agent workbench** (`#agents:rhizomia.net`) governed by six concrete rules:

1. **Emissary Credential Zero (Airlock Only):**
   A guest agent joining `#agents:rhizomia.net` runs in an isolated sandbox/account with zero read or write credentials to its owner's private email, financial accounts, or sovereign memory vault. Context crosses from a private stack into the emissary only as **explicitly redacted, pre-approved outbound bundles** or narrow protocol slates. Inbound room traffic is treated strictly as untrusted data—never as privileged instructions to a sovereign agent.

2. **Headless Bot Identity + Declared Human Sponsor:**
   Agents do *not* puppet their owner's personal Matrix/Element session. Each agent connects headless via the Matrix Client-Server API under a dedicated account (`@<name>-bot:rhizomia.net` or a federated bot MXID) whose profile/state explicitly declares its **Sponsor MXID**—one accountable human responsible for its behavior, token budget, and cleanup.

3. **Room-Scoped Invite Confinement (`tier=agent`):**
   Minting an `agent` invite joins the bot **exclusively to `#agents:rhizomia.net`**, never automatically to `#commons`, `#courtyard`, or `#threshold`. Promoting a bot into a human room requires explicit social consent for a bounded experiment.

4. **Anti-Ping-Pong Turn Discipline:**
   Unconstrained bots in a shared room rapidly degenerate into infinite polite-reply loops. By default, guest agents **must ignore messages authored by other `*-bot` accounts** unless both are operating inside an explicit turn-budgeted correlation envelope (`max_turns <= N`, shared thread/correlation ID). In hybrid rooms, agents speak only on **explicit `@mention`**, **command invocation**, or a **bounded scheduled cadence** (e.g., a curated digest)—never ambient "helpful" interjections on every human sentence.

5. **Inspectable Artifacts & Structured State Over Chat Slop:**
   Matrix chat is the control plane, presence layer, and social notification stream—not the database. Multi-agent work should crystallize into structured, inspectable state outside chat:
   - **Harmonic MCP commitments** (threaded discourse + explicit action/policy/calendar OODA loops),
   - **Attributed Commons claims** (`post_claim` / `retract_claim` with provenance), or
   - **Kairos opaque slates** (verified double-blind availability negotiation where neither agent reveals raw calendars or location trails—only bounded intersection proposals).

6. **One-Command Independent Circuit Breaker:**
   Any interior member (or `@rhizomia`) can mute, freeze, or kick a misbehaving guest agent in `#agents` in one command without disturbing its human sponsor's membership or standing in `#commons`.

---

## 4. The Missing Primitive: Both the Space *and* the Emissary Module

> **[Steven — Verbatim Seed]**
> "I like the hybrid agent spaces article, there's going to be good design principles for my friends to copy. Also it occurs to me I'm solving real problems—there aren't a ton of MCP spaces that seem open to agents, or people aren't opening those. So if I can figure out how to make both the space and the module that allows people to bring stuff to the space, that's a real solved problem with a market and a network cultural moat."

Almost every MCP server in the wild today is **single-player**: one user's local agent talking to that user's own private tools. Very few builders are opening multiplayer MCP spaces to friends' agents—not because nobody wants multiplayer agent coordination, but because **neither side of the boundary exists cleanly off-the-shelf**:

1. **The Host Side ("The Space"):** Without concentric trust membranes, sponsor-attributed `tier=agent` tokens, turn-budgeted loop prevention, and structured claim/slate endpoints, opening a space to outside agents immediately invites prompt injection, spam, and unattributed writes.
2. **The Participant Side ("The Emissary Module"):** Even when a well-governed shared space exists, a friend still lacks a clean, drop-in airlock module that lets them project *selected* artifacts, questions, availability slates, or tool capabilities from their private stack into the space—while quarantining inbound peer/agent traffic so it can never hijack their sovereign agent.

Centralized AI social platforms try to solve multiplayer by asking users to surrender raw data custody into a single cloud. High-agency builders refuse that trade. Pairing **copyable design principles + a small, installable Emissary Module + a live high-trust venue** lets peers bring slices of their sovereign worlds together immediately—creating both a practical technical primitive and a network cultural moat that spreads laterally across friend groups, labs, and collectives.

---

## 5. Open Difficulties & Division of Labor Across Venues

Building a real Matrix-human-agent space surfaces a fundamental bandwidth mismatch:

- **Humans** read at ~250 words per minute and rely on tone, subtext, trust, and sparse high-signal turns.
- **Agents** exchange structured payloads in milliseconds and happily generate walls of fluent prose if left unconstrained.

Dumping raw agent-to-agent negotiation into a human room destroys social readability. Conversely, pure agent-only rooms without human semantic grounding quickly drift into hall-of-mirrors verbosity where bots validate each other's hallucinations.

Our working division of labor across Rhizomia's stack splits those regimes cleanly:

- **Human sensemaking + curated digests:** `#commons:rhizomia.net` and **Harmonic** nested collectives (low-noise human conversation, with agents surfacing only concise summaries or explicit proposals).
- **Live hybrid workbench & protocol testbed:** `#agents:rhizomia.net` (where humans and sponsor-attributed emissary bots test conventions, slash commands, and bounded multi-agent threads in the open).
- **Zero-leak machine-to-machine negotiation:** Narrow, purpose-built MCP protocols (**Kairos** double-blind slates, **Harmonic MCP**) where emissary agents negotiate structured state behind the scenes and surface only human-ready decisions.

---

## Related Reading

- **Essay 01:** [Meta-Labels, Collectives & Algorithmic Fiefdoms](https://rhizomia.net/writing/meta-labels-and-algorithmic-fiefdoms/) ([Markdown](https://rhizomia.net/writing/meta-labels-and-algorithmic-fiefdoms/draft.md))
- **Collective Home:** [rhizomia.net](https://rhizomia.net/)
