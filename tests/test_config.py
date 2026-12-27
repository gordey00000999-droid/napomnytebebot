from config import load_config


def test_hosting_uses_data_dir_and_moscow_time(monkeypatch, tmp_path):
    monkeypatch.setenv("BOT_TOKEN", "123:test")
    monkeypatch.setenv("DATA_DIR", str(tmp_path / "data"))
    monkeypatch.delenv("DB_PATH", raising=False)
    monkeypatch.delenv("TIMEZONE_OFFSET", raising=False)

    config = load_config()

    assert config.db_path == str(tmp_path / "data" / "reminders.db")
    assert config.timezone_offset_hours == 3.0


def test_explicit_settings_override_defaults(monkeypatch, tmp_path):
    monkeypatch.setenv("BOT_TOKEN", "123:test")
    monkeypatch.setenv("DATA_DIR", str(tmp_path / "data"))
    monkeypatch.setenv("DB_PATH", str(tmp_path / "custom" / "bot.db"))
    monkeypatch.setenv("TIMEZONE_OFFSET", "5")

    config = load_config()

    assert config.db_path == str(tmp_path / "custom" / "bot.db")
    assert config.timezone_offset_hours == 5.0


def test_local_default_without_data_dir(monkeypatch):
    monkeypatch.setenv("BOT_TOKEN", "123:test")
    monkeypatch.delenv("DATA_DIR", raising=False)
    monkeypatch.delenv("DB_PATH", raising=False)
    monkeypatch.delenv("TIMEZONE_OFFSET", raising=False)

    config = load_config()

    assert config.db_path == "reminders.db"
