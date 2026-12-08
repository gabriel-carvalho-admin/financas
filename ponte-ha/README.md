# Ponte Home Assistant → Meu Financeiro e Jarvis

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

## Aba Casa do Jarvis (ligar e desligar aparelhos)
A ponte também manda para o Jarvis a lista de aparelhos do Home Assistant (luzes, tomadas, ventiladores,
cortinas, ar-condicionado, fechaduras, cenas e scripts) e executa os comandos de ligar/desligar que você
toca no Jarvis. O Home Assistant continua fechado para a internet: quem fala com ele é só a ponte.

Para atualizar uma ponte que já está rodando:
1. Publique as regras novas: copie `firestore.rules` em Firebase › Firestore › Regras › Publicar.
2. No notebook, nesta pasta: `git pull` e depois `docker compose up -d --build`.
3. Abra a aba **Casa** no Jarvis. Em `docker logs -f ponte-ha` aparece `comando: ...` a cada toque.

A ponte só procura comandos quando a aba Casa está aberta (checa a cada 3 s; fechada, a cada 15 s),
e só grava o estado dos aparelhos quando algo muda, para ficar dentro do limite gratuito do Firestore.
Para esconder um aparelho, ponha o nome dele em `CASA_OCULTAR` no `.env`.
