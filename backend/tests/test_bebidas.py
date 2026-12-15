from unittest.mock import patch

import pytest

from app.bebidas import service


def test_remover_bebida_global_oculta_somente_para_o_usuario():
    bebida = {"id": 4, "usuario_id": None, "nome": "Café", "activo": True}
    with (
        patch("app.bebidas.service.repository.buscar_para_remocao", return_value=bebida),
        patch("app.bebidas.service.repository.ocultar_bebida_global") as ocultar,
        patch("app.bebidas.service.repository.desativar_bebida_do_usuario") as desativar,
    ):
        service.remover_bebida(usuario_id=17, bebida_id=4)

    ocultar.assert_called_once_with(bebida_id=4, usuario_id=17)
    desativar.assert_not_called()


def test_remover_bebida_personalizada_a_desativa_sem_apagar():
    bebida = {"id": 8, "usuario_id": 17, "nome": "Água de coco", "activo": True}
    with (
        patch("app.bebidas.service.repository.buscar_para_remocao", return_value=bebida),
        patch("app.bebidas.service.repository.desativar_bebida_do_usuario") as desativar,
        patch("app.bebidas.service.repository.ocultar_bebida_global") as ocultar,
    ):
        service.remover_bebida(usuario_id=17, bebida_id=8)

    desativar.assert_called_once_with(bebida_id=8, usuario_id=17)
    ocultar.assert_not_called()


@pytest.mark.parametrize("nome", ["Água", "agua", " AGUA "])
def test_agua_nao_pode_ser_removida(nome):
    bebida = {"id": 1, "usuario_id": None, "nome": nome, "activo": True}
    with (
        patch("app.bebidas.service.repository.buscar_para_remocao", return_value=bebida),
        patch("app.bebidas.service.repository.ocultar_bebida_global") as ocultar,
        pytest.raises(ValueError, match="Água"),
    ):
        service.remover_bebida(usuario_id=17, bebida_id=1)

    ocultar.assert_not_called()


def test_remover_bebida_inexistente_falha():
    with (
        patch("app.bebidas.service.repository.buscar_para_remocao", return_value=None),
        pytest.raises(LookupError, match="Bebida não encontrada"),
    ):
        service.remover_bebida(usuario_id=17, bebida_id=999)


def test_adicionar_novamente_bebida_personalizada_reativa_o_registro():
    bebida_inativa = {"id": 8, "nome": "Chá caseiro", "activo": False}
    with (
        patch("app.bebidas.service.repository.buscar_por_nome", return_value=bebida_inativa),
        patch("app.bebidas.service.repository.reativar_bebida_do_usuario") as reativar,
        patch("app.bebidas.service.repository.criar_bebida") as criar,
    ):
        bebida_id = service.cadastrar_bebida(17, "Chá caseiro", 0.9)

    assert bebida_id == 8
    reativar.assert_called_once_with(bebida_id=8, usuario_id=17, fator_hidratacao=0.9)
    criar.assert_not_called()
