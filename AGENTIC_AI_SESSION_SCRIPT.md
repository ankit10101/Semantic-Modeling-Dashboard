# Agentic AI Session Script: Semantic Audience Model

**Length:** 30 minutes, excluding Q&A  
**Audience:** Business and technical stakeholders  
**Purpose:** Show how the solution turns answer options into reviewable audience insights—without treating model output as automatic business action.

## Before the session

- Start the FastAPI backend and dashboard. Confirm `GET /health` returns `{"status":"ok"}`.
- Have the dashboard, `http://localhost:8000/docs`, and `backend/main.py` open.
- Prepare a small sample CSV and saved results, in case a live model call is slow or unavailable.
- Confirm Azure sign-in and the active deployments. Never show `.env` files, credentials, tokens, confidential data, or personal data.
- Before naming models, check the active `AZURE_AI_MODEL` and `SYSTEM_ONE_MODEL` configuration. Code defaults are `gpt-5.6-terra` and `Decision-1`.

## Agenda

| Time | Topic | What the audience should take away |
|---|---|---|
| 0:00–3:00 | The business problem | We need a consistent way to interpret answer options, not just display them. |
| 3:00–7:00 | Input and validation | The solution starts with a simple, controlled Q&A format. |
| 7:00–11:00 | Attribute discovery | A chat model creates a shared, evidence-grounded vocabulary. |
| 11:00–19:00 | Structured scoring | Decision-1 turns each answer into consistent, signed evidence. |
| 19:00–22:00 | Results review | People can trace a score back to the original answer and rationale. |
| 22:00–25:00 | Candidate audience rules | Scored evidence becomes candidate rules—not activated audiences. |
| 25:00–28:00 | Dashboard review | People can trace, inspect, and challenge every result. |
| 28:00–30:00 | Governance and close | Validation and review are essential before operational use. |

This version is designed to fill 30 minutes before Q&A. If time is tight, shorten the worked scoring example and show one dashboard view rather than all four. If live model use is approved, the worked example can be run in Swagger; otherwise, use the prepared response and spend the time interpreting it with the audience.

## Opening: the story we are telling (0:00–3:00)

**Say:**

“We collect valuable signals through surveys, web forms, and questionnaires, but those signals often stay trapped in lists of questions and answer options. It takes time to interpret them consistently, explain what they mean, and turn them into something a business team can act on with confidence.

This solution helps bridge that gap. It turns question-and-answer data into structured, traceable evidence: a shared vocabulary of customer signals, a consistent score for each answer, and candidate audience rules that people can review.

It is not a system that automatically creates or activates customer audiences. Its role is to organize the evidence, make the reasoning visible, and give business teams a stronger starting point for decisions.

Today, I’ll walk you through the complete user journey in four simple steps: validating the input, establishing a common attribute vocabulary, evaluating each response against that vocabulary, and finally, exploring the supporting evidence and generating draft candidate rules”

**Transition:**

“Like any data-driven solution, the quality of the output ultimately depends on the quality of the input. So, let’s start by looking at how we validate the input data.”

## 1. Upload or select sample CSV (3:00–7:00)

**Show:** The first rows of the [retail sample dataset](./sample_datasets/retail_question_answer_input.csv) and, if useful, the [healthcare sample dataset](./sample_datasets/healthcare_question_answer_input.csv). Then open the dashboard’s input screen.

**Say:**

“The input is deliberately simple: `question_id`, `question`, `answer_id`, and `answer`. Each row represents one answer option. Options belonging to the same question share a question ID and question text, but have their own answer IDs.

Put simply, this is question-and-answer design data, not a customer list. It tells us what people were asked and the options they could choose; it does not need names, email addresses, account numbers, or other direct identifiers.

In a real use case, this data can come from web questionnaires, customer-feedback surveys, website quizzes, preference centres, post-purchase surveys, research studies, or forms built in tools such as Microsoft Forms, Qualtrics, SurveyMonkey, or a CRM survey tool. Export the questions and their answer options as a CSV in this four-column format. Before using it, make sure the survey data is approved for this purpose and remove unnecessary personal or sensitive information.

