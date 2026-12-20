# Gardens Café — menu

Site de menu construído com React e Vite. Os produtos vêm de uma Google Sheet pública para leitura; o dono do café atualiza nomes, descrições, preços e disponibilidade na folha, sem editar o código.

## Preparar a Google Sheet

Na primeira linha, usa estes cabeçalhos (a ordem das colunas pode variar):

| categoria | subcategoria | nome | descricao | preco | disponivel | ordem | promocao_semana | preco_promocional |
| --- | --- | --- | --- | ---: | --- | ---: | --- | --- |
| Cocktails | Clássicos | Old Fashioned | Bourbon e bitters | 10,00 | SIM | 1 |  |  |
| Cocktails | Gins | Gin & Tonic | Gin, tónica e limão | 9,00 | SIM | 2 |  |  |
| Snacks |  | Batatas fritas | Com alecrim | 4,00 | SIM | 1 |  |  |
| Promoção da Semana |  | Hambúrguer + bebida | Hambúrguer, onion rings e bebida | 12,00 | SIM | 1 | SIM | 12,00 |

`categoria`, `nome` e `preco` são obrigatórios. Mantém os produtos numa única folha; cada valor diferente na coluna `categoria` cria automaticamente um filtro no site. Podes acrescentar categorias novas escrevendo-as nessa coluna, sem alterar o código. As categorias aparecem numa faixa horizontal e, em telemóveis, podem ser deslizadas lateralmente. `subcategoria` é opcional: os valores dessa coluna aparecem como títulos de secção dentro da categoria, sem controlos próprios. Se a categoria não tiver subcategorias, mostra diretamente os produtos. Produtos sem subcategoria aparecem primeiro, antes dos grupos com subcategoria. A promoção pode ser uma linha com a categoria `Promoção da Semana` ou um item normal marcado com `SIM` em `promocao_semana` (também aceita `promocao` ou `destaque`). `preco_promocional` é opcional. Para ocultar um item, escreve `NAO` em `disponivel`; valores vazios ou `SIM` mantêm-no visível. `ordem` controla a ordenação dos itens.

Para mostrar dois preços no mesmo produto, escreve-os na coluna `preco` separados por `/`, por exemplo `7/25`. O site apresenta `7 €/25 €`. Antes de inserir preços assim, define as células da coluna como **Texto simples** (ou escreve `'7/25`, com apóstrofo inicial) para o Google Sheets não converter o valor numa data.

Publica a folha para leitura na web através de **Ficheiro → Partilhar → Publicar na Web**. A aplicação só lê os dados; a edição é feita na própria Sheet. Como o menu é público, os dados publicados também ficam acessíveis publicamente.

## Executar localmente

```bash
npm install
npm run dev
```

O ID e o separador da Sheet atual já estão configurados como valores predefinidos em `src/services/menuData.js`. Para alterar a fonte, copia `.env.example` para `.env` e define `VITE_GOOGLE_SHEET_ID` e `VITE_GOOGLE_SHEET_GID`.

## Deploy na Netlify

Importa o repositório Git na Netlify. O ficheiro `netlify.toml` define o comando `npm run build` e a pasta de publicação `dist`. Se usares variáveis próprias, configura `VITE_GOOGLE_SHEET_ID` e `VITE_GOOGLE_SHEET_GID` em **Site configuration → Environment variables** e volta a publicar.

Depois do deploy, alterações publicadas na Sheet aparecem no menu quando a página é carregada novamente. A aplicação não guarda nem expõe credenciais de escrita.
