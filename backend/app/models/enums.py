import enum


class ProgressStatus(str, enum.Enum):
    NOT_STARTED = "not_started"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"


class ActivityType(str, enum.Enum):
    STUDY = "study"
    REVISION = "revision"
    PRACTICE = "practice"
    ASSIGNMENT = "assignment"


class MessageRole(str, enum.Enum):
    USER = "user"
    ASSISTANT = "assistant"
