from datetime import datetime, timedelta, timezone

from db import ReminderDB

UTC = timezone.utc


def make_db(tmp_path):
    return ReminderDB(str(tmp_path / "test.db"))


def test_add_list_delete(tmp_path):
    db = make_db(tmp_path)
    when = datetime(2026, 12, 28, 9, 0, tzinfo=UTC)
    r1 = db.add(100, 1, "первое", when)
    db.add(100, 1, "второе", when + timedelta(hours=1))
    db.add(200, 2, "чужое", when)

    mine = db.list_for_user(100, 1)
    assert [r.text for r in mine] == ["первое", "второе"]

    assert db.delete_for_user(r1.id, 100, 1) is True
    assert db.delete_for_user(r1.id, 100, 1) is False
    assert [r.text for r in db.list_for_user(100, 1)] == ["второе"]

    # чужое напоминание удалить нельзя
    other = db.list_for_user(200, 2)[0]
    assert db.delete_for_user(other.id, 100, 1) is False
    db.close()


def test_due_and_clear(tmp_path):
    db = make_db(tmp_path)
    now = datetime(2026, 12, 28, 12, 0, tzinfo=UTC)
    past = db.add(100, 1, "прошлое", now - timedelta(minutes=5))
    db.add(100, 1, "будущее", now + timedelta(minutes=5))

    due = db.due(now)
    assert [r.id for r in due] == [past.id]

    db.delete_by_id(past.id)
    assert db.due(now) == []

    assert db.clear_for_user(100, 1) == 1
    assert db.list_for_user(100, 1) == []
    db.close()


def test_timezone_roundtrip(tmp_path):
    db = make_db(tmp_path)
    msk = timezone(timedelta(hours=3))
    local = datetime(2026, 12, 28, 9, 0, tzinfo=msk)
    r = db.add(100, 1, "тест", local.astimezone(UTC))
    stored = db.list_for_user(100, 1)[0]
    assert stored.remind_at == r.remind_at
    assert stored.remind_at.astimezone(msk) == local
    db.close()
