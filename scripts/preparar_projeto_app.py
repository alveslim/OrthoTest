"""Monta uma pasta só com o app para o `flet build` (APK).

Por que: o Flet lê as dependências do pyproject.toml e ignora o app/requirements.txt quando os dois existem.
O pyproject da raiz lista as dependências da API (fastapi...), que o Vercel precisa e o celular não deve ter,
e não lista o flet. Aqui geramos um pyproject só com as dependências do app (flet, requests...).

Uso: python scripts/preparar_projeto_app.py <pasta_de_saida>
"""
import re
import shutil
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]


def dependencias_do_app(requirements: Path) -> list[str]:
    linhas = [l.strip() for l in requirements.read_text(encoding="utf-8").splitlines()]
    return [l for l in linhas if l and not l.startswith("#")]


def gerar_pyproject(texto: str, deps: list[str]) -> str:
    bloco = "dependencies = [\n" + "".join(f'  "{d}",\n' for d in deps) + "]"
    novo, n = re.subn(r"dependencies = \[.*?\n\]", bloco, texto, count=1, flags=re.S)
    if n != 1:
        raise SystemExit("bloco 'dependencies' não encontrado no pyproject.toml")
    return novo


def main(destino: Path) -> None:
    deps = dependencias_do_app(RAIZ / "app" / "requirements.txt")
    if not any(d.lower().startswith("flet") for d in deps):
        raise SystemExit("app/requirements.txt precisa conter o flet")
    if destino.exists():
        shutil.rmtree(destino)
    shutil.copytree(RAIZ / "app", destino / "app", ignore=shutil.ignore_patterns("__pycache__"))
    texto = (RAIZ / "pyproject.toml").read_text(encoding="utf-8")
    (destino / "pyproject.toml").write_text(gerar_pyproject(texto, deps), encoding="utf-8")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
