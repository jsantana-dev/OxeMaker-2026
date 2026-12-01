# Ôxe Maker 2026

Apresentação em tela cheia para a 6ª edição da mostra de robótica e cultura maker.
O projeto não precisa de etapa de compilação: HTML, CSS, JavaScript e imagens são
servidos como arquivos estáticos.

## Executar

Abra `index.html` em um navegador moderno ou sirva a pasta com um servidor HTTP
local. Para publicar, envie o conteúdo desta pasta para um repositório e habilite
o GitHub Pages apontando para a raiz do projeto.

## Controles

- Clique ou pressione `→` para alternar entre descanso e abertura.
- Pressione `1`, `←`, `Page Up` ou `Escape` para voltar ao descanso.
- Pressione `2` para abrir a apresentação.
- Pressione `Espaço` para iniciar a abertura ou lançar fogos extras.
- Pressione `F` para alternar a tela cheia e `M` para silenciar/ativar o áudio.
- Na tela de abertura, use **Ativar som e começar** para permitir o áudio.

O navegador pode bloquear áudio até uma interação explícita. A apresentação
continua disponível sem som quando a API de áudio não é suportada ou permitida.
O palco de 1920 × 1080 é escalado para caber na janela; imagens e estilos ficam
no projeto. A fonte Montserrat vem do Google Fonts, com fontes de fallback caso
o serviço não esteja acessível.

## Estrutura

```text
assets/images/         Imagens da apresentação
src/pages/             Telas de descanso e abertura
src/scripts/            Controles e animações
src/styles/             Estilos da apresentação e das telas
index.html              Ponto de entrada
```