For example, the retail file asks what brings someone to a store. The possible answers—buying a product, browsing new arrivals, or comparing products—can each carry a different signal. The healthcare example uses exactly the same format in a different domain.

These are demonstration datasets, not real customer or patient records.”

**Do:** On the **Data input** screen, point out the two cards: **Choose your input** on the left and **Reference schema** on the right. Select **Use sample data** or upload the prepared file. Once it loads, show the **Input ready** preview and the **Valid CSV** indicator. Point out the **Generate scores and continue** button, but do not select it until you have finished explaining the data.

**Say:**

“At this point, the Data input screen acts as the first quality gate. The left card is where we upload a CSV or load the included sample; the right card shows the required four-column schema and an example for each field. It checks that the required columns are present, that the records can be read correctly, and that each answer can be linked back to its question. The preview lets us catch a formatting issue before any model request is made.

Once the file passes those checks, the dashboard converts the rows into the answer records the scoring API expects. This gives the next stages a clean, consistent starting point.”

**Optional technical callout:** In Swagger, show `GET /health` and expand `POST /api/score`. The score endpoint accepts 1–250 answer rows.

**Transition:**

“The API gives the two models different jobs. The chat model handles the open-ended language work; Decision-1 handles the repeated, structured scoring work.”

## 2. Discover a shared attribute vocabulary (7:00–11:00)

**Show:** In `backend/main.py`, show `MODEL_NAME` and `attribute_messages`.

**Say:**

“Before we can score consistently, we need to agree on what we are looking for. A phrase such as ‘I’m comparing products’ may point to research behaviour; another answer may point to a desire for education, support, or a particular type of offer. Without a shared vocabulary, different reviewers may interpret the same answer differently.

The Foundry chat model reads the submitted answer options and proposes a taxonomy of 30 to 40 attributes. Think of that taxonomy as a practical dictionary for this specific dataset. It might include signals such as product comparison, loyalty, information need, or price sensitivity—only where the submitted answers support them.

The prompt limits the attribute families and tells the model not to invent demographic traits or unsupported outcomes. The output is then checked against a structured schema. That checked dictionary becomes the common reference point used to score every answer in this run.”

**Transition:**

“With a common vocabulary in place, we can move from open-ended interpretation to a repeatable scoring process.”

## 3. Score each answer with Decision-1 (11:00–19:00)

**Show:** `SYSTEM_ONE_MODEL`, `system_one_questions`, and `EVIDENCE_CHOICES` in `backend/main.py`.

**Say:**

“This is the centerpiece of the solution. For each answer option, Decision-1 reads the question and the answer together, then evaluates that answer against the full attribute dictionary using a fixed set of choices. It also identifies the likely journey stage, suggests a next-best action, and indicates how specific the answer is.

For example, an answer such as ‘I want to compare models before buying’ may support a comparison-related attribute and indicate the Consideration stage. At the same time, it may provide no evidence at all about loyalty. The system records those two situations differently.

Instead of asking for a vague, free-form opinion such as ‘give this a score,’ we ask a precise question: does this answer provide evidence for, against, or neither for this attribute—and how strong is that evidence? Because the same rubric is applied to every answer, the result is easier to compare, validate, and explain.”

### Explain the evidence scale

**Show:** This table.

| Evidence choice | Dashboard value |
|---|---:|
| No evidence | Blank |
| Strongly contrary | -1.00 |
| Substantially contrary | -0.75 |
| Moderately contrary | -0.50 |
| Weakly contrary | -0.25 |
| Explicitly neutral | 0.00 |
| Weakly supporting | +0.25 |
| Moderately supporting | +0.50 |
| Substantially supporting | +0.75 |
| Strongly supporting | +1.00 |

**Say:**

“The distinction between blank and zero is important. Blank means the answer gives us no direct evidence about an attribute. If someone says they are browsing new arrivals, that may tell us something about discovery, but it may tell us nothing about loyalty. We leave loyalty blank rather than making a guess.

