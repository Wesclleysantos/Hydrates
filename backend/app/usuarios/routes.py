
from fastapi import APIRouter, Depends, HTTPException, Response, status
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import BaseModel, EmailStr, Field

from app.usuarios import controller
from app.dependencies import obter_usuario_atual

router = APIRouter(
    prefix="/usuarios",
    tags=["Usuários"],
)


class CadastroUsuario(BaseModel):
    nome: str = Field(min_length=1, max_length=100)
    email: EmailStr
    senha: str = Field(min_length=8)
    peso: float | None = Field(default=None, gt=0, le=999.99)
    idade: int | None = Field(default=None, gt=0, le=150)


@router.post("", status_code=status.HTTP_201_CREATED)
def cadastrar(dados: CadastroUsuario):
    return controller.cadastrar_usuario(
        nome=dados.nome,
        email=str(dados.email),
        senha=dados.senha,
        peso=dados.peso,
        idade=dados.idade,
    )


class LoginUsuario(BaseModel):
    email: EmailStr
    senha: str = Field(min_length=1)


class AtualizacaoPerfil(BaseModel):
    nome: str = Field(min_length=1, max_length=100)
    email: EmailStr = Field(max_length=255)


class ConfirmacaoExclusao(BaseModel):
    senha: str = Field(min_length=1)


@router.post("/login")
def login(dados: LoginUsuario):
    return controller.login_usuario(
        email=str(dados.email),
        senha=dados.senha,
    )


@router.put("/me")
def atualizar_perfil(
    dados: AtualizacaoPerfil,
    usuario_id: int = Depends(obter_usuario_atual),
):
    try:
        return controller.atualizar_perfil(
            usuario_id=usuario_id,
            nome=dados.nome,
            email=str(dados.email),
        )
    except LookupError as erro:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(erro)) from erro
    except ValueError as erro:
        mensagem = str(erro)
        if mensagem in {"Este e-mail já está cadastrado.", "Este nome já está cadastrado."}:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=mensagem) from erro
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=mensagem) from erro


@router.delete("/me", status_code=status.HTTP_204_NO_CONTENT)
def excluir_conta(
    dados: ConfirmacaoExclusao,
    usuario_id: int = Depends(obter_usuario_atual),
):
    controller.excluir_usuario(usuario_id=usuario_id, senha=dados.senha)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/login/swagger", include_in_schema=False)
def login_swagger(
    dados: OAuth2PasswordRequestForm = Depends(),
):
    return controller.login_usuario(
        email=dados.username,
        senha=dados.password,
    )
