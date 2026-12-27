"""Local AI-064 example with simulated workers and a review gate."""

from collections.abc import Callable, Mapping
from dataclasses import dataclass
from enum import Enum


class TaskKind(Enum):
    BEHAVIOR = "behavior"
    TEXTURE = "texture"


@dataclass(frozen=True)
class Task:
    kind: TaskKind
    description: str


@dataclass(frozen=True)
class Proposal:
    kind: TaskKind
    artifact_id: str


def route_feature(
        tasks: tuple[Task, ...],
        workers: Mapping[TaskKind, Callable[[Task], str]],
        run_qa: Callable[[tuple[Proposal, ...]], bool],
        approve: Callable[[tuple[Proposal, ...]], bool],
) -> tuple[Proposal, ...]:
    """Return proposals eligible for application, preserving their task order."""
    if not tasks:
        raise ValueError("A feature must contain at least one task")
    if any(task.kind not in workers for task in tasks):
        raise ValueError("A task has no matching worker")

    proposals = tuple(
        Proposal(task.kind, workers[task.kind](task)) for task in tasks
    )
    if run_qa(proposals) and approve(proposals):
        return proposals
    return ()