Zero is different: it means the answer is relevant to an attribute but genuinely neutral. Preserving that difference prevents missing information from being mistaken for a neutral signal.

The extra decisions add useful context. Journey stage is Awareness, Consideration, or Decision. Next-best action comes from a predefined list, so a reviewer can see what action the evidence may support. Specificity tells us whether the answer is broad or narrowly expressed. The scoring instructions also avoid over-reading weak signals—for example, interest in an offer is not automatically purchase intent.”

### Work through one example (2 minutes)

**Show:** The retail answer: “I am comparing products before making a decision.” Then show its prepared scoring result.

**Say:**

“Let’s make that concrete with one answer: ‘I am comparing products before making a decision.’ Before looking at the result, ask yourself: what can we reasonably infer, and what should we avoid inferring?

We have direct evidence of comparison behaviour, and the wording suggests the person is in the Consideration stage. A helpful next action may be to provide product comparisons or specifications. But the answer does not, by itself, prove loyalty, a price preference, or a completed purchase. Those signals should remain blank unless the answer supports them.

This is the discipline the rubric brings. It captures what the answer actually says, at an explicit strength, while making the limits of the evidence visible.”

### Explain why the design is useful—without overclaiming

**Say:**

“There are three practical reasons for this design.

First, it is compact: predefined choices avoid producing long prose for every attribute. Second, it is efficient in shape: one request evaluates all attributes and metadata for one answer, and the API can process up to three answers concurrently. Third, it is more consistent to review because every answer uses the same choices and score mapping.

Those are design benefits, not benchmark claims. Actual cost, speed, and quality depend on the deployment, payload size, service capacity, and the quality of the taxonomy. A well-designed general-purpose model could also score several attributes in a single structured call. To make a performance claim, we would test both approaches on the same human-reviewed sample.”

**Transition:**

“Once the choices come back, the API converts them into a form that business and technical reviewers can inspect.”

## 4. Review the scoring results (19:00–22:00)

**Show:** After scoring completes, start on the **Overview** screen. Briefly point out its headline counts for question-answer pairs, semantic mappings, defined attributes, and candidate audiences; its taxonomy and journey-stage charts; and the simple four-step flow diagram. Then use the left navigation to open **QA Scoring** and **Scoring explorer**.

**Say:**

“After scoring completes, the dashboard opens on **Overview**. This is the executive summary: it shows how many answer options were processed, how many semantic mappings were created, the size of the generated dictionary, and the number of candidate audience definitions. The charts provide a quick sense of how the taxonomy is distributed across attribute families and journey stages. It is a useful orientation screen, not a place to make a final decision.

The score endpoint returns three connected views of the same work: scoring rows for the main table, a detailed answer-to-attribute mapping, and the attribute dictionary used for this run.

The **QA Scoring** screen is the wide, heatmap-style view. Each row is an answer option and each attribute column contains its signed score. Use the search box and the journey stage, attribute family, evidence direction, and minimum-score filters to focus the matrix. Green cells indicate supporting evidence, red cells contrary evidence, and blank cells mean no evidence. Select any populated cell to show its question, answer, attribute, score, stage, and family; the heatmap can also be viewed full screen or exported.

The **Scoring explorer** is the detailed mapping view. Use it when someone asks, ‘Why did we get this result?’ It filters individual answer-to-attribute mappings by text, family, journey stage, and evidence direction. Selecting a row opens its detail view with the semantic score, confidence, specificity, next-best action, and rationale. That traceability is important when a reviewer wants to challenge or explain an output.

For every supported signal, we can see the signed score, confidence, and rationale. Attributes with no evidence remain blank. The application validates returned choices and confidence ranges before displaying them. Confidence is useful context, but it is model-reported confidence—not a calibrated probability that a score is correct. Human review and outcome-based validation are still necessary.”

**Transition:**

“At this stage we have structured evidence. The next step is to use that evidence to suggest audience definitions for review.”

## 5. Generate candidate audience rules (22:00–25:00)

**Show:** In Swagger, expand `POST /api/audiences`. In `backend/main.py`, point to `audience_messages`. Then open the dashboard’s **Audience rules** screen and expand one rule card.

