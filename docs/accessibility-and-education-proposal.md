# Field Guide to Metaheuristics: accessibility and learning proposal

**Discussion draft · 11 December 2026**  
**For:** educators, learners, accessibility reviewers and project contributors

## Decision for reviewers

Which improvements would help more learners use the guide independently and explain how a search makes decisions? Consider these five priorities for the next release:

1. Offer text and table equivalents for every interactive visualization.
2. Introduce an optional foundations chapter and a searchable glossary.
3. Let learners predict outcomes, run experiments and check their reasoning with hints and feedback.
4. Add guided playback that explains individual decisions.
5. Publish a browser-based version that requires no installation.

The guide already teaches hill climbing, simulated annealing, genetic algorithms and 2-opt through the same route optimization problem. Illustrated theory, worked examples linked to replayable lab frames, pseudocode, Python implementations and comparisons over 30 random seeds give learners several ways to study the same decision. Keep this common problem at the center of the curriculum.

The proposals below build on a review of the source and lesson content. Priority and effort are relative estimates for discussion. The accessibility recommendations require browser and assistive-technology testing before anyone can assess conformance.

## 1. Introduce an optional foundations chapter

**Priority: High · Effort: Low–medium**

Open **Lesson 00: Understanding optimization** with four or five stops. Ask learners to arrange them manually, measure the round trip and find a shorter route. Let them change the order with buttons as well as dragging. Then name the concepts they have just used.

| Concept | Teaching activity |
|---|---|
| Optimization and objective function | Find a short delivery route and add up its distances, including the return to the depot. |
| Candidate solution and search space | Write down one ordering, then count how many orderings are possible. |
| Neighborhood | List all routes reachable by swapping two stops. |
| Local and global optima | Use a landscape with several valleys to illustrate why the best nearby route may not be the best overall. |
| Evaluation budget | Limit the number of routes a learner can score. |
| Random seed | Repeat an experiment with the same settings, then change only the seed. |
| Exploration and exploitation | Compare trying a different region with improving a promising route. |
| Deterministic and stochastic behavior | Identify which decisions follow a fixed rule and which involve a random draw. |

Distinguish a heuristic, a metaheuristic, a local search method and a neighborhood operator. For example, separate the 2-opt move that changes a tour from the search rule that decides which move to take.

## 2. Make every visualization usable without a mouse or sight

**Priority: Very high · Effort: Medium**

Build on the existing skip link, visible focus indicators, keyboard playback, SVG labels, reduced-motion handling, route line styles and comparison summaries. A useful test is whether a learner can answer the same question from the text as from the graphic.

| Visualization | Equivalent information to provide |
|---|---|
| Tour map | Expandable ordered stops, each edge distance, the return leg and total distance |
| Convergence chart | Table of evaluations, current and best distances, and population mean where relevant |
| Neighborhood grid | Keyboard-navigable table of every candidate move, signed change and selection status |
| Temperature strip | Numerical temperature and acceptance probability for each applicable frame |
| Event strip | Chronological, filterable event log |
| Population view | Individual routes, fitness and selection status |
| Multi-seed chart | Expandable per-seed results alongside the existing summary statistics |

For example, a learner should be able to identify the selected move and explain why it beat another improvement. An illustrative excerpt from a neighborhood table:

| Candidate move | Distance change | Outcome |
|---|---:|---|
| Swap 1 and 2 | +12.40 | Worse |
| Swap 1 and 3 | −3.20 | Improved, not selected |
| Swap 3 and 7 | −6.41 | Selected |
| Swap 4 and 6 | +8.12 | Worse |

Provide keyboard and touch alternatives to hover inspection. Pair colors with symbols, patterns and labels. Scope replay shortcuts to a focused lab so Home, End and Space retain their usual functions elsewhere. Use a polite screen-reader announcement for manual frame changes and run completion; avoid reading every frame during autoplay.

Check contrast, text resizing, reflow and touch targets against [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/). Test complete tasks with VoiceOver, NVDA, keyboard-only navigation, touch and high zoom. Include opening a worked example, inspecting a rejected move and comparing two runs.

## 3. Turn exercises into opportunities for feedback

**Priority: Very high · Effort: Medium**

Extend the existing **Predict, run, explain** prompts. Ask learners to commit to a prediction, run the experiment, inspect the relevant event and explain what happened. Offer progressive hints, an expandable model answer, feedback on each choice and a follow-up experiment.

**Example: Hill climbing.** The worked run stopped before using its budget of 240 evaluations. What happens if you raise the budget to 500 and keep the same seed and map?

| Prediction | Feedback to reveal after the run |
|---|---|
| A. The route must get shorter. | More evaluations are available, but the set of permitted moves has not changed. |
| B. The search must run until evaluation 500. | The budget is a ceiling. The stopping rule can end the search earlier. |
| C. The search stops at the same point. | Correct. The same starting route and decisions lead to the same sweep with no improving swap. |
| D. The starting route changes. | Changing the budget does not change how this starting route is generated. |

