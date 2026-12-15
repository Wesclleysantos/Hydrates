from app.database import get_connection

def buscar_por_email(email: str):
    connection = get_connection()

    try:
        cursor = connection.cursor(dictionary=True)

        cursor.execute(
            """
            SELECT id, nome, email, senha_hash, peso, idade, pontos, criado_em
            FROM usuarios
            WHERE email = %s 
            """,
            (email,),
        )

        usuario = cursor.fetchone()
        return usuario

    finally:
        cursor.close()
        connection.close()

def buscar_por_id(usuario_id: int):
    connection = get_connection()

    try:
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            "SELECT id FROM usuarios WHERE id = %s LIMIT 1",
            (usuario_id,),
        )
        return cursor.fetchone()
    finally:
        cursor.close()
        connection.close()

def buscar_hash_senha_por_id(usuario_id: int):
    connection = get_connection()
    cursor = None

    try:
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            "SELECT senha_hash FROM usuarios WHERE id = %s LIMIT 1",
            (usuario_id,),
        )
        return cursor.fetchone()
    finally:
        if cursor is not None:
            cursor.close()
        connection.close()

def excluir_usuario(usuario_id: int):
    connection = get_connection()
    cursor = None

    try:
        cursor = connection.cursor()
        # Consumptions reference beverages with ON DELETE RESTRICT. Remove the
        # account's history first; the remaining user-owned rows cascade from usuarios.
        cursor.execute("DELETE FROM consumos WHERE usuario_id = %s", (usuario_id,))
        cursor.execute("DELETE FROM usuarios WHERE id = %s", (usuario_id,))
        if cursor.rowcount != 1:
            raise LookupError("Usuário não encontrado.")
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        if cursor is not None:
            cursor.close()
        connection.close()

def buscar_id_por_email(email: str, excluir_usuario_id: int):
    connection = get_connection()

    try:
        cursor = connection.cursor()
        cursor.execute(
            "SELECT id FROM usuarios WHERE email = %s AND id <> %s LIMIT 1",
            (email, excluir_usuario_id),
        )
        row = cursor.fetchone()
        return row[0] if row else None
    finally:
        cursor.close()
        connection.close()

def buscar_id_por_nome(nome: str, excluir_usuario_id: int):
    connection = get_connection()

    try:
        cursor = connection.cursor()
        cursor.execute(
            "SELECT id FROM usuarios WHERE LOWER(nome) = LOWER(%s) AND id <> %s LIMIT 1",
            (nome, excluir_usuario_id),
        )
        row = cursor.fetchone()
        return row[0] if row else None
    finally:
        cursor.close()
        connection.close()

def atualizar_perfil(usuario_id: int, nome: str, email: str):
    connection = get_connection()

    try:
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            "UPDATE usuarios SET nome = %s, email = %s WHERE id = %s",
            (nome, email, usuario_id),
        )
        connection.commit()
        cursor.execute(
            "SELECT id, nome, email, pontos FROM usuarios WHERE id = %s LIMIT 1",
            (usuario_id,),
        )
        return cursor.fetchone()
    except Exception:
        connection.rollback()
        raise
    finally:
        cursor.close()
        connection.close()

def criar_usuario(
        nome: str,
        email: str,
        senha_hash: str,
        peso: float | None = None,
        idade: int | None = None,
):
    connection = get_connection()

    try:
        cursor = connection.cursor()

        cursor.execute(
            """
            INSERT INTO usuarios (nome, email, senha_hash, peso, idade)
            VALUES (%s, %s, %s, %s, %s)
            """,
            (nome, email, senha_hash, peso, idade),
        )

        connection.commit()
        return cursor.lastrowid

    except Exception:
        connection.rollback()
        raise

    finally:
        cursor.close()
        connection.close()

