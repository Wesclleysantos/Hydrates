# Rascunho de informações de privacidade

Este documento é um levantamento técnico baseado no código atual do Hydrates. **Não publique como política final** antes de preencher os itens pendentes e revisar os prazos e obrigações do serviço hospedado.

## Dados tratados pelo app e pela API

- **Conta:** nome, e-mail e senha. A API armazena uma versão com hash da senha; o app não salva a senha depois do login.
- **Dados opcionais aceitos pela API:** idade e peso. Os formulários atuais do app móvel não enviam esses campos; confirme o comportamento das demais interfaces antes de publicar.
- **Hidratação:** bebida registrada, quantidade, volume de hidratação calculado e data/hora do registro.
- **Preferências e histórico:** metas diárias, bebidas personalizadas, preferências de lembretes e horários, pontos e conquistas.
- **Sessão:** token JWT armazenado no SecureStore do Android/iOS e no `localStorage` do navegador web.
- **Notificações:** lembretes móveis são agendados localmente no dispositivo. As preferências da agenda também são sincronizadas com a API.

## Uso e armazenamento observado no código

Esses dados são usados para autenticação, sincronização, registro de consumo, histórico, metas, conquistas e configuração dos lembretes. A API persiste os registros no MySQL e os associa à conta autenticada.

A rota `DELETE /usuarios/me` remove a conta e os registros relacionais associados do banco ativo, depois de confirmar a senha atual. Cópias de segurança e logs do provedor ainda precisam ter prazos e regras documentados; não estão configurados neste repositório.

## Informações que precisam ser preenchidas antes da publicação

- Nome legal e endereço do responsável pelo serviço.
- E-mail de contato e URL pública de suporte.
- URL HTTPS pública desta política.
- Provedor, região e controles de acesso do serviço da API e do MySQL.
- Prazo de retenção de backups, logs e eventuais registros que precisem ser mantidos após exclusão.
- Terceiros que hospedam, processam ou recebem dados no ambiente de produção.
- Países de distribuição e revisão dos formulários de privacidade de cada loja.

O site web terá uma página de solicitação de exclusão em `/excluir-conta`. A URL pública completa depende do domínio de hospedagem do frontend.
