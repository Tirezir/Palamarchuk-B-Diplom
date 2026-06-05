import enum


class RoleEnum(str, enum.Enum):
    admin = "admin"
    instructor = "instructor"


class WeaponTypeEnum(str, enum.Enum):
    pistol = "pistol"
    rifle = "rifle"
    sniper = "sniper"


class ExerciseTypeEnum(str, enum.Enum):
    VPS = "VPS"
    VNS = "VNS"
    VKS = "VKS"


class SessionStatusEnum(str, enum.Enum):
    open = "open"
    closed = "closed"


class GradeEnum(str, enum.Enum):
    excellent = "excellent"
    good = "good"
    satisfactory = "satisfactory"
    unsatisfactory = "unsatisfactory"
