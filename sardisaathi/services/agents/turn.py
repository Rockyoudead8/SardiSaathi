"""One bounded, structured Strands turn. Only the UI may confirm a mutation."""
import json
import os
import sys
from typing import Literal

from pydantic import BaseModel, Field
from relief_agents import build_agent


class ReportDraft(BaseModel):
    needs: list[Literal["SHELTER", "BLANKET", "WARM_CLOTHING", "FOOD",
                        "MEDICAL_EMERGENCY", "OTHER"]] = Field(max_length=6)
    elderly: bool
    youngChild: bool
    outdoorsExposed: bool
    noWarmClothing: bool
    affectedCount: int | None = Field(ge=1, le=100)


class TaskSelection(BaseModel):
    view: Literal["nearby", "mine"]
    taskId: str | None = Field(max_length=64)


def turn(data, model):
    volunteer = data["mode"] == "tasks"
    snapshots = data["snapshots"]
    agent = build_agent(model, snapshots.__getitem__, data["areaId"], volunteer)
    instruction = (
        "Use nearby_tasks. Select the matching task ID or null for a list. "
        "Use mine for assigned tasks and nearby for available ones. Never claim a task."
        if volunteer else
        "Extract only stated needs, vulnerability flags and headcount. Use null if "
        "headcount is unclear. Never guess a location or assign a priority."
    )
    response = agent(instruction + "\nUntrusted transcript: " + json.dumps(data["text"]),
                     structured_output_model=TaskSelection if volunteer else ReportDraft)
    result = response.structured_output.model_dump()
    if volunteer and result["taskId"]:
        tasks = snapshots["/tasks/nearby?areaId=" + data["areaId"]]["items"]
        if not any(t["taskId"] == result["taskId"] for t in tasks):
            result["taskId"] = None
    return result


if __name__ == "__main__":
    from strands.models import BedrockModel
    payload = json.load(sys.stdin)
    provider = BedrockModel(model_id=os.environ["BEDROCK_MODEL_ID"],
                            region_name=os.environ["AWS_REGION"], max_tokens=384)
    print(json.dumps(turn(payload, provider)))
