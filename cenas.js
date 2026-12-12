'use strict';
/* ==========================================================
   Organiza Quarto · CENAS
   Cada tema tem uma lista de faixas/cenas. Cada faixa vira uma
   pequena cena animada (canvas) com céu, luz, silhuetas, objetos
   e partículas próprias — não só a capa do álbum.
   Nenhuma letra é reproduzida: as descrições são interpretações
   visuais (a partir dos títulos, do clima e de fatos públicos).
   ========================================================== */
(function () {
  const KEY = 'organiza-quarto:cena';
  const $ = s => document.querySelector(s);
  const reduce = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem(KEY + ':' + k); return v == null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(KEY + ':' + k, v); } catch (e) {} }
  };

  /* ---------------- dados ----------------
     T(grupo, título, subtítulo, nome da cena, descrição, referência, humor, visual)
     humor: certeza | provavel | guardar → liga a cena ao grupo do item aberto
     visual: sky[3] · orb[x,y,r,cor,'moon'?] · rise · layers[[tipo,cor,y,altura,vel]]
             props[[tipo,x,y,tam,cor,extra]] · fx[[tipo,qtd,cor]] · acc                  */
  const T = (g, t, m, sn, d, r, h, s) => ({ g, t, m, sn, d, r, h, s });

  const SETS = {
    apartamento: {
      label: 'Cícero · Canções de Apartamento (2011) · dez cenas de quarto e luz', num: true, kind: 'faixa', music: false,
      tracks: [
        T('Lado A', 'Tempo de Pipa', 'Faixa 1 · 3:42', 'Pipa subindo sobre os telhados',
          'Uma pipa vermelha sobe num céu azul de tarde, com nuvens passando por cima dos telhados do bairro.',
          'Álbum gravado no apartamento do Cícero (2011)', 'certeza',
          { sky: ['#7fb2e0', '#a8cef0', '#e6f2fb'], orb: [.3, .2, .07, '#fff3c4'], layers: [['clouds', '#ffffff', .3, .1, .5], ['roofs', '#8a6a4d', .9, .16, .05]],
            props: [['kite', .68, .3, .14, '#c9452e'], ['house', .26, .9, .14, '#7a5138']], fx: [['dust', 20, '#ffe9c0']], acc: '#c9452e' }),
        T('Lado A', 'Vagalumes Cegos', 'Faixa 2 · 3:21', 'Vaga-lumes no fim da tarde',
          'O céu esquenta de roxo a laranja enquanto vaga-lumes acendem perto de uma árvore na penumbra.',
          'Álbum gravado no apartamento do Cícero (2011)', 'provavel',
          { sky: ['#2c2440', '#7a4a52', '#e8a06a'], orb: [.7, .24, .05, '#f6ecd8', 'moon'], layers: [['hills', '#1e2a1c', .78, .08, .02]],
            props: [['tree', .3, .84, .34, '#16241a']], fx: [['fireflies', 30, '#ffe07a']], acc: '#ffe07a' }),
        T('Lado A', 'Cecília e os Balões', 'Faixa 3 · 2:39', 'Balões soltos no céu claro',
          'Três balões coloridos flutuam num céu azul claro, subindo devagar entre as nuvens.',
          'Álbum gravado no apartamento do Cícero (2011)', 'guardar',
          { sky: ['#9ed0f0', '#c8e6f8', '#f2f8fd'], layers: [['clouds', '#ffffff', .34, .1, .4]],
            props: [['balloon', .66, .34, .1, '#d95a3a'], ['balloon', .8, .5, .07, '#6f9463'], ['balloon', .55, .62, .05, '#e8a83a']],
            fx: [['confetti', 16, '#d95a3a']], acc: '#d95a3a' }),
        T('Lado A', 'João e o Pé de Feijão', 'Faixa 4 · 3:32', 'O feijão que cresceu até as nuvens',
          'Uma planta gigante sobe do chão até as nuvens da manhã, ao lado de uma casinha de janela acesa.',
          'Álbum gravado no apartamento do Cícero (2011)', 'provavel',
          { sky: ['#f8d9a8', '#fdeecf', '#fff8e8'], layers: [['clouds', '#ffffff', .3, .12, .3], ['hills', '#a8c48a', .84, .07, .02]],
            props: [['tree', .62, .88, .58, '#4e7a3e'], ['house', .26, .88, .15, '#8a5a3a']], fx: [['dust', 20, '#ffe9c0']], acc: '#6f9463' }),
        T('Lado A', 'Ensaio Sobre Ela', 'Faixa 5 · 3:58', 'Ensaio à luz de um abajur',
          'Duas silhuetas ensaiam num quarto escuro, iluminadas por um abajur enquanto notas musicais flutuam.',
          'Álbum gravado no apartamento do Cícero (2011)', 'certeza',
          { sky: ['#141020', '#2a1c34', '#4a2c44'], layers: [['roofs', '#0e0b16', .9, .14, 0]],
            props: [['lamp', .7, .86, .36, '#ffd9a0'], ['figs', .3, .86, .1, '#0a0810', 2]], fx: [['notes', 24, '#ffd9a0']], acc: '#ffd9a0' }),
        T('Lado B', 'Açúcar ou adoçante?', 'Faixa 6 · 4:15', 'Café da manhã na cozinha',
          'Uma xícara fumegando sobre a mesa, com o relógio da parede marcando a manhã devagar.',
          'Álbum gravado no apartamento do Cícero (2011)', 'guardar',
          { sky: ['#f6e7cf', '#fdf3e2', '#fffaf2'], layers: [['roofs', '#c9b394', .9, .1, 0]],
            props: [['cup', .64, .8, .14, '#c96a55'], ['clock', .3, .3, .08, '#8a6d3b']], fx: [['steam', 12, '#ffffff']], acc: '#8a6d3b' }),
        T('Lado B', 'Eu não tenho um barco, disse a árvore', 'Faixa 7 · 3:27', 'A árvore de costa falante',
          'Uma árvore verde fica na beira do mar azul, olhando as ondas passarem sem pressa.',
          'Álbum gravado no apartamento do Cícero (2011)', 'guardar',
          { sky: ['#8ec9f5', '#cde6f7', '#eef8ff'], layers: [['sea', '#2a6f9a', .66, .03, 1], ['hills', '#7fae7a', .8, .06, .02]],
            props: [['tree', .26, .88, .46, '#3f6b34']], fx: [['dust', 16, '#eaf6ff']], acc: '#2a6f9a' }),
        T('Lado B', 'Laiá laiá', 'Faixa 8 · 3:19', 'Samba na sala de baile',
          'Dois pares giram sob um cone de luz quente, com notas musicais subindo pelo ar.',
          'Álbum gravado no apartamento do Cícero (2011)', 'provavel',
          { sky: ['#ffcf8a', '#ffe4b8', '#fff4de'], orb: [.5, .18, .09, '#ffdd88'],
            props: [['waltz', .68, .86, .2, '#8a4a2a']], fx: [['notes', 28, '#d95a3a'], ['confetti', 14, '#e8a83a']], acc: '#d95a3a' }),
        T('Lado B', 'Pelo Interfone', 'Faixa 9 · 3:57', 'Chuva na porta do prédio',
          'É noite e chove: a porta deixa escapar uma luz quente enquanto a chuva bate na calçada.',
          'Álbum gravado no apartamento do Cícero (2011)', 'provavel',
          { sky: ['#10141f', '#1e2436', '#33304a'], layers: [['city', '#0a0c12', .84, .18, .05]],
            props: [['door', .64, .88, .26, '#ffd9a0'], ['lamp', .9, .88, .3, '#ffd9a0']], fx: [['rain', 70, '#9db8c0']], acc: '#ffd9a0' }),
        T('Lado B', 'Ponto Cego', 'Faixa 10 · 3:03', 'O holofote que não te encontra',
          'Um feixe de luz varre a colina ao anoitecer e as estrelas aparecem enquanto ele passa.',
          'Álbum gravado no apartamento do Cícero (2011)', 'certeza',
          { sky: ['#1a1630', '#3a2450', '#7a4a6a'], layers: [['hills', '#120f1e', .78, .08, .02]],
            props: [['search', .7, .92, .5, '#ffe0b0']], fx: [['stars', 80, '#f6ecd8']], acc: '#e8a06a' })
      ]
    },

    phoebe: {
      label: 'Phoebe Bridgers · Lost Weekend (2026)', num: true, kind: 'faixa',
      tracks: [
        T('Lado A', 'The Outside', 'Faixa 1 · Lost Weekend', 'A porta aberta para a noite',
          'Uma porta acesa no fim da estrada; a luz teal escorre pelo chão e o resto é escuro.', 'Abertura do álbum', 'provavel',
          { sky: ['#04070a', '#0a1820', '#10303a'], layers: [['hills', '#02050a', .76, .08, .02]],
            props: [['stripe', .46, .08, .5, '#74e6d4'], ['door', .72, .86, .2, '#74e6d4']], fx: [['fireflies', 18, '#74e6d4']], acc: '#74e6d4' }),
        T('Lado A', 'Lost Boys', 'Faixa 2 · single principal', 'Três silhuetas na colina',
          'Silhuetas lado a lado olhando para a luz, sob uma faixa teal que cruza o céu.',
          'Com Lucy Dacus e Julien Baker (boygenius) e Christian Lee Hutson', 'certeza',
          { sky: ['#050a10', '#0d2a30', '#1a5a5a'], orb: [.5, .34, .05, '#bff7ee'], layers: [['hills', '#02060a', .8, .09, .03]],
            props: [['stripe', .3, .1, .45, '#74e6d4'], ['figs', .68, .82, .09, '#010304', 3]], fx: [['stars', 60, '#e9f5f3'], ['dust', 18, '#74e6d4']], acc: '#74e6d4' }),
        T('Lado A', 'Kill Me', 'Faixa 3', 'Estrada vazia, céu queimado',
          'Pôr do sol vermelho-ferrugem sobre um asfalto reto e deserto; humor seco, nenhum carro à vista.', 'Cena imaginada a partir do clima do título', 'provavel',
          { sky: ['#1a0a10', '#6a2418', '#d0702a'], orb: [.5, .64, .12, '#ffb060'], layers: [['hills', '#07050a', .66, .06, .01], ['road', '#0a0808', .66, 1, 1.2]],
            fx: [['dust', 30, '#ffcf90']], acc: '#ff9a50' }),
        T('Lado A', 'The Governor’s Waltz', 'Faixa 4', 'Valsa sob o holofote',
          'Um casal gira devagar no centro de um salão escuro, preso num único cone de luz.', 'Cena imaginada a partir do título (valsa)', 'provavel',
          { sky: ['#0a0610', '#241238', '#3a2050'], props: [['waltz', .72, .84, .2, '#e9d8ff']], fx: [['dust', 40, '#d6b8ff'], ['stars', 30, '#ffffff']], acc: '#c4a8f0' }),
        T('Lado A', 'Bobby', 'Faixa 5', 'Rua de bairro, um poste aceso',
          'Rua pequena à noite, garoa leve e um único poste amarelo iluminando um pedaço de calçada.', 'Cena imaginada a partir do título', 'provavel',
          { sky: ['#0a1218', '#1a3038', '#2c4a50'], layers: [['roofs', '#05090c', .88, .16, 0]],
            props: [['lamp', .7, .88, .38, '#ffe2a0']], fx: [['rain', 40, '#9db8c0']], acc: '#ffe2a0' }),
        T('Lado B', 'Lost Weekend', 'Faixa 6 · faixa-título', 'Neon de hotel sob a lua',
          'Uma cidade de madrugada com janelas teal acesas, lua alta e a faixa de luz da capa atravessando tudo.',
          'O título evoca o “Lost Weekend” de John Lennon (1973–75)', 'certeza',
          { sky: ['#06080e', '#12304a', '#2a8a8a'], orb: [.7, .3, .09, '#e8fffa', 'moon'], layers: [['city', '#03060a', .84, .22, .03]],
            props: [['stripe', .55, .1, .55, '#74e6d4']], fx: [['stars', 80, '#e9f5f3']], acc: '#74e6d4' }),
        T('Lado B', 'Haunted', 'Faixa 7', 'Névoa e anéis de luz',
          'Anéis roxos se expandem lentamente na névoa, enquanto pontos de luz vagam sem rumo.', 'Cena imaginada a partir do título', 'guardar',
          { sky: ['#05070c', '#101a2a', '#1e2e44'], layers: [['hills', '#04070c', .84, .08, .02]],
            props: [['rings', .5, .62, .5, '#a58bd6']], fx: [['fireflies', 30, '#a58bd6'], ['steam', 8, '#8090b0']], acc: '#a58bd6' }),
        T('Lado B', 'Panorama', 'Faixa 8', 'Mirante sobre três serras',
          'Camadas de montanhas em azul-petróleo se afastando até uma lua baixa no horizonte.', 'Cena imaginada a partir do título', 'provavel',
          { sky: ['#07101a', '#143a4a', '#5ab0b0'], orb: [.3, .7, .08, '#d8fff6'],
            layers: [['hills', '#0a2a34', .68, .12, .02], ['hills', '#061c24', .77, .1, .04], ['hills', '#03090d', .87, .08, .07]],
            fx: [['stars', 70, '#e9f5f3']], acc: '#7fe8ff' }),
        T('Lado B', 'Still Standing', 'Faixa 9', 'A casa que ficou de pé',
          'Depois da chuva, uma casa pequena na colina mantém uma única janela acesa sob um céu pesado.', 'Cena imaginada a partir do título', 'guardar',
          { sky: ['#0a0d12', '#1c2630', '#3a4650'], layers: [['hills', '#05080b', .82, .07, .01]],
            props: [['house', .72, .8, .15, '#ffd9a0']], fx: [['rain', 70, '#9bb0b8']], acc: '#ffd9a0' }),
        T('Lado B', 'Liberty Tree', 'Faixa 10', 'A árvore grande no campo',
          'Uma árvore enorme domina o campo ao anoitecer, soltando folhas amareladas que descem devagar.', 'Cena imaginada a partir do título', 'provavel',
          { sky: ['#0a1410', '#1c3a30', '#4a7a60'], layers: [['hills', '#06100c', .86, .06, .01]],
            props: [['tree', .74, .9, .5, '#06100c']], fx: [['leaves', 36, '#d9c47a'], ['fireflies', 8, '#d9e8a0']], acc: '#d9c47a' }),
        T('Lado C', 'Never Going Back!', 'Faixa 11', 'Retrovisor e luzes vermelhas',
          'A estrada corre para trás: faixas de luz vermelha passam rápido e o horizonte vai ficando pequeno.', 'Cena imaginada a partir do título', 'certeza',
          { sky: ['#05070c', '#101a30', '#2a2a50'], layers: [['hills', '#03050a', .62, .06, .02], ['road', '#07080e', .62, 1, 2.4]],
            fx: [['speed', 14, '#ff6a8a'], ['stars', 40, '#ffffff']], acc: '#e07a92' }),
        T('Lado C', 'Other Plans', 'Faixa 12', 'Manhã na janela',
          'A primeira luz do dia pelo vão de uma porta, num bairro ainda dormindo.', 'Cena imaginada a partir do título', 'guardar',
          { sky: ['#0c1620', '#2a4a5a', '#e0b890'], orb: [.5, .72, .1, '#ffe2c0'], rise: 1, layers: [['roofs', '#0a1016', .88, .15, 0]],
            props: [['door', .74, .9, .15, '#ffe2c0']], fx: [['dust', 24, '#ffe2c0']], acc: '#e0b890' }),
        T('Lado C', 'Lost Parade', 'Faixa 13', 'Roda-gigante e lanternas',
          'Lanternas quentes sobem pelo céu roxo enquanto uma roda-gigante gira ao fundo.', 'Cena imaginada a partir do título', 'certeza',
          { sky: ['#0a0614', '#2a1448', '#5a2a6a'], layers: [['roofs', '#06030c', .9, .12, 0]],
            props: [['ferris', .76, .56, .26, '#e8c0ff']], fx: [['bubbles', 24, '#ffd9a0'], ['stars', 40, '#ffffff']], acc: '#ffcf90' }),
        T('Lado C', 'I Can’t Wait', 'Faixa 14', 'Sol nascendo devagar',
          'O sol sobe pouco a pouco atrás das colinas e a luz laranja vai tomando o céu azul.', 'Cena imaginada a partir do título', 'certeza',
          { sky: ['#0a1018', '#2a4a5a', '#f0a070'], orb: [.5, .84, .1, '#ffd0a0'], rise: 1, layers: [['hills', '#0a1218', .84, .08, .03]],
            fx: [['dust', 28, '#ffd0a0'], ['speed', 5, '#ffd0a0']], acc: '#ffb080' }),
        T('Lado C', 'As Above', 'Faixa 15', 'Lago espelhado',
          'O céu estrelado repete-se na água parada: o que está em cima aparece embaixo.', 'Cena imaginada a partir do título', 'guardar',
          { sky: ['#04060e', '#0a1a30', '#143a5a'], orb: [.5, .28, .06, '#e8fffa', 'moon'], layers: [['sea', '#04101c', .62, .03, 1]],
            fx: [['stars', 140, '#ffffff']], acc: '#bfe8ff' }),
        T('Lado C', 'Lost Weekend (Reprise)', 'Faixa 16 · encerramento', 'A mesma cidade, de manhã',
          'A cidade da faixa-título de novo, mas com a luz teal quase apagada e poucos pontos acesos.', 'Reprise da faixa 6', 'guardar',
          { sky: ['#05080c', '#0c1a22', '#18343a'], layers: [['city', '#02050a', .86, .18, .02]],
            props: [['stripe', .6, .06, .25, '#74e6d4']], fx: [['fireflies', 10, '#74e6d4'], ['dust', 14, '#74e6d4']], acc: '#74e6d4' })
      ]
    },

    punisher: {
      label: 'Phoebe Bridgers · Punisher (2020)', num: true, kind: 'faixa',
      tracks: [
        T('Punisher', 'DVD Menu', 'Faixa 1 · instrumental', 'Menu de DVD à meia-luz',
          'Um retângulo “DVD” quica pela tela escura e muda de cor cada vez que bate numa quina.', 'Abertura instrumental do álbum (2020)', 'provavel',
          { sky: ['#040813', '#0a1a30', '#12263e'], props: [['dvd', 0, 0, 0, '#e5352b']],
            fx: [['stars', 60, '#ffffff'], ['dust', 16, '#e5352b']], acc: '#e5352b' }),
        T('Punisher', 'Garden Song', 'Faixa 2', 'Quintal no fim da tarde',
          'Colinas escuras, uma árvore grande e vaga-lumes verdes acendendo enquanto o céu passa de roxo a laranja.', 'Cena imaginada a partir do título', 'certeza',
          { sky: ['#050b18', '#0f2440', '#4a1a20'], orb: [.25, .72, .1, '#ff6a4a'], layers: [['hills', '#060a12', .8, .08, .02], ['hills', '#03050a', .9, .06, .04]],
            props: [['tree', .78, .92, .5, '#03050a']], fx: [['fireflies', 28, '#ff7a5a'], ['petals', 10, '#e5352b']], acc: '#ff5a4a' }),
        T('Punisher', 'Kyoto', 'Faixa 3', 'Portal vermelho ao entardecer',
          'Um portal torii vermelho diante de telhados e colinas, com pétalas rosa caindo sob um sol baixo.', 'Cena imaginada a partir do título', 'provavel',
          { sky: ['#060a18', '#3a1226', '#c8382a'], orb: [.7, .55, .09, '#ffb090'], layers: [['hills', '#14080e', .74, .1, .02], ['roofs', '#05060a', .9, .15, 0]],
            props: [['torii', .3, .9, .5, '#e5352b']], fx: [['petals', 30, '#ff8a9a']], acc: '#e5352b' }),
        T('Punisher', 'Punisher', 'Faixa 4 · faixa-título', 'Esqueleto sob o céu estrelado',
          'Um viajante solitário sob o céu estrelado, num deserto de rochas iluminado em vermelho, com faíscas subindo do chão.', 'Faz referência à capa do álbum', 'certeza',
          { sky: ['#040a18', '#0a1e38', '#12304a'], img: 'imagens/punisher.webp', fy: .9,
            fx: [['embers', 16, '#ff3a2a'], ['dust', 24, '#ff5a4a']], acc: '#e5352b' }),
        T('Punisher', 'Halloween', 'Faixa 5', 'Noite de abóbora e lampiões',
          'Céu laranja-queimado sobre telhados, folhas alaranjadas caindo e um esqueleto ao lado de um lampião.', 'Cena imaginada a partir do título', 'provavel',
          { sky: ['#060a16', '#2a0e18', '#c8321f'], orb: [.5, .72, .12, '#ff8a4a'], layers: [['roofs', '#05060a', .9, .16, 0]],
            props: [['lamp', .2, .9, .34, '#ff6a3a'], ['skel', .72, .92, .3, '#ffe0d0']], fx: [['leaves', 30, '#e5352b'], ['embers', 16, '#ff6a3a']], acc: '#ff4a3a' }),
        T('Punisher', 'Chinese Satellite', 'Faixa 6', 'Dois satélites cruzando o céu',
          'Estrelas por todo lado e dois satélites atravessando devagar, com uma luz vermelha piscando.', 'Cena imaginada a partir do título', 'provavel',
          { sky: ['#030612', '#08183a', '#10305a'], layers: [['hills', '#03050a', .9, .06, .01]],
            props: [['satellite', 0, .22, .025, '#5a8ac0', .03], ['satellite', .5, .4, .015, '#7aa0d0', .018]], fx: [['stars', 170, '#ffffff']], acc: '#e5352b' }),
        T('Punisher', 'Moon Song', 'Faixa 7', 'Lua refletida no mar',
          'Uma lua grande e pálida sobre um mar calmo, com o reflexo tremendo na água.', 'Cena imaginada a partir do título', 'guardar',
          { sky: ['#02050e', '#081a32', '#102a4a'], orb: [.5, .3, .12, '#ffe8e0', 'moon'], layers: [['sea', '#03101c', .6, .03, 1]],
            fx: [['stars', 100, '#ffffff'], ['fireflies', 8, '#ff9a8a']], acc: '#ff6a5a' }),
        T('Punisher', 'Savior Complex', 'Faixa 8', 'Casa acesa na chuva',
          'Chuva fina sobre colinas escuras, uma casa com a janela acesa e um poste amarelo ao lado.', 'Cena imaginada a partir do título', 'guardar',
          { sky: ['#060a14', '#16203a', '#2a3a5a'], layers: [['hills', '#04070d', .86, .07, .01]],
            props: [['house', .3, .84, .16, '#ff8a6a'], ['lamp', .72, .9, .34, '#ff9a7a']], fx: [['rain', 80, '#7a8aa8']], acc: '#ff8a6a' }),
        T('Punisher', 'ICU', 'Faixa 9', 'Linha de pulso na cidade',
          'Uma linha de batimento verde corre pela tela sobre uma cidade escura de janelas acesas.', 'Cena imaginada a partir do título', 'guardar',
          { sky: ['#040810', '#0a1a30', '#142a48'], layers: [['city', '#03060c', .86, .2, .02]],
            props: [['pulse', 0, .5, .18, '#e5352b']], fx: [['dust', 20, '#e5352b'], ['steam', 5, '#4a6a8a']], acc: '#e5352b' }),
        T('Punisher', 'Graceland Too', 'Faixa 10', 'Estrada ao pôr do sol',
          'Uma estrada reta rumo a um sol baixo, com poeira dourada e folhas secas no ar.', 'Cena imaginada a partir do título', 'certeza',
          { sky: ['#050a18', '#3a1226', '#e04a2a'], orb: [.5, .6, .1, '#ffb080'], layers: [['hills', '#14080e', .64, .07, .02], ['road', '#0a0508', .64, 1, 1.8]],
            fx: [['dust', 30, '#ff9a7a'], ['speed', 6, '#ff9a7a'], ['leaves', 10, '#c8381f']], acc: '#ff5a3a' }),
        T('Punisher', 'I Know the End', 'Faixa 11 · encerramento', 'Horizonte em brasa',
          'Sol enorme afundando num horizonte vermelho, faróis varrendo o céu e brasas subindo da estrada.', 'Cena imaginada a partir do título', 'certeza',
          { sky: ['#040810', '#3a0a10', '#e5352b'], orb: [.5, .74, .16, '#ff6a3a'], layers: [['hills', '#04060a', .78, .09, .02], ['road', '#06070c', .78, 1, 2.2]],
            props: [['search', .25, .92, .5, '#ff6a5a'], ['search', .78, .92, .45, '#ff6a5a']], fx: [['embers', 60, '#ff4a30'], ['smoke', 12, '#1a0a10'], ['speed', 6, '#ff4a30']], acc: '#e5352b' })
      ]
    },

    olivia: {
      label: 'Olivia Rodrigo · you seem pretty sad for a girl so in love (2026)', num: true, kind: 'faixa',
      tracks: [
        T('Girl So in Love', 'Drop Dead', 'Faixa 1 · primeiro single', 'Queda em câmera lenta',
          'Céu rosa-choque e confete caindo devagar, como se o tempo tivesse parado no meio do tombo.', 'Single lançado em 17/04/2026', 'certeza',
          { sky: ['#ff9ac4', '#ffc2da', '#fff0f6'], orb: [.5, .56, .14, '#fff6c8'], layers: [['hills', '#f4a0c0', .82, .07, .02]],
            fx: [['confetti', 44, '#f04f88']], acc: '#f04f88' }),
        T('Girl So in Love', 'Stupid Song', 'Faixa 2', 'Caderno ao vento',
          'Nuvens passando e notas musicais soltas subindo, como rabiscos de uma música que não ficou pronta.', 'Cena imaginada a partir do título', 'provavel',
          { sky: ['#8ec9f5', '#bde0fa', '#eaf6ff'], layers: [['clouds', '#ffffff', .3, .1, .6], ['hills', '#bfe4c8', .88, .06, .02]],
            fx: [['notes', 14, '#f26fa5']], acc: '#f26fa5' }),
        T('Girl So in Love', 'Honeybee', 'Faixa 3', 'Campo de mel ao fim da tarde',
          'Dourado por todo lado: abelhas zumbindo sobre pétalas rosa num campo de luz de mel.', 'Cena imaginada a partir do título', 'certeza',
          { sky: ['#ffd98a', '#ffecb8', '#fff7e0'], layers: [['hills', '#f6c76a', .86, .07, .02]],
            fx: [['fireflies', 22, '#c98a10'], ['petals', 14, '#ffb0cc']], acc: '#d49a1a' }),
        T('Girl So in Love', 'Maggots for Brains', 'Faixa 4', 'Jardim gótico e fofo',
          'Noite roxa com rosas vermelhas caindo, uma lua rosada e silhueta de telhados pontudos.', 'Cena imaginada a partir do título', 'provavel',
          { sky: ['#3a1a50', '#6a3a80', '#b070a8'], orb: [.7, .3, .08, '#ffe6f2', 'moon'], layers: [['roofs', '#1a0a26', .9, .18, 0]],
            fx: [['stars', 60, '#ffe6f2'], ['petals', 18, '#e83a7a']], acc: '#e83a7a' }),
        T('Girl So in Love', 'U + Me = <3', 'Faixa 5', 'Equação de corações',
          'Corações subindo em ondas sobre um céu algodão-doce, como uma conta escrita na lousa.', 'Cena imaginada a partir do título', 'certeza',
          { sky: ['#ffc0dc', '#ffdcec', '#fff0f6'], layers: [['clouds', '#ffffff', .3, .1, .5]], fx: [['hearts', 28, '#f04f88']], acc: '#f04f88' }),
        T('Girl So in Love', 'My Way', 'Faixa 6', 'Estrada aberta, vidro baixo',
          'Estrada reta ao pôr do sol com poeira dourada: ninguém no banco do carona.', 'Cena imaginada a partir do título', 'certeza',
          { sky: ['#7ec8f4', '#ffc0d0', '#ffe0a8'], orb: [.3, .6, .1, '#fff2c0'], layers: [['hills', '#e8a0b8', .64, .06, .02], ['road', '#5a4a6a', .64, 1, 1.4]],
            fx: [['dust', 22, '#ffffff']], acc: '#f26fa5' }),
        T('Girl So in Love', 'Purple', 'Faixa 7', 'Crepúsculo lilás',
          'Colinas de lavanda e vaga-lumes claros sob um céu que passa do violeta ao rosa.', 'Cena imaginada a partir do título', 'provavel',
          { sky: ['#6a4ab0', '#b08ae0', '#f0b8e0'], layers: [['hills', '#5a3ca0', .78, .1, .02], ['hills', '#3a2480', .88, .08, .04]],
            fx: [['fireflies', 26, '#f8e0ff']], acc: '#b080f0' }),
        T('You Seem Pretty Sad', 'The Cure', 'Faixa 8 · segundo single', 'Sementes de dente-de-leão',
          'Campo dourado, luz baixa e sementes brancas flutuando — calmo, quase acústico.', 'Single lançado em 22/05/2026', 'provavel',
          { sky: ['#ffcf90', '#ffe6b8', '#fff6e0'], orb: [.72, .5, .12, '#ffffff'], layers: [['hills', '#e8c070', .86, .06, .02]],
            fx: [['dust', 50, '#ffffff'], ['petals', 8, '#fff0d0']], acc: '#e09a30' }),
        T('You Seem Pretty Sad', 'Begged', 'Faixa 9', 'O balanço da capa',
          'De ponta-cabeça no balanço de corrente, ela corta o céu azul, com folhas verdes caindo ao redor.',
          'Estreou ao vivo no SNL, cantada num balanço — a imagem da capa', 'guardar',
          { sky: ['#7ab8f0', '#c8dcfa', '#ffd0e4'], img: 'imagens/begged-balanco.jpg', fy: .5,
            fx: [['leaves', 26, '#5fae4a'], ['leaves', 18, '#8fcf6a'], ['leaves', 10, '#3f8a3a']], acc: '#f26fa5' }),
        T('You Seem Pretty Sad', 'What’s Wrong With Me', 'Faixa 10', 'Charneca com neblina',
          'Chuva fina sobre colinas escuras e uma lua rosada atrás da névoa, num clima de pós-punk.',
          'Dueto com Robert Smith (The Cure)', 'guardar',
          { sky: ['#2a2a3a', '#4a4458', '#7a6a80'], orb: [.3, .3, .09, '#ffd8ea', 'moon'], layers: [['hills', '#14121c', .84, .08, .02]],
            fx: [['rain', 60, '#c8b8d8'], ['steam', 8, '#8a8098']], acc: '#e07aa8' }),
        T('You Seem Pretty Sad', 'Less', 'Faixa 11', 'Quase nada',
          'Um céu quase vazio, uma nuvem só e dois ou três pontos de poeira — a cena é o espaço em branco.', 'Cena imaginada a partir do título', 'guardar',
          { sky: ['#e8f4ff', '#f6fbff', '#ffffff'], layers: [['clouds', '#ffffff', .4, .06, .2], ['hills', '#e4eef8', .92, .03, .01]],
            fx: [['dust', 6, '#9cc0e0']], acc: '#7db9ea' }),
        T('You Seem Pretty Sad', 'Expectations', 'Faixa 12', 'Depois da festa',
          'Confete no ar e balões subindo devagar, num céu que já não combina com a comemoração.', 'Cena imaginada a partir do título', 'provavel',
          { sky: ['#9ad0f8', '#d8c8f8', '#ffd0e4'], fx: [['confetti', 36, '#7db9ea'], ['bubbles', 12, '#ffffff']], acc: '#f26fa5' }),
        T('You Seem Pretty Sad', 'Cigarette Smoke', 'Faixa 13 · encerramento', 'Fumaça na janela do fim do dia',
          'Fios de fumaça sobem lentos por trás dos telhados, num céu rosado e cansado.', 'Cena imaginada a partir do título', 'guardar',
          { sky: ['#6a5a78', '#a890a8', '#e8c8c0'], layers: [['roofs', '#2a2030', .9, .15, 0]],
            fx: [['smoke', 14, '#f2ecf2']], acc: '#d8a0b8' })
      ]
    },

    edgerunners: {
      label: 'Cyberpunk: Edgerunners · cenas e músicas do anime', num: true, kind: 'cena',
      tracks: [
        T('Abertura', 'This Fffire', 'Franz Ferdinand', 'Night City em velocidade máxima',
          'Skyline em magenta e amarelo, linhas de velocidade cortando a tela e falhas de imagem.', 'Música de abertura da série', 'certeza',
          { sky: ['#0a0a18', '#2a0a3a', '#7a0a4a'], layers: [['city', '#0a0a14', .7, .3, .05], ['city', '#06060e', .86, .22, .12]],
            props: [['tower', .82, .7, .3, '#ff2e88']], fx: [['speed', 14, '#fcee0a'], ['glitch', 5, '#fcee0a']], acc: '#fcee0a' }),
        T('Episódio 1', 'Let You Down', 'Dawid Podsiadło', 'Chuva sobre os telhados',
          'Chuva neon sobre prédios escuros; ciano frio e poucas janelas acesas.', 'Dá nome ao episódio 1 e toca nos créditos finais', 'guardar',
          { sky: ['#05060e', '#10142a', '#2a1a40'], layers: [['city', '#07070f', .74, .26, .04], ['city', '#030308', .9, .2, .1]],
            fx: [['rain', 100, '#7ad0ff']], acc: '#00e5ff' }),
        T('Episódio 3', 'Friday Night Fire Fight', 'Aligns', 'Beco com tiroteio',
          'Faíscas amarelas voando, holofotes varrendo o beco e um céu vermelho-sangue.', 'Toca entre os episódios 2 e 4', 'provavel',
          { sky: ['#10050a', '#3a0a1a', '#8a1a30'], layers: [['city', '#08030a', .78, .28, .06]],
            props: [['search', .25, .9, .6, '#ff2e88'], ['search', .75, .9, .5, '#00e5ff']], fx: [['embers', 40, '#ffd400'], ['glitch', 4, '#ff2e88']], acc: '#ff2e88' }),
        T('Episódio 1', 'Who’s Ready for Tomorrow', 'Rat Boy', 'Corrida pelos prédios',
          'Neon ciano em movimento horizontal sobre uma cidade rosa; energia de início de aventura.', 'Aparece nos episódios 1 e 4', 'provavel',
          { sky: ['#0a1020', '#1a2a5a', '#ff2e88'], layers: [['city', '#0a0a1a', .72, .3, .08], ['city', '#05050e', .88, .2, .16]],
            fx: [['speed', 10, '#00e5ff']], acc: '#00e5ff' }),
        T('Episódio 6', 'Girl on Fire', 'Título do episódio 6', 'Cidade em chamas digitais',
          'Brasas laranja subindo da cidade e falhas de imagem pipocando no céu quente.', 'Episódio 6', 'provavel',
          { sky: ['#0a0510', '#3a0a2a', '#ff5a1a'], layers: [['city', '#08030a', .78, .26, .05]],
            fx: [['embers', 70, '#ff8a2a'], ['glitch', 6, '#ff5a1a']], acc: '#ff5a1a' }),
        T('Episódio 9', 'Like a Miracle', 'Earth Trax', 'Via expressa em neon',
          'Faixas de luz ciano e roxa passando pela estrada, com a cidade piscando ao fundo.', 'Toca no episódio 9', 'certeza',
          { sky: ['#0a0518', '#2a0a5a', '#00a0d0'], layers: [['city', '#07041a', .62, .24, .05], ['road', '#05030e', .62, 1, 2.8]],
            fx: [['speed', 18, '#00e5ff'], ['glitch', 3, '#b45cff']], acc: '#b45cff' }),
        T('Trilha original', 'Run to the Edge', 'Marcin Przybyłowicz e P.T. Adamczyk', 'Corrida em Sandevistan',
          'Uma silhueta corre deixando cópias amarelas para trás, enquanto o resto do mundo vira risco.', 'Faixa da trilha original da série', 'certeza',
          { sky: ['#0a0a12', '#1a1a30', '#3a3410'], layers: [['city', '#07070f', .76, .28, .1]],
            props: [['trail', 0, .86, .1, '#fcee0a']], fx: [['speed', 24, '#fcee0a']], acc: '#fcee0a' }),
        T('Episódio 10', 'Adam Smasher', 'Paul Leonard-Morgan', 'Torre vermelha e alarmes',
          'Tudo em vermelho: uma torre pulsando, holofotes varrendo e brasas pesadas caindo.', 'Toca no episódio 10', 'provavel',
          { sky: ['#120004', '#3a0010', '#8a0a1a'], layers: [['city', '#080004', .76, .3, .04]],
            props: [['tower', .5, .76, .4, '#ff3a3a'], ['search', .2, .92, .6, '#ff3a3a'], ['search', .8, .92, .6, '#ff3a3a']],
            fx: [['embers', 50, '#ff3a3a'], ['glitch', 8, '#ff2e2e']], acc: '#ff2e2e' }),
        T('Episódio 10', 'I Really Want to Stay at Your House', 'Rosa Walton', 'David e Lucy olhando a cidade',
          'Sentados de costas no terraço, os dois olham a Night City acesa em neon, sob um planeta enorme no céu estrelado — o momento mais calmo da série.',
          'Episódio 10 · “My Moon My Man”', 'guardar',
          { sky: ['#01030c', '#020618', '#04102a'], img: 'imagens/stay-at-your-house.png', fy: .72,
            fx: [['fireflies', 14, '#8fc8ff'], ['dust', 24, '#b8d8ff']], acc: '#8fc8ff' })
      ]
    }
  };

  /* ---------------- utilidades de desenho ---------------- */
  const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  function rgba(hex, a) {
    let h = String(hex).replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h, 16);
    return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`;
  }
  const R = Math.random, TAU = Math.PI * 2;

  /* ---------------- partículas ---------------- */
  const FX = {
    rain: {
      init(p, S, f) { p.x = R() * S.W * 1.2; p.y = f ? R() * S.H : -20; p.vy = S.u * (520 + R() * 320); p.vx = -S.u * 70; p.l = S.u * (10 + R() * 14); },
      step(p, dt, S) { p.x += p.vx * dt; p.y += p.vy * dt; return p.y < S.H + 20; },
      draw(c, p, S, col) { c.globalAlpha = .5; c.strokeStyle = col; c.lineWidth = Math.max(1, S.u); c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + p.vx * .02, p.y - p.l); c.stroke(); }
    },
    snow: {
      init(p, S, f) { p.x = R() * S.W; p.y = f ? R() * S.H : -10; p.vy = S.u * (25 + R() * 45); p.r = S.u * (1 + R() * 2); p.ph = R() * TAU; },
      step(p, dt, S) { p.y += p.vy * dt; p.x += Math.sin(S.t + p.ph) * S.u * 14 * dt; return p.y < S.H + 10; },
      draw(c, p, S, col) { c.globalAlpha = .8; c.fillStyle = col; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill(); }
    },
    embers: {
      init(p, S, f) { p.x = R() * S.W; p.y = f ? R() * S.H : S.H + 10; p.vy = -S.u * (30 + R() * 90); p.r = S.u * (1 + R() * 2.2); p.ph = R() * TAU; p.life = 1; },
      step(p, dt, S) { p.y += p.vy * dt; p.x += Math.sin(S.t * 1.4 + p.ph) * S.u * 18 * dt; p.life -= dt * .16; return p.life > 0 && p.y > -10; },
      draw(c, p, S, col) { c.globalAlpha = Math.max(0, p.life) * .9; c.fillStyle = col; c.shadowColor = col; c.shadowBlur = S.u * 6; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill(); c.shadowBlur = 0; }
    },
    petals: {
      init(p, S, f) { p.x = R() * S.W; p.y = f ? R() * S.H : -12; p.vy = S.u * (28 + R() * 34); p.r = S.u * (3 + R() * 3.5); p.ph = R() * TAU; p.a = R() * TAU; },
      step(p, dt, S) { p.y += p.vy * dt; p.x += (Math.sin(S.t * .9 + p.ph) * 26 + 16) * S.u * dt; p.a += dt * 1.4; return p.y < S.H + 14; },
      draw(c, p, S, col) { c.globalAlpha = .85; c.fillStyle = col; c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.scale(1, .55 + .45 * Math.sin(p.a * 2)); c.beginPath(); c.ellipse(0, 0, p.r, p.r * .6, 0, 0, TAU); c.fill(); c.restore(); }
    },
    leaves: {
      init(p, S, f) { p.x = S.W * (.2 + R() * .6); p.y = f ? R() * S.H : S.H * .3; p.vy = S.u * (20 + R() * 30); p.r = S.u * (3 + R() * 2.5); p.ph = R() * TAU; p.a = R() * TAU; },
      step(p, dt, S) { p.y += p.vy * dt; p.x += Math.sin(S.t * .8 + p.ph) * S.u * 30 * dt; p.a += dt; return p.y < S.H + 12; },
      draw(c, p, S, col) { c.globalAlpha = .9; c.fillStyle = col; c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.beginPath(); c.ellipse(0, 0, p.r, p.r * .45, 0, 0, TAU); c.fill(); c.restore(); }
    },
    fireflies: {
      init(p, S) { p.x = R() * S.W; p.y = S.H * (.25 + R() * .65); p.ph = R() * TAU; p.sp = .3 + R() * .6; p.r = S.u * (1.4 + R() * 1.8); },
      step(p, dt, S) { p.x += Math.cos(S.t * p.sp + p.ph) * S.u * 14 * dt; p.y += Math.sin(S.t * p.sp * 1.3 + p.ph) * S.u * 10 * dt; return true; },
      draw(c, p, S, col) { c.globalAlpha = .25 + .75 * Math.max(0, Math.sin(S.t * 1.6 + p.ph)); c.fillStyle = col; c.shadowColor = col; c.shadowBlur = S.u * 10; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill(); c.shadowBlur = 0; }
    },
    steam: {
      init(p, S, f) { p.x = S.W * (.1 + R() * .8); p.y = f ? S.H * (.4 + R() * .6) : S.H * .95; p.vy = -S.u * (14 + R() * 26); p.r = S.u * 8; p.life = 1; },
      step(p, dt, S) { p.y += p.vy * dt; p.r += S.u * 9 * dt; p.x += S.u * 4 * dt; p.life -= dt * .12; return p.life > 0; },
      draw(c, p, S, col) { const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r); g.addColorStop(0, rgba(col, .26)); g.addColorStop(1, rgba(col, 0)); c.globalAlpha = Math.max(0, p.life); c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill(); }
    },
    smoke: {
      init(p, S, f) { p.x = S.W * (.1 + R() * .8); p.y = f ? S.H * (.3 + R() * .6) : S.H * .9; p.vy = -S.u * (10 + R() * 14); p.r = S.u * 6; p.ph = R() * TAU; p.life = 1; },
      step(p, dt, S) { p.y += p.vy * dt; p.x += Math.sin(S.t * .7 + p.ph) * S.u * 12 * dt; p.r += S.u * 5 * dt; p.life -= dt * .1; return p.life > 0; },
      draw(c, p, S, col) { const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r); g.addColorStop(0, rgba(col, .3)); g.addColorStop(1, rgba(col, 0)); c.globalAlpha = Math.max(0, p.life); c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill(); }
    },
    bubbles: {
      init(p, S, f) { p.x = R() * S.W; p.y = f ? R() * S.H : S.H + 20; p.vy = -S.u * (16 + R() * 28); p.r = S.u * (5 + R() * 9); p.ph = R() * TAU; },
      step(p, dt, S) { p.y += p.vy * dt; p.x += Math.sin(S.t * .6 + p.ph) * S.u * 12 * dt; return p.y > -30; },
      draw(c, p, S, col) { c.globalAlpha = .5; c.fillStyle = col; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill(); c.globalAlpha = .85; c.strokeStyle = col; c.lineWidth = Math.max(1, S.u * .8); c.stroke(); }
    },
    stars: {
      init(p, S) { p.x = R() * S.W; p.y = R() * S.H * .65; p.r = S.u * (.5 + R() * 1.1); p.ph = R() * TAU; },
      step() { return true; },
      draw(c, p, S, col) { c.globalAlpha = .35 + .65 * Math.abs(Math.sin(S.t * .8 + p.ph)); c.fillStyle = col; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill(); }
    },
    dust: {
      init(p, S, f) { p.x = R() * S.W; p.y = R() * S.H; p.vx = S.u * (4 + R() * 12); p.vy = -S.u * (2 + R() * 6); p.r = S.u * (.8 + R() * 1.6); p.ph = R() * TAU; },
      step(p, dt, S) { p.x += p.vx * dt; p.y += p.vy * dt + Math.sin(S.t + p.ph) * S.u * 3 * dt; if (p.x > S.W + 6) p.x = -6; if (p.y < -6) p.y = S.H + 6; return true; },
      draw(c, p, S, col) { c.globalAlpha = .55; c.fillStyle = col; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill(); }
    },
    notes: {
      init(p, S, f) { p.x = R() * S.W; p.y = f ? R() * S.H : S.H + 20; p.vy = -S.u * (22 + R() * 26); p.ph = R() * TAU; p.s = S.u * (12 + R() * 12); p.n = R() < .5 ? '♪' : '♫'; },
      step(p, dt, S) { p.y += p.vy * dt; p.x += Math.sin(S.t + p.ph) * S.u * 18 * dt; return p.y > -30; },
      draw(c, p, S, col) { c.globalAlpha = .75; c.fillStyle = col; c.font = `${p.s}px Georgia, serif`; c.fillText(p.n, p.x, p.y); }
    },
    hearts: {
      init(p, S, f) { p.x = R() * S.W; p.y = f ? R() * S.H : S.H + 20; p.vy = -S.u * (24 + R() * 30); p.ph = R() * TAU; p.s = S.u * (5 + R() * 8); },
      step(p, dt, S) { p.y += p.vy * dt; p.x += Math.sin(S.t * 1.1 + p.ph) * S.u * 16 * dt; return p.y > -30; },
      draw(c, p, S, col) { const s = p.s; c.globalAlpha = .8; c.fillStyle = col; c.beginPath(); c.moveTo(p.x, p.y + s * .35); c.bezierCurveTo(p.x - s * 1.2, p.y - s * .5, p.x - s * .4, p.y - s * 1.2, p.x, p.y - s * .4); c.bezierCurveTo(p.x + s * .4, p.y - s * 1.2, p.x + s * 1.2, p.y - s * .5, p.x, p.y + s * .35); c.fill(); }
    },
    confetti: {
      init(p, S, f) { p.x = R() * S.W; p.y = f ? R() * S.H : -10; p.vy = S.u * (40 + R() * 60); p.w = S.u * (3 + R() * 4); p.ph = R() * TAU; p.a = R() * TAU; p.k = R() * 3 | 0; },
      step(p, dt, S) { p.y += p.vy * dt; p.x += Math.sin(S.t * 1.2 + p.ph) * S.u * 22 * dt; p.a += dt * 3; return p.y < S.H + 12; },
      draw(c, p, S, col) { c.globalAlpha = .9; c.fillStyle = [col, '#ffffff', '#ffd1e3'][p.k]; c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.fillRect(-p.w / 2, -p.w / 4, p.w, p.w / 2); c.restore(); }
    },
    speed: {
      init(p, S, f) { p.x = f ? R() * S.W : S.W + 40; p.y = R() * S.H; p.vx = -S.u * (700 + R() * 700); p.l = S.u * (70 + R() * 200); },
      step(p, dt, S) { p.x += p.vx * dt; return p.x + p.l > 0; },
      draw(c, p, S, col) { c.globalAlpha = .55; c.strokeStyle = col; c.lineWidth = Math.max(1, S.u * 1.2); c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + p.l, p.y); c.stroke(); }
    },
    glitch: {
      init(p, S, f) { p.w = S.u * (30 + R() * 160); p.h = S.u * (2 + R() * 7); p.x = R() * S.W; p.y = R() * S.H; p.life = 0; p.wait = f ? R() * 4 : 1 + R() * 3.5; p.k = R() * 3 | 0; },
      step(p, dt) { if (p.wait > 0) { p.wait -= dt; return true; } p.life += dt; return p.life < .14; },
      draw(c, p, S, col) { if (p.wait > 0) return; c.globalAlpha = .55; c.fillStyle = [col, '#ff2e88', '#00e5ff'][p.k]; c.fillRect(p.x, p.y, p.w, p.h); }
    }
  };

  /* ---------------- camadas (silhuetas) ---------------- */
  function buildLayers(S) {
    const sc = S.sc;
    S.L = (sc.layers || []).map((l, i) => {
      const [k, c, y, h, sp] = l, P = S.W * 1.4, r = rng(S.seed + i * 97), o = { k, c, y, h, sp, P, items: [], step: Math.max(6, S.u * 10) };
      if (k === 'city' || k === 'roofs' || k === 'works') {
        let x = 0;
        while (x < P) {
          const w = S.u * (k === 'works' ? 26 + r() * 50 : 18 + r() * 40);
          const hh = S.H * h * (.35 + r() * .65);
          const cols = Math.max(1, w / (S.u * 8) | 0), rows = Math.max(1, hh / (S.u * 10) | 0), wins = [];
          if (k === 'city') for (let a = 0; a < cols; a++) for (let b = 0; b < rows; b++) if (r() < .28) wins.push([a, b, r()]);
          o.items.push({ x, w, h: hh, cols, rows, wins, ch: r() < .4, lit: r() < .45 });
          x += w + S.u * r() * (k === 'roofs' ? 4 : 6);
        }
      } else if (k === 'hills') {
        const a = r() * TAU, b = r() * TAU, d = r() * TAU, n = Math.ceil(P / o.step) + 1;
        for (let j = 0; j < n; j++) {
          const q = TAU * j * o.step / P;
          o.items.push(S.H * y - S.H * h * (.6 * Math.sin(q + a) + .3 * Math.sin(q * 3 + b) + .1 * Math.sin(q * 7 + d)));
        }
      } else if (k === 'clouds') {
        for (let j = 0; j < 7; j++) o.items.push({ x: r() * P, y: S.H * (y + (r() - .5) * h * 1.6), s: S.u * (30 + r() * 50) });
      }
      return o;
    });
  }

  function drawLayer(c, S, o) {
    const { W, H, u } = S, off = (S.t * o.sp * u * 10) % o.P;
    for (let pass = 0; pass < 2; pass++) {
      const ox = -off + pass * o.P;
      if (ox > W || ox + o.P < 0) continue;
      if (o.k === 'hills') {
        c.fillStyle = o.c; c.beginPath(); c.moveTo(ox, H);
        for (let i = 0; i < o.items.length; i++) c.lineTo(ox + i * o.step, o.items[i]);
        c.lineTo(ox + o.P, H); c.closePath(); c.fill();
      } else if (o.k === 'city' || o.k === 'works') {
        const base = H * o.y;
        o.items.forEach(b => {
          const x = ox + b.x; if (x > W || x + b.w < 0) return;
          c.fillStyle = o.c; c.fillRect(x, base - b.h, b.w, H - base + b.h);
          if (o.k === 'works' && b.ch) { c.fillRect(x + b.w * .3, base - b.h - u * 26, b.w * .32, u * 28); c.fillRect(x + b.w * .24, base - b.h - u * 28, b.w * .44, u * 4); }
          if (o.k === 'city') {
            if (b.ch) { c.fillRect(x + b.w * .5 - u, base - b.h - u * 14, u * 2, u * 14); }
            const cw = b.w / b.cols, rh = b.h / b.rows;
            b.wins.forEach(w => {
              c.globalAlpha = .25 + .6 * Math.max(0, Math.sin(S.t * (.6 + w[2]) + w[2] * 40));
              c.fillStyle = S.sc.acc; c.fillRect(x + (w[0] + .25) * cw, base - b.h + (w[1] + .25) * rh, cw * .5, rh * .5);
            });
            c.globalAlpha = 1;
          }
        });
      } else if (o.k === 'roofs') {
        const base = H * o.y;
        o.items.forEach(b => {
          const x = ox + b.x; if (x > W || x + b.w < 0) return;
          c.fillStyle = o.c; c.fillRect(x, base - b.h * .6, b.w, H - base + b.h * .6);
          c.beginPath(); c.moveTo(x - u * 2, base - b.h * .6); c.lineTo(x + b.w / 2, base - b.h); c.lineTo(x + b.w + u * 2, base - b.h * .6); c.closePath(); c.fill();
          if (b.lit) { c.fillStyle = rgba(S.sc.acc, .75); c.fillRect(x + b.w * .35, base - b.h * .45, b.w * .26, b.h * .2); }
        });
      } else if (o.k === 'clouds') {
        c.fillStyle = rgba(o.c, .85);
        o.items.forEach(b => {
          const x = ox + b.x; if (x > W + b.s * 2 || x < -b.s * 2) return;
          [[0, 0, 1], [.7, .1, .8], [-.7, .15, .75], [.2, -.25, .7]].forEach(q => { c.beginPath(); c.ellipse(x + q[0] * b.s, b.y + q[1] * b.s * .5, b.s * q[2], b.s * .42 * q[2], 0, 0, TAU); c.fill(); });
        });
      }
    }
  }

  function drawSea(c, S, o) {
    const { W, H, u } = S, y = H * o.y, sc = S.sc;
    const g = c.createLinearGradient(0, y, 0, H); g.addColorStop(0, rgba(sc.sky[2], .9)); g.addColorStop(1, o.c);
    c.fillStyle = g; c.fillRect(0, y, W, H - y);
    if (sc.orb) {
      const rx = sc.orb[0] * W, gg = c.createLinearGradient(0, y, 0, H); gg.addColorStop(0, rgba(sc.orb[3], .55)); gg.addColorStop(1, rgba(sc.orb[3], 0));
      c.fillStyle = gg; c.beginPath(); c.moveTo(rx - u * 10, y); c.lineTo(rx + u * 10, y); c.lineTo(rx + u * 50 + Math.sin(S.t) * u * 6, H); c.lineTo(rx - u * 50, H); c.fill();
    }
    c.strokeStyle = rgba(sc.acc, .22); c.lineWidth = Math.max(1, u * .8);
    for (let i = 1; i < 8; i++) { const yy = y + (H - y) * i * i / 64; c.beginPath(); for (let x = 0; x <= W; x += 14 * u) c.lineTo(x, yy + Math.sin(x / (30 * u) + S.t * (.8 + i * .1) + i) * u * (1 + i * .4)); c.stroke(); }
    // reflexo de estrelas
    for (let i = 0; i < 24; i++) { const sx = (hash('s' + i) % 1000) / 1000 * W, sy = y + (hash('t' + i) % 1000) / 1000 * (H - y); c.globalAlpha = .25 + .4 * Math.abs(Math.sin(S.t + i)); c.fillStyle = '#fff'; c.fillRect(sx, sy, u * 1.4, u * .8); }
    c.globalAlpha = 1;
  }

  function drawRoad(c, S, o) {
    const { W, H, u } = S, hy = H * o.y, vx = W * .5;
    c.fillStyle = o.c; c.beginPath(); c.moveTo(vx - W * .02, hy); c.lineTo(vx + W * .02, hy); c.lineTo(W * 1.25, H); c.lineTo(-W * .25, H); c.closePath(); c.fill();
    c.strokeStyle = rgba(S.sc.acc, .35); c.lineWidth = Math.max(1, u * 1.2);
    c.beginPath(); c.moveTo(vx - W * .02, hy); c.lineTo(-W * .25, H); c.moveTo(vx + W * .02, hy); c.lineTo(W * 1.25, H); c.stroke();
    for (let i = 0; i < 9; i++) {
      const z = ((i + S.t * o.sp * .9) % 9) / 9, q = z * z, y = hy + (H - hy) * q, w = u * (1 + 14 * q), h = u * (2 + 26 * q);
      c.fillStyle = rgba(S.sc.acc, .55); c.fillRect(vx - w / 2, y, w, h);
    }
  }

  /* ---------------- objetos (props) ---------------- */
  function gearPath(c, r, n) {
    c.beginPath();
    for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, rr = i % 2 ? r * .82 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    c.closePath();
  }
  function person(c, x, y, s, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y - s * 1.7, s * .32, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x - s * .38, y); c.lineTo(x - s * .22, y - s * 1.35); c.lineTo(x + s * .22, y - s * 1.35); c.lineTo(x + s * .38, y); c.closePath(); c.fill(); }

  const PROPS = {
    stripe(c, S, p) { const { W, H } = S, y = H * p[1], th = H * p[2], x = ((S.t * .04 + (p[3] || .5)) % 1.7 - .35) * W;
      const g = c.createLinearGradient(x - W * .4, 0, x + W * .4, 0); g.addColorStop(0, rgba(p[4], 0)); g.addColorStop(.5, rgba(p[4], .55)); g.addColorStop(1, rgba(p[4], 0));
      c.fillStyle = g; for (let k = 0; k < 6; k++) { c.globalAlpha = .2; c.fillRect(x - W * .4, y - th * k * .22, W * .8, th * (1 + k * .44)); } c.globalAlpha = 1;
      const g2 = c.createLinearGradient(0, y - th * 2, 0, y + th * 3); g2.addColorStop(0, rgba(p[4], 0)); g2.addColorStop(.5, rgba(p[4], .16)); g2.addColorStop(1, rgba(p[4], 0));
      c.fillStyle = g2; c.fillRect(0, y - th * 2, W, th * 5); },
    search(c, S, p) { const { W, H } = S, x = p[1] * W, y = p[2] * H, a = Math.sin(S.t * .7 + p[1] * 9) * .5, L = H * p[3];
      const g = c.createLinearGradient(x, y, x + Math.sin(a - Math.PI / 2 * 0) * L, y - L); g.addColorStop(0, rgba(p[4], .5)); g.addColorStop(1, rgba(p[4], 0));
      c.fillStyle = g; c.beginPath(); c.moveTo(x - S.u * 3, y); c.lineTo(x + S.u * 3, y); c.lineTo(x + Math.sin(a) * L + L * .16, y - L); c.lineTo(x + Math.sin(a) * L - L * .16, y - L); c.fill(); },
    rings(c, S, p) { const x = p[1] * S.W, y = p[2] * S.H, R0 = p[3] * S.H; c.lineWidth = Math.max(1, S.u * 1.5);
      for (let i = 0; i < 4; i++) { const q = ((S.t * .12 + i / 4) % 1); c.strokeStyle = rgba(p[4], (1 - q) * .55); c.beginPath(); c.ellipse(x, y, R0 * q, R0 * q * .32, 0, 0, TAU); c.stroke(); } },
    door(c, S, p) { const x = p[1] * S.W, y = p[2] * S.H, h = p[3] * S.H, w = h * .5, fl = .9 + .1 * Math.sin(S.t * 3);
      const g = c.createLinearGradient(x, y, x + w * 3, y + h * .3); g.addColorStop(0, rgba(p[4], .45 * fl)); g.addColorStop(1, rgba(p[4], 0));
      c.fillStyle = g; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w * 4, y + h * .35); c.lineTo(x + w * 4, y + h * .05); c.lineTo(x, y - h); c.closePath(); c.fill();
      c.fillStyle = rgba(p[4], .95 * fl); c.fillRect(x - w / 2, y - h, w, h); },
    house(c, S, p) { const x = p[1] * S.W, y = p[2] * S.H, h = p[3] * S.H, w = h * 1.3;
      c.fillStyle = '#04070a'; c.fillRect(x - w / 2, y - h * .6, w, h * .6); c.beginPath(); c.moveTo(x - w * .6, y - h * .6); c.lineTo(x, y - h); c.lineTo(x + w * .6, y - h * .6); c.closePath(); c.fill();
      c.fillStyle = rgba(p[4], .8 + .15 * Math.sin(S.t * 2)); c.fillRect(x - w * .12, y - h * .42, w * .24, h * .22); },
    lamp(c, S, p) { const x = p[1] * S.W, y = p[2] * S.H, h = p[3] * S.H, fl = .88 + .12 * Math.sin(S.t * 5 + x);
      const g = c.createRadialGradient(x, y - h, 0, x, y - h * .4, h * 1.1); g.addColorStop(0, rgba(p[4], .5 * fl)); g.addColorStop(1, rgba(p[4], 0));
      c.fillStyle = g; c.beginPath(); c.moveTo(x - S.u * 4, y - h); c.lineTo(x + S.u * 4, y - h); c.lineTo(x + h * .55, y); c.lineTo(x - h * .55, y); c.fill();
      c.fillStyle = '#05080a'; c.fillRect(x - S.u * 1.5, y - h, S.u * 3, h); c.fillRect(x - S.u * 6, y - h - S.u * 4, S.u * 12, S.u * 5);
      c.fillStyle = rgba(p[4], fl); c.fillRect(x - S.u * 4, y - h + S.u, S.u * 8, S.u * 3); },
    clock(c, S, p) { const x = p[1] * S.W, y = p[2] * S.H, r = p[3] * S.H;
      c.fillStyle = 'rgba(20,14,8,.78)'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = p[4]; c.lineWidth = Math.max(2, r * .08); c.stroke();
      for (let i = 0; i < 12; i++) { const a = i * TAU / 12; c.beginPath(); c.moveTo(x + Math.cos(a) * r * .84, y + Math.sin(a) * r * .84); c.lineTo(x + Math.cos(a) * r * .94, y + Math.sin(a) * r * .94); c.stroke(); }
      c.lineWidth = Math.max(1.5, r * .05); [[S.t * .02, .5], [S.t * .25, .78]].forEach(q => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(q[0]) * r * q[1], y - Math.cos(q[0]) * r * q[1]); c.stroke(); }); },
    gear(c, S, p) { const r = p[3] * S.H, x = p[1] * S.W, y = p[2] * S.H;
      c.save(); c.translate(x, y); c.rotate(S.t * .35 * (p[5] || 1)); gearPath(c, r, Math.max(8, r / S.u / 2.2 | 0));
      c.fillStyle = rgba(p[4], .85); c.fill(); c.lineWidth = Math.max(1, r * .04); c.strokeStyle = 'rgba(0,0,0,.35)'; c.stroke();
      c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.arc(0, 0, r * .3, 0, TAU); c.fill();
      c.strokeStyle = rgba(p[4], .9); c.beginPath(); for (let i = 0; i < 3; i++) { c.moveTo(0, 0); c.lineTo(Math.cos(i * TAU / 3) * r * .7, Math.sin(i * TAU / 3) * r * .7); } c.stroke(); c.restore(); },
    airship(c, S, p) { const r = p[3] * S.H, x = ((S.t * p[5] + (p[2] * 3)) % 1.5 - .25) * S.W, y = p[2] * S.H + Math.sin(S.t * .6 + p[2] * 9) * S.u * 4;
      c.fillStyle = p[4]; c.beginPath(); c.ellipse(x, y, r * 1.6, r * .6, 0, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,220,160,.22)'; c.beginPath(); c.ellipse(x - r * .3, y - r * .2, r * 1.1, r * .22, 0, 0, TAU); c.fill();
      c.fillStyle = '#1c130c'; c.fillRect(x - r * .5, y + r * .78, r, r * .22); c.beginPath(); c.moveTo(x - r * 1.5, y); c.lineTo(x - r * 2.1, y - r * .5); c.lineTo(x - r * 1.3, y - r * .3); c.fill();
      c.strokeStyle = 'rgba(28,19,12,.8)'; c.lineWidth = Math.max(1, S.u * .7); c.beginPath(); c.moveTo(x - r * .4, y + r * .55); c.lineTo(x - r * .4, y + r * .78); c.moveTo(x + r * .4, y + r * .55); c.lineTo(x + r * .4, y + r * .78); c.stroke(); },
    ferris(c, S, p) { const x = p[1] * S.W, y = p[2] * S.H, r = p[3] * S.H, a0 = S.t * .15;
      c.strokeStyle = rgba(p[4], .9); c.lineWidth = Math.max(1.5, S.u * 1.6); c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.beginPath();
      for (let i = 0; i < 8; i++) { const a = a0 + i * TAU / 8; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.stroke();
      for (let i = 0; i < 8; i++) { const a = a0 + i * TAU / 8; c.fillStyle = rgba(p[4], .95); c.beginPath(); c.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, S.u * 4, 0, TAU); c.fill(); }
      c.strokeStyle = 'rgba(0,0,0,.6)'; c.beginPath(); c.moveTo(x, y); c.lineTo(x - r * .5, S.H); c.moveTo(x, y); c.lineTo(x + r * .5, S.H); c.stroke(); },
    tree(c, S, p) { const x = p[1] * S.W, y = p[2] * S.H, h = p[3] * S.H; c.fillStyle = p[4];
      c.beginPath(); c.moveTo(x - h * .05, y); c.lineTo(x - h * .02, y - h * .55); c.lineTo(x + h * .02, y - h * .55); c.lineTo(x + h * .06, y); c.fill();
      const r = rng(S.seed);
      for (let i = 0; i < 9; i++) { const a = r() * TAU, d = r() * h * .3, sw = Math.sin(S.t * .5 + i) * S.u * 1.5; c.beginPath(); c.arc(x + Math.cos(a) * d + sw, y - h * .72 + Math.sin(a) * d * .6, h * (.14 + r() * .1), 0, TAU); c.fill(); } },

    dvd(c, S, p) { const w = S.W * .17, h = w * .46, mx = Math.max(1, S.W - w), my = Math.max(1, S.H * .7 - h);
      const f = (v, m) => { const q = v % (2 * m); return q < m ? q : 2 * m - q; };
      const a = S.t * S.W * .07 + S.W * .1, b = S.t * S.W * .045 + S.H * .1;
      const x = f(a, mx), y = f(b, my) + S.H * .08, hit = Math.floor(a / mx) + Math.floor(b / my);
      const col = [p[4], '#ff9a3a', '#7fe8ff', '#ff5a8a', '#a8ff8a'][Math.abs(hit) % 5];
      c.fillStyle = 'rgba(6,8,16,.55)'; c.fillRect(x - S.u * 3, y - S.u * 3, w + S.u * 6, h + S.u * 6);
      c.strokeStyle = col; c.lineWidth = Math.max(1.5, S.u * 1.6); c.strokeRect(x, y, w, h);
      c.fillStyle = col; c.font = `800 ${h * .62}px Georgia, serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('DVD', x + w / 2, y + h / 2); },
    torii(c, S, p) { const x = p[1] * S.W, y = p[2] * S.H, h = p[3] * S.H, w = h * 1.1, t = h * .07; c.fillStyle = p[4];
      c.fillRect(x - w * .38 - t / 2, y - h, t, h); c.fillRect(x + w * .38 - t / 2, y - h, t, h);
      c.beginPath(); c.moveTo(x - w * .62, y - h); c.quadraticCurveTo(x, y - h * 1.12, x + w * .62, y - h); c.lineTo(x + w * .56, y - h * .9); c.quadraticCurveTo(x, y - h, x - w * .56, y - h * .9); c.closePath(); c.fill();
      c.fillRect(x - w * .46, y - h * .78, w * .92, t * .8); },
    skel(c, S, p) { const x = p[1] * S.W, y = p[2] * S.H, s = p[3] * S.H; person(c, x, y, s, '#07080f');
      c.strokeStyle = p[4]; c.lineWidth = Math.max(1, s * .05); c.lineCap = 'round';
      c.beginPath(); c.moveTo(x, y - s * 1.35); c.lineTo(x, y - s * .5);
      c.moveTo(x - s * .22, y - s * 1.3); c.lineTo(x - s * .45, y - s * .55); c.moveTo(x + s * .22, y - s * 1.3); c.lineTo(x + s * .45, y - s * .55);
      c.moveTo(x - s * .12, y - s * .5); c.lineTo(x - s * .18, y); c.moveTo(x + s * .12, y - s * .5); c.lineTo(x + s * .18, y); c.stroke();
      for (let i = 0; i < 4; i++) { const yy = y - s * (1.2 - i * .17), r = s * (.2 - i * .02); c.beginPath(); c.moveTo(x - r, yy); c.lineTo(x + r, yy); c.stroke(); }
      c.fillStyle = p[4]; c.beginPath(); c.arc(x, y - s * 1.7, s * .3, 0, TAU); c.fill();
      c.fillStyle = '#07080f'; c.beginPath(); c.arc(x - s * .11, y - s * 1.72, s * .07, 0, TAU); c.arc(x + s * .11, y - s * 1.72, s * .07, 0, TAU); c.fill(); c.lineCap = 'butt'; },
    satellite(c, S, p) { const q = (S.t * p[5] + p[1]) % 1.3, x = (q - .15) * S.W, y = (p[2] - .05 * Math.sin(q * 2)) * S.H, s = p[3] * S.H;
      c.strokeStyle = rgba(p[4], .25); c.lineWidth = Math.max(1, S.u); c.beginPath(); c.moveTo(x - S.W * .12, y + S.H * .015); c.lineTo(x, y); c.stroke();
      c.fillStyle = '#cfd8e8'; c.fillRect(x - s * .5, y - s * .3, s, s * .6);
      c.fillStyle = rgba(p[4], .9); c.fillRect(x - s * 1.6, y - s * .2, s * .9, s * .4); c.fillRect(x + s * .7, y - s * .2, s * .9, s * .4);
      if (Math.sin(S.t * 4) > .3) { c.fillStyle = '#ff4a4a'; c.shadowColor = '#ff4a4a'; c.shadowBlur = S.u * 8; c.beginPath(); c.arc(x, y - s * .4, S.u * 2, 0, TAU); c.fill(); } },
    pulse(c, S, p) { const y = p[2] * S.H, A = p[3] * S.H, per = S.W * .28; c.strokeStyle = rgba(p[4], .85); c.lineWidth = Math.max(1.5, S.u * 1.8); c.shadowColor = p[4]; c.shadowBlur = S.u * 8; c.beginPath();
      for (let x = 0; x <= S.W; x += 3) { const ph = ((x + S.t * S.W * .12) % per) / per; let v = 0;
        if (ph > .30 && ph < .36) v = -.18 * Math.sin((ph - .30) / .06 * Math.PI); else if (ph > .40 && ph < .43) v = .25; else if (ph > .43 && ph < .47) v = -1; else if (ph > .47 && ph < .50) v = .45; else if (ph > .58 && ph < .70) v = -.22 * Math.sin((ph - .58) / .12 * Math.PI);
        c.lineTo(x, y + v * A); } c.stroke(); },
    earth(c, S, p) { const x = p[1] * S.W, y = p[2] * S.H, r = p[3] * S.H;
      c.save(); c.shadowColor = p[4]; c.shadowBlur = S.u * 26; c.strokeStyle = rgba(p[4], .9); c.lineWidth = S.u * 5; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.restore();
      c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip();
      const g = c.createLinearGradient(0, y, 0, y + r); g.addColorStop(0, '#06102a'); g.addColorStop(.55, '#1a2c52'); g.addColorStop(1, '#cfe4ff');
      c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
      const q = rng(7);
      for (let i = 0; i < 46; i++) {
        const bx = x - r + ((q() * 2 * r + S.t * S.u * 1.5) % (2 * r)), by = y + r * (.3 + q() * .7), w = r * (.08 + q() * .22);
        c.fillStyle = rgba(q() < .25 ? '#f0d8a0' : '#ffffff', .12 + q() * .3); c.beginPath(); c.ellipse(bx, by, w, w * .22, 0, 0, TAU); c.fill();
      }
      const sh = c.createRadialGradient(x, y + r * .95, 0, x, y + r * .95, r * .6); sh.addColorStop(0, 'rgba(255,255,255,.55)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = sh; c.fillRect(x - r, y, r * 2, r * 2); c.restore(); },
    duo(c, S, p) { const x = p[1] * S.W, y = p[2] * S.H, s = p[3] * S.H, gap = s * 1.05;
      const arms = (cx, col) => { c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = s * .17;
        [-1, 1].forEach(d => { c.beginPath(); c.moveTo(cx + d * s * .4, y - s * .95); c.lineTo(cx + d * s * .72, y - s * .08); c.stroke(); c.fillStyle = '#d9a98c'; c.beginPath(); c.arc(cx + d * s * .74, y - s * .03, s * .08, 0, TAU); c.fill(); }); c.lineCap = 'butt'; };
      const torso = (cx, col, shade) => { c.fillStyle = col; c.beginPath(); c.moveTo(cx - s * .5, y); c.lineTo(cx - s * .42, y - s * 1.0); c.quadraticCurveTo(cx, y - s * 1.3, cx + s * .42, y - s * 1.0); c.lineTo(cx + s * .5, y); c.closePath(); c.fill();
        c.fillStyle = shade; c.beginPath(); c.moveTo(cx - s * .5, y); c.lineTo(cx - s * .46, y - s * .5); c.lineTo(cx + s * .46, y - s * .5); c.lineTo(cx + s * .5, y); c.closePath(); c.fill(); };
      /* David: jaqueta amarela, cabelo cinza espetado */
      const dx = x - gap; arms(dx, '#e6e02a'); torso(dx, '#e6e02a', '#7f9a1c');
      c.fillStyle = '#f4f08a'; c.beginPath(); c.ellipse(dx, y - s * 1.12, s * .46, s * .17, 0, 0, TAU); c.fill();
      c.fillStyle = '#c9a08a'; c.beginPath(); c.arc(dx, y - s * 1.5, s * .27, 0, TAU); c.fill();
      c.fillStyle = '#5a5a66'; c.beginPath(); c.moveTo(dx - s * .3, y - s * 1.5); for (let k = 0; k < 5; k++) { c.lineTo(dx - s * .3 + k * s * .15 + s * .04, y - s * (1.95 - (k % 2) * .12)); c.lineTo(dx - s * .3 + (k + 1) * s * .15, y - s * 1.62); } c.lineTo(dx + s * .3, y - s * 1.45); c.fill();
      /* Lucy: cabelo branco, traje azul e branco */
      const lx = x + gap; arms(lx, '#f4f6ff'); torso(lx, '#4a3fb0', '#2d2a86');
      c.fillStyle = '#f4f6ff'; c.beginPath(); c.moveTo(lx - s * .5, y - s * .55); c.lineTo(lx - s * .42, y - s * 1.0); c.quadraticCurveTo(lx, y - s * 1.3, lx + s * .42, y - s * 1.0); c.lineTo(lx + s * .5, y - s * .55); c.lineTo(lx + s * .3, y - s * .75); c.lineTo(lx - s * .3, y - s * .75); c.closePath(); c.fill();
      c.fillStyle = '#6a3fc8'; c.fillRect(lx - s * .07, y - s * 1.25, s * .14, s * .7);
      c.fillStyle = '#e8ecff'; c.beginPath(); c.arc(lx, y - s * 1.52, s * .31, 0, TAU); c.fill(); c.fillRect(lx - s * .31, y - s * 1.52, s * .62, s * .26);
      c.fillStyle = '#8a3fd0'; c.beginPath(); c.ellipse(lx, y - s * 1.34, s * .1, s * .14, 0, 0, TAU); c.fill(); },
    figs(c, S, p) { const x = p[1] * S.W, y = p[2] * S.H, s = p[3] * S.H, n = p[5] || 2; for (let i = 0; i < n; i++) person(c, x + (i - (n - 1) / 2) * s * 1.1, y, s * (1 - i * .04), p[4]); },
    waltz(c, S, p) { const x = p[1] * S.W, y = p[2] * S.H, s = p[3] * S.H;
      const g = c.createLinearGradient(x, 0, x, y); g.addColorStop(0, rgba(p[4], .0)); g.addColorStop(1, rgba(p[4], .3));
      c.fillStyle = g; c.beginPath(); c.moveTo(x - S.u * 6, 0); c.lineTo(x + S.u * 6, 0); c.lineTo(x + s * 1.7, y); c.lineTo(x - s * 1.7, y); c.fill();
      c.fillStyle = rgba(p[4], .12); c.beginPath(); c.ellipse(x, y, s * 1.7, s * .35, 0, 0, TAU); c.fill();
      for (let i = 0; i < 2; i++) { const a = S.t * .6 + i * Math.PI, px = x + Math.cos(a) * s * .55, py = y + Math.sin(a) * s * .16;
        c.fillStyle = i ? '#05030a' : '#0c0816'; person(c, px, py, s * .75, i ? '#05030a' : p[4]); } },
    swing(c, S, p) { const x = p[1] * S.W, g = p[2] * S.H, h = p[3] * S.H, top = g - h, L = h * .78, th = .42 * Math.sin(S.t * .9), sx = x + Math.sin(th) * L, sy = top + Math.cos(th) * L, hw = h * .38;
      c.strokeStyle = 'rgba(70,50,80,.85)'; c.lineWidth = Math.max(2, S.u * 2.2); c.beginPath(); c.moveTo(x - hw, g); c.lineTo(x - hw * .35, top); c.lineTo(x + hw * .35, top); c.lineTo(x + hw, g); c.moveTo(x - hw * .35, top); c.lineTo(x + hw * .35, top); c.stroke();
      c.lineWidth = Math.max(1, S.u * 1); c.beginPath(); c.moveTo(x - hw * .35 + hw * .1, top); c.lineTo(sx - hw * .1, sy); c.moveTo(x + hw * .35 - hw * .1, top); c.lineTo(sx + hw * .1, sy); c.stroke();
      c.fillStyle = '#5a3a4a'; c.fillRect(sx - hw * .16, sy, hw * .32, S.u * 3);
      c.save(); c.translate(sx, sy); c.rotate(th * .6); c.fillStyle = p[4]; c.beginPath(); c.moveTo(-hw * .2, 0); c.lineTo(-hw * .3, -hw * .25); c.lineTo(hw * .3, -hw * .25); c.lineTo(hw * .2, 0); c.fill();
      c.fillStyle = '#f2d6c4'; c.fillRect(-hw * .09, -hw * .62, hw * .18, hw * .38); c.beginPath(); c.arc(0, -hw * .72, hw * .13, 0, TAU); c.fill();
      c.fillStyle = '#3a2a2a'; c.beginPath(); c.arc(0, -hw * .76, hw * .14, Math.PI, TAU); c.fill(); c.restore(); },
    scope(c, S, p) { const x = p[1] * S.W, y = p[2] * S.H, L = p[3] * S.H, a = -.9 + Math.sin(S.t * .15) * .08;
      c.strokeStyle = '#2a1c10'; c.lineWidth = Math.max(2, S.u * 2); c.beginPath(); c.moveTo(x - L * .25, y); c.lineTo(x, y - L * .35); c.lineTo(x + L * .25, y); c.stroke();
      c.save(); c.translate(x, y - L * .35); c.rotate(a); c.fillStyle = p[4]; c.fillRect(-L * .1, -S.u * 4, L * 1.1, S.u * 8); c.fillStyle = '#2a1c10'; c.fillRect(L * .95, -S.u * 5, S.u * 4, S.u * 10); c.restore(); },
    tower(c, S, p) { const x = p[1] * S.W, y = p[2] * S.H, h = p[3] * S.H, w = h * .09, pulse = .55 + .45 * Math.sin(S.t * 2.4);
      c.fillStyle = '#05030a'; c.fillRect(x - w / 2, y - h, w, h); c.fillRect(x - w, y - h * .55, w * 2, h * .55);
      c.fillStyle = rgba(p[4], pulse); c.shadowColor = p[4]; c.shadowBlur = S.u * 14; c.beginPath(); c.arc(x, y - h - S.u * 3, S.u * 4, 0, TAU); c.fill(); c.shadowBlur = 0;
      c.fillRect(x - w * .8, y - h * .55, w * 1.6, S.u * 2); },
    trail(c, S, p) { const y = p[2] * S.H, s = p[3] * S.H, x = ((S.t * .3) % 1.3 - .15) * S.W;
      for (let i = 7; i >= 1; i--) { c.globalAlpha = .5 / i; person(c, x - i * s * 1.2, y, s, i % 2 ? p[4] : '#00e5ff'); }
      c.globalAlpha = 1; person(c, x, y, s, '#05030a'); c.strokeStyle = rgba(p[4], .8); c.lineWidth = Math.max(1, S.u); c.strokeRect(x - s * .38, y - s * 1.35, s * .76, s * 1.35); },
    kite(c, S, p) { const { W, H } = S, s = p[3] * H, x = p[1] * W, y = p[2] * H, sway = Math.sin(S.t * .8 + p[1] * 7) * .18;
      c.save(); c.translate(x, y); c.rotate(sway);
      c.fillStyle = p[4];
      c.beginPath(); c.moveTo(0, -s); c.lineTo(s * .72, 0); c.lineTo(0, s * 1.05); c.lineTo(-s * .72, 0); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,255,255,.45)';
      c.beginPath(); c.moveTo(0, -s); c.lineTo(s * .72, 0); c.lineTo(0, 0); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = Math.max(1, s * .05);
      c.beginPath(); c.moveTo(0, -s); c.lineTo(0, s * 1.05); c.moveTo(-s * .72, 0); c.lineTo(s * .72, 0); c.stroke();
      c.strokeStyle = rgba(p[4], .85); c.lineWidth = Math.max(1, s * .05); c.lineCap = 'round';
      c.beginPath(); c.moveTo(0, s * 1.05);
      for (let i = 1; i <= 4; i++) c.lineTo(Math.sin(S.t * 1.2 + i) * s * .3, s * (1.05 + i * .45));
      c.stroke(); c.lineCap = 'butt'; c.restore(); },
    balloon(c, S, p) { const { W, H } = S, r = p[3] * H;
      const x = p[1] * W + Math.sin(S.t * .5 + p[1] * 9) * S.u * 6, y = p[2] * H + Math.sin(S.t * .7 + p[1] * 5) * S.u * 8;
      c.fillStyle = p[4];
      c.beginPath(); c.ellipse(x, y, r * .82, r, 0, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,255,255,.28)';
      c.beginPath(); c.ellipse(x - r * .3, y - r * .25, r * .3, r * .45, -.4, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(60,40,30,.7)'; c.lineWidth = Math.max(1, S.u);
      c.beginPath(); c.moveTo(x - r * .3, y + r * .95); c.lineTo(x - r * .18, y + r * 1.5);
      c.moveTo(x + r * .3, y + r * .95); c.lineTo(x + r * .18, y + r * 1.5); c.stroke();
      c.fillStyle = '#8a5a3a'; c.fillRect(x - r * .24, y + r * 1.5, r * .48, r * .3); },
    cup(c, S, p) { const { W, H } = S, s = p[3] * H, x = p[1] * W, y = p[2] * H;
      c.fillStyle = 'rgba(90,60,40,.14)'; c.beginPath(); c.ellipse(x, y + s * .05, s * .95, s * .16, 0, 0, TAU); c.fill();
      c.fillStyle = p[4];
      c.beginPath(); c.moveTo(x - s * .6, y - s); c.lineTo(x + s * .6, y - s); c.lineTo(x + s * .45, y); c.lineTo(x - s * .45, y); c.closePath(); c.fill();
      c.strokeStyle = p[4]; c.lineWidth = Math.max(1.5, s * .16);
      c.beginPath(); c.arc(x + s * .72, y - s * .55, s * .3, -Math.PI * .4, Math.PI * .45); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(x, y - s, s * .6, s * .14, 0, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = Math.max(1, s * .08); c.lineCap = 'round';
      for (let i = -1; i <= 1; i++) {
        c.globalAlpha = .55 - Math.abs(i) * .14; c.beginPath();
        for (let k = 0; k <= 8; k++) { const t = k / 8, yy = y - s * (1.15 + t * 1.1), xx = x + i * s * .3 + Math.sin(S.t * 1.6 + i + t * 5) * s * .16 * t; k ? c.lineTo(xx, yy) : c.moveTo(xx, yy); }
        c.stroke();
      }
      c.globalAlpha = 1; c.lineCap = 'butt'; }
  };
  const BACK = new Set(['stripe', 'search', 'rings', 'waltz', 'earth']);

  /* ---------------- imagem de fundo (cenas com img) ---------------- */
  const IMGS = {};
  function getImg(src) {
    if (!IMGS[src]) {
      const im = new Image();
      im.onload = () => { try { heroStage && heroStage.once(); bgStage && bgStage.once(); } catch (e) {} };
      im.src = src; IMGS[src] = im;
    }
    return IMGS[src];
  }
  /* cobre o palco inteiro, com zoom e deslize bem lentos; fy = foco vertical (0 topo · 1 base) */
  function drawCover(c, S, im, fy, sc) {
    const W = S.W, H = S.H, sw = sc && sc.swing;
    /* respiração: zoom in e zoom out suaves; br = [quanto amplia (0,07 = 7%), segundos por ciclo] */
    const br = (sc && sc.breath) || [.07, 16];
    const k = Math.max(W / im.naturalWidth, H / im.naturalHeight) * ((sc && sc.zoom) || 1) * (1 + br[0] * (.5 - .5 * Math.cos(S.t * TAU / br[1])));
    const w = im.naturalWidth * k, h = im.naturalHeight * k;
    const x = (W - w) / 2 + (sw ? 0 : ((w - W) / 2) * .8 * Math.sin(S.t * .1)), y = (H - h) * (fy == null ? .5 : fy);
    if (sw) {
      /* balanço: a foto inteira oscila como um pêndulo preso num ponto lá no alto (pivô em fração da imagem) */
      const a = sw[2] * Math.sin(S.t * TAU / sw[3]) * Math.PI / 180, px = x + sw[0] * w, py = y + sw[1] * h;
      c.save(); c.translate(px, py); c.rotate(a); c.translate(-px, -py); c.drawImage(im, x, y, w, h); c.restore();
    } else c.drawImage(im, x, y, w, h);
  }

  /* ---------------- palco (canvas) ---------------- */
  class Stage {
    constructor(canvas, q, fps) {
      this.c = canvas; this.x = canvas.getContext('2d'); this.q = q; this.fps = fps || 60; this.t = 0; this.sc = null; this.fade = 0; this.last = 0; this.on = false; this.vis = true;
      this.snap = document.createElement('canvas'); this.W = 2; this.H = 2; this.u = 1; this.P = [];
      this.loop = this.loop.bind(this);
    }
    resize() {
      const r = this.c.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 1.5) * this.q;
      const W = Math.max(2, Math.round(r.width * d)), H = Math.max(2, Math.round(r.height * d));
      if (W === this.W && H === this.H && this.c.width === W) return;
      this.c.width = W; this.c.height = H; this.W = W; this.H = H; this.u = H / 360;
      if (this.sc) { buildLayers(this); this.spawn(); }
      this.once();
    }
    set(sc, id) {
      if (this.c.width > 4 && this.sc && !reduce()) { this.snap.width = this.c.width; this.snap.height = this.c.height; this.snap.getContext('2d').drawImage(this.c, 0, 0); this.fade = 1; }
      this.sc = sc; this.seed = hash(id); this.t = 0; buildLayers(this); this.spawn(); this.once();
    }
    spawn() {
      this.P = [];
      (this.sc.fx || []).forEach(f => { const k = FX[f[0]]; if (!k) return; const arr = []; for (let i = 0; i < f[1]; i++) { const p = {}; k.init(p, this, true); arr.push(p); } this.P.push({ k, arr, col: f[2] }); });
    }
    start() { if (this.on) return; this.on = true; this.last = performance.now(); requestAnimationFrame(this.loop); }
    stop() { this.on = false; }
    once() { if (this.sc && this.W > 4) this.draw(0); }
    loop(now) {
      if (!this.on) return;
      requestAnimationFrame(this.loop);
      if (document.hidden || !this.vis || reduce()) { this.last = now; return; }
      const gap = 1000 / this.fps; if (now - this.last < gap - 2) return;
      const dt = Math.min(.05, (now - this.last) / 1000); this.last = now; this.draw(dt);
    }
    draw(dt) {
      const c = this.x, S = this, sc = this.sc, W = this.W, H = this.H; if (!sc) return;
      S.t += dt;
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, sc.sky[0]); g.addColorStop(.55, sc.sky[1]); g.addColorStop(1, sc.sky[2]);
      c.globalAlpha = 1; c.fillStyle = g; c.fillRect(0, 0, W, H);
      const bi = sc.img ? getImg(sc.img) : null, hasImg = !!(bi && bi.complete && bi.naturalWidth);
      const pr = hasImg ? [] : (sc.props || []), ly = hasImg ? [] : (sc.layers || []);
      if (hasImg) drawCover(c, S, bi, sc.fy, sc);
      else this.P.filter(p => p.k === FX.stars).forEach(p => this.parts(c, p, dt));
      if (sc.orb && !hasImg) {
        const o = sc.orb, y = (o[1] - (sc.rise ? .1 * (.5 - .5 * Math.cos(S.t * .12)) : 0)) * H, r = o[2] * H, x = o[0] * W;
        const gl = c.createRadialGradient(x, y, r * .3, x, y, r * 5); gl.addColorStop(0, rgba(o[3], .38)); gl.addColorStop(1, rgba(o[3], 0));
        c.fillStyle = gl; c.fillRect(x - r * 5, y - r * 5, r * 10, r * 10);
        c.fillStyle = o[3]; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
        if (o[4] === 'moon') { c.fillStyle = 'rgba(0,0,30,.1)'; [[-.3, -.2, .22], [.25, .1, .3], [-.05, .4, .16]].forEach(q => { c.beginPath(); c.arc(x + q[0] * r, y + q[1] * r, q[2] * r, 0, TAU); c.fill(); }); }
      }
      pr.filter(p => BACK.has(p[0])).forEach(p => { c.save(); PROPS[p[0]](c, S, p); c.restore(); });
      ly.forEach((l, i) => { const o = S.L[i]; if (!o) return; if (l[0] === 'sea') drawSea(c, S, o); else if (l[0] === 'road') drawRoad(c, S, o); else drawLayer(c, S, o); });
      pr.filter(p => !BACK.has(p[0])).forEach(p => { c.save(); PROPS[p[0]] && PROPS[p[0]](c, S, p); c.restore(); });
      this.P.filter(p => p.k !== FX.stars).forEach(p => this.parts(c, p, dt));
      c.globalAlpha = 1;
      const v = c.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, W * .75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.28)');
      c.fillStyle = v; c.fillRect(0, 0, W, H);
      if (this.fade > 0) { c.globalAlpha = this.fade; c.drawImage(this.snap, 0, 0); c.globalAlpha = 1; this.fade = Math.max(0, this.fade - dt * 1.6); }
    }
    parts(c, p, dt) {
      p.arr.forEach(q => { if (!p.k.step(q, dt, this)) p.k.init(q, this, false); c.save(); p.k.draw(c, q, this, p.col); c.restore(); });
    }
  }

  /* ---------------- controlador / interface ---------------- */
  const C = { music: false, ext: 0, missing: false, theme: '', set: null, i: 0, auto: store.get('auto', '1') === '1', follow: store.get('follow', '1') === '1', timer: 0, prog: 0, hero: null, bg: null };
  const AUTO_MS = 24000;
  let hero, strip, mini, heroStage, bgStage;

  function build() {
    const panel = $('#tab-overview'); if (!panel) return;
    hero = document.createElement('section'); hero.className = 'scene-hero'; hero.id = 'sceneHero'; hero.hidden = true; hero.setAttribute('aria-label', 'Cena da música');
    hero.innerHTML = `
      <canvas id="heroCanvas" aria-hidden="true"></canvas>
      <div class="hero-fx" aria-hidden="true"></div>
      <div class="hero-ctrl">
        <input type="range" class="hc-vol" id="hcVol" min="0" max="1" step="0.05" aria-label="Volume" title="Volume">
        <button type="button" class="hc" data-sc="lyr" id="hcLyr" aria-pressed="true" title="Mostrar/ocultar a letra ( L )"><span class="hc-auto">letra</span></button>
        <button type="button" class="hc" data-sc="play" id="hcPlayBtn" aria-label="Tocar música" title="Tocar a música desta cena ( P )"><span id="hcPlay">▶</span></button>
        <button type="button" class="hc" data-sc="prev" aria-label="Cena anterior" title="Anterior ( [ )">‹</button>
        <button type="button" class="hc" data-sc="auto" aria-pressed="true" title="Trocar de cena sozinho"><span class="hc-auto">auto</span></button>
        <button type="button" class="hc" data-sc="next" aria-label="Próxima cena" title="Próxima ( ] )">›</button>
      </div>
      <div class="hero-cap" id="heroCap">
        <p class="hero-src" id="hkSrc"></p>
        <h2 class="hero-title" id="hkTitle"></h2>
        <p class="hero-meta" id="hkMeta"></p>
        <p class="hero-scene"><b id="hkScene"></b> <span id="hkDesc"></span></p>
        <p class="hero-ref" id="hkRef"></p>
        <p class="hero-audio" id="hkAudio"></p>
        <div class="hero-seek" id="hkSeek">
          <span id="skCur">0:00</span>
          <span class="seek-wrap"><canvas id="skWave" class="off" height="36" role="slider" aria-label="Forma de onda: clique para escolher o momento da música"></canvas><i class="seek-mark" id="skMarkPos" hidden></i></span>
          <span id="skDur">0:00</span>
          <button type="button" class="seek-btn" id="skMark" title="Começar sempre a partir daqui">📍 Começar daqui</button>
          <button type="button" class="seek-btn" id="skClear" title="Voltar a começar do zero" hidden>✕</button>
        </div>
        <label class="hero-note"><span>Meu trecho</span><input id="hkNote" maxlength="160" placeholder="Anote aqui, com suas palavras, o momento que mais marcou você" autocomplete="off"></label>
      </div>
      <div class="hero-prog"><i id="hkProg"></i></div>`;
    strip = document.createElement('div'); strip.className = 'track-strip'; strip.id = 'trackStrip'; strip.hidden = true;
    panel.prepend(strip); panel.prepend(hero);

    const kk = document.createElement('aside'); kk.className = 'karaoke'; kk.id = 'karaoke'; kk.hidden = true; kk.setAttribute('aria-label', 'Letra da música');
    kk.innerHTML = `<div class="kk-head"><b id="kkTitle"></b><span class="kk-tools"><span id="kkTools" hidden><button type="button" data-k="-" title="Letra aparecendo cedo demais: atrasar 0,5 s">−</button><span id="kkAdj">0.0s</span><button type="button" data-k="+" title="Letra aparecendo tarde: adiantar 0,5 s">+</button></span><button type="button" data-k="x" aria-label="Ocultar letra" title="Ocultar ( L )">✕</button></span></div>
      <div class="kk-acts" id="kkActs" hidden>
        <button type="button" data-k="sync" title="Marque você mesmo o início de cada verso">⏺ Sincronizar</button>
        <button type="button" data-k="dl" id="kkDl" title="Baixar o .lrc com os tempos atuais" hidden>⬇ .lrc</button>
        <button type="button" data-k="reset" id="kkReset" title="Descartar a sincronização e voltar aos tempos do arquivo" hidden>↺ Original</button>
      </div>
      <div class="kk-acts kk-syncbar" id="kkSyncBar" hidden>
        <button type="button" class="kk-mark" data-k="mark">Marcar (Espaço)</button>
        <button type="button" data-k="undo" title="Voltar um verso ( ⌫ )">⌫</button>
        <button type="button" data-k="speed" id="kkSpeed" title="Tocar mais devagar para marcar com precisão">1×</button>
        <button type="button" data-k="cancel" title="Cancelar ( Esc )">Cancelar</button>
      </div>
      <div class="kk-view" id="kkView"><div class="kk-list" id="kkList"></div></div><p class="kk-hint" id="kkHint"></p>`;
    document.body.appendChild(kk);

    const bg = document.createElement('canvas'); bg.id = 'bgScene'; bg.setAttribute('aria-hidden', 'true'); document.body.prepend(bg);

    mini = document.createElement('div'); mini.className = 'mini-player'; mini.id = 'miniPlayer'; mini.hidden = true;
    mini.innerHTML = `<button type="button" class="mp-go" data-sc="top" title="Ver a cena inteira"><span class="mp-sw" id="mpSw"></span><span class="mp-tx"><b id="mpT"></b><small id="mpS"></small></span></button>
      <button type="button" class="mp-b" data-sc="play" id="mpPlay" aria-label="Tocar música">▶</button>
      <button type="button" class="mp-b" data-sc="prev" aria-label="Cena anterior">‹</button><button type="button" class="mp-b" data-sc="next" aria-label="Próxima cena">›</button>`;
    document.body.appendChild(mini);

    heroStage = new Stage($('#heroCanvas'), 1, 60);
    bgStage = new Stage(bg, .35, 30);

    initAudio(); initKaraoke();
    hero.addEventListener('click', onClick); strip.addEventListener('click', onClick); mini.addEventListener('click', onClick);
    $('#hkNote').addEventListener('input', e => store.set('nota:' + C.theme + ':' + C.set.tracks[C.i].t, e.target.value));
    window.addEventListener('resize', () => { heroStage.resize(); bgStage.resize(); wavePaint(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => { const v = es[0].isIntersecting; heroStage.vis = v; mini.classList.toggle('show', !v && !!C.set); }, { threshold: .05 }).observe(hero);
    }
    if ('ResizeObserver' in window) new ResizeObserver(() => heroStage.resize()).observe(hero);
  }

  function onClick(e) {
    const b = e.target.closest('[data-sc]'); const t = e.target.closest('.trk');
    if (t) { go(+t.dataset.i, true); return; }
    if (!b) return;
    const a = b.dataset.sc;
    if (a === 'prev') go(C.i - 1, true); else if (a === 'next') go(C.i + 1, true);
    else if (a === 'play') toggleMusic();
    else if (a === 'lyr') toggleLyr();
    else if (a === 'auto') { C.auto = !C.auto; store.set('auto', C.auto ? '1' : '0'); syncAuto(); }
    else if (a === 'top') { if (window.switchTab) window.switchTab('overview'); window.scrollTo({ top: 0, behavior: reduce() ? 'auto' : 'smooth' }); }
  }

  function syncAuto() {
    const b = hero.querySelector('[data-sc="auto"]'); b.setAttribute('aria-pressed', C.auto ? 'true' : 'false'); b.classList.toggle('off', !C.auto || C.music);
    C.prog = 0; $('#hkProg').style.width = '0%';
  }

  function renderStrip() {
    const set = C.set; let g = '', html = '';
    set.tracks.forEach((t, i) => {
      if (t.g !== g) { if (g) html += '</div>'; g = t.g; html += `<div class="trk-group"><span class="trk-gname">${esc(g)}</span>`; }
      const s = t.s;
      html += `<button type="button" class="trk" data-i="${i}" role="tab" aria-selected="false" style="--sw:linear-gradient(160deg,${s.sky[0]},${s.sky[1]} 55%,${s.sky[2]});--ta:${s.acc}">
        <i class="trk-sw"></i>${set.num ? `<em>${String(i + 1).padStart(2, '0')}</em>` : ''}<span>${esc(t.t)}</span></button>`;
    });
    strip.innerHTML = html + '</div>';
  }

  function show(i, user, ended) {
    const set = C.set, n = set.tracks.length; C.i = (i % n + n) % n; const t = set.tracks[C.i], s = t.s;
    store.set('i:' + C.theme, C.i);
    heroStage.set(s, C.theme + t.t); bgStage.set(s, C.theme + t.t);
    const root = document.documentElement;
    root.style.setProperty('--scene-acc', s.acc); root.style.setProperty('--scene-top', s.sky[0]); root.style.setProperty('--scene-bot', s.sky[2]);
    W.col = s.acc; W.ink = (getComputedStyle(root).getPropertyValue('--ink') || '#ffffff').trim(); wavePaint();
    root.dataset.scene = t.t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const cap = $('#heroCap'); cap.classList.remove('swap'); void cap.offsetWidth; cap.classList.add('swap');
    $('#hkSrc').textContent = set.label + (set.num ? ` · ${C.i + 1} de ${n}` : '');
    $('#hkTitle').textContent = t.t; $('#hkMeta').textContent = [t.g, t.m].filter(Boolean).join(' · ');
    $('#hkScene').textContent = t.sn + '.'; $('#hkDesc').textContent = t.d; $('#hkRef').textContent = t.r;
    $('#hkNote').value = store.get('nota:' + C.theme + ':' + t.t, '');
    strip.querySelectorAll('.trk').forEach((b, k) => { const on = k === C.i; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    const on = strip.querySelector('.trk.on'); if (on) strip.scrollTo({ left: on.offsetLeft - strip.clientWidth / 2 + on.clientWidth / 2, behavior: reduce() ? 'auto' : 'smooth' });
    $('#mpT').textContent = t.t; $('#mpS').textContent = t.sn; $('#mpSw').style.background = `linear-gradient(160deg,${s.sky[0]},${s.sky[2]})`;
    C.prog = 0; $('#hkProg').style.width = '0%';
    if (C.music) { if (!ended && !audio.paused && audio.currentTime > 0 && !C.missing) fadeThen(startTrack); else startTrack(); } else { audioHint(); }
  }
  function go(i, user) { if (C.set) show(i, user); }
  function goMood(m) {
    if (!C.set || !C.follow || C.music) return;   /* com música tocando, a cena só muda quando ela acabar */
    const tr = C.set.tracks, idx = tr.map((t, i) => i).filter(i => tr[i].h === m && i !== C.i);
    if (idx.length) { const after = idx.find(i => i > C.i); show(after != null ? after : idx[0]); }
  }

  function setTheme(name) {
    const set = SETS[name]; C.theme = name || ''; C.set = set || null;
    if (!hero) return;
    stopMusic();
    const root = document.documentElement;
    if (!set) {
      hero.hidden = true; strip.hidden = true; mini.hidden = true; $('#bgScene').style.display = 'none'; heroStage.stop(); bgStage.stop();
      root.removeAttribute('data-scene'); ['--scene-acc', '--scene-top', '--scene-bot'].forEach(v => root.style.removeProperty(v)); return;
    }
    hero.hidden = false; strip.hidden = false; mini.hidden = false; $('#bgScene').style.display = 'block';
    hero.dataset.kind = set.kind; hero.classList.toggle('no-music', set.music === false); mini.classList.toggle('no-music', set.music === false); renderStrip();
    heroStage.sc = null; bgStage.sc = null; heroStage.resize(); bgStage.resize();
    const saved = +store.get('i:' + name, 0); syncAuto();
    show(Math.min(saved, set.tracks.length - 1));
    heroStage.start(); bgStage.start();
  }

  setInterval(() => {
    if (!C.set || !C.auto || C.music || document.hidden || reduce() || !hero) return;
    if (document.activeElement && document.activeElement.id === 'hkNote') return;
    C.prog += 200; $('#hkProg').style.width = Math.min(100, C.prog / AUTO_MS * 100) + '%';
    if (C.prog >= AUTO_MS) show(C.i + 1);
  }, 200);

  /* ---------------- música (arquivos locais em /musicas) ----------------
     Nome do arquivo = título da faixa sem acentos/símbolos: musicas/lost-boys.mp3
     (também aceita .m4a, .ogg e .wav). A cena só avança quando a faixa termina. */
  const EXT = ['mp3', 'm4a', 'ogg', 'wav'];
  const audio = new Audio();
  audio.preload = 'none'; audio.volume = Math.min(1, Math.max(0, +store.get('vol', '0.8')));
  const slug = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const trackSlug = () => slug(C.set.tracks[C.i].t);

  function paintPlay() {
    const on = C.music && !audio.paused && !C.missing;
    if (hero) hero.classList.toggle('music-on', C.music && !C.missing);
    paintLyr();
    const ic = on ? '⏸' : '▶', lb = on ? 'Pausar música' : 'Tocar música';
    const a = $('#hcPlay'), b = $('#mpPlay'), btn = $('#hcPlayBtn');
    if (a) a.textContent = ic; if (b) { b.textContent = ic; b.setAttribute('aria-label', lb); } if (btn) btn.setAttribute('aria-label', lb);
    if (hero) hero.classList.toggle('playing', on);
  }
  const fmt = t => { t = Math.max(0, Math.floor(t || 0)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
  const startKey = () => 'ini:' + C.theme + ':' + C.set.tracks[C.i].t;
  const savedStart = () => +store.get(startKey(), 0) || 0;
  function paintMark() {
    const ini = savedStart(), m = $('#skMarkPos'); $('#skClear').hidden = !(ini > 0);
    if (ini > 0 && audio.duration) { m.hidden = false; m.style.left = (ini / audio.duration * 100) + '%'; m.title = 'Início salvo: ' + fmt(ini); } else m.hidden = true;
  }
  function setAudioMsg(txt, warn) { const el = $('#hkAudio'); if (!el) return; el.textContent = txt; el.classList.toggle('warn', !!warn); }
  function audioHint() { if (C.set && C.set.music !== false) setAudioMsg(`Arquivo para tocar: musicas/${trackSlug()}.mp3`); else setAudioMsg(''); paintPlay(); }
  /* fade-out suave (~0,8 s) ao trocar de música no meio da faixa */
  const FADE_MS = 800;
  const userVol = () => { const v = +($('#hcVol') || {}).value; return isFinite(v) ? v : audio.volume; };
  function cancelFade() { if (C.fade) { clearInterval(C.fade.iv); C.fade = null; } audio.volume = userVol(); }
  function fadeThen(fn) {
    if (reduce()) { fn(); return; }
    if (C.fade) { C.fade.fn = fn; return; }          /* troca repetida: só atualiza o destino */
    const v0 = audio.volume, t0 = performance.now();
    C.fade = { fn, iv: setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / FADE_MS);
      audio.volume = v0 * (1 - k) * (1 - k);
      if (k >= 1) { const f = C.fade.fn; clearInterval(C.fade.iv); C.fade = null; audio.pause(); audio.volume = userVol(); f(); }
    }, 30) };
  }
  function startTrack() {
    C.missing = false; C.ext = 0; C.applyStart = true;
    waveReset(); $('#skCur').textContent = '0:00'; $('#skDur').textContent = '0:00'; $('#hkProg').style.width = '0%';
    audio.src = `musicas/${trackSlug()}.${EXT[0]}`;
    loadLyrics();
    setAudioMsg('Carregando…');
    const p = audio.play(); if (p && p.catch) p.catch(() => {});
    paintPlay();
  }
  function toggleMusic() {
    if (!C.set || C.set.music === false) return;
    if (!C.music) { C.music = true; syncAuto(); startTrack(); }
    else if (C.missing) startTrack();
    else if (C.fade) { /* trocando de faixa: aguarde o fade */ }
    else if (audio.paused) { const p = audio.play(); if (p && p.catch) p.catch(() => {}); }
    else audio.pause();
    paintPlay();
  }
  function stopMusic() {
    cancelFade(); audio.pause(); audio.playbackRate = 1; K.syncOn = false; C.music = false; C.missing = false; K.tok++; K.lines = []; if (audio.src) { audio.removeAttribute('src'); audio.load(); }
    if (hero) { syncAuto(); paintPlay(); }
  }
  /* ---------------- waveform no lugar da barra de progresso ----------------
     Os picos vêm do próprio arquivo de áudio (decodificado no navegador).
     Enquanto isso não termina — ou se não der —, desenha uma onda de enfeite. */
  const W = { peaks: null, real: false, cache: {}, tok: 0, drag: null, hover: null, on: false, raf: 0, col: '#ffffff', ink: '#ffffff' };
  function fakePeaks(seed) {
    const r = rng(hash(seed)), N = 480, out = new Float32Array(N); let v = .5;
    for (let i = 0; i < N; i++) { v += (r() - .5) * .35; v = Math.max(.15, Math.min(1, v)); out[i] = v * (.75 + .25 * Math.sin(i / N * TAU * 3)); }
    return out;
  }
  function peaksFrom(ab) {
    const d = ab.getChannelData(0), N = 480, step = Math.max(1, Math.floor(d.length / N)), out = new Float32Array(N); let mx = 0;
    for (let i = 0; i < N; i++) {
      const st = i * step, en = Math.min(d.length, st + step), stride = Math.max(1, Math.floor((en - st) / 200)); let sum = 0, cnt = 0;
      for (let j = st; j < en; j += stride) { sum += d[j] * d[j]; cnt++; }
      out[i] = Math.sqrt(sum / Math.max(1, cnt)); if (out[i] > mx) mx = out[i];
    }
    for (let i = 0; i < N; i++) out[i] = Math.pow(out[i] / (mx || 1), .7);
    return out;
  }
  function wavePaint() {
    const cv = $('#skWave'); if (!cv) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
    if (!w || !h) return;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const c = cv.getContext('2d'); c.clearRect(0, 0, w, h);
    const P = W.peaks; if (!P) return;
    const bw = Math.max(2, Math.round(2 * dpr)), gap = Math.max(1, Math.round(dpr)), n = Math.max(8, Math.floor(w / (bw + gap)));
    const dur = audio.duration || 0, frac = W.drag != null ? W.drag : (dur ? audio.currentTime / dur : 0), mid = h / 2;
    for (let i = 0; i < n; i++) {
      const a = Math.floor(i / n * P.length), b = Math.max(a + 1, Math.floor((i + 1) / n * P.length)); let m = 0;
      for (let k = a; k < b; k++) if (P[k] > m) m = P[k];
      const bh = Math.max(2 * dpr, m * (h - 4 * dpr)), played = (i + .5) / n <= frac;
      c.globalAlpha = played ? 1 : .4; c.fillStyle = played ? W.col : W.ink; c.fillRect(i * (bw + gap), mid - bh / 2, bw, bh);
    }
    c.globalAlpha = .9; c.fillStyle = W.col; c.fillRect(Math.min(w - 2 * dpr, frac * w), 0, 2 * dpr, h);
    if (W.hover != null && W.on) { c.globalAlpha = .6; c.fillStyle = W.ink; c.fillRect(W.hover * w - dpr / 2, 0, dpr, h); }
    c.globalAlpha = 1;
  }
  /* pinta a cada quadro enquanto toca, para o avanço ficar fluido */
  function waveRun() {
    if (W.raf) return;
    const tick = () => {
      if (!C.music || audio.paused || audio.ended) { W.raf = 0; wavePaint(); return; }
      wavePaint(); W.raf = requestAnimationFrame(tick);
    };
    W.raf = requestAnimationFrame(tick);
  }
  function waveReset() {
    W.tok++; W.drag = null; W.hover = null; W.on = false; W.real = false;
    W.peaks = fakePeaks(C.theme + ':' + C.set.tracks[C.i].t);
    const cv = $('#skWave'); if (cv) cv.classList.add('off');
    wavePaint();
  }
  function waveEnable() {
    const cv = $('#skWave'); W.on = true; if (cv) cv.classList.remove('off'); wavePaint();
    const url = audio.currentSrc || audio.src; if (!url) return;
    if (W.cache[url]) { W.peaks = W.cache[url]; W.real = true; wavePaint(); return; }
    const my = W.tok, AC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!AC) return;
    fetch(url).then(r => { if (!r.ok) throw new Error('http'); return r.arrayBuffer(); })
      .then(buf => new Promise((ok, no) => { const p = new AC(1, 1, 44100).decodeAudioData(buf, ok, no); if (p && p.then) p.then(ok, no); }))
      .then(ab => { if (my !== W.tok) return; W.cache[url] = peaksFrom(ab); W.peaks = W.cache[url]; W.real = true; wavePaint(); })
      .catch(() => { /* sem servidor ou formato não decodificável: fica a onda de enfeite */ });
  }
  function initWave() {
    const cv = $('#skWave'); if (!cv) return;
    const frac = e => { const r = cv.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width))); };
    cv.addEventListener('pointerdown', e => {
      if (!W.on || !audio.duration) return;
      W.drag = frac(e); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* segue sem capture */ }
      $('#skCur').textContent = fmt(W.drag * audio.duration); wavePaint();
    });
    cv.addEventListener('pointermove', e => {
      W.hover = frac(e);
      if (W.drag != null) { W.drag = W.hover; $('#skCur').textContent = fmt(W.drag * audio.duration); }
      wavePaint();
    });
    const end = e => {
      if (W.drag != null && audio.duration) audio.currentTime = W.drag * audio.duration;
      W.drag = null; wavePaint();
    };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', () => { W.drag = null; wavePaint(); });
    cv.addEventListener('pointerleave', () => { W.hover = null; if (W.drag == null) wavePaint(); });
  }

  function initAudio() {
    const vol = $('#hcVol'); vol.value = audio.volume;
    vol.addEventListener('input', () => { audio.volume = +vol.value; store.set('vol', vol.value); });
    audio.addEventListener('play', () => { setAudioMsg('♪ Tocando: ' + C.set.tracks[C.i].t); paintPlay(); });
    audio.addEventListener('pause', () => { if (!audio.ended && !C.missing) setAudioMsg('Pausado — a cena fica até a música terminar'); paintPlay(); });
    audio.addEventListener('timeupdate', () => {
      if (!C.music || !audio.duration) return;
      $('#hkProg').style.width = (audio.currentTime / audio.duration * 100) + '%';
      if (W.drag == null) $('#skCur').textContent = fmt(audio.currentTime);
      wavePaint(); waveRun();
      lyrUpdate();
    });
    audio.addEventListener('seeked', lyrUpdate);   /* salto no meio da faixa: letra acende na hora */
    audio.addEventListener('loadedmetadata', () => {
      $('#skDur').textContent = fmt(audio.duration); waveEnable();
      const ini = savedStart();
      if (C.applyStart && ini > 0 && ini < audio.duration - 2) audio.currentTime = ini;
      C.applyStart = false; paintMark();
    });
    initWave();
    $('#skMark').addEventListener('click', () => { if (!audio.duration) return; store.set(startKey(), String(Math.floor(audio.currentTime))); paintMark(); setAudioMsg('Início salvo em ' + fmt(audio.currentTime) + ' — esta faixa passa a começar daí'); });
    $('#skClear').addEventListener('click', () => { store.set(startKey(), '0'); paintMark(); setAudioMsg('Início voltou para 0:00'); });
    audio.addEventListener('ended', () => { if (C.music) show(C.i + 1, false, true); });
    audio.addEventListener('error', () => {
      if (!C.music || !audio.src) return;
      if (C.ext < EXT.length - 1) { C.ext++; audio.src = `musicas/${trackSlug()}.${EXT[C.ext]}`; const p = audio.play(); if (p && p.catch) p.catch(() => {}); return; }
      C.missing = true; setAudioMsg(`Arquivo não encontrado: musicas/${trackSlug()}.mp3 (ou .m4a, .ogg, .wav). A cena fica parada.`, true); paintPlay();
    });
  }

  /* ---------------- karaokê (letras em arquivos .lrc seus) ----------------
     musicas/<nome-da-faixa>.lrc  →  linhas com tempo:  [01:23.45] texto da linha
     Sem tempos (ou .txt): a letra rola sozinha acompanhando a música. */
  const K = { syncOn: false, saved: false, lines: [], synced: false, off: 0, adj: 0, idx: -1, raf: 0, tok: 0, show: store.get('karaoke', '1') === '1' };

  function parseLrc(text) {
    const out = [], plain = []; let off = 0, synced = false;
    text.split(/\r?\n/).forEach(raw => {
      const line = raw.trim(); if (!line || line[0] === '#') return;   /* linha vazia ou comentário do .lrc */
      const meta = line.match(/^\[(ar|ti|al|by|offset|length|re|ve|au):(.*)\]$/i);
      if (meta) { if (meta[1].toLowerCase() === 'offset') off = (parseInt(meta[2], 10) || 0) / 1000; return; }
      const tags = [...line.matchAll(/\[(\d+):(\d+(?:[.:]\d+)?)\]/g)];
      const txt = line.replace(/\[[^\]]*\]/g, '').replace(/<[^>]*>/g, '').trim();
      if (tags.length) { synced = true; tags.forEach(m => out.push({ t: +m[1] * 60 + parseFloat(m[2].replace(':', '.')), s: txt || '♪' })); }
      else plain.push({ t: 0, s: line.replace(/<[^>]*>/g, '') });
    });
    if (synced) { out.sort((a, b) => a.t - b.t); return { synced: true, off, lines: out }; }
    return { synced: false, off: 0, lines: plain };
  }
  const adjKey = () => 'lyradj:' + C.theme + ':' + C.set.tracks[C.i].t;

  function renderLyrics() {
    const list = $('#kkList'); list.textContent = ''; K.idx = -1;
    K.lines.forEach((l, i) => { const p = document.createElement('p'); p.className = 'kk-l'; p.textContent = l.s; p.dataset.i = i; list.appendChild(p); });
    list.style.transform = 'translateY(0)'; $('#kkView').scrollTop = 0;
    $('#kkView').classList.toggle('plain', !K.synced && !K.syncOn);
    $('#kkTools').hidden = !(K.synced && K.lines.length) || K.syncOn;
    $('#kkAdj').textContent = (K.adj >= 0 ? '+' : '') + K.adj.toFixed(1) + 's';
  }
  async function loadLyrics() {
    if (K.syncOn) { K.syncOn = false; audio.playbackRate = 1; }
    const my = ++K.tok, tr = C.set.tracks[C.i]; K.lines = []; K.adj = +store.get(adjKey(), 0) || 0; K.saved = false;
    $('#kkTitle').textContent = tr.t; $('#kkHint').textContent = 'Procurando a letra…'; renderLyrics(); paintLyr();
    /* nomes aceitos: o padrão (lost-weekend-reprise) e variações comuns, como manter os parênteses */
    const alt = String(tr.t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9()]+/g, '-').replace(/^-|-$/g, '');
    const names = [...new Set([trackSlug(), alt, String(tr.t).toLowerCase()])];
    let semServidor = false;
    for (const nm of names) for (const ext of ['lrc', 'txt']) {
      try {
        const r = await fetch(`musicas/${encodeURIComponent(nm)}.${ext}`, { cache: 'no-store' });
        if (my !== K.tok) return;
        if (!r.ok) continue;
        const txt = await r.text(), d = parseLrc(txt);
        if (!d.lines.length) {
          if (/instrumental/i.test(txt)) { $('#kkHint').textContent = '♪ Faixa instrumental, sem letra.'; renderLyrics(); paintLyr(); return; }
          continue;
        }
        try { const sv = JSON.parse(store.get(syncKey(), 'null')); if (Array.isArray(sv) && sv.length === d.lines.length) { d.lines.forEach((l, i) => { l.t = sv[i]; }); d.synced = true; d.off = 0; K.saved = true; } } catch (e) { /* ignora sincronização inválida */ }
        K.lines = d.lines; K.synced = d.synced; K.off = d.off; $('#kkHint').textContent = ''; renderLyrics(); paintLyr(); return;
      } catch (e) { semServidor = true; /* fetch falhou por rede: servidor fora do ar ou página aberta sem servidor */ }
    }
    if (my === K.tok) {
      $('#kkHint').textContent = semServidor
        ? 'Não consegui buscar a letra: o servidor não respondeu. Confira se a janela preta do iniciar-organiza-quarto.bat está aberta e recarregue a página (F5).'
        : `Sem letra para esta faixa. Procurei musicas/${trackSlug()}.lrc — confira o nome e se a extensão não ficou escondida (.lrc.txt).`;
      renderLyrics(); paintLyr();
    }
  }
  function centerLine(i) {
    const list = $('#kkList'), view = $('#kkView'), el = list.children[i]; if (!el) return;
    list.style.transform = `translateY(${view.clientHeight / 2 - (el.offsetTop + el.offsetHeight / 2)}px)`;
  }
  function lyrUpdate() {
    const p = $('#karaoke'); if (!p || p.hidden) return;
    if (K.syncOn || !K.lines.length || !audio.duration) return;
    const list = $('#kkList');
    if (!K.synced) { const v = $('#kkView'); v.scrollTop = (audio.currentTime / audio.duration) * (v.scrollHeight - v.clientHeight); return; }
    const t = audio.currentTime + K.off + K.adj;
    let lo = 0, hi = K.lines.length - 1, idx = -1;
    while (lo <= hi) { const m = (lo + hi) >> 1; if (K.lines[m].t <= t) { idx = m; lo = m + 1; } else hi = m - 1; }
    if (idx !== K.idx) {
      K.idx = idx;
      [...list.children].forEach((el, i) => { el.classList.toggle('on', i === idx); el.classList.toggle('past', i < idx); el.style.removeProperty('--p'); });
      if (idx >= 0) centerLine(idx);
    }
    if (idx >= 0) {
      const a = K.lines[idx].t, b = idx + 1 < K.lines.length ? K.lines[idx + 1].t : a + 4, pr = Math.max(0, Math.min(1, (t - a) / Math.max(.3, b - a)));
      list.children[idx].style.setProperty('--p', (pr * 100).toFixed(1) + '%');
    }
  }
  /* o rAF deixa a animação suave, mas a letra também é atualizada pelos
     eventos do áudio — em aba em segundo plano, janela minimizada ou
     visualizador onde o rAF não dispara, a sincronização não congela. */
  function lyrTick() {
    const p = $('#karaoke'); if (!p || p.hidden) { K.raf = 0; return; }
    K.raf = requestAnimationFrame(lyrTick);
    lyrUpdate();
  }
  function paintLyr() {
    const p = $('#karaoke'); if (!p) return;
    const vis = !!(C.music && !C.missing && K.show && C.set && C.set.music !== false);
    p.hidden = !vis; p.classList.toggle('empty', !K.lines.length);
    document.body.classList.toggle('karaoke-on', vis && K.lines.length > 0);
    const has = vis && K.lines.length > 0;
    $('#kkActs').hidden = !has || K.syncOn; $('#kkSyncBar').hidden = !(has && K.syncOn);
    $('#kkDl').hidden = !K.synced; $('#kkReset').hidden = !K.saved;
    const b = $('#hcLyr'); if (b) b.setAttribute('aria-pressed', K.show ? 'true' : 'false');
    if (vis && !K.raf) K.raf = requestAnimationFrame(lyrTick);
    lyrUpdate();
    if (vis && K.lines.length && K.synced && K.idx >= 0) centerLine(K.idx);
  }
  /* ---------------- modo sincronizar: você marca o início de cada verso ---------------- */
  const SY = { i: 0, times: [] }, RT = .15;   /* RT: compensa o tempo de reação ao apertar */
  const syncKey = () => 'sync:' + C.theme + ':' + C.set.tracks[C.i].t;
  const mmss = t => { const m = Math.floor(t / 60), s = t - m * 60; return String(m).padStart(2, '0') + ':' + s.toFixed(2).padStart(5, '0'); };
  function syncView() {
    const kids = [...$('#kkList').children];
    kids.forEach((el, i) => { el.classList.remove('on', 'past'); el.classList.toggle('marked', i < SY.i); el.classList.toggle('next', i === SY.i); if (i < SY.i) el.dataset.t = fmt(SY.times[i]); else delete el.dataset.t; });
    centerLine(Math.min(SY.i, kids.length - 1));
    $('#kkHint').textContent = `Verso ${Math.min(SY.i + 1, kids.length)} de ${kids.length}: aperte ESPAÇO no instante em que ele começa a ser cantado.`;
  }
  function enterSync() {
    if (K.syncOn || !K.lines.length || !C.music || C.missing) return;
    K.syncOn = true; SY.i = 0; SY.times = new Array(K.lines.length).fill(null);
    audio.currentTime = 0; const p = audio.play(); if (p && p.catch) p.catch(() => {});
    renderLyrics(); paintLyr(); syncView();
  }
  function markSync() {
    if (!K.syncOn || SY.i >= K.lines.length) return;
    let t = Math.max(0, audio.currentTime - RT); const prev = SY.i > 0 ? SY.times[SY.i - 1] : 0; if (t < prev) t = prev + .05;
    SY.times[SY.i++] = t;
    if (SY.i >= K.lines.length) finishSync(); else syncView();
  }
  function undoSync() {
    if (!K.syncOn || SY.i === 0) return;
    SY.i--; SY.times[SY.i] = null; audio.currentTime = Math.max(0, SY.i > 0 ? SY.times[SY.i - 1] : 0); syncView();
  }
  function exitSync() {
    K.syncOn = false; audio.playbackRate = 1; const sp = $('#kkSpeed'); if (sp) sp.textContent = '1×';
    renderLyrics(); K.idx = -1; paintLyr();
  }
  function finishSync() {
    K.lines.forEach((l, i) => { l.t = SY.times[i]; });
    K.synced = true; K.off = 0; K.adj = 0; K.saved = true; store.set(adjKey(), '0'); store.set(syncKey(), JSON.stringify(SY.times));
    exitSync(); $('#kkHint').textContent = 'Sincronização salva neste navegador ✔  Para guardar no arquivo, use ⬇ .lrc e substitua o da pasta musicas.';
  }
  function downloadLrc() {
    const tr = C.set.tracks[C.i], head = `# ${tr.t} — sincronizado manualmente em ${new Date().toISOString().slice(0, 10)}\r\n`;
    const body = K.lines.map(l => `[${mmss(Math.max(0, l.t + K.adj))}] ${l.s}`).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([head + body + '\r\n'], { type: 'text/plain;charset=utf-8' }));
    a.download = trackSlug() + '.lrc'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  function toggleLyr() { K.show = !K.show; store.set('karaoke', K.show ? '1' : '0'); paintLyr(); }
  function initKaraoke() {
    $('#karaoke').addEventListener('click', e => {
      const b = e.target.closest('[data-k]'); if (!b) return;
      const a = b.dataset.k;
      if (a === 'x') { toggleLyr(); return; }
      if (a === 'sync') { enterSync(); return; }
      if (a === 'mark') { markSync(); b.blur(); return; }
      if (a === 'undo') { undoSync(); return; }
      if (a === 'cancel') { exitSync(false); return; }
      if (a === 'speed') { audio.playbackRate = audio.playbackRate === 1 ? .75 : 1; b.textContent = audio.playbackRate === 1 ? '1×' : '0,75×'; return; }
      if (a === 'dl') { downloadLrc(); return; }
      if (a === 'reset') { store.set(syncKey(), 'null'); loadLyrics(); return; }
      K.adj = Math.round((K.adj + (b.dataset.k === '+' ? .5 : -.5)) * 10) / 10; store.set(adjKey(), String(K.adj));
      $('#kkAdj').textContent = (K.adj >= 0 ? '+' : '') + K.adj.toFixed(1) + 's';
    });
    window.addEventListener('resize', () => { if (K.idx >= 0) centerLine(K.idx); });
  }

  /* ---------------- efeito ao concluir uma ação ---------------- */
  const B = { c: null, x: null, ps: [], on: false };
  let lastPt = null;
  document.addEventListener('pointerdown', e => { lastPt = [e.clientX, e.clientY]; }, true);
  function burst(x, y) {
    if (reduce() || !C.set) return;
    if (!B.c) { B.c = document.createElement('canvas'); B.c.id = 'fxCanvas'; B.c.setAttribute('aria-hidden', 'true'); document.body.appendChild(B.c); B.x = B.c.getContext('2d'); }
    B.c.width = innerWidth; B.c.height = innerHeight;
    const th = C.theme, acc = (C.set.tracks[C.i].s.acc), n = th === 'edgerunners' ? 14 : 22;
    for (let i = 0; i < n; i++) {
      const a = R() * TAU, v = 60 + R() * 220;
      B.ps.push({ k: th, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (th === 'apartamento' ? 110 : 30), r: 3 + R() * 6, life: 1, col: acc, a: R() * TAU, w: 120 + R() * 220 });
    }
    if (!B.on) { B.on = true; B.last = performance.now(); requestAnimationFrame(bf); }
  }
  function bf(now) {
    const dt = Math.min(.05, (now - B.last) / 1000); B.last = now; const c = B.x; c.clearRect(0, 0, B.c.width, B.c.height);
    B.ps = B.ps.filter(p => (p.life -= dt * (p.k === 'edgerunners' ? 3.2 : 1.1)) > 0);
    B.ps.forEach(p => {
      c.save(); c.globalAlpha = Math.max(0, p.life); p.x += p.vx * dt; p.y += p.vy * dt; p.a += dt * 4;
      if (p.k === 'apartamento') { p.vy += 70 * dt; p.vx *= .99; p.x += Math.sin(p.a * .8) * 26 * dt; c.translate(p.x, p.y); c.rotate(Math.sin(p.a) * .5); c.fillStyle = p.col; c.beginPath(); c.moveTo(0, -p.r); c.lineTo(p.r * .8, 0); c.lineTo(0, p.r); c.lineTo(-p.r * .8, 0); c.closePath(); c.fill(); }
      else if (p.k === 'phoebe' || p.k === 'punisher') { p.vy -= 70 * dt; p.vx *= .97; c.fillStyle = p.col; c.shadowColor = p.col; c.shadowBlur = 14; c.beginPath(); c.arc(p.x, p.y, p.r * .6, 0, TAU); c.fill(); }
      else if (p.k === 'olivia') { p.vy -= 90 * dt; p.vx *= .97; c.translate(p.x, p.y); c.rotate(Math.sin(p.a) * .4); const s = p.r * 1.1; c.fillStyle = p.col; c.beginPath(); c.moveTo(0, s * .35); c.bezierCurveTo(-s * 1.2, -s * .5, -s * .4, -s * 1.2, 0, -s * .4); c.bezierCurveTo(s * .4, -s * 1.2, s * 1.2, -s * .5, 0, s * .35); c.fill(); }
      else { c.fillStyle = [p.col, '#ff2e88', '#00e5ff'][(p.r | 0) % 3]; c.fillRect(p.x, p.y, p.w * .35, p.r * .8); }
      c.restore();
    });
    if (B.ps.length) requestAnimationFrame(bf); else { B.on = false; c.clearRect(0, 0, B.c.width, B.c.height); }
  }

  /* ---------------- atalhos de teclado ---------------- */
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target, typing = t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
    if (typing || document.querySelector('.backdrop:not([hidden])') || (document.getElementById('themeSplash') && !document.getElementById('themeSplash').hidden)) return;
    const k = e.key;
    if (K.syncOn && (k === ' ' || k === 'Enter')) { e.preventDefault(); markSync(); return; }
    if (K.syncOn && k === 'Backspace') { e.preventDefault(); undoSync(); return; }
    if (K.syncOn && k === 'Escape') { exitSync(false); return; }
    if (C.music && (k === 'ArrowRight' || k === 'ArrowLeft') && audio.duration) { e.preventDefault(); audio.currentTime = Math.min(audio.duration, Math.max(0, audio.currentTime + (k === 'ArrowRight' ? 5 : -5))); }
    else if (k === 'p' || k === 'P') toggleMusic();
    else if (k === 'l' || k === 'L') toggleLyr();
    else if (k === '[') go(C.i - 1, true); else if (k === ']') go(C.i + 1, true);
    else if (k === '/') { e.preventDefault(); if (window.switchTab) window.switchTab('overview'); const s = $('#search'); if (s) s.focus(); }
    else if (k === 'n') { const b = document.querySelector('[data-action="new-item"]'); if (b) b.click(); }
    else if (k === '1' || k === '2' || k === '3') { if (window.switchTab) window.switchTab(['overview', 'item', 'spaces'][+k - 1]); }
  });

  /* ---------------- API usada pelo app.js ---------------- */
  window.Cenas = {
    forGroup(g) { goMood(g); },
    onTab(tab) { if (tab === 'spaces') goMood('guardar'); },
    onToast(msg, cls) {
      if (cls === 'erro' || !/^(✅|📍|📷|⬆️)/.test(msg || '')) return;
      const p = lastPt || [innerWidth / 2, innerHeight - 60]; burst(p[0], p[1]);
    },
    next() { go(C.i + 1, true); }, prev() { go(C.i - 1, true); },
    arquivos() { return Object.keys(SETS).map(k => ({ tema: k, faixas: SETS[k].tracks.map(t => slug(t.t) + '.mp3') })); }
  };

  function init() {
    build();
    const read = () => document.documentElement.getAttribute('data-theme') || '';
    setTheme(read());
    new MutationObserver(() => setTheme(read())).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }
  init();
})();
