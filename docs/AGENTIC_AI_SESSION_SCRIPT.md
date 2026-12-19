# Agentic AI Session Script: Semantic Audience Model

## Opening

Thank you, Tarun and Hello everyone, a very good afternoon to all of you.

So, like Tarun mentioned earlier, we collect valuable signals about our users through surveys, web forms, and questionnaires, but those signals often stay trapped in lists of questions and answer options. Our solution helps bridge this gap by turning question-and-answer data into structured, traceable evidence: a shared vocabulary of customer signals, a consistent score for each answer.

Let me now walk you through the customer semantic representation dashboard and the complete user journey which consists of four steps: validating the input, establishing a common attribute vocabulary, evaluating each response against that vocabulary, and finally, exploring the supporting evidence and generating draft audience rules for activation”

**Transition:**

“Like any data-driven solution, the quality of the output depends heavily on the quality of the input. So, let's start by looking at how we get into the dashboard and load our data.”

## 1. Upload or select sample CSV (3:00–7:00)

### Step 1: Accessing the platform

So, this is what the frontend looks like, it is a Next.js application with a Python FastAPI backend. The application is secured and we start with a restricted-access login screen. For this demo, we'll use the demo credentials to sign in and access the Audience Intelligence dashboard.

~~~
<Login into the dashboard>
~~~

### Step 2: Uploading the input data

Once we're in, we land on the data input screen. This is where we provide the question-and-answer dataset that drives the entire workflow. The data input screen acts as the first quality gate. It checks that the required columns are present, that the records can be read correctly, and that each answer can be linked back to its question.

We have two options here: upload our own CSV file or use one of the preloaded sample datasets to explore the solution.

On the right, we have a reference schema that explains the four required columns. The column headers need to match exactly, although their order in the CSV can vary.

We have kept the input structure deliberately simple and consists of just four columns: question_id, question, answer_id, and answer.

Each row represents one answer option. Options belonging to the same question share a question ID and question text, while each individual option has its own unique answer ID.

Put simply, this is question-and-answer design data, not customer data. It tells us what people are being asked and what options they can choose, without requiring names, email addresses, account numbers, or other direct identifiers.

### Step 3: Understanding the input schema

In a real-world implementation, this data could come from web questionnaires, customer-feedback surveys and website quizzes. Platforms such as Microsoft Forms, Qualtrics, SurveyMonkey, and CRM survey tools are all potential sources.

The questions and their corresponding answer options can simply be exported into this four-column CSV format.

### Step 4: Exploring the sample datasets

For this demo, we will be using a sample dataset from the retail domain.

~~~
<Show the retail csv>
~~~

The retail example captures different reasons someone might visit a store, such as buying a product, browsing new arrivals, or comparing products. Although these are just answer options, each can carry a different underlying intent signal.

~~~
<Upload the CSV and click on Generate score>
~~~

Once our input is ready, we simply click Generate scores and continue.

**Transition:**

“So, it will take few mintues for the scores to be generated. Meanwhile, let's look at how the actual intelligence behind the solution works."

## 2. Discover a shared attribute vocabulary (7:00–11:00)

This is the API documentation of our custom Python FastAPI backend that we have developed for the application

~~~
<Open the Swagger UI and show the score endpoint>
~~~

The dashboard sends the question-and-answer pairs to the `/api/score` endpoint of our custom FastAPI backend.

The overall scoring workflow consists of two major stages: first, generating a common attribute vocabulary, and second, evaluating every answer against that vocabulary.

We use two different models for these stages, each with a clearly defined responsibility.

The first is our chat model, GPT-5.6-Terra, which handles the open-ended language task of discovering and generating attributes.

The second is Microsoft Decision-1, which handles the structured and repeatable evaluation of every answer. Both of these models are deployed on the Microsoft Foundry resource

Let's start with the first stage: attribute generation.

~~~
<Open main.py Line :261 >
~~~

Before we can score answers consistently, we need a common vocabulary to describe what we're looking for.

For example, an answer like 'I'm comparing products before making a decision' could indicate product research or comparison behaviour. Another answer might suggest an information need, brand loyalty, or price sensitivity.

Without a shared vocabulary, different answers could be interpreted inconsistently, making comparisons difficult.

This is where the chat model comes in.

It analyses the submitted questions and their available answer options and generates a dataset-specific taxonomy of approximately 30 to 40 attributes.

