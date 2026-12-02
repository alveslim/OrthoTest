import subprocess, sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]


def test_projeto_do_app_tem_flet_e_nao_tem_fastapi(tmp_path):
    destino = tmp_path / "proj"
    subprocess.run([sys.executable, str(RAIZ / "scripts" / "preparar_projeto_app.py"), str(destino)], check=True)
    texto = (destino / "pyproject.toml").read_text(encoding="utf-8")
    assert "flet==" in texto and "fastapi" not in texto and "pydantic" not in texto
    assert 'path = "app"' in texto and (destino / "app" / "main.py").exists()


def test_estado_nao_usa_find_dotenv(monkeypatch):
    """No Android o find_dotenv() levanta AssertionError; o app não pode depender dele."""
    import dotenv, importlib, sys
    def quebra(*a, **k):
        raise AssertionError("find_dotenv chamado")
    monkeypatch.setattr(dotenv, "find_dotenv", quebra)
    monkeypatch.setattr(dotenv.main, "find_dotenv", quebra)
    sys.modules.pop("estado", None)
    sys.path.insert(0, str(RAIZ / "app"))
    try:
        importlib.import_module("estado")
    finally:
        sys.path.remove(str(RAIZ / "app"))
