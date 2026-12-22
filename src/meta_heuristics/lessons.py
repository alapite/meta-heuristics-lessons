"""Editorial content kept alongside the Python examples it explains."""

from dataclasses import dataclass
from typing import Callable

from .solvers import (
    Frame, _descend, _order_crossover, _reverse, _start, _swap, anneal, genetic_search, hill_climb, two_opt,
)


@dataclass(frozen=True)
class Passage:
    heading: str
    text: str
    # Worked-example steps name the lab frame they describe; -1 means the last frame.
    frame: int | None = None
    # Theory passages can be followed by a figure template from templates/figures/.
    figure: str | None = None


@dataclass(frozen=True)
class Lesson:
    slug: str
    number: str
    title: str
    subtitle: str
    summary: str
    theory: tuple[Passage, ...]
    example: tuple[Passage, ...]
    code_notes: tuple[Passage, ...]
    exercise: str
    pseudocode: str
    # Which pseudocode line (counted from 0) each lab event corresponds to.
    pseudocode_events: dict[str, int]
    solve: Callable[..., list[Frame]]
    support_code: tuple[Callable, ...] = ()
    # The color that identifies this algorithm in every chart, map, and card.
    color: str = "#262a22"


LESSONS = (
    Lesson(
        "hill-climbing", "01", "Hill climbing", "Take the best nearby step",
        "Try every one-swap change, take the biggest improvement, and see where that rule gets stuck.",
        (
            Passage("What are we searching?", "A solution is an ordering of the stops: leave the "
                    "depot, visit each delivery stop once, then return to the depot. The objective "
                    "is the total straight-line distance along that tour, including the trip back. "
                    "The search space is the set of all possible orderings. With the depot fixed, "
                    "seven delivery stops already give 7! = 5,040 orderings, counting a tour and its "
                    "reverse separately. An evaluation means scoring one of those orderings.",
                    figure="orderings"),
            Passage("What counts as a neighbor?", "A neighbor is a tour you can reach with one "
                    "allowed edit. Here the edit is swapping any two delivery stops in the "
                    "ordering. They can be far apart on the map or in the list; being a neighbor "
                    "means being one edit away. With seven delivery stops there are 7 × 6 ÷ 2 = 21 "
                    "pairs to try. The depot stays in place and the swap preserves every stop.",
                    figure="neighbor"),
            Passage("Choose the best improvement", "Start with a tour shuffled using the seed. "
                    "Score each swap from that same tour before choosing the shortest candidate. "
                    "Move only if it is strictly shorter, then build a fresh neighborhood around "
                    "the new tour. This is a greedy rule: it chooses the biggest immediate gain. "
                    "Could a smaller first saving leave a better second move? "
                    "Although the name says ‘climbing’, shorter distance is better, so imagine "
                    "walking downhill on a landscape whose height is the tour length.",
                    figure="sweep"),
            Passage("Local and global optima", "If a complete sweep finds no shorter neighbor, "
                    "the tour is a local optimum for this particular swap rule. A global optimum "
                    "is the shortest tour among all orderings. Reaching one can require a "
                    "different starting tour, a different edit, or an intermediate move that "
                    "doesn’t improve the score. If the budget runs out before a sweep finishes, "
                    "you cannot conclude that the current tour is locally optimal.",
                    figure="landscape"),
        ),
        (
            Passage("Evaluation 1 · Score the starting tour", "The initial tour is 329.86 units long. "
                    "Look for stops 3 and 7: they sit next to each other in the tour order "
                    "under the map.", frame=0),
            Passage("Evaluation 22 · Complete the first sweep", "Advance one frame. The search has "
                    "scored all 21 swaps from the starting tour; the neighborhood grid shows each "
                    "one’s change in distance. The winner exchanges stops 3 and 7, cutting the "
                    "distance by 6.41 to 323.44. The map rings the two stops and dashes the edges "
                    "that were removed. One frame here represents a sweep, not one evaluation.",
                    frame=1),
            Passage("Evaluation 43 · Run out of improvements", "Advance again. Every cell in the "
                    "grid is now positive: none of the 21 swaps from the new tour is shorter, so "
                    "the search stops with budget left. The exact optimum is 258.72. The lab "
                    "reports a gap of about 25%: the extra distance (323.44 − 258.72) divided by "
                    "the optimum.", frame=2),
        ),
        (
            Passage("route_distance", "The previous stop at index −1 is the final stop in the "
                    "tuple. Pairing it with the depot at index 0 counts the return leg."),
            Passage("next_route, next_distance", "Follow these inside the loop in _descend. They "
                    "hold the best candidate so far; the current route is replaced only after the "
                    "sweep."),
            Passage("_descend(points, _swap, …)", "The loop takes the edit as an argument. Hill "
                    "climbing passes _swap; lesson 04 reuses the same loop with a different edit."),
        ),
        "Raise the budget to 500 without changing the seed. Predict the stopping evaluation "
        "and explain why it stays the same. Now change the seed: compare the starting tour and "
        "see whether the new route ends at the same local optimum.",
        "score a random tour\nwhile the budget remains:\n    score tours made by swapping two stops\n"
        "    if no scored swap improves the tour: stop\n    move to the shortest scored tour",
        {"improved": 4, "plateau": 3, "budget": 1},
        hill_climb, (_start, _swap, _descend), color="#2f68c8",
    ),
    Lesson(
        "simulated-annealing", "02", "Simulated annealing", "Sometimes go the long way",
        "Let the search take an uphill step early, then become more selective as it cools.",
        (
            Passage("Why allow a worse tour?", "Hill climbing stops when every single swap is "
                    "equal or worse. Simulated annealing can cross that barrier: accepting a longer "
                    "tour changes which swaps are available next. A route that was two edits away "
                    "becomes just one edit away after the first swap. At each step annealing "
                    "samples one random pair, rather than checking every possible pair.",
                    figure="uphill-path"),
            Passage("The acceptance rule", "Subtract the current distance from the proposed "
                    "distance to get the change, Δ. If Δ is zero or negative, take the move. "
                    "Otherwise, draw a random number between 0 and 1 and accept if it is below "
                    "exp(−Δ/T), where T is the temperature. At a fixed T, larger increases "
                    "are less likely to be accepted. An increase equal to T is accepted about "
                    "37% of the time; an increase twice T, about 14% of the time.", figure="acceptance"),
            Passage("Cooling changes the odds", "Think of temperature as a scale for how much "
                    "extra distance the search is willing to tolerate. A higher T gives the same "
                    "uphill swap a better chance. This lab multiplies T by the cooling factor "
                    "after every proposal, accepted or rejected. A factor closer to 1 cools "
                    "more slowly. Cooling too fast can trap the run early; cooling too slowly "
                    "can spend much of a short budget wandering.",
                    figure="cooling"),
            Passage("Current tour versus best tour", "The next swap always starts from the "
                    "current tour. The best tour is a separate record of the shortest one "
                    "visited so far. The current distance can rise and fall; the best distance "
                    "can only stay flat or fall. Annealing may explore beyond a local optimum, "
                    "but a finite run can still miss the global optimum.",
                    figure="current-best"),
        ),
        (
            Passage("Evaluation 1 · Start with 329.86", "With the same map and seed as hill "
                    "climbing, the shuffled starting tour is the same.", frame=0),
            Passage("Evaluation 2 · Accept a 40.63-unit increase", "Advance one frame. Swapping "
                    "stops 5 and 6 proposes a tour of 370.48. With T = 80, the chance of accepting "
                    "it is exp(−40.63 ÷ 80) ≈ 60%. This run takes the swap: current distance "
                    "rises while best distance stays at 329.86.", frame=1),
            Passage("Evaluation 3 · Cool to 78.40", "Advance again. A proposal of 369.04 is "
                    "shorter than the current 370.48, so it is accepted even though it is "
                    "longer than the saved best tour.", frame=2),
            Passage("Evaluation 240 · Compare the two tours", "Jump to the end. The current "
                    "distance is 311.34, but the record is 259.98. Toggle ‘Show best tour’ "
                    "to see the route you would keep. In the chart, the thin current-distance line "
                    "jumps around early and settles as the temperature strip falls.", frame=-1),
        ),
        (
            Passage("delta", "The acceptance test compares the proposal with the current "
                    "distance. A separate test decides whether to update best_distance."),
            Passage("temperature *= cooling", "This runs after the frame is recorded, so the "
                    "temperature displayed in the lab is the one used to decide that move."),
        ),
        "Predict what will happen to the first uphill move when the start temperature drops "
        "from 80 to 2. Change only that setting, replay both runs, and compare the current "
        "tour at evaluation 2 and the best tour at the end.",
        "score a random tour and remember it as best\nfor each remaining evaluation:\n"
        "    propose one random swap and score it\n    accept if Δ ≤ 0 or random() < exp(−Δ/T)\n"
        "    remember the new tour if it is the best yet\n    cool: T ← T × cooling factor",
        {"accepted": 3, "uphill": 3, "rejected": 3, "improved": 4},
        anneal, (_start, _swap), color="#c4561a",
    ),
    Lesson(
        "genetic-algorithms", "03", "Genetic algorithms", "Search with a population",
        "Keep several routes in play and use their orderings to build a new generation.",
        (
            Passage("From one tour to a population", "A population is a group of candidate tours "
                    "held at the same time. A generation is one version of that group. Start by "
                    "shuffling and scoring several tours. Then use that generation to produce the "
                    "next one. This lets different candidates carry different promising stop "
                    "orders at the same time.",
                    figure="population"),
            Passage("Select parents by tournament", "For each parent, draw three candidates at "
                    "random and choose the shortest among those three. A candidate can be drawn "
                    "more than once. Good routes are more likely to produce children, but a "
                    "route that is not the overall best can still win a particular draw. Run a "
                    "separate tournament for the other parent.", figure="tournament"),
            Passage("Build a valid child", "Crossover combines information from two parents. "
                    "Suppose parent A visits A → B → C → E → F and parent B visits C → F → A → E → B "
                    "(leaving out the depot in both lists). Copy B → C from parent A into slots "
                    "2 and 3. Scan parent B’s order, skipping B and C because they are already "
                    "present. Fill the empty slots from left to right with F, A, E. The child is "
                    "F → B → C → A → E: every stop still appears exactly once.", figure="crossover"),
            Passage("Mutate a child and keep the elite", "After crossover, each child has a "
                    "chance of having two delivery stops swapped. This mutation can introduce "
                    "orders that crossover alone may not produce, especially when the parents "
                    "are alike. Separately, the shortest tour is copied into the next "
                    "generation unchanged. This is elitism: the best score cannot get worse, "
                    "even when the average score does.",
                    figure="mutation-elitism"),
            Passage("Spend the budget on width or depth", "A larger population can start with "
                    "more varied tours, but it takes more evaluations to replace most of them. "
                    "A smaller population can go through more generations under the same "
                    "budget, but its members can become similar quickly. Neither setting "
                    "guarantees a better result.",
                    figure="budget-split"),
        ),
        (
            Passage("Evaluation 12 · Score the initial population", "The lab maps out the "
                    "shortest of the 12 starting tours, at 314.20. The population mean is 391.16: "
                    "that’s the average length of all 12 tours, including the one on the map.", frame=0),
            Passage("Evaluation 23 · Replace 11 candidates", "Advance one frame. One elite "
                    "tour keeps its existing score, so only the 11 children cost evaluations. "
                    "The mean drops to 367.72 but the shortest tour is still 314.20. The "
                    "population improved on average without producing a new record. In the chart, "
                    "the dashed mean line falls while the best line stays flat.", frame=1),
            Passage("Evaluation 34 · Find a better leader", "Advance again. The best distance "
                    "drops to 314.09 and the mean to 351.64. The best and mean track different "
                    "things: the strongest candidate and the group as a whole.", frame=2),
        ),
        (
            Passage("min(rng.choices(generation, k=3))", "This is one tournament. Each entry "
                    "stores its score first, so min picks the shortest tour in that sample."),
            Passage("_order_crossover", "Compare segment and remaining with the worked crossover "
                    "above. The final tuple inserts the segment at its original positions."),
            Passage("children = [elite]", "The elite’s score is reused. The loop scores new "
                    "children until the generation is full or the budget runs out."),
        ),
        "Predict what happens to the number of generations under the same evaluation budget "
        "if you double the population. Try size 24, then compare the final distances at the "
        "same evaluation budget.",
        "score a random population\nwhile the budget remains:\n    carry the best tour forward\n"
        "    choose parents by tournament\n    create children with order crossover and possible mutation\n"
        "    score each new child within the remaining budget",
        {"generation": 5},
        genetic_search, (_start, _swap, _order_crossover), color="#00957a",
    ),
    Lesson(
        "two-opt", "04", "2-opt", "Change what counts as a neighbor",
        "Keep hill climbing’s rule but give it a better edit: reverse a stretch of the tour and "
        "watch crossings disappear.",
        (
            Passage("Same rule, different neighborhood", "Hill climbing has two ingredients: a "
                    "rule for choosing a move (take the best improvement) and an edit that "
                    "defines the neighbors. Lesson 01 fixed the edit as a swap. A local optimum "
                    "is only local with respect to that edit: change the edit and a tour that "
                    "was stuck may have improving neighbors again. 2-opt keeps the rule and "
                    "replaces the edit.",
                    figure="swap-vs-reverse"),
            Passage("Reverse a run of stops", "Choose two positions in the tour and reverse "
                    "every stop between them, inclusive. Reversing 4 … 2 in D → 5 → 4 → 3 → 7 → "
                    "2 → 1 → 6 gives D → 5 → 2 → 7 → 3 → 4 → 1 → 6. Only two edges change: 5–4 "
                    "and 2–1 become 5–2 and 4–1. The stops in between are driven in the "
                    "opposite direction, and straight-line distance is the same both ways. "
                    "Seven delivery stops still give 21 pairs of positions. One pair reverses "
                    "every delivery stop, which drives the same tour backwards: its change is "
                    "always exactly zero.",
                    figure="reversal"),
            Passage("Why crossings vanish", "Suppose edges A–B and C–D cross at a point X, with "
                    "the tour running A → B … C → D. Reversing B … C replaces them with A–C and "
                    "B–D. The old pair is as long as AX + XC plus BX + XD, and each of those "
                    "two-segment paths is at least as long as the straight line it shortcuts, "
                    "AC or BD. Unless the four points lie on a line, the new pair is strictly "
                    "shorter. So a tour that no reversal improves has no crossing edges.",
                    figure="uncross"),
            Passage("A swap is a blunt edit", "Swapping two stops that are not next to each "
                    "other replaces four edges: the ones into and out of each stop. On a good "
                    "tour, most of those four-edge changes are bad ones, so swap neighborhoods "
                    "run out of improvements early. A reversal changes exactly two edges, which "
                    "is a finer edit. 2-opt optima are still only local, but on these maps they "
                    "are much closer to the best tour.",
                    figure="edges-changed"),
        ),
        (
            Passage("Evaluation 1 · Same start", "With the same map and seed, the shuffled "
                    "tour is again 329.86 units long.", frame=0),
            Passage("Evaluation 22 · Reverse six stops at once", "Advance one frame. The best "
                    "of the 21 reversals flips the run from stop 5 to stop 1: D → 5 → 4 → 3 → 7 "
                    "→ 2 → 1 → 6 becomes D → 1 → 2 → 7 → 3 → 4 → 5 → 6. Only D–5 and 1–6 are "
                    "replaced, and the tour drops by 64.73 to 265.13. From the same starting "
                    "tour, the best swap saved just 6.41.", frame=1),
            Passage("Evaluation 43 · Reach the optimum", "Advance again. Reversing the adjacent "
                    "pair 7 and 3 — a reversal of two stops is also a swap — gives 258.72, the "
                    "exact optimum for Harbor. The gap reads 0%.", frame=2),
            Passage("Evaluation 64 · Confirm with one more sweep", "Advance again. No reversal "
                    "is shorter, so the search stops. One cell in the grid reads 0.00: that is "
                    "the whole tour driven backwards.", frame=3),
        ),
        (
            Passage("_reverse", "first and second are positions in the tour, inclusive. The "
                    "slices before and after the run are kept; the run itself is reversed."),
            Passage("two_opt", "Compare it with hill_climb. Both call _descend; only the edit "
                    "function differs."),
            Passage("scored.append(…)", "Each neighbor’s change in distance is recorded by "
                    "the stops at the two positions. That record is what the lab draws as the "
                    "neighborhood grid."),
        ),
        "Open hill climbing’s run on Harbor and step to the end: its final tour has one "
        "crossing, between edges D–5 and 1–6. Predict the reversal that removes it, then "
        "check it against this lesson’s first move. Finally, switch to Ridge checkpoints with "
        "a budget of 2000 and press Compare all: which search finds the optimum?",
        "score a random tour\nwhile the budget remains:\n    score tours made by reversing a run of stops\n"
        "    if no scored reversal improves the tour: stop\n    move to the shortest scored tour",
        {"improved": 4, "plateau": 3, "budget": 1},
        two_opt, (_start, _reverse, _descend), color="#d4a017",
    ),
)
BY_SLUG = {lesson.slug: lesson for lesson in LESSONS}
