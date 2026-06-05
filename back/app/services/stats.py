from collections import Counter

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.exercise import Exercise
from app.models.session import ShootingResult, ShootingSession


async def get_soldier_stats(db: AsyncSession, soldier_id: str) -> dict:
    stmt = (
        select(ShootingResult)
        .where(ShootingResult.soldier_id == soldier_id)
        .options(
            selectinload(ShootingResult.session).selectinload(ShootingSession.exercise)
        )
        .order_by(ShootingResult.created_at.asc())
    )
    result = await db.execute(stmt)
    results = result.scalars().all()

    if not results:
        return {
            "total_sessions": 0,
            "average_score": 0,
            "best_score": 0,
            "grade_distribution": {
                "excellent": {"count": 0, "percent": 0},
                "good": {"count": 0, "percent": 0},
                "satisfactory": {"count": 0, "percent": 0},
                "unsatisfactory": {"count": 0, "percent": 0},
            },
            "score_trend": [],
            "by_exercise_type": {},
            "results": [],
        }

    total = len(results)
    scores = [r.score for r in results]
    avg_score = round(sum(scores) / total, 2)
    best_score = max(scores)

    grade_counts = Counter(r.grade.value for r in results)
    grade_distribution = {}
    for grade in ("excellent", "good", "satisfactory", "unsatisfactory"):
        count = grade_counts.get(grade, 0)
        grade_distribution[grade] = {"count": count, "percent": round(count / total * 100, 1)}

    sorted_results = sorted(results, key=lambda r: r.session.session_date)
    trend_results = sorted_results[-10:]
    score_trend = [
        {
            "date": str(r.session.session_date),
            "score": r.score,
            "exercise_code": r.session.exercise.code,
        }
        for r in trend_results
    ]

    by_type: dict[str, dict] = {}
    for r in results:
        t = r.session.exercise.exercise_type.value
        if t not in by_type:
            by_type[t] = {"sessions": 0, "total_score": 0}
        by_type[t]["sessions"] += 1
        by_type[t]["total_score"] += r.score
    by_exercise_type = {
        t: {"sessions": v["sessions"], "avg_score": round(v["total_score"] / v["sessions"], 2)}
        for t, v in by_type.items()
    }

    all_results = [
        {
            "id": r.id,
            "date": str(r.session.session_date),
            "exercise_code": r.session.exercise.code,
            "exercise_name": r.session.exercise.name,
            "shots_fired": r.shots_fired,
            "hits_count": r.hits_count,
            "score": r.score,
            "time_seconds": r.time_seconds,
            "grade": r.grade.value,
            "notes": r.notes,
        }
        for r in sorted(results, key=lambda r: r.session.session_date, reverse=True)
    ]

    return {
        "total_sessions": total,
        "average_score": avg_score,
        "best_score": best_score,
        "grade_distribution": grade_distribution,
        "score_trend": score_trend,
        "by_exercise_type": by_exercise_type,
        "results": all_results,
    }


def calculate_grade(score: int, exercise: Exercise) -> str:
    if score >= exercise.grade_excellent:
        return "excellent"
    elif score >= exercise.grade_good:
        return "good"
    elif score >= exercise.grade_satisfactory:
        return "satisfactory"
    else:
        return "unsatisfactory"