Think of this taxonomy as a common dictionary for the entire dataset. It gives us a consistent set of attributes against which every answer can subsequently be evaluated.

The model is also given specific instructions to ensure that these attributes are grounded in the submitted answers, are distinct from one another, and don't introduce unsupported demographic characteristics or business outcomes.

The generated attributes are then validated against a predefined structured schema to ensure that the output follows the expected format.

~~~
<Click on Semantic attribute in line:286 and show the pydantic schema>
~~~

Once validated, this attribute dictionary becomes the common reference point for the next stage of the workflow.

So, at this point, we've taken unstructured question-and-answer text and established a standardised vocabulary for interpreting it.

**Transition:**

“Now that we have established what attributes we're looking for, let's see how the system evaluates each answer against this common vocabulary”

## 3. Score each answer with Decision-1 (11:00–19:00)
  
~~~
<Open main.py Line :324>
~~~

### 1. How Decision-1 evaluates each answer

This brings us to the second and arguably most important stage of the workflow: scoring each answer.

This is where Microsoft Decision-1 takes over. So, for those of you who aren't aware, it a system one decision model from Microsoft just like the Jev model from TypeSafe AI. It is a class of AI models designed to make fast, structured decisions rather than generating open-ended text.

For every answer option, Decision-1 evaluates the question and answer together against the complete attribute dictionary generated in the previous stage.

An interesting aspect of our implementation is how we structure this evaluation using something called Choice decisions.

Rather than simply asking the model to analyse an answer and generate a numerical score, we provide it with predefined evaluation instructions and a controlled set of possible choices.

Think of these as structured multiple-choice decisions, where the model selects the option that best reflects the evidence in the response.

For every answer option, Decision-1 makes 35-40 individual decisions. Let me break that down.

### 2. Understanding the 38 Choice decisions

~~~
<Show the prompt>
~~~

Most of these decisions evaluate the answer against each of the semantic attributes.

~~~
<Click on Evidence Choices in LINE:342 and show the Evidence choice and scores dictionaries >
~~~

For every attribute, the model determines whether the question-and-answer pair provides supporting evidence, contrary evidence, or no evidence at all. It then selects the appropriate strength and direction using our predefined evidence scale.

~~~
<Go back to Line:345>
~~~

The remaining three decisions capture additional context.

The first identifies the customer journey stage, classifying the response into Awareness, Consideration, or Decision.

For example, someone researching and comparing products would typically fall under Consideration, whereas someone explicitly expressing purchase intent may fall under Decision.

The second identifies the next-best action. The model selects one of six predefined business actions, such as Compare Products, Explain or Educate, Explore Content, Loyalty Journey, Purchase or Product Detail, and Show Offer.

This helps translate the identified signals into potentially relevant business actions.

The third evaluates specificity, telling us how precisely the respondent has expressed their need, preference, or intended action. The response is classified as Generic, Somewhat Specific, or Highly Specific.

Together, these decisions give us a structured understanding of each answer, covering its underlying attributes, journey stage, potential next action, and level of specificity.

Let's now look at how these decisions translate into numerical scores.

### 3. Translating decisions into dashboard scores

~~~
<Open system_one_exploration_output>
~~~

Once Decision-1 completes the evaluations, it returns the selected choices along with a confidence value for each decision.

Our backend then maps these categorical choices to the numerical values required by the dashboard.

For attribute scoring, supporting evidence receives a positive score, contrary evidence receives a negative score, and explicitly neutral evidence receives zero.

For example, strongly supporting evidence translates to plus one, moderately supporting evidence to plus 0.5, and explicitly neutral evidence to zero.

If the model selects no evidence, the attribute is left blank rather than assigned a numerical score. This distinction is important because missing evidence should not be interpreted as neutral behaviour.

The backend also calculates an overall confidence score by averaging the confidence values across all 38 decisions.

Similarly, the specificity choices are mapped to numerical values: 0.2 for Generic, 0.6 for Somewhat Specific, and 1.0 for Highly Specific.

The final output therefore brings together numerical attribute scores, customer journey stage, next-best action, confidence, and specificity.

This structured output is what ultimately feeds our dashboard, allowing us to explore and compare the signals across all the available answer options.

### 4. Transition to the dashboard results

So, we've now completed both stages of the scoring workflow.

The chat model has established our shared attribute vocabulary, and Decision-1 has evaluated every answer against that vocabulary using its 38 structured Choice decisions.

