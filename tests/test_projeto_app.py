import subprocess, sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]


def test_projeto_do_app_tem_flet_e_nao_tem_fastapi(tmp_path):
    destino = tmp_path / "proj"
    subprocess.run([sys.executable, str(RAIZ / "scripts" / "preparar_projeto_app.py"), str(destino)], check=True)
    texto = (destino / "pyproject.toml").read_text(encoding="utf-8")
    assert "flet==" in texto and "fastapi" not in texto and "pydantic" not in texto
    assert 'path = "app"' in texto and (destino / "app" / "main.py").exists()
