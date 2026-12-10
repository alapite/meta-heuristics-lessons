"""Editorial content kept alongside the Python examples it explains."""

from dataclasses import dataclass
from typing import Callable

from .solvers import Frame, _order_crossover, anneal, genetic_search, hill_climb


@dataclass(frozen=True)
class Passage:
    heading: str
    text: str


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
    solve: Callable[..., list[Frame]]
    support_code: tuple[Callable, ...] = ()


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
                    "reverse separately. An evaluation means scoring one of those orderings."),
            Passage("What counts as a neighbor?", "A neighbor is a tour you can reach with one "
                    "allowed edit. Here the edit is swapping any two delivery stops in the "
                    "ordering. They can be far apart on the map or in the list; being a neighbor "
                    "means being one edit away. With seven delivery stops there are 7 × 6 ÷ 2 = 21 "
                    "pairs to try. The depot stays in place and the swap preserves every stop."),
            Passage("Choose the best improvement", "Start with a tour shuffled using the seed. "
                    "Score each swap from that same tour before choosing the shortest candidate. "
                    "Move only if it is strictly shorter, then build a fresh neighborhood around "
                    "the new tour. This is a greedy rule: it chooses the biggest immediate gain. "
                    "Although the name says ‘climbing’, shorter distance is better, so imagine "
                    "walking downhill on a landscape whose height is the tour length."),
            Passage("Local and global optima", "If a complete sweep finds no shorter neighbor, "
                    "the tour is a local optimum for this particular swap rule. A global optimum "
                    "is the shortest tour among all orderings. Reaching one can require a "
                    "different starting tour, a different edit, or an intermediate move that "
                    "doesn’t improve the score. If the budget runs out before a sweep finishes, "
                    "you cannot conclude that the current tour is locally optimal."),
        ),
        (
            Passage("Evaluation 1 · Score the starting tour", "The initial tour is 329.86 units long. "
                    "Look for stops 3 and 7 in the tour order under the map."),
            Passage("Evaluation 22 · Complete the first sweep", "Advance one frame. The search has "
                    "scored all 21 swaps from the starting tour. The winner exchanges stops 3 and "
                    "7, cutting the distance to 323.44. One frame here represents a sweep, not "
                    "one evaluation."),
            Passage("Evaluation 43 · Run out of improvements", "Advance again. None of the 21 "
                    "swaps from the new tour is shorter, so the search stops with budget left. "
                    "The exact optimum is 258.72. The lab reports a gap of about 25%: "
                    "the extra distance (323.44 − 258.72) divided by the optimum."),
        ),
        (
            Passage("route_distance", "The previous stop at index −1 is the final stop in the "
                    "tuple. Pairing it with the depot at index 0 counts the return leg."),
            Passage("next_route, next_distance", "Follow these inside the swap loop. They hold "
                    "the best candidate so far; the current route is replaced only after the sweep."),
        ),
        "Raise the budget to 500 without changing the seed. Predict the stopping evaluation "
        "and explain why it stays the same. Now change the seed: compare the starting tour and "
        "see whether the new route ends at the same local optimum.",
        "score a random tour\nwhile the budget remains:\n    score tours made by swapping two stops\n"
        "    if no scored swap improves the tour: stop\n    move to the shortest scored tour",
        hill_climb,
    ),
    Lesson(
        "simulated-annealing", "02", "Simulated annealing", "Sometimes go the long way",
        "Let the search take an uphill step early, then become more selective as it cools.",
        (
            Passage("Why allow a worse tour?", "Hill climbing stops when every single swap is "
                    "equal or worse. Simulated annealing can cross that barrier: accepting a longer "
                    "tour changes which swaps are available next. A route that was two edits away "
                    "becomes just one edit away after the first swap. At each step annealing "
                    "samples one random pair, rather than checking every possible pair."),
            Passage("The acceptance rule", "Subtract the current distance from the proposed "
                    "distance to get the change, Δ. If Δ is zero or negative, take the move. "
                    "Otherwise, draw a random number between 0 and 1 and accept if it is below "
                    "exp(−Δ/T), where T is the temperature. At a fixed T, larger increases "
                    "are less likely to be accepted. An increase equal to T is accepted about "
                    "37% of the time; an increase twice T, about 14% of the time."),
            Passage("Cooling changes the odds", "Think of temperature as a scale for how much "
                    "extra distance the search is willing to tolerate. A higher T gives the same "
                    "uphill swap a better chance. This lab multiplies T by the cooling factor "
                    "after every proposal, accepted or rejected. A factor closer to 1 cools "
                    "more slowly. Cooling too fast can trap the run early; cooling too slowly "
                    "can spend much of a short budget wandering."),
            Passage("Current tour versus best tour", "The next swap always starts from the "
                    "current tour. The best tour is a separate record of the shortest one "
                    "visited so far. The current distance can rise and fall; the best distance "
                    "can only stay flat or fall. Annealing may explore beyond a local optimum, "
                    "but a finite run can still miss the global optimum."),
        ),
        (
            Passage("Evaluation 1 · Start with 329.86", "With the same map and seed as hill "
                    "climbing, the shuffled starting tour is the same."),
            Passage("Evaluation 2 · Accept a 40.63-unit increase", "Advance one frame. Swapping "
                    "stops 5 and 6 proposes a tour of 370.48. With T = 80, the chance of accepting "
                    "it is exp(−40.63 ÷ 80) ≈ 60%. This run takes the swap: current distance "
                    "rises while best distance stays at 329.86."),
            Passage("Evaluation 3 · Cool to 78.40", "Advance again. A proposal of 369.04 is "
                    "shorter than the current 370.48, so it is accepted even though it is "
                    "longer than the saved best tour."),
            Passage("Evaluation 240 · Compare the two tours", "Jump to the end. The current "
                    "distance is 311.34, but the record is 259.98. Toggle ‘Show best tour’ "
                    "to see the route you would keep."),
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
        anneal,
    ),
    Lesson(
        "genetic-algorithms", "03", "Genetic algorithms", "Search with a population",
        "Keep several routes in play and use their orderings to build a new generation.",
        (
            Passage("From one tour to a population", "A population is a group of candidate tours "
                    "held at the same time. A generation is one version of that group. Start by "
                    "shuffling and scoring several tours. Then use that generation to produce the "
                    "next one. This lets different candidates carry different promising stop "
                    "orders at the same time."),
            Passage("Select parents by tournament", "For each parent, draw three candidates at "
                    "random and choose the shortest among those three. A candidate can be drawn "
                    "more than once. Good routes are more likely to produce children, but a "
                    "route that is not the overall best can still win a particular draw. Run a "
                    "separate tournament for the other parent."),
            Passage("Build a valid child", "Crossover combines information from two parents. "
                    "Suppose parent A visits A → B → C → E → F and parent B visits C → F → A → E → B "
                    "(leaving out the depot in both lists). Copy B → C from parent A into slots "
                    "2 and 3. Scan parent B’s order, skipping B and C because they are already "
                    "present. Fill the empty slots from left to right with F, A, E. The child is "
                    "F → B → C → A → E: every stop still appears exactly once."),
            Passage("Mutate a child and keep the elite", "After crossover, each child has a "
                    "chance of having two delivery stops swapped. This mutation can introduce "
                    "orders that crossover alone may not produce, especially when the parents "
                    "are alike. Separately, the shortest tour is copied into the next "
                    "generation unchanged. This is elitism: the best score cannot get worse, "
                    "even when the average score does."),
            Passage("Spend the budget on width or depth", "A larger population can start with "
                    "more varied tours, but it takes more evaluations to replace most of them. "
                    "A smaller population can go through more generations under the same "
                    "budget, but its members can become similar quickly. Neither setting "
                    "guarantees a better result."),
        ),
        (
            Passage("Evaluation 12 · Score the initial population", "The lab maps out the "
                    "shortest of the 12 starting tours, at 314.20. The population mean is 391.16: "
                    "that’s the average length of all 12 tours, including the one on the map."),
            Passage("Evaluation 23 · Replace 11 candidates", "Advance one frame. One elite "
                    "tour keeps its existing score, so only the 11 children cost evaluations. "
                    "The mean drops to 367.72 but the shortest tour is still 314.20. The "
                    "population improved on average without producing a new record."),
            Passage("Evaluation 34 · Find a better leader", "Advance again. The best distance "
                    "drops to 314.09 and the mean to 351.64. The best and mean track different "
                    "things: the strongest candidate and the group as a whole."),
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
        genetic_search, (_order_crossover,),
    ),
)
BY_SLUG = {lesson.slug: lesson for lesson in LESSONS}