The backend then brings all these results together, including attribute scores, confidence, journey-stage information, next-best actions, and the corresponding attribute mappings.

Let's head back to the dashboard and explore these results in more detail.

~~~
<Go back to the dashboard>
~~~

## 4. Review the scoring results (19:00–22:00)

We land on the Overview screen, which gives us an executive summary of the entire semantic scoring exercise.

At the top, we have four key metrics: the number of question-and-answer pairs processed, the total semantic mappings created, the number of defined attributes, and the number of candidate audience definitions generated.

In this example, we've processed 19 answer options, created 179 semantic mappings across 37 attributes, and generated eight candidate audience definitions.

Below that, we have two visualisations.

The first shows how our attributes are distributed across the seven attribute families, giving us a quick understanding of the types of signals captured by the model.

The second shows the distribution of answer options across the three customer journey stages: Awareness, Consideration, and Decision.

So, this gives us a quick overview of what the solution has produced. But let's go one level deeper and look at the actual scoring results.

~~~
<QA Scoring>
~~~

The next screen is QA Scoring, which provides a comprehensive, heatmap-style view of our results.

Each row represents an individual answer option, while the attribute columns show how that answer maps to the different semantic attributes.

We can also see additional information such as the original question and answer, journey stage, next-best action, confidence, and specificity.

The heatmap uses colours to make the results easier to interpret. Green represents supporting evidence, red represents contrary evidence, and the hatched cells indicate no evidence.

We can search across questions, answers, attributes, and values, and apply filters based on journey stage, attribute family, evidence direction, or minimum score.

We can also select individual cells to inspect the corresponding score and its underlying details.

This is particularly useful when we want to compare how different answer options map to the same attributes or identify the strongest positive and negative signals.

~~~
<Scoring explorer>
~~~

Next up we have the scoring explorer view, While QA Scoring gives us the broader picture, the Scoring explorer allows us to investigate individual answer-to-attribute mappings in more detail.

Think of this as our audit trail.

This level of traceability is important because we're not just presenting model-generated scores; we're making the underlying evidence available for human review.

We can also export the mapping data for further analysis.

~~~
<Audience>
~~~

Now that we've established our semantic attributes and evaluated all the answer options, the next step is to see how we can translate these signals into actionable audience definitions.

This is where the audience rule generation stage comes in.

The dashboard sends the scoring results, along with the same attribute dictionary, to our audience generation endpoint.

Reusing the same dictionary is important because we want the audience definitions to be built using the exact same vocabulary that was used during scoring.

The Foundry chat model analyses the aggregated scoring evidence and generates seven to eight candidate audience definitions.

Each audience definition consists of three distinct attribute conditions, connected using an AND operator, along with the corresponding score thresholds.

For example, we might have a segment called 'Purchase-Ready Deal Seekers', which combines purchase intent, new-product interest, and deal or offer interest.

In addition to these conditions, the model generates an audience name, business purpose, recommended activation, and priority.

The idea is to bring together multiple signals rather than relying on a single attribute to define an audience.

~~~
<Attribute dictionary>
~~~

Next , we have the Attribute dictionary gives us a centralised view of all the semantic attributes generated for the dataset.

For each attribute, we can see its name, attribute family, definition, intended audience use, and score interpretation.

Its definition explains what the attribute represents, while the audience use describes how that signal could support customer targeting or engagement.

We can search for specific attributes, filter them by family, and export the dictionary for further reference.

This is particularly useful for business stakeholders because it helps translate technical attribute labels into understandable business concepts.

~~~
<Methodology and governance>
~~~

Finally, we have the Methodology section, which documents how the solution works, the scoring assumptions, and the relevant guidelines for interpreting the results.

### Closing

So, bringing everything together, we've taken a relatively simple question-and-answer dataset and transformed it into a structured semantic audience model.

We've established a shared attribute vocabulary, evaluated each answer using a consistent evidence-based scoring framework, explored the supporting mappings, and generated candidate audience definitions.

And importantly, the entire process is designed to be transparent and reviewable, allowing business stakeholders to understand not just what the model has generated, but also the evidence behind those outputs.

And with that, we come to the end of the demo. I hope this walkthrough has given you a clear understanding of the solution’s capabilities and the overall user flow.

With that, I’d like to pass it back to Tarun, who will take us through the solution roadmap.
.
Thank you, everyone, and over to you, Tarun.

