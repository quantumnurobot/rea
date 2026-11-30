# Compliance brief: PWENI43-101

_This is a plain-language overview to prepare for a conversation with a securities
lawyer. It is not legal advice. Rules change; check current guidance before launch._

## The short version

1. A meme token with no asset claims, no promised returns and honest marketing
   is the lowest-risk way to launch PWENI.
2. Saying the token is tied to, backed by or worth **$8 billion of oil, gold and
   white hydrogen** changes that. It very likely makes the token a security in
   the US and Canada, and stating that number without a qualified technical
   report could be treated as misrepresentation or fraud.
3. If the assets are real and you want the token linked to them, that is
   possible, but only as a structured securities offering with a lawyer and a
   proper technical report.

## 1. What NI 43-101 is, and what it requires

National Instrument 43-101 _Standards of Disclosure for Mineral Projects_ is the
Canadian rule for any public statement by an issuer about a mineral property.
Its main requirements:

- **Qualified Person (QP).** Scientific and technical disclosure must be based on
  information prepared or approved by a QP: an engineer or geoscientist with at
  least five years of relevant experience who is a member in good standing of a
  recognized professional body.
- **Technical report.** In many cases (for example a first disclosure of
  resources) the issuer must file a technical report in the form 43-101F1,
  usually written by an independent QP after a site visit.
- **CIM categories.** Resources and reserves must be reported in the CIM
  Definition Standards categories (inferred, indicated and measured resources;
  probable and proven reserves), each with its own level of confidence.
- **Restricted statements.** The rule restricts disclosing quantities or grades
  of a deposit that has not been categorized as a resource or reserve, and
  restricts stating the gross dollar value of the metal or mineral in a
  deposit. An "$8B of gold in the ground" style figure is exactly the kind of
  statement these restrictions are aimed at, because it ignores mining costs,
  recovery and whether extraction is economic at all.

Two more points for this project:

- **Oil and gas are not covered by NI 43-101.** They fall under NI 51-101
  _Standards of Disclosure for Oil and Gas Activities_, which requires reserves to
  be evaluated by a qualified reserves evaluator under the COGE Handbook.
- **White hydrogen is new territory.** There is no settled disclosure standard
  yet. Regulators may apply mineral or oil and gas rules by analogy, so any
  resource claim would need a qualified expert behind it.

Using "43-101" in the token's name will make many readers assume a technical
report exists. The token's website and docs should say clearly that PWENI is not
connected to any NI 43-101 report or mineral property.

## 2. When a token is a security

**United States.** The SEC applies the _Howey_ test: a token is an investment
contract (a security) when people invest money in a common enterprise expecting
profits from the efforts of others. In February 2025 SEC staff said that typical
meme coins, bought for entertainment or culture, are generally not securities.
That statement does not cover a token marketed as an investment or with a
promise of profits from someone's work, and a token said to represent $8B of
mineral assets is marketed on exactly that basis. Unregistered sales of a
security, and false or misleading statements in connection with them, can bring
SEC and state enforcement, and the CFTC can also pursue fraud involving
commodities such as gold and oil.

**Canada.** The Canadian Securities Administrators have said that most token
offerings involve securities (CSA Staff Notices 46-307 and 46-308), and they
use a test similar to _Howey_. Tokens that reference or claim to be backed by an
asset get extra scrutiny (CSA Staff Notice 21-333 on value-referenced crypto
assets). Misrepresentation in connection with a securities offering is an
offence under provincial securities acts.

Regulators also specifically warn the public about schemes built around "bank
instruments" or "new financial instruments" that promise large asset-backed
values, so avoid that wording too.

## 3. Safer structures

| Option                                       | What it means                                                                                                                                                                                                                                           | What you need                                                                                                                                                                               |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A. Pure meme token** (what this PR builds) | No asset claims, no returns, no redemption. Value comes only from community interest.                                                                                                                                                                   | Honest marketing and clear disclaimers; a lawyer's sign-off is still wise.                                                                                                                  |
| **B. Exempt asset-linked offering**          | A company holds the assets, and tokens are sold as securities under an exemption (for example US Reg D 506(c) to verified accredited investors plus Reg S abroad; in Canada the accredited investor or offering memorandum exemptions under NI 45-106). | A securities lawyer, a legal entity holding the assets, a QP-signed NI 43-101 report (and NI 51-101 evaluation for oil and gas), transfer restrictions, investor checks (KYC/AML), filings. |
| **C. Registered or prospectus offering**     | A full public offering of the asset-linked token.                                                                                                                                                                                                       | All of B plus registration or a prospectus; costly and slow.                                                                                                                                |

A common route is to launch as option A now, and only move to B later if the
assets are proven by a proper technical report.

## 4. Before launch checklist

- [ ] Website, token page and social bios say PWENI is a meme token, not backed
      by any asset, with no expected return.
- [ ] No dollar valuations of any mineral, oil, gas or hydrogen asset anywhere.
- [ ] A securities lawyer has reviewed the website and launch plan.
- [ ] Decide on geographic restrictions for the website and airdrops.
- [ ] Paid promoters disclose that they are paid.

## Sources to read

- NI 43-101 and Form 43-101F1, and Companion Policy 43-101CP (CSA, via provincial regulator sites such as osc.ca)
- NI 51-101 Standards of Disclosure for Oil and Gas Activities
- CSA Staff Notices 46-307, 46-308 and 21-333
- SEC, "Framework for 'Investment Contract' Analysis of Digital Assets" (2019)
- SEC Division of Corporation Finance, Staff Statement on Meme Coins (February 2025)