**Say:**

“The dashboard now sends the scored evidence and the same attribute dictionary to the audience endpoint. Reusing the dictionary matters: the rule-generation stage has to speak the same language as the scoring stage. It cannot silently introduce a new set of attributes.

The chat model uses the observed evidence to propose seven or eight candidate rules. Each rule combines three supported attributes with thresholds, then explains its business purpose, suggested activation, and priority. For example, a rule might combine strong comparison behaviour, high specificity, and a Consideration-stage signal to suggest helpful comparison content.

On the **Audience rules** screen, each card shows a proposed audience name, its business purpose, priority, and the three conditions that must all match. Expanding a card reveals a plain-language interpretation and a link to inspect the first underlying attribute. The recommended activation is a suggestion for review, not an automated campaign action.

These are draft definitions, not live audiences. The prompt explicitly prohibits invented audience sizes, conversion rates, or business outcomes. Answer options do not identify individual customers; the rules are intended for later evaluation against appropriate aggregated profiles.”

**Transition:**

“The last stage is where the work becomes useful: people inspect the outputs, challenge them, and decide what should move forward.”

## 6. Explore and challenge the results (25:00–28:00)

**Show:** Use the left navigation to move through **QA Scoring**, **Scoring explorer**, **Attribute dictionary**, **Audience rules**, and **Methodology**. Keep the Overview screen available as the way back to the high-level story.

**Say:**

“The dashboard is where model output becomes reviewable business material. Use **Overview** for the high-level story; **QA Scoring** for the broad operational matrix; and **Scoring explorer** when you need the answer-level audit trail. In QA Scoring, the question and answer remain visible while you scroll across the attribute columns, and the **Choose columns** control lets a reviewer simplify the view to the attributes they need.

The **Scoring explorer** is the audit trail. It lets us start with any result and work backwards to the original answer, the attribute definition, the signed score, the confidence, and the rationale that produced it. The **Attribute dictionary** supplies the plain-language definitions behind the labels, their family, intended audience use, and score interpretation. It can be searched, filtered by family, and exported. **Audience rules** brings the proposed conditions, thresholds, purpose, activation recommendation, and priority together in one place. Finally, the **Methodology** screen explains the scoring assumptions, workbook guide, and governance guardrails; use it when the discussion turns to transparency, validation, or production readiness.

The key review questions are simple: Does the attribute mean what we think it means? Does the score make sense for the original answer? Is the proposed rule understandable, appropriate, and useful? If the answer is no, we revise the taxonomy, thresholds, or prompts before anything is used downstream.”

## Close: responsible adoption (28:00–30:00)

**Say:**

“To summarize, the chat model discovers a grounded vocabulary and drafts candidate rules. Decision-1 applies a structured evidence rubric to every answer. FastAPI orchestrates and validates the workflow, and the dashboard makes the results transparent enough to review.

The next step is not automatic activation. It is controlled validation: approve the attributes, compare scores with representative human-reviewed examples, assess downstream outcomes, and put governance around any operational use.

We should use only approved data, avoid sensitive or high-risk targeting, preserve missing evidence as missing, version changes to taxonomies and thresholds, and require business review before activation. The demo sign-in is client-side only, and the local API needs production-grade authentication and network protections before any public deployment.

I’m happy to take questions on the workflow, the evidence choices, the model roles, or how we would validate the results in practice.”

## Optional discussion prompts

- Which attributes should business owners approve, change, or exclude?
- What human-reviewed examples would be credible for validating the scores?
- What outcomes would tell us whether a rule is useful after it is tested?
- What privacy, retention, audit, authentication, and approval controls are required before production use?

## Presenter reminders

- Treat the architecture as a story: **input → vocabulary → evidence → reviewable rules**.
- Use one live dataset consistently throughout the walkthrough.
- Keep technical detail in reserve. Expand it only when the audience asks.
- Describe cost, speed, and accuracy as unmeasured unless you have benchmark results.
- Keep saved results ready in case a live call is slow or unavailable.
