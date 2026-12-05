# Case: Axiom Trade terminal → PWE Memecoin Auto Trading

Intake brief for the Pakwone REA feature-teardown team.

- **Slug:** `axiom-terminal` (working files in `work/axiom-terminal/`, git-ignored)
- **Status:** built — `apps/pwe-memecoin-auto-trading/`
- **Checked:** 2026-12-05

## Target

Axiom Trade (axiom.trade), a web terminal for Solana memecoin trading. Features studied:
Pulse (New Pairs / Final Stretch / Migrated), quick buy with presets, limit orders with
TP and SL, migration sniper, wallet tracker, and token vetting columns.

## Basis for analysis

Public reviews, guides and marketing pages only: a list of what the product does.
No Axiom code, network traffic, API or account was inspected, and nothing was bypassed.
Pakwone's version is a clean-room build from that behaviour list
(`apps/pwe-memecoin-auto-trading/SPEC.md`). No Axiom names, logos, assets or text are
used in the product.

## Boundaries

- Axiom has no official public trading API. Do not automate an Axiom account, reuse its
  session tokens or scrape its private endpoints.
- PWE Memecoin Auto Trading is paper trading only. Live trading needs a separate
  broker module, a security review and the owner's sign-off.