Next, change only the seed. Compare the starting tours and ask whether both runs reach the same local optimum.

Give every lesson three levels: **Understand** (“Why was this move rejected?”), **Experiment** (“What changes when cooling slows?”) and **Challenge** (“Find settings that reliably reach the optimum and show the evidence.”).

## 4. Offer guided simulation playback

**Priority: High · Effort: Medium–high**

Let learners choose how much information to see. **Guided** explains one decision at a time. **Explore** offers the existing lab controls and charts. **Experiment** adds repeated runs, parameter sweeps and statistical comparisons.

**Example guided step: Should we accept a worse route?** The current route measures 320 units. A proposed route measures 328. At temperature 20, the chance of accepting this increase of 8 is approximately 67.03%. The random draw is 0.42.

> **Decision: Accept.** The draw is below 0.6703. The current route gets longer, but the best route found so far is preserved. The search can now explore a different neighborhood.

Synchronize the changed route, formula and active pseudocode line using the replay trace. Give learners controls to **Explain this step**, **Predict the next step**, **Show the calculation** or **Continue**.

## 5. Explain mathematics in four layers

**Priority: High · Effort: Low–medium**

Use the same sequence throughout the guide. For the annealing decision above:

1. **Intuition:** A worse move is more likely to be accepted when the temperature is high or the increase in distance is small.
2. **Formula:** For a worsening move at positive temperature, `P(accept) = e^(−Δ/T)`. Read this as “e raised to the negative change in distance divided by temperature.” Here `P` means probability, `Δ` is the increase in distance, `T` is temperature and `e` is approximately 2.718.
3. **Numerical example:** `e^(−8/20) = e^(−0.4) ≈ 0.6703`, or about 67%.
4. **Python implementation:**

```python
from math import exp

delta = 8
temperature = 20
probability = exp(-delta / temperature)
print(f"{probability:.2%}")
```

Use accessible mathematical markup in the guide and give each formula a plain-language reading.

## 6. Keep a searchable glossary within reach

**Priority: High · Effort: Low**

Link the first meaningful use of each term to an expandable definition that works with touch, keyboard and mouse. Include mathematical notation and programming terms. Keep the glossary available from every lesson and link entries to related concepts and relevant lab frames.

> **Local optimum:** A solution that no permitted neighboring move improves, even though a better solution may exist elsewhere. For instance, no single swap shortens your route, but reversing a section might.  
> **Related:** Neighborhood, global optimum, 2-opt.  
> **Try it:** Open a lab frame where a complete sweep finds no improving swap.

## 7. Teach learners to design fair experiments

**Priority: High · Effort: Medium–high**

Expand the 30-seed comparison into an experimental workbench. Let learners vary one parameter while holding the rest constant. For example: **Does slower cooling always produce better results?** Compare five cooling rates over the same 30 seeds, map and evaluation budget.

| Search | Variables or variants to investigate |
|---|---|
| Hill climbing | Starting seed, evaluation budget, random restarts |
| Simulated annealing | Initial temperature and cooling rate |
| Genetic algorithms | Population size, mutation rate and tournament size |
| 2-opt | Starting tour and first versus best improvement |

Keep the median, range and optimum-hit counts. Explain what each additional measure helps a learner decide:

- **Mean and standard deviation:** What is the average result, and how much do outcomes vary around it?
- **Interquartile range:** How spread out is the middle half of the runs?
- **Observed optimum-hit rate:** How often did the search reach the exact optimum in this sample?
- **Evaluations to target:** How quickly did successful runs reach a chosen quality threshold, and how many never reached it?
- **Best-so-far curves and final distributions:** Which method improves fastest, and which delivers consistent results at the budget limit?

Show why one run cannot establish superiority, generations are not interchangeable with evaluations, and equal evaluation budgets need not mean equal runtime. Record settings and seeds for reproducibility. Discuss how tuning can bias a comparison and why results on one map may not generalize.

## 8. Let learners construct their own routing problems

**Priority: Medium–high · Effort: High**

Support adding, moving and removing stops on a map or through an accessible coordinate table. Allow manual starting tours, random maps, circular and clustered layouts, import and export, saving and sharing.

| Teaching map | Question to investigate |
|---|---|
| Four-stop square | How do we calculate a complete tour? |
| Crossed route | Which reversal removes the crossing? |
| Local optimum trap | Why does hill climbing stop with budget left? |
| Two distant clusters | How do competing ways of connecting the clusters affect distance? |
| Symmetric circle | Can different orderings describe equally good tours? |
| Large random instance | How does problem size affect search cost? |

When an exact solution is impractical, label the best observed result clearly. Reserve “optimum” for a result known to be optimal.

