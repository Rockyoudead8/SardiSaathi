import json
import unittest
from unittest.mock import Mock, patch
from pydantic import ValidationError
from turn import ReportDraft, TaskSelection, turn

from strands.models.model import Model
from relief_agents import build_agent


class AgentTests(unittest.TestCase):
    def setUp(self):
        self.model = Mock(spec=Model)

    def test_no_role_spoof(self):
        with self.assertRaises(PermissionError):
            build_agent(self.model, lambda _: {"role": "CITIZEN", "userId": "v"}, "north", True)

    def test_volunteer_scope(self):
        task = dict(taskId="tsk-123", taskType="ASSISTANCE", title="Deliver blankets",
                    priorityLevel="HIGH", needTypes=["BLANKET"], status="AVAILABLE",
                    updatedAt="2026-12-17", areaId="north", evidenceObjectKey="private")
        other = dict(task, taskId="tsk-456", status="ACCEPTED", assignedVolunteerId="someone")
        api = {"/session": {"role": "VOLUNTEER", "userId": "v"},
               "/tasks/nearby?areaId=north": {"items": [task, other]}}
        agent = build_agent(self.model, api.__getitem__, "north", True)
        self.assertEqual(set(agent.tool_names), {"task_details", "nearby_tasks", "shelters"})
        items = json.loads(agent.tool.nearby_tasks()["content"][0]["text"])
        self.assertEqual([item["taskId"] for item in items], ["tsk-123"])
        self.assertNotIn("evidenceObjectKey", items[0])

    def test_citizen_scope_and_capacity(self):
        shelter = dict(name="Hall", approximateAddress="Metro", availableBeds=3,
                       verified=True, operatingStatus="OPEN", updatedAt="2026-12-17")
        rows = [shelter, dict(shelter, verified=False), dict(shelter, availableBeds=1)]
        agent = build_agent(self.model, lambda _: {"shelters": rows}, "north")
        self.assertEqual(set(agent.tool_names), {"points", "shelters", "donation_demand", "rewards"})
        self.assertEqual(len(json.loads(agent.tool.shelters(beds=2)["content"][0]["text"])), 1)

    def test_failed_tool(self):
        agent = build_agent(self.model, Mock(side_effect=TimeoutError()), "north")
        self.assertEqual(agent.tool.points()["status"], "error")

    def test_no_fabricated_selection(self):
        with patch("turn.build_agent") as build:
            build.return_value.return_value.structured_output = TaskSelection(
                view="nearby", taskId="tsk-invented")
            result = turn({"mode": "tasks", "areaId": "north", "text": "मेरे काम",
                           "snapshots": {"/tasks/nearby?areaId=north": {"items": []}}}, self.model)
            self.assertIsNone(result["taskId"])

    def test_invalid_extraction(self):
        with self.assertRaises(ValidationError):
            ReportDraft(needs=["RESOLVED"], elderly=False, youngChild=False,
                        outdoorsExposed=False, noWarmClothing=False, affectedCount=0)
