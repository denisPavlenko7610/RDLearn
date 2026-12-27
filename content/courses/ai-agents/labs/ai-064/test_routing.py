import unittest
from unittest.mock import Mock

from routing import Proposal, Task, TaskKind, route_feature


class RoutingTests(unittest.TestCase):
    def setUp(self):
        self.behavior = Task(TaskKind.BEHAVIOR, "Указатель реагирует на вход")
        self.texture = Task(TaskKind.TEXTURE, "Текстура светового указателя")
        self.tasks = (self.behavior, self.texture)
        self.code = Mock(return_value="indicator.cs.diff")
        self.art = Mock(return_value="indicator-texture")
        self.workers = {TaskKind.BEHAVIOR: self.code, TaskKind.TEXTURE: self.art}
        self.proposals = (
            Proposal(TaskKind.BEHAVIOR, "indicator.cs.diff"),
            Proposal(TaskKind.TEXTURE, "indicator-texture"),
        )
        self.qa = Mock(return_value=True)
        self.approve = Mock(return_value=True)

    def test_routes_tasks_and_passes_the_same_proposals_to_both_gates(self):
        self.assertEqual(self.route(), self.proposals)
        self.code.assert_called_once_with(self.behavior)
        self.art.assert_called_once_with(self.texture)
        self.qa.assert_called_once_with(self.proposals)
        self.approve.assert_called_once_with(self.proposals)

    def test_qa_rejection_skips_approval(self):
        self.qa.return_value = False
        self.assertEqual(self.route(), ())
        self.approve.assert_not_called()

    def test_missing_approval_blocks_application(self):
        self.approve.return_value = False
        self.assertEqual(self.route(), ())

    def test_unmatched_task_stops_before_any_worker_runs(self):
        del self.workers[TaskKind.TEXTURE]
        with self.assertRaisesRegex(ValueError, "no matching worker"):
            self.route()
        self.code.assert_not_called()
        self.qa.assert_not_called()
        self.approve.assert_not_called()

    def test_empty_feature_stops_before_review(self):
        with self.assertRaisesRegex(ValueError, "at least one task"):
            route_feature((), self.workers, self.qa, self.approve)
        self.qa.assert_not_called()

    def route(self):
        return route_feature(self.tasks, self.workers, self.qa, self.approve)
