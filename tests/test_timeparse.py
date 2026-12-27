from datetime import datetime, timedelta, timezone

import pytest

from timeparse import ReminderParseError, format_dt, parse_reminder

MSK = timezone(timedelta(hours=3))
NOW = datetime(2026, 12, 27, 12, 0, tzinfo=MSK)


def test_relative_formats():
    when, text = parse_reminder("+15m Проверить сборку", NOW)
    assert when == NOW + timedelta(minutes=15)
    assert text == "Проверить сборку"


def test_relative_combined():
    when, text = parse_reminder("+1h30m Позвонить", NOW)
    assert when == NOW + timedelta(hours=1, minutes=30)
    assert text == "Позвонить"


def test_relative_cyrillic_units_and_days():
    when, text = parse_reminder("+2д 3ч дедлайн", NOW)
    assert when == NOW + timedelta(days=2, hours=3)
    assert text == "дедлайн"


def test_time_today():
    when, text = parse_reminder("18:30 Позвонить маме", NOW)
    assert when == datetime(2026, 12, 27, 18, 30, tzinfo=MSK)
    assert text == "Позвонить маме"


def test_time_passed_rolls_to_tomorrow():
    when, _ = parse_reminder("09:00 Утренняя зарядка", NOW)
    assert when == datetime(2026, 12, 28, 9, 0, tzinfo=MSK)


def test_dmy_without_year_future():
    when, text = parse_reminder("28.12 09:00 Созвон", NOW)
    assert when == datetime(2026, 12, 28, 9, 0, tzinfo=MSK)
    assert text == "Созвон"


def test_dmy_without_year_rolls_to_next_year():
    when, _ = parse_reminder("05.01 10:00 Салют", NOW)
    assert when == datetime(2027, 1, 5, 10, 0, tzinfo=MSK)


def test_dmy_with_year():
    when, _ = parse_reminder("31.12.2026 23:59 Салют", NOW)
    assert when == datetime(2026, 12, 31, 23, 59, tzinfo=MSK)


def test_iso_date():
    when, text = parse_reminder("2026-12-31 23:59 Салют", NOW)
    assert when == datetime(2026, 12, 31, 23, 59, tzinfo=MSK)
    assert text == "Салют"


def test_text_with_spaces_is_kept():
    _, text = parse_reminder("18:30 Купить хлеб, молоко и сыр", NOW)
    assert text == "Купить хлеб, молоко и сыр"


@pytest.mark.parametrize(
    "raw",
    [
        "",
        "   ",
        "просто текст",
        "+0m ничего",
        "25:00 некорректно",
        "32.12 10:00 нет такого дня",
        "01.01.2020 10:00 прошлое",
        "2026-12-27 12:00 ровно сейчас",
    ],
)
def test_invalid_input(raw):
    with pytest.raises(ReminderParseError):
        parse_reminder(raw, NOW)


def test_format_dt():
    assert format_dt(datetime(2026, 12, 28, 9, 5, tzinfo=MSK)) == "28.12.2026 09:05"
