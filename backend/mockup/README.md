# Mockup portátil do DrainMaster

O arquivo **drainmaster.sql** contém estrutura e dados fictícios para **MySQL 8+**. Pode ser levado para outro computador e importado pelo MySQL Workbench, terminal ou outra ferramenta compatível. Não é SQL universal para PostgreSQL ou SQLite.

## Conteúdo

| Tabela | Exemplos |
| --- | --- |
| users | 6 contas: administrador, iniciante, jogador em progresso, avançado, desativado e bloqueado |
| game_progress | 3 saves JSON com números, textos, booleanos, listas e objetos aninhados |
| shop_items | 8 ferramentas do jogo: preços em pontos, item gratuito, nível mínimo e item inativo |
| mockup_fixtures | Catálogo dos 6 produtos da loja visual e um carrinho de exemplo, em JSON |

Notícias e ONGs foram removidas do site e não entram neste arquivo. As tabelas legadas permanecem apenas nas migrações históricas do projeto.

Os saves são **ilustrativos**: o export do Godot ainda não define nem consome esse formato. Os produtos do site usam preços em **centavos de reais**; as ferramentas do jogo usam **pontos**. São catálogos diferentes. `mockup_fixtures` é somente material auxiliar para demonstração: o site continua usando `src/lib/shop-catalog.js` e o carrinho do navegador, sem ler essa tabela automaticamente. Textos e imagens estáticas do site continuam no repositório; o SQL não transporta arquivos de imagem.

## Importar

No Workbench, crie ou selecione um banco de demonstração, abra `drainmaster.sql` e execute o arquivo inteiro. Ele não fixa o nome do banco, não usa DROP nem apaga ou sobrescreve registros existentes. Reimportações sequenciais não duplicam os exemplos. Uma tabela já existente precisa ter o schema atual; `CREATE TABLE IF NOT EXISTS` não atualiza versões antigas.

No terminal do cliente MySQL, depois de conectar com `mysql -u SEU_USUARIO -p`:

```sql
CREATE DATABASE drainmaster_demo CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE drainmaster_demo;
SOURCE C:/caminho/DrainMaster-site/backend/mockup/drainmaster.sql;
```

Para usar com o **backend Prisma**, prefira criar o banco vazio, configurar `backend/.env`, executar `npm.cmd --prefix backend run db:deploy` e só depois importar este SQL no mesmo banco. Assim, o Prisma mantém seu histórico de migrações. A importação direta em banco vazio também funciona para demonstração independente, mas não cria `_prisma_migrations`; não execute depois as migrações iniciais sobre as mesmas tabelas sem antes fazer o baseline do Prisma.

## Contas de demonstração

Senha pública de todas as contas: **DrainMasterDemo2026!**. Use somente em ambiente de teste.

| E-mail | Situação |
| --- | --- |
| admin@example.com | Administrador ativo |
| iniciante@example.com | Jogador sem fases concluídas |
| jogador@example.com | Jogador com um nível concluído |
| avancado@example.com | Jogador avançado |
| desativado@example.com | Login recusado por desativação |
| bloqueado@example.com | Login bloqueado por 15 minutos a partir da primeira importação |

Os hashes Argon2id são reais e possuem salts próprios. Não há segredos do ambiente, sessões reais ou tokens de recuperação no arquivo. Após as contas serem importadas, editar ou reimportar o SQL não redefine suas senhas nem seus bloqueios. Os UUIDs são fixos para manter os vínculos entre usuário e save.

## Regenerar

Com as dependências do projeto instaladas, execute na raiz:

```powershell
node backend/mockup/build-mockup.cjs
```

O gerador lê o schema Prisma e o catálogo atual do frontend, cria hashes Argon2id e reescreve `drainmaster.sql`. A importação do arquivo pronto não depende de Node, Prisma nem do código-fonte.
