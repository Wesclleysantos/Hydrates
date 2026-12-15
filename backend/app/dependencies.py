from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer

from app.auth import verificar_token
from app.usuarios import repository as usuarios_repository

oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl="/usuarios/login/swagger"
)


def obter_usuario_atual(
    token: str = Depends(oauth2_scheme),
) -> int:
    try:
        usuario_id = verificar_token(token)
        if not usuarios_repository.buscar_por_id(usuario_id):
            raise ValueError("Usuário não encontrado.")
        return usuario_id

    except (ValueError, TypeError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token inválido ou expirado.",
            headers={"WWW-Authenticate": "Bearer"},
        )
