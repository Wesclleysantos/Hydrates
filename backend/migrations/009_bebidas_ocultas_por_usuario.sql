CREATE TABLE IF NOT EXISTS usuario_bebidas_ocultas (
    usuario_id INT NOT NULL,
    bebida_id INT NOT NULL,
    ocultada_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (usuario_id, bebida_id),

    CONSTRAINT fk_usuario_bebidas_ocultas_usuario
        FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_usuario_bebidas_ocultas_bebida
        FOREIGN KEY (bebida_id) REFERENCES bebidas(id)
        ON DELETE CASCADE
);