## 9. Show how the ideas transfer beyond routing

**Priority: Medium · Effort: High**

Keep routing as the shared example in the four core lessons. Add an optional **Beyond routing** chapter that asks learners to identify what a solution looks like, what makes it good and how to change it.

| Concept | Routing | Knapsack | Continuous optimization |
|---|---|---|---|
| Solution | Ordering of stops | Include/exclude bits | Real-valued coordinates |
| Objective | Minimize distance | Maximize value | Minimize a function |
| Neighbor | Swap stops | Flip one bit | Change a coordinate slightly |
| Constraint | Visit each stop once | Stay within capacity | Respect variable bounds |

Use timetabling to teach conflict minimization, job scheduling for ordering and resource allocation, graph coloring for feasibility and local conflicts, and facility location for combinatorial decisions.

## 10. Connect the explanations to executable Python

**Priority: Medium–high · Effort: Medium**

Extend the existing source view into a walkthrough that follows pseudocode, Python source, variable values, the visualization and the decision explanation together.

Offer short exercises with starter code, example inputs and expected results. For instance:

```python
def acceptance_probability(delta, temperature):
    """Return the acceptance probability for a positive temperature."""
    # Always accept improvements and equal-distance moves.
    # Calculate the probability for a worsening move.
    raise NotImplementedError
```

Learners can check that `(-2, 20)` gives `1.0` and `(8, 20)` gives approximately `0.6703`. Build from calculating route distance and generating neighbors to implementing hill climbing, an acceptance rule and mutation, then comparing two strategies. Offer optional Jupyter notebooks for classes and independent study.

## 11. Make the guide available beyond a local installation

**Priority: High · Effort: Medium**

Offer three entry points: a hosted browser application requiring no installation, the existing local Python setup for developers and students, and downloadable resources for classrooms or limited connectivity.

- Put a live demo link, screenshots and non-programmer getting-started instructions in the README.
- Provide print-friendly lessons and exercises, plus an offline edition with precomputed examples.
- Organize lesson content so translators can adapt it.
- Make experiments shareable by URL, including the algorithm, map, seed, parameters and frame. An instructor should be able to send a class directly to the same decision.

## 12. State learning objectives and support self-assessment

**Priority: Medium · Effort: Low–medium**

Start each lesson with an estimated duration, prerequisites and observable outcomes. Repeat these outcomes as a self-assessment checklist at the end.

**Example: Simulated annealing · 20–30 minutes · Prerequisites: hill climbing and local optima**

By the end, learners should be able to:

- Explain why accepting a worse solution can help.
- Calculate an acceptance probability.
- Describe how temperature affects a decision.
- Compare cooling schedules.
- Identify situations where annealing may outperform hill climbing.

Offer browser-local progress without an account: completed lessons, attempted exercises, saved experiments, bookmarked concepts and the last lesson and frame visited. Emphasize reflection and mastery over points, badges or streaks.

## Proposed curriculum

| Section | Contents |
|---|---|
| Start here | How to use the guide, learning pathways and interactive glossary |
| Part I: Foundations | Lesson 00, search spaces, neighborhoods, randomness and evaluation budgets |
| Part II: Algorithms | 01 Hill climbing, 02 Simulated annealing, 03 Genetic algorithms, 04 2-opt |
| Part III: Experimentation | Comparing algorithms, interpreting variability, tuning parameters and designing fair experiments |
| Part IV: Beyond routing | Alternative representations, constrained problems and continuous optimization |
| Resources | Problem editor, Python exercises, notebooks, mathematical reference, glossary and teaching materials |

## Suggested delivery sequence

The five release priorities span the first two phases. If capacity is limited, start with the access improvements and pilot guided feedback in one lesson before expanding it across the guide.

| Phase | Deliverables | What learners should be able to do |
|---|---|---|
| 1. Remove barriers | Accessible alternatives, keyboard improvements, foundations, glossary and hosted demo | Open the guide without installing software and inspect a move without a mouse. |
| 2. Improve understanding | Interactive exercises, hints, model answers, guided playback, mathematical walkthroughs, objectives and self-assessment | Predict a decision, inspect its calculation and explain the outcome. |
| 3. Encourage discovery | Parameter sweeps, statistical explanations, custom problems and shareable experiments | Run a fair comparison and share enough detail for someone else to reproduce it. |
| 4. Expand the curriculum | Additional domains, synchronized Python walkthroughs, coding exercises, notebooks and instructor resources | Apply a search idea to a new problem and implement part of it independently. |

## Questions for reviewers

1. Which learner groups face the biggest barriers today, and who could help test the proposed changes?
2. Which of the five release priorities would you keep, defer or replace? What evidence would change your ranking?
3. Which lesson should pilot guided feedback, and what should a learner be able to explain afterward?
4. What hosting, classroom, translation or offline constraints should influence the delivery sequence?
