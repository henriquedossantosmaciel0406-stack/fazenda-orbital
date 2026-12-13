# Fazenda Orbital · Circuito da Colônia

## Plano da atualização

| Prioridade | Mudança | Critério de conclusão |
| --- | --- | --- |
| 1 | Preservar as fazendas atuais e recuperar os dois balcões clássicos | Abrir um save anterior, conferir estoque e posições e comparar a Loja Geral e o Mercado com os menus antigos |
| 2 | Reorganizar o Observatório ADM | Mostrar o alcance de cada comando, manter as permissões e separar clima, eventos, cultivos e jogadores |
| 3 | Refazer a vegetação | Conferir as 28 culturas e 12 frutíferas em seis estágios e usar miniaturas dos próprios modelos |
| 4 | Dar destinos à ilha | Ligar três pontos por trilhas, mostrar distância e direção e premiar a exploração uma vez por dia do jogo |
| 5 | Revisar a versão jogável | Conferir telas estreitas, sincronização entre dois jogadores e carregamento da versão publicada |

## Roteiro de jogo

Abra **Mapa** no menu de pausa ou aperte **M**. O ponto vermelho indica onde você está. Escolha um destino para ver a seta e a distância. Use **E** ou **Interagir** perto de cada atração.

| Parada | Semente | Nível |
| --- | --- | --- |
| Moinho do Poente | Pitaya cometa | 4 |
| Lago dos Lótus | Campânula de orvalho | 2 |
| Mirante de Órion | Cacau vulcânico | 6 |

Antes de liberar a espécie, a parada dá uma semente de alface. Complete as três em qualquer ordem no mesmo dia do jogo para ganhar um cristal e 25 XP de base. Voltar à mesma parada só exibe a dica local.

## Novidades no plantio

| Espécie | Nível | Comportamento |
| --- | --- | --- |
| Campânula de orvalho | 2 | Cresce 40% mais rápido das 5h até antes das 10h |
| Limoeiro de limonada | 3 | Até cinco limões de luz por árvore |
| Pitaya cometa | 4 | Recebe bônus de crescimento de 45% com umidade até 3 |
| Cacau vulcânico | 6 | Recebe bônus de crescimento de 20% com umidade a partir de 5 |
| Romãzeira de Marte | 7 | Até sete romãs por árvore |
| Açafrão do ocaso | 9 | Dobra o crescimento das 16h até antes das 19h |

O multiplicador de cada espécie se combina com a irrigação, a saúde da planta e as mutações. A pitaya ainda se beneficia da rega.

## Observatório ADM

Na conta Rick, abra o menu de pausa e escolha **Observatório ADM**. O resumo mostra a situação da plantação. Em **Cultivos**, escolha um canteiro ou o conjunto em crescimento para avançar 25% do ciclo ou amadurecer. A aplicação de uma mutação exige um broto individual ainda sem mutação. A Brasa de dragão continua ligada ao sopro.

O tratamento completo irriga, cura e repõe água e energia na sua fazenda. O clima e o horário afetam o mundo. A aba **Zoeiras** reúne as ações por participante da sala. O **Histórico** mostra até 32 comandos da sessão.

## Zoeiras e clima

Abra **Observatório ADM → Zoeiras**. O alvo inicial é o próprio Rick. Use **Testar** para jogar com um efeito. Em uma sala, escolha um amigo em **Quem recebe** e use **Enviar**. O histórico registra a confirmação ou a recusa. **Parar efeito** encerra a brincadeira do alvo selecionado. As ações de assistência ficam abaixo das brincadeiras ao escolher um amigo.

### Prisão Orbital

No **Observatório ADM**, abra **Prisão Orbital**. A aba fica visível mesmo sem outros jogadores. **Testar no Rick** inicia a missão completa. **Treinar voo** pula direto para o túnel. Em sala, escolha um amigo e use **Abduzir** ou **Libertar**. A opção de desativar zoeiras continua valendo.

A missão tem quatro etapas e um limite de quatro minutos para liberar a saída.

1. Desative a contenção com as teclas indicadas ou os botões na tela. Cada erro tira um acerto e aumenta o tempo para tentar de novo.
2. Gire os módulos para levar energia da entrada à saída. **Dica** mostra a posição correta da próxima peça.
3. Memorize as seis formas coloridas, repita a sequência e confirme a autorização de fuga com os comandos do terminal.
4. Pilote o drone pelo túnel com **A/D**, as setas ou os botões de faixa. Passe por oito aros. Cada colisão repete apenas o portão atual, com mais tempo.

A classificação final depende dos erros no percurso. Os cristais contam apenas para a missão. **Esc** e **Saída de emergência** encerram a cena sem apagar o progresso da fazenda.

As 14 cenas visuais continuam no catálogo. As seis armadilhas abaixo também afetam os controles. Três pulos encerram qualquer armadilha. Você pode desativar as zoeiras nas configurações.

| Armadilha | Efeito | Duração máxima |
| --- | --- | --- |
| Caranguejo do contra | Inverte esquerda e direita | 11 s |
| Bota de mel | Reduz a velocidade no solo | 12 s |
| Pinguim no sabão | Acrescenta inércia nas curvas | 12 s |
| Sapo da Lua | Aumenta o salto e reduz a tração no ar | 13 s |
| Fiscal de patos | Alterna sinal vermelho e verde | 13 s |
| Caracol a jato | Alterna lentidão e arrancadas | 12 s |

Em **Clima e hora**, as prévias mostram a fazenda durante cada um dos 14 eventos. **Limpar céu** encerra o clima ativo. O painel informa a duração máxima. A mitigação da fazenda pode reduzir a duração de eventos adversos.

## Verificação para novas versões

1. Com Node 24, rode `node --test tests/*.cjs` e `node build-vercel.cjs`. Confira os dados do catálogo, as miniaturas, os horários, as permissões e a sintaxe.
2. Abra uma cópia de um save da versão 5. Confira as quantidades antigas, os canteiros, as posições das árvores e os novos estoques zerados.
3. Com uma conta de teste, visite as três paradas duas vezes, salve e reabra no mesmo dia. Confira a recompensa única e depois a renovação no dia seguinte.
4. Confira a legibilidade da Loja Geral, do Mercado, do mapa e do ADM em computador e em tela estreita. Teste cura, mutação e amadurecimento em um único canteiro.
5. Conecte dois clientes e verifique se cada um recebe o cultivo e a árvore do outro. Meça a latência e o tempo de quadro separadamente na sala pública e em celular físico antes de definir metas de desempenho.
