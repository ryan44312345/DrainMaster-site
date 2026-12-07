// Dados fictícios para desenvolvimento. Nunca execute em produção.
require('dotenv').config({ path: require('node:path').join(__dirname, '.env'), quiet: true });

async function seed() {
  if (process.env.NODE_ENV === 'production') throw new Error('Seed de demonstração bloqueado em produção.');
  if (!process.env.DATABASE_URL) throw new Error('Configure DATABASE_URL em backend/.env.');

  const { PrismaClient } = require('./dist/src/generated/prisma/client');
  const { PrismaMariaDb } = require('@prisma/adapter-mariadb');
  const argon2 = require('argon2');
  const url = new URL(process.env.DATABASE_URL);
  const prisma = new PrismaClient({ adapter: new PrismaMariaDb({
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.slice(1)),
    connectionLimit: 2,
  }) });

  try {
    const passwordHash = await argon2.hash('DrainMasterDemo2026!', {
      type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1,
    });
    const accounts = [
      ['admin', 'Administrador Demo', 'ADMIN', false],
      ['iniciante', 'Jogador Iniciante', 'PLAYER', false],
      ['jogador', 'Jogador em Progresso', 'PLAYER', false],
      ['avancado', 'Jogador Avançado', 'PLAYER', false],
      ['desativado', 'Conta Desativada', 'PLAYER', true],
      ['bloqueado', 'Conta Bloqueada', 'PLAYER', false],
    ];
    const items = [
      ['collector-basic', 'Coletor básico', 'Ferramenta inicial para recolher resíduos.', 100, 0, true],
      ['diver', 'Mergulhador', 'Equipe de coleta para pontos submersos.', 300, 0, true],
      ['pipe', 'Tubulação', 'Conecta áreas de coleta e transporte.', 250, 0, true],
      ['reservoir', 'Reservatório móvel', 'Armazena água temporariamente.', 500, 0, true],
      ['ground-radar', 'Radar de solo', 'Liberado após concluir o nível 1.', 1500, 1, true],
      ['monitor', 'Monitoramento', 'Melhoria para fases avançadas.', 2500, 2, true],
      ['tutorial-kit', 'Kit de treinamento', 'Item gratuito para o tutorial.', 0, 0, true],
      ['experimental-boat', 'Barco experimental', 'Exemplo de item inativo.', 3000, 3, false],
    ];
    await prisma.$transaction(async (tx) => {
      for (const [email, name, role, disabled] of accounts) {
        // Preserva contas existentes, inclusive senha, permissões e progresso.
        if (await tx.user.findUnique({ where: { email: `${email}@example.com` } })) continue;
        await tx.user.create({ data: {
          email: `${email}@example.com`, name, role, disabled, passwordHash,
          ...(email === 'bloqueado' ? { failedLogins: 5, lockedUntil: new Date(Date.now() + 900000) } : {}),
        } });
      }
      for (const [code, name, description, pricePoints, requiredLevel, isActive] of items) {
        await tx.shopItem.upsert({ where: { code }, update: {},
          create: { code, name, description, pricePoints, requiredLevel, isActive } });
      }
    }, { timeout: 30000 });

    // Contas reais guardadas em backend/local-accounts/*.json (ignorado pelo git).
    // Só cria a conta se o e-mail ainda não existir; foto e banner voltam junto.
    const fs = require('node:fs');
    const localDir = require('node:path').join(__dirname, 'local-accounts');
    if (fs.existsSync(localDir)) {
      for (const file of fs.readdirSync(localDir).filter((name) => name.endsWith('.json'))) {
        const account = JSON.parse(fs.readFileSync(require('node:path').join(localDir, file), 'utf8'));
        if (await prisma.user.findUnique({ where: { email: account.email } })) continue;
        const user = await prisma.user.create({ data: { email: account.email, name: account.name, role: account.role || 'PLAYER', passwordHash: account.passwordHash } });
        const imageUrl = async (image) => {
          if (!image) return null;
          if (image.url) return image.url;
          const { id } = await prisma.communityImage.create({ data: { uploaderId: user.id, mime: image.mime, data: new Uint8Array(Buffer.from(image.base64, 'base64')) }, select: { id: true } });
          return `/api/community/images/${id}`;
        };
        await prisma.user.update({ where: { id: user.id }, data: { avatarUrl: await imageUrl(account.avatar), bannerUrl: await imageUrl(account.banner) } });
        console.log(`Conta local restaurada: ${account.name}`);
      }
    }

    // Comunidade: cria cada conversa de demonstração só se ainda não existir uma com o mesmo título.
    let communityCreated = 0;
    {
      const users = Object.fromEntries((await prisma.user.findMany({ where: { email: { endsWith: '@example.com' } } }))
        .map((user) => [user.email.split('@')[0], user.id]));
      const ago = (hours) => new Date(Date.now() - hours * 3600000);
      const posts = [
        { key: 'fase3', author: 'iniciante', topic: 'game', hours: 3, title: 'Como passar da fase 3 sem o bueiro entupir?',
          body: 'Quando a chuva aperta na fase 3, o bueiro da esquerda enche antes de eu conseguir mandar os barcos. Já comprei dois coletores básicos e mesmo assim perco a rua. Alguém tem uma ordem de coleta que funcione?',
          votes: { jogador: 1, avancado: 1, admin: 1 },
          comments: [
            { key: 'c1', author: 'avancado', hours: 2, body: 'Comece sempre pelo bueiro de baixo. A água desce para ele e, se ele estiver limpo, o de cima segura mais tempo.', votes: { iniciante: 1, jogador: 1 } },
            { parent: 'c1', author: 'iniciante', hours: 1.5, body: 'Funcionou! Passei com uma estrela. Vou tentar de novo para pegar as três.' },
            { author: 'jogador', hours: 1, body: 'O mergulhador também ajuda nos pontos submersos perto da ponte. Vale mais que um terceiro coletor.' },
          ] },
        { key: 'riobranco', author: 'jogador', topic: 'city', hours: 20, title: 'Alagamento perto da rodoviária depois de toda chuva forte',
          body: 'Moro perto da rodoviária e toda chuva de verão a rua vira rio em menos de meia hora. Alguém sabe se a prefeitura tem um canal para avisar sobre bocas de lobo entupidas?',
          votes: { iniciante: 1 }, comments: [] },
        { key: 'frota', author: 'avancado', topic: 'strategy', hours: 30, title: 'Vale a pena trocar barcos pequenos por um grande?',
          body: 'Fiz as contas: três coletores básicos custam 300 pontos e cobrem mais área que um reservatório móvel. Mas nas fases com enchente rápida o reservatório salva. Como vocês montam a frota?',
          votes: { iniciante: 1, jogador: 1, admin: 1 },
          comments: [
            { key: 'f1', author: 'jogador', hours: 26, body: 'Até a fase 2 eu fico só com coletores. Depois, o reservatório entra porque a água chega em ondas.', votes: { avancado: 1 } },
            { parent: 'f1', author: 'avancado', hours: 25, body: 'Faz sentido. Vou testar guardar pontos na fase 2 para comprar logo no começo da 3.' },
          ] },
        { key: 'jardins', author: 'admin', topic: 'ideas', hours: 50, title: 'Uma fase com jardins de chuva: o que vocês acham?',
          body: 'Estamos pensando em uma fase em que o jogador planta jardins de chuva antes da tempestade para reduzir a água que chega aos bueiros. Que tipo de desafio vocês gostariam de ver nela?',
          votes: { iniciante: 1, jogador: 1, avancado: 1 },
          comments: [
            { author: 'iniciante', hours: 48, body: 'Seria legal escolher onde plantar e ver a diferença na mesma rua com e sem jardim.', votes: { admin: 1, avancado: 1 } },
            { author: 'avancado', hours: 44, body: 'Coloquem um limite de espaço. Se der para plantar em todo lugar, fica fácil demais.' },
          ] },
        { key: 'radar', author: 'jogador', topic: 'game', hours: 72, title: 'O radar de solo não aparece na loja',
          body: 'Terminei o nível 1, mas o radar de solo continua bloqueado. Preciso fazer mais alguma coisa?',
          votes: {}, comments: [
            { author: 'admin', hours: 70, body: 'O progresso é salvo quando você volta ao menu depois da fase. Se fechou o jogo direto, jogue o nível de novo e volte pelo menu.' },
          ] },
        { key: 'jardimfoto', author: 'iniciante', topic: 'city', hours: 8, image: 'src/assets/jardins-de-chuva-1024x683.webp', title: 'Achei um jardim de chuva igual ao do jogo',
          body: 'Passei por um canteiro rebaixado com plantas e pedras, igual à ideia de jardim de chuva que aparece na história do jogo. Alguém sabe se tem algum assim em Caraguatatuba?',
          votes: { admin: 1, avancado: 1 }, comments: [
            { author: 'admin', hours: 6, body: 'Ótima foto! Esse tipo de canteiro segura a água da chuva e deixa ela infiltrar no solo aos poucos.' },
          ] },
        { key: 'rio', author: 'avancado', topic: 'city', hours: 120, title: 'Desassoreamento do Rio Santo Antônio: alguém acompanhou?',
          body: 'Vi as máquinas trabalhando nas margens no ano passado. Depois disso, a região do centro alagou menos para vocês?',
          votes: { jogador: 1 }, comments: [] },
      ];
      const voteData = (votes) => Object.entries(votes).filter(([key]) => users[key]);
      // Grupo privado de amigos com convite fixo para facilitar testes.
      const groups = {};
      if (users.jogador) {
        const inviteCode = 'amigosDemoDrainMaster001';
        const group = await prisma.communityGroup.upsert({ where: { inviteCode }, update: {},
          create: { name: 'Turma do sábado', description: 'Nosso grupo para combinar partidas e o trabalho da escola.', ownerId: users.jogador, inviteCode } });
        for (const key of ['jogador', 'avancado', 'iniciante']) {
          if (users[key]) await prisma.communityGroupMember.upsert({ where: { groupId_userId: { groupId: group.id, userId: users[key] } }, update: {}, create: { groupId: group.id, userId: users[key] } });
        }
        groups.amigos = group.id;
      }
      // Papo livre e grupo agora são bate-papo: remove as versões antigas em fórum criadas por seeds anteriores.
      const movedToChat = ['Que música vocês escutam enquanto jogam?', 'Alguém vai na feira de ciências da escola?', 'Combinado de sábado: quem bate a fase 4 primeiro?', 'Nossa estratégia para o trabalho de geografia'];
      await prisma.communityPost.deleteMany({ where: { title: { in: movedToChat }, authorId: { in: Object.values(users) } } });
      const chats = [
        [null, [
          ['jogador', 300, 'Boa tarde, pessoal! Alguém jogando agora?'],
          ['iniciante', 296, 'Eu! Travado na fase 3 ainda kkk'],
          ['avancado', 290, 'Limpa o bueiro de baixo primeiro, sempre'],
          ['iniciante', 289, 'Vou tentar'],
          ['jogador', 180, 'Que música vocês escutam enquanto jogam? Eu coloco rock nacional'],
          ['avancado', 176, 'Deixo o som do jogo. O barulho da chuva aumentando avisa quando vai apertar'],
          ['iniciante', 170, 'Lo-fi aqui'],
          ['admin', 60, 'Lembrete: a feira de ciências é sexta. Quem for apresentar o DrainMaster, avisa aqui!'],
          ['avancado', 45, 'Nossa turma vai! Vamos levar o notebook para o pessoal jogar'],
          ['jogador', 12, 'Choveu forte aqui agora há pouco, a rua da escola encheu de novo'],
        ]],
        ['amigos', [
          ['jogador', 140, 'Valendo: quem passar da fase 4 com três estrelas primeiro escolhe o lanche de sábado'],
          ['avancado', 135, 'Fechado. Já estou na metade da fase 4'],
          ['jogador', 134, 'Na metade não vale, tem que ser com três estrelas!'],
          ['iniciante', 90, 'Gente, e o trabalho de geografia? Vamos usar o jogo?'],
          ['avancado', 88, 'Pensei em tirar print de cada fase e comparar com o mapa da cidade'],
          ['iniciante', 87, 'Boa! Eu faço os slides'],
          ['jogador', 20, 'Sábado às 15h na casa do Pedro?'],
          ['avancado', 18, 'Fechou'],
        ]],
      ];
      for (const [group, lines] of chats) {
        const groupId = group ? groups[group] : null;
        if (group && !groupId) continue;
        if (await prisma.chatMessage.count({ where: { groupId } })) continue;
        for (const [author, minutes, body] of lines) {
          if (users[author]) await prisma.chatMessage.create({ data: { groupId, authorId: users[author], body, createdAt: new Date(Date.now() - minutes * 60000) } });
        }
      }
      const path = require('node:path');
      const fs = require('node:fs');
      await prisma.$transaction(async (tx) => {
        for (const post of posts) {
          if (!users[post.author] || (post.group && !groups[post.group])) continue;
          if (await tx.communityPost.findFirst({ where: { title: post.title }, select: { id: true } })) continue;
          let imageId = null;
          if (post.image) {
            const file = path.join(__dirname, '..', post.image);
            if (fs.existsSync(file)) imageId = (await tx.communityImage.create({ data: { uploaderId: users[post.author], mime: 'image/webp', data: new Uint8Array(fs.readFileSync(file)) }, select: { id: true } })).id;
          }
          const votes = voteData(post.votes);
          const created = await tx.communityPost.create({ data: {
            authorId: users[post.author], topic: post.topic, imageId, groupId: post.group ? groups[post.group] : null, title: post.title, body: post.body,
            score: votes.reduce((sum, [, value]) => sum + value, 0), createdAt: ago(post.hours),
            votes: { create: votes.map(([key, value]) => ({ userId: users[key], value })) },
          } });
          communityCreated++;
          const ids = {};
          for (const comment of post.comments) {
            if (!users[comment.author]) continue;
            const commentVotes = voteData(comment.votes || {});
            const row = await tx.communityComment.create({ data: {
              postId: created.id, authorId: users[comment.author], body: comment.body,
              parentId: comment.parent ? ids[comment.parent] : null, createdAt: ago(comment.hours),
              score: commentVotes.reduce((sum, [, value]) => sum + value, 0),
              votes: { create: commentVotes.map(([key, value]) => ({ userId: users[key], value })) },
            } });
            if (comment.key) ids[comment.key] = row.id;
          }
        }
      }, { timeout: 30000 });
    }
    console.log(communityCreated ? `Comunidade: ${communityCreated} discussões de demonstração criadas.` : 'Comunidade: discussões existentes preservadas.');
    console.log('Bate-papo: /comunidade/papo (aberto) e grupo "Turma do sábado" (entre como jogador@example.com ou use /comunidade/convite/amigosDemoDrainMaster001).');
    console.log('Seed concluído: 6 contas fictícias e 8 itens disponíveis; registros existentes preservados.');
    console.log('Login demo: admin@example.com / DrainMasterDemo2026!');
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) seed().catch((error) => {
  console.error('Falha no seed:', error.message);
  process.exitCode = 1;
});
module.exports = { seed };
