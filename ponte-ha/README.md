# Ponte Home Assistant → Meu Financeiro

Lê o Home Assistant a cada 10 s e grava no Firestore do app: o que aparece em **Energia › Medição ao vivo**
(solar, casa, rede, tensão/corrente/potência por fase) e o histórico em kWh por hora e por dia
(gráficos de hora, dia, semana, mês e ano).

## Instalar (uma vez)
1. **Firebase › Authentication › Usuários › Adicionar usuário**: crie um usuário só para a ponte
   (e-mail e senha novos, que não sejam os seus). Copie o **UID** dele.
2. Em `firestore.rules`, troque `PONTE_UID` por esse UID e publique as regras
   (Firebase › Firestore › Regras › Publicar). A ponte só consegue gravar energia ao vivo e histórico.
3. No Home Assistant: **seu perfil › Segurança › Tokens de acesso de longa duração › Criar token**.
4. No notebook (SSH), dentro desta pasta: `cp .env.example .env` e `nano .env`; cole o e-mail/senha da ponte
   e o token. Esse arquivo fica só no notebook (está no `.gitignore`).
5. `docker compose up -d --build` e acompanhe com `docker logs -f ponte-ha`
   ("login Firebase ok" indica que deu certo).

Se alguma entidade tiver outro nome no seu Home Assistant, ajuste no `.env` (veja os `E_...` em `ponte.py`).
Custo: ~11 mil gravações por dia, dentro do limite gratuito do Firestore (20 mil).
