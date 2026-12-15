from unittest.mock import patch

import pytest

from app.usuarios import service


def test_atualizar_perfil_normaliza_nome_e_email():
    perfil = {"id": 7, "nome": "Ana Silva", "email": "ana@example.com", "pontos": 12}
    with (
        patch("app.usuarios.service.repository.buscar_por_id", return_value={"id": 7}),
        patch("app.usuarios.service.repository.buscar_id_por_email", return_value=None) as buscar_email,
        patch("app.usuarios.service.repository.buscar_id_por_nome", return_value=None) as buscar_nome,
        patch("app.usuarios.service.repository.atualizar_perfil", return_value=perfil) as atualizar,
    ):
        resultado = service.atualizar_perfil(7, "  Ana Silva  ", " ANA@EXAMPLE.COM ")

    assert resultado == perfil
    buscar_email.assert_called_once_with("ana@example.com", excluir_usuario_id=7)
    buscar_nome.assert_called_once_with("Ana Silva", excluir_usuario_id=7)
    atualizar.assert_called_once_with(usuario_id=7, nome="Ana Silva", email="ana@example.com")


def test_atualizar_perfil_rejeita_email_em_uso():
    with (
        patch("app.usuarios.service.repository.buscar_por_id", return_value={"id": 7}),
        patch("app.usuarios.service.repository.buscar_id_por_email", return_value=9),
        patch("app.usuarios.service.repository.atualizar_perfil") as atualizar,
        pytest.raises(ValueError, match="Este e-mail já está cadastrado"),
    ):
        service.atualizar_perfil(7, "Ana Silva", "outra@example.com")

    atualizar.assert_not_called()


def test_atualizar_perfil_rejeita_nome_em_uso():
    with (
        patch("app.usuarios.service.repository.buscar_por_id", return_value={"id": 7}),
        patch("app.usuarios.service.repository.buscar_id_por_email", return_value=None),
        patch("app.usuarios.service.repository.buscar_id_por_nome", return_value=9),
        patch("app.usuarios.service.repository.atualizar_perfil") as atualizar,
        pytest.raises(ValueError, match="Este nome já está cadastrado"),
    ):
        service.atualizar_perfil(7, "Ana Silva", "ana@example.com")

    atualizar.assert_not_called()


def test_atualizar_perfil_rejeita_usuario_inexistente():
    with (
        patch("app.usuarios.service.repository.buscar_por_id", return_value=None),
        patch("app.usuarios.service.repository.atualizar_perfil") as atualizar,
        pytest.raises(LookupError, match="Usuário não encontrado"),
    ):
        service.atualizar_perfil(999, "Ana Silva", "ana@example.com")

    atualizar.assert_not_called()
