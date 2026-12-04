from typing import Any

from pydantic import BaseModel, Field


class Profile(BaseModel):
    name: str = Field(default="林知远")
    school: str = Field(default="某 211 高校")
    major: str = Field(default="材料科学与工程")
    year: str = Field(default="大二")
    gpa: str = Field(default="3.6 / 4.0")
    city: str = Field(default="有互联网产业的一线城市")
    summary: str = Field(default="")
    values: dict[str, float] | None = None


class CreateDecision(BaseModel):
    profile: Profile | None = None
    scenario_id: str | None = None
    scenario: dict[str, Any] | None = None


class CustomScenarioRequest(BaseModel):
    title: str = Field(min_length=2, max_length=80)
    context: str = Field(min_length=6, max_length=600)
    deadline: str = Field(default="", max_length=40)
    reversibility: str = Field(default="medium", pattern="^(low|medium|high)$")
    options: list[str] | None = None
    values: dict[str, float] | None = None


class OptionRequest(BaseModel):
    option_id: str


class ExperimentComplete(BaseModel):
    result: str
    note: str = ""


class ChooseRequest(BaseModel):
    option_id: str


class CustomOptionRequest(BaseModel):
    label: str = Field(min_length=2, max_length=40)
    thesis: str = Field(min_length=6, max_length=240)
    failure: str = Field(min_length=4, max_length=240)
    experiment: str = Field(min_length=4, max_length=240)


class PathIdea(BaseModel):
    idea: str = Field(min_length=1, max_length=200)
    evidence: list[dict] | None = None


class TheaterAskRequest(BaseModel):
    option_id: str
    question: str = Field(min_length=2, max_length=200)
