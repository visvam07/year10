import uuid

from pydantic import BaseModel


class SubtopicResponse(BaseModel):
    id: uuid.UUID
    name: str
    slug: str
    description: str | None = None
    tier: str
    sort_order: int

    model_config = {"from_attributes": True}


class TopicResponse(BaseModel):
    id: uuid.UUID
    name: str
    slug: str
    description: str | None = None
    tier: str
    sort_order: int
    icon: str | None = None
    subtopics: list[SubtopicResponse] = []

    model_config = {"from_attributes": True}


class DomainResponse(BaseModel):
    id: uuid.UUID
    name: str
    slug: str
    description: str | None = None
    icon: str | None = None
    color: str | None = None
    sort_order: int
    topics: list[TopicResponse] = []

    model_config = {"from_attributes": True}


class TopicWithMastery(TopicResponse):
    mastery_level: int = 0
    is_unlocked: bool = True


class DomainWithMastery(DomainResponse):
    topics: list[TopicWithMastery] = []


class CurriculumMapResponse(BaseModel):
    domains: list[DomainWithMastery]
