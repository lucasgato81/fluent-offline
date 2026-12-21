// Original offline-first English curriculum organized by CEFR-style levels,
// numbered units, and a recurring 6-lesson pedagogical cycle.

export const LEVELS = [
  {
    id: 'first-steps',
    code: 'A1',
    title: 'First Steps',
    subtitle: 'Fundamentos, cumprimentos e sobrevivência no dia a dia',
    color: '#6441FF',
    skills: ['Listening', 'Sobrevivência', 'Pronúncia Base', 'Vocabulário'],
    units: [
      {
        id: 'fs-u1',
        number: 1,
        title: 'Primeiros Contatos & Apresentações',
        description: 'Como se apresentar, cumprimentar pessoas e responder com naturalidade.',
        lessons: [
          {
            id: 'fs-u1-l1',
            type: 'Comprehension Practice',
            badge: 'Compreensão',
            title: 'Encontro no Café: Quebrando o Gelo',
            duration: '8 min',
            objectives: [
              'Entender cumprimentos formais e informais em inglês.',
              'Reconhecer perguntas comuns sobre nome e origem.',
              'Responder de forma natural sem traduzir palavra por palavra.'
            ],
            explanation:
              'Em situações reais, nativos raramente falam exatamente como nos livros antigos. Em vez de "How do you do?", você vai ouvir muito mais "Hey, how\'s it going?" ou "Nice to meet you!". Ouça o diálogo abaixo e acompanhe frase por frase.',
            sentences: [
              { en: 'Hi! Nice to meet you. I\'m Lucas.', pt: 'Oi! Prazer em te conhecer. Eu sou o Lucas.', note: 'Contrações como "I\'m" deixam a fala natural.' },
              { en: 'Hey Lucas, how\'s it going?', pt: 'Ei Lucas, como estão as coisas?', note: 'Forma casual de perguntar "tudo bem?".' },
              { en: 'Pretty good, thanks! And you?', pt: 'Tudo ótimo, obrigado! E com você?', note: '"Pretty good" significa "bem/ótimo" aqui.' },
              { en: 'Where are you from?', pt: 'De onde você é?', note: 'A preposição "from" fica no final da pergunta.' },
              { en: 'I\'m from Brazil, but I live in Lisbon now.', pt: 'Eu sou do Brasil, mas moro em Lisboa agora.', note: 'Use "from" para origem e "in" para onde mora.' }
            ],
            quiz: [
              {
                prompt: 'Qual é a resposta mais natural para "How\'s it going?"',
                context: 'Conversa informal entre colegas.',
                skills: ['Uso do Idioma', 'Conversação'],
                options: [
                  'I am going to the market.',
                  'Pretty good, thanks! And you?',
                  'My name is Lucas.',
                  'Yes, I go every day.'
                ],
                correctIndex: 1,
                explanation: '"How\'s it going?" é um cumprimento equivalente a "Tudo bem?", e "Pretty good, thanks!" é uma resposta natural.'
              },
              {
                prompt: 'Como perguntar a origem de alguém de forma correta?',
                context: 'Você acabou de conhecer uma pessoa.',
                skills: ['Leitura', 'Gramática'],
                options: [
                  'Where you are from?',
                  'From where you live?',
                  'Where are you from?',
                  'What country you from?'
                ],
                correctIndex: 2,
                explanation: 'Em perguntas com o verbo "to be" (are), o verbo vem antes do sujeito: "Where are you from?".'
              },
              {
                prompt: 'Complete: "I\'m ____ Brazil, but I live ____ London."',
                context: 'Falando sobre origem e residência atual.',
                skills: ['Uso do Idioma'],
                options: ['in / from', 'from / in', 'at / to', 'of / at'],
                correctIndex: 1,
                explanation: 'Usamos "from" para indicar origem e "in" para cidades ou países onde moramos.'
              }
            ]
          },
          {
            id: 'fs-u1-l2',
            type: 'Grammar Hacks Part I',
            badge: 'Gramática I',
            title: 'O Verbo To Be Sem Complicação (I\'m, You\'re, It\'s)',
            duration: '7 min',
            objectives: [
              'Dominar as contrações naturais do verbo to be no presente.',
              'Evitar o erro comum de esquecer o sujeito "It".',
              'Formar frases afirmativas rápidas sobre identidade e estado.'
            ],
            explanation:
              'No inglês falado, quase ninguém diz "I am" ou "It is" separado o tempo todo, a menos que queira dar ênfase. As contrações (I\'m, you\'re, he\'s, she\'s, it\'s, we\'re, they\'re) são o padrão da fluência. Além disso, em inglês nunca deixamos uma frase sem sujeito: para coisas ou clima, usamos "It\'s".',
            sentences: [
              { en: 'I\'m ready to start.', pt: 'Estou pronto para começar.', note: 'Nunca diga apenas "Am ready".' },
              { en: 'It\'s really cold today.', pt: 'Está muito frio hoje.', note: 'Use "It\'s" para clima, tempo e situações.' },
              { en: 'She\'s a software engineer.', pt: 'Ela é engenheira de software.', note: 'Sempre use "a/an" antes de profissões no singular.' },
              { en: 'We\'re in the same class.', pt: 'Estamos na mesma turma.', note: 'Pronúncia de "We\'re" soa parecida com "uír".' }
            ],
            quiz: [
              {
                prompt: 'Qual frase está 100% correta em inglês?',
                context: 'Comentando sobre o clima.',
                skills: ['Gramática', 'Uso do Idioma'],
                options: [
                  'Is very hot today.',
                  'It\'s very hot today.',
                  'Are very hot today.',
                  'He\'s very hot today (sobre o clima).'
                ],
                correctIndex: 1,
                explanation: 'Em inglês, frases sobre clima precisam do sujeito "It": "It\'s very hot today."'
              },
              {
                prompt: 'Qual opção completa corretamente: "My brother ____ a doctor."',
                context: 'Apresentando um familiar.',
                skills: ['Gramática'],
                options: ['am', 'are', 'is', 'be'],
                correctIndex: 2,
                explanation: '"My brother" equivale a "he" (ele), portanto usamos "is".'
              }
            ]
          },
          {
            id: 'fs-u1-l3',
            type: 'Immersion Time',
            badge: 'Imersão',
            title: 'Pedindo um Café & Fazendo Pedidos Educados',
            duration: '6 min',
            objectives: [
              'Usar "Can I have..." e "I\'d like..." ao pedir algo.',
              'Entender perguntas de atendentes em lojas e cafés.',
              'Agradecer e responder com educação.'
            ],
            explanation:
              'Em português dizemos "Eu quero um café", mas em inglês traduzir literalmente ("I want a coffee") pode soar um pouco ríspido. O segredo para soar educado e natural é usar "Can I have...?" ou "I\'d like..." (I would like).',
            sentences: [
              { en: 'Hi, can I have a large iced coffee, please?', pt: 'Oi, pode me ver um café gelado grande, por favor?', note: '"Can I have..." é a forma mais usada no dia a dia.' },
              { en: 'For here or to go?', pt: 'Para tomar aqui ou para viagem?', note: 'Pergunta clássica de balcão nos EUA.' },
              { en: 'To go, please. Thank you!', pt: 'Para viagem, por favor. Obrigado!', note: 'Simples, direto e educado.' },
              { en: 'Anything else?', pt: 'Mais alguma coisa?', note: 'Se não quiser mais nada, responda "That\'s all, thanks!".' }
            ],
            quiz: [
              {
                prompt: 'Qual a forma mais educada e natural de pedir uma água no restaurante?',
                context: 'Fazendo pedido ao garçom.',
                skills: ['Conversação', 'Uso do Idioma'],
                options: [
                  'Give me water.',
                  'I want water now.',
                  'Could I have a bottle of water, please?',
                  'Water for me.'
                ],
                correctIndex: 2,
                explanation: '"Could I have..." ou "Can I have..." com "please" é educado e muito comum.'
              },
              {
                prompt: 'O atendente pergunta "Anything else?" e você não quer mais nada. O que responder?',
                context: 'Finalizando o pedido.',
                skills: ['Compreensão'],
                options: [
                  'That\'s all, thank you.',
                  'For here, please.',
                  'Nice to meet you.',
                  'I\'m from Brazil.'
                ],
                correctIndex: 0,
                explanation: '"That\'s all, thank you" significa "É só isso, obrigado".'
              }
            ]
          },
          {
            id: 'fs-u1-l4',
            type: 'Grammar Hacks Part II',
            badge: 'Gramática II',
            title: 'Negativas e Perguntas Rápidas com To Be',
            duration: '7 min',
            objectives: [
              'Transformar afirmações em negativas usando "isn\'t" e "aren\'t".',
              'Fazer perguntas invertendo o sujeito e o verbo.',
              'Dar respostas curtas naturais (Yes, I am / No, I\'m not).'
            ],
            explanation:
              'Para negar com o verbo to be, basta colocar "not" depois dele (I\'m not, you aren\'t / you\'re not, he isn\'t). Para perguntar, você só precisa inverter a ordem: "You are tired" vira "Are you tired?".',
            sentences: [
              { en: 'Are you ready?', pt: 'Você está pronto?', note: 'Inverta "you are" para "Are you".' },
              { en: 'No, I\'m not ready yet.', pt: 'Não, ainda não estou pronto.', note: '"Yet" no final significa "ainda" em negativas.' },
              { en: 'Is this seat taken?', pt: 'Este lugar está ocupado?', note: 'Muito útil em ônibus, trens e cafés.' },
              { en: 'No, it isn\'t. Go ahead!', pt: 'Não, não está. Pode ficar à vontade!', note: '"Go ahead" = pode ir / fique à vontade.' }
            ],
            quiz: [
              {
                prompt: 'Como perguntar "Ela está em casa?" em inglês?',
                context: 'Pergunta direta.',
                skills: ['Gramática'],
                options: [
                  'She is at home?',
                  'Is she at home?',
                  'Are she at home?',
                  'Does she at home?'
                ],
                correctIndex: 1,
                explanation: 'Com o verbo to be, invertemos para fazer a pergunta: "Is she at home?".'
              }
            ]
          },
          {
            id: 'fs-u1-l5',
            type: 'Pronunciation Hacks',
            badge: 'Pronúncia',
            title: 'O Som do "TH" e Conexões Entre Palavras',
            duration: '6 min',
            objectives: [
              'Posicionar a língua corretamente para o som do TH em "Thanks" e "This".',
              'Perceber como palavras se ligam (connected speech) em "Nice to meet you".',
              'Treinar ritmo e entonação em frases curtas.'
            ],
            explanation:
              'O segredo do "TH" não é fazer som de S, F ou T: coloque a ponta da língua suavemente entre os dentes e sopre ar. Em "Thanks" (surdo, sem vibrar a garganta) e "This" (sonoro, vibrando a garganta). Também preste atenção em como "meet you" muitas vezes soa quase como "mi-tchu".',
            sentences: [
              { en: 'Thank you very much!', pt: 'Muito obrigado!', note: 'Língua entre os dentes no "Th" de Thank.' },
              { en: 'This is my friend.', pt: 'Este é meu amigo.', note: 'Vibração suave no "Th" de This; ligue "This_is".' },
              { en: 'Nice to meet you!', pt: 'Prazer em te conhecer!', note: '"meet you" conecta suavemente.' },
              { en: 'I think that\'s great.', pt: 'Eu acho isso ótimo.', note: 'Pratique os dois THs na mesma frase: think / that\'s.' }
            ],
            quiz: [
              {
                prompt: 'Qual par de palavras tem o mesmo som inicial de TH (sem vibrar as cordas vocais)?',
                context: 'Diferenciação fonética.',
                skills: ['Pronúncia'],
                options: [
                  'Think e Thank',
                  'This e Think',
                  'That e Three',
                  'They e Thing'
                ],
                correctIndex: 0,
                explanation: '"Think" e "Thank" têm o TH surdo (apenas ar), enquanto "This", "That" e "They" têm o TH sonoro.'
              }
            ]
          },
          {
            id: 'fs-u1-l6',
            type: 'Vocab Rocket',
            badge: 'Vocabulário',
            title: 'Pack Essencial: Conectores & Expressões de Bolso',
            duration: '5 min',
            objectives: [
              'Memorizar palavras-chave para ligar ideias: but, because, actually, maybe.',
              'Adicionar o deck completo ao sistema de repetição espaçada.'
            ],
            explanation:
              'Saber substantivos é ótimo, mas são as palavras de ligação que destravam sua fala. Com apenas 5 conectores você já consegue dar opiniões e explicar motivos.',
            sentences: [
              { en: 'Actually, I prefer tea.', pt: 'Na verdade, eu prefiro chá.', note: 'Falso cognato: "Actually" = na verdade (não "atualmente").' },
              { en: 'Maybe tomorrow.', pt: 'Talvez amanhã.', note: 'Muito útil para combinar planos.' },
              { en: 'I\'m tired because I worked a lot.', pt: 'Estou cansado porque trabalhei muito.', note: '"Because" = porque (para respostas).' },
              { en: 'No problem at all.', pt: 'Sem problema algum.', note: 'Ótima resposta para "Sorry!" ou "Thank you!".' }
            ],
            quiz: [
              {
                prompt: 'O que significa "Actually" em inglês?',
                context: 'Atenção a falsos cognatos.',
                skills: ['Vocabulário'],
                options: [
                  'Atualmente',
                  'Na verdade',
                  'Ação',
                  'Agora mesmo'
                ],
                correctIndex: 1,
                explanation: '"Actually" significa "na verdade". Para dizer "atualmente", usamos "currently".'
              }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'basic',
    code: 'A2',
    title: 'Basic',
    subtitle: 'Rotina, passado simples, planos e conversas do cotidiano',
    color: '#7C3AED',
    skills: ['Presente & Passado', 'Rotina', 'Viagens', 'Vocabulário Ativo'],
    units: [
      {
        id: 'ba-u1',
        number: 1,
        title: 'Rotina Diária & Hábitos',
        description: 'Falar sobre o que você faz todos os dias, horários e frequência.',
        lessons: [
          {
            id: 'ba-u1-l1',
            type: 'Comprehension Practice',
            badge: 'Compreensão',
            title: 'Um Dia Típico de Trabalho Remoto',
            duration: '8 min',
            objectives: [
              'Entender verbos de rotina no Simple Present.',
              'Identificar advérbios de frequência (always, usually, sometimes).'
            ],
            explanation:
              'Para falar de rotina em inglês usamos o Simple Present. Preste atenção nas expressões de horário com "at" (at 7 AM) e nos advérbios de frequência antes do verbo principal.',
            sentences: [
              { en: 'I usually wake up at 7 AM.', pt: 'Eu geralmente acordo às 7 da manhã.', note: '"Usually" vai antes do verbo "wake up".' },
              { en: 'I make coffee and check my emails.', pt: 'Eu faço café e checo meus e-mails.', note: 'Verbos simples em sequência para descrever rotina.' },
              { en: 'Sometimes I work out before lunch.', pt: 'Às vezes eu treino antes do almoço.', note: '"Work out" = treinar / malhar.' },
              { en: 'In the evening, I like to read or watch a series.', pt: 'À noite, gosto de ler ou assistir a uma série.', note: 'Use "in the evening" para o começo da noite.' }
            ],
            quiz: [
              {
                prompt: 'Qual preposição usamos antes de horários exatos como "7 AM"?',
                context: 'Descrevendo sua rotina.',
                skills: ['Gramática'],
                options: ['in', 'on', 'at', 'to'],
                correctIndex: 2,
                explanation: 'Para horas exatas usamos sempre "at": at 7 AM, at noon, at 9:30.'
              }
            ]
          },
          {
            id: 'ba-u1-l2',
            type: 'Grammar Hacks Part I',
            badge: 'Gramática I',
            title: 'Do, Does e o "S" da 3ª Pessoa',
            duration: '7 min',
            objectives: [
              'Usar "Does" para perguntas sobre ele/ela e "Do" para você/eles.',
              'Lembrar de adicionar -s/-es apenas em afirmações com he/she/it.'
            ],
            explanation:
              'Na rotina (Simple Present), quando falamos de outra pessoa no singular (he, she, it), o verbo ganha um "s" na afirmação: "She works". Mas quando fazemos perguntas com "Does" ou negamos com "Doesn\'t", o verbo volta ao normal!',
            sentences: [
              { en: 'Do you work from home?', pt: 'Você trabalha de casa?', note: 'Pergunta para "you" usa "Do".' },
              { en: 'Does she speak English?', pt: 'Ela fala inglês?', note: 'Com "Does", "speak" fica sem "s".' },
              { en: 'He doesn\'t drink coffee at night.', pt: 'Ele não toma café à noite.', note: '"Doesn\'t" já carrega a marca de 3ª pessoa.' },
              { en: 'My phone works offline.', pt: 'Meu celular funciona offline.', note: '"My phone" = it, então "works" leva s.' }
            ],
            quiz: [
              {
                prompt: 'Escolha a frase correta:',
                context: 'Perguntando sobre a rotina de um amigo.',
                skills: ['Gramática'],
                options: [
                  'Does he lives near here?',
                  'Does he live near here?',
                  'Do he live near here?',
                  'Is he live near here?'
                ],
                correctIndex: 1,
                explanation: 'Com o auxiliar "Does", o verbo principal ("live") fica na forma base, sem "s".'
              }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'intermediate',
    code: 'B1',
    title: 'Intermediate',
    subtitle: 'Histórias no passado, comparações e opiniões com segurança',
    color: '#4F46E5',
    skills: ['Storytelling', 'Comparativos', 'Present Perfect', 'Opiniões'],
    units: [
      {
        id: 'in-u1',
        number: 1,
        title: 'Contando Histórias & Experiências',
        description: 'Diferenciar eventos concluídos no passado de experiências de vida.',
        lessons: [
          {
            id: 'in-u1-l1',
            type: 'Comprehension Practice',
            badge: 'Compreensão',
            title: 'Simple Past vs. Present Perfect na Prática',
            duration: '9 min',
            objectives: [
              'Usar Simple Past quando o momento no passado é específico (yesterday, last year).',
              'Usar Present Perfect (have/has + particípio) para experiências sem data definida.'
            ],
            explanation:
              'Se você disse QUANDO aconteceu (ontem, em 2022, semana passada), use Simple Past ("I went"). Se o foco é na experiência até hoje, sem importar a data exata ("Eu já fui", "Você já provou?"), use Present Perfect ("Have you ever been...?").',
            sentences: [
              { en: 'Have you ever traveled abroad?', pt: 'Você já viajou para o exterior alguma vez?', note: 'Experiência de vida sem data específica.' },
              { en: 'Yes, I went to Canada two years ago.', pt: 'Sim, eu fui para o Canadá há dois anos.', note: 'Como há data ("two years ago"), muda para Simple Past ("went").' },
              { en: 'I\'ve been studying English for six months.', pt: 'Eu venho estudando inglês há seis meses.', note: 'Ação que começou no passado e continua agora.' },
              { en: 'That\'s awesome! Keep it up.', pt: 'Isso é incrível! Continue assim.', note: '"Keep it up" = continue nesse ritmo.' }
            ],
            quiz: [
              {
                prompt: 'Complete: "I ____ that movie last weekend."',
                context: 'Há um marcador de tempo definido ("last weekend").',
                skills: ['Gramática', 'Uso do Idioma'],
                options: ['have seen', 'saw', 'seen', 'was see'],
                correctIndex: 1,
                explanation: 'Com tempo definido no passado ("last weekend"), usamos Simple Past: "saw".'
              }
            ]
          }
        ]
      }
    ]
  },
  {
    id: 'independent',
    code: 'B2',
    title: 'Independent',
    subtitle: 'Reuniões, argumentação, phrasal verbs e fluência natural',
    color: '#0EA5E9',
    skills: ['Business', 'Phrasal Verbs', 'Argumentação', 'Escuta Avançada'],
    units: [
      {
        id: 'id-u1',
        number: 1,
        title: 'Comunicação Profissional & Reuniões',
        description: 'Concordar, discordar com diplomacia e apresentar ideias em inglês.',
        lessons: [
          {
            id: 'id-u1-l1',
            type: 'Immersion Time',
            badge: 'Imersão',
            title: 'Discordando com Diplomacia no Trabalho',
            duration: '8 min',
            objectives: [
              'Usar expressões profissionais para propor alternativas sem soar agressivo.',
              'Aplicar phrasal verbs comuns em reuniões (bring up, figure out, follow up).'
            ],
            explanation:
              'Em ambientes profissionais internacionais, dizer apenas "You\'re wrong" fecha portas. Prefira "I see your point, however..." ou "Have we considered...?".',
            sentences: [
              { en: 'I see your point, however I think we need more time.', pt: 'Entendo seu ponto, porém acho que precisamos de mais tempo.', note: 'Forma diplomática de discordar.' },
              { en: 'Let\'s figure out the best approach together.', pt: 'Vamos descobrir juntos a melhor abordagem.', note: '"Figure out" = descobrir / resolver.' },
              { en: 'Thanks for bringing that up.', pt: 'Obrigado por levantar esse ponto.', note: '"Bring up" = mencionar / trazer à tona.' },
              { en: 'I\'ll follow up with an email tomorrow.', pt: 'Eu dou retorno com um e-mail amanhã.', note: '"Follow up" = dar continuidade / retorno.' }
            ],
            quiz: [
              {
                prompt: 'O que significa "Let\'s figure out a solution"?',
                context: 'Reunião de equipe.',
                skills: ['Vocabulário', 'Business'],
                options: [
                  'Vamos ignorar o problema.',
                  'Vamos encontrar/resolver uma solução.',
                  'Vamos cancelar a reunião.',
                  'Vamos desenhar um gráfico.'
                ],
                correctIndex: 1,
                explanation: '"Figure out" significa descobrir, entender ou resolver algo.'
              }
            ]
          }
        ]
      }
    ]
  }
];

export const MINI_COURSES = [
  {
    id: 'mini-travel',
    title: 'Viagens & Aeroporto',
    tag: 'Sobrevivência',
    color: '#EC4899',
    phrases: [
      { en: 'Where is the boarding gate?', pt: 'Onde fica o portão de embarque?' },
      { en: 'I\'m here on vacation.', pt: 'Estou aqui de férias.' },
      { en: 'Could you check my bag, please?', pt: 'Poderia despachar minha mala, por favor?' }
    ]
  },
  {
    id: 'mini-phrasal',
    title: 'Phrasal Verbs Essenciais',
    tag: 'Fluência',
    color: '#8B5CF6',
    phrases: [
      { en: 'Don\'t give up!', pt: 'Não desista!' },
      { en: 'Let\'s catch up soon.', pt: 'Vamos colocar o papo em dia em breve.' },
      { en: 'I ran out of time.', pt: 'Meu tempo acabou.' }
    ]
  },
  {
    id: 'mini-work',
    title: 'Inglês para Entrevistas',
    tag: 'Carreira',
    color: '#06B6D4',
    phrases: [
      { en: 'I\'m a fast learner and team player.', pt: 'Aprendo rápido e trabalho bem em equipe.' },
      { en: 'In my previous role, I led a small team.', pt: 'No meu cargo anterior, liderei uma pequena equipe.' },
      { en: 'I\'m looking for new challenges.', pt: 'Estou buscando novos desafios.' }
    ]
  },
  {
    id: 'mini-pronunciation',
    title: 'Sons Difíceis (R, TH, ED)',
    tag: 'Pronúncia',
    color: '#10B981',
    phrases: [
      { en: 'I worked all day.', pt: 'Eu trabalhei o dia todo. (som de T no final: work-t)' },
      { en: 'She needed help.', pt: 'Ela precisava de ajuda. (som de ID no final: need-id)' },
      { en: 'They played soccer.', pt: 'Eles jogaram futebol. (som de D no final: play-d)' }
    ]
  }
];